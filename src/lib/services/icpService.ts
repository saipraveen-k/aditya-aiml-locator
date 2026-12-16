import { getInstitutionalStore } from '@/lib/data-import/serverInstitutionalStore';
import { ensureAllIndexes } from '@/lib/db/collections';
import { isDatabaseConfigured, withTransactionSupport } from '@/lib/db/mongodb';
import { auditRepository } from '@/lib/repositories/auditRepository';
import { icpTicketRepository, InvalidTransitionError } from '@/lib/repositories/icpTicketRepository';
import { ConflictError } from '@/lib/repositories/userRepository';
import { DbIcpPriority, DbIcpStatus, DbIcpTicketDocument } from '@/types/database';
import { UserAccount } from '@/types/institutional';

export class ForbiddenError extends Error {
  readonly code = 'FORBIDDEN';
  constructor(message: string) {
    super(message);
    this.name = 'ForbiddenError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class IcpService {
  async listTicketsForUser(
    user: UserAccount,
    params: {
      page: number;
      limit: number;
      status?: DbIcpStatus;
      priority?: DbIcpPriority;
      studentRollNo?: string;
      search?: string;
      sortOrder?: 'asc' | 'desc';
    }
  ) {
    await ensureAllIndexes();
    return icpTicketRepository.listPaginated({
      ...params,
      assignedProctorEmpId: user.role === 'PROCTOR' ? user.empId : undefined,
      scopedWardRollNos: user.role === 'PROCTOR' ? user.assignedWardRollNos || [] : undefined,
      scopedCreatorUserId: user.role === 'PROCTOR' ? user.id : undefined,
    });
  }

  async createTicket(
    user: UserAccount,
    input: {
      studentRollNo: string;
      studentNameSnapshot?: string;
      studentSectionSnapshot?: string;
      studentRoomSnapshot?: string;
      assignedProctorEmpId?: string;
      assignedProctorName?: string;
      assignedProctorCabin?: string;
      categories: string[];
      description: string;
      priority: DbIcpPriority;
    }
  ): Promise<{ ticket: DbIcpTicketDocument; transactional: boolean }> {
    await ensureAllIndexes();
    const store = getInstitutionalStore();
    const roll = input.studentRollNo.trim().toUpperCase();
    const student = store.studentsRaw.find((s) => s.rollNo === roll);
    if (!student) {
      throw new InvalidTransitionError(`Student ${roll} does not exist in institutional master.`);
    }

    const ticketId = await icpTicketRepository.generateNextTicketId();
    const proctorEmpId = input.assignedProctorEmpId || student.proctor.empId || 'UNASSIGNED';
    const proctorName = input.assignedProctorName || student.proctor.name || 'Unassigned';
    const proctorCabin = input.assignedProctorCabin || student.proctor.cabin || 'AIML Block';

    const { result, transactional } = await withTransactionSupport(async (session) => {
      const created = await icpTicketRepository.createTicket(
        {
          ticketId,
          studentRollNo: student.rollNo,
          studentNameSnapshot: input.studentNameSnapshot || student.name,
          studentSectionSnapshot: input.studentSectionSnapshot || `${student.semester}-${student.section}`,
          studentRoomSnapshot: input.studentRoomSnapshot || student.assignedRoom,
          category: input.categories[0] || 'OTHER',
          categories: input.categories,
          description: input.description,
          priority: input.priority,
          assignedProctorEmpId: proctorEmpId,
          assignedProctorName: proctorName,
          assignedProctorCabin: proctorCabin,
          createdBy: {
            userId: user.id,
            empId: user.empId,
            name: user.name,
            role: user.role,
          },
          status: 'OPEN',
        },
        { userId: user.id, name: user.name, role: user.role },
        session
      );

      await auditRepository.append(
        {
          actorId: user.id,
          actorName: user.name,
          actorRole: user.role,
          action: 'ICP_TICKET_CREATED',
          target: ticketId,
          details: `Created escalation ticket #${ticketId} for ${student.rollNo} (${input.categories.join(', ')})`,
          metadata: { studentRollNo: student.rollNo, priority: input.priority, proctorEmpId },
        },
        session
      );

      return created;
    });

    return { ticket: result, transactional };
  }

  async transitionTicket(
    user: UserAccount,
    ticketId: string,
    payload:
      | { action: 'RESOLVE'; expectedVersion: number; resolutionRemarks: string }
      | { action: 'VERIFY'; expectedVersion: number; verificationRemarks?: string }
      | { action: 'REOPEN'; expectedVersion: number; reopenReason: string }
  ): Promise<{ ticket: DbIcpTicketDocument; transactional: boolean }> {
    await ensureAllIndexes();
    const existing = await icpTicketRepository.findByTicketId(ticketId);
    if (!existing) {
      throw new InvalidTransitionError(`Ticket ${ticketId} not found.`);
    }

    // RBAC checks (always resolved against authenticated server user)
    if (user.role === 'PROCTOR') {
      const isWard = user.assignedWardRollNos?.includes(existing.studentRollNo);
      const isAssignedProctor = existing.assignedProctorEmpId === user.empId;
      const isCreator = existing.createdBy.userId === user.id;

      if (payload.action === 'RESOLVE' && !isWard && !isAssignedProctor) {
        throw new ForbiddenError('Proctors can only resolve ICP tickets assigned to their wards.');
      }
      if ((payload.action === 'VERIFY' || payload.action === 'REOPEN') && !isCreator) {
        throw new ForbiddenError('Only the originating faculty member or HOD Admin can verify or reopen a resolved ticket.');
      }
    }

    if (existing.version !== payload.expectedVersion) {
      throw new ConflictError(
        `Ticket ${ticketId} was updated concurrently (expected v${payload.expectedVersion}, found v${existing.version}).`
      );
    }

    const remarks =
      payload.action === 'RESOLVE'
        ? payload.resolutionRemarks
        : payload.action === 'VERIFY'
        ? payload.verificationRemarks || 'Verified with satisfaction. Case closed.'
        : payload.reopenReason;

    const actionVerb =
      payload.action === 'RESOLVE'
        ? 'ICP_TICKET_RESOLVED'
        : payload.action === 'VERIFY'
        ? 'ICP_TICKET_VERIFIED'
        : 'ICP_TICKET_REOPENED';

    const { result, transactional } = await withTransactionSupport(async (session) => {
      const updated = await icpTicketRepository.transitionTicket(
        {
          ticketId,
          expectedVersion: payload.expectedVersion,
          action: payload.action,
          actor: { userId: user.id, name: user.name, role: user.role },
          remarks,
        },
        session
      );

      await auditRepository.append(
        {
          actorId: user.id,
          actorName: user.name,
          actorRole: user.role,
          action: actionVerb,
          target: ticketId,
          details: `${actionVerb} on ${existing.studentRollNo} (v${existing.version} -> v${updated.version})`,
          metadata: {
            studentRollNo: existing.studentRollNo,
            previousStatus: existing.status,
            newStatus: updated.status,
          },
        },
        session
      );

      return updated;
    });

    return { ticket: result, transactional };
  }

  isPersistenceAvailable(): boolean {
    return isDatabaseConfigured();
  }
}

export const icpService = new IcpService();
