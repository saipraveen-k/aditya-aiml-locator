import { ClientSession, Filter } from 'mongodb';
import { getCollections } from '@/lib/db/collections';
import {
  DbIcpPriority,
  DbIcpStatus,
  DbIcpTicketDocument,
  IcpTicketHistoryEntry,
} from '@/types/database';
import { UserRole } from '@/types/institutional';
import { ConflictError } from './userRepository';

export class InvalidTransitionError extends Error {
  readonly code = 'INVALID_STATE_TRANSITION';
  constructor(message: string) {
    super(message);
    this.name = 'InvalidTransitionError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class IcpTicketRepository {
  async findByTicketId(ticketId: string): Promise<DbIcpTicketDocument | null> {
    const { icpTickets } = await getCollections();
    return icpTickets.findOne({ ticketId }, { projection: { _id: 0 } });
  }

  async generateNextTicketId(): Promise<string> {
    const { icpTickets } = await getCollections();
    const year = new Date().getFullYear();
    const prefix = `TK-${year}-`;
    const latest = await icpTickets
      .find({ ticketId: { $regex: `^${prefix}` } }, { projection: { ticketId: 1 } })
      .sort({ ticketId: -1 })
      // Numeric collation keeps TK-2026-1000 above TK-2026-999 once the sequence outgrows its padding
      .collation({ locale: 'en', numericOrdering: true })
      .limit(1)
      .toArray();

    let nextSeq = 1;
    if (latest.length > 0) {
      const parts = latest[0].ticketId.split('-');
      const num = parseInt(parts[2] || '0', 10);
      if (!Number.isNaN(num)) nextSeq = num + 1;
    }
    return `${prefix}${String(nextSeq).padStart(3, '0')}`;
  }

  async listPaginated(params: {
    page: number;
    limit: number;
    status?: DbIcpStatus;
    priority?: DbIcpPriority;
    assignedProctorEmpId?: string;
    studentRollNo?: string;
    search?: string;
    sortOrder?: 'asc' | 'desc';
    scopedWardRollNos?: string[]; // Enforced when caller is a Proctor
    scopedCreatorUserId?: string;
  }) {
    const { icpTickets } = await getCollections();
    const andClauses: Filter<DbIcpTicketDocument>[] = [];

    if (params.status) andClauses.push({ status: params.status });
    if (params.priority) andClauses.push({ priority: params.priority });
    // For ward-scoped callers the assigned proctor is one of several $or grounds for visibility (below),
    // not a hard filter, otherwise tickets they raised or that concern their wards would be hidden.
    if (params.assignedProctorEmpId && !params.scopedWardRollNos) {
      andClauses.push({ assignedProctorEmpId: params.assignedProctorEmpId });
    }
    if (params.studentRollNo) {
      andClauses.push({ studentRollNo: params.studentRollNo.trim().toUpperCase() });
    }

    if (params.scopedWardRollNos) {
      andClauses.push({
        $or: [
          { studentRollNo: { $in: params.scopedWardRollNos } },
          ...(params.assignedProctorEmpId ? [{ assignedProctorEmpId: params.assignedProctorEmpId }] : []),
          ...(params.scopedCreatorUserId ? [{ 'createdBy.userId': params.scopedCreatorUserId }] : []),
        ],
      });
    }

    if (params.search?.trim()) {
      const safe = params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      andClauses.push({
        $or: [
          { ticketId: { $regex: safe, $options: 'i' } },
          { studentRollNo: { $regex: safe, $options: 'i' } },
          { studentNameSnapshot: { $regex: safe, $options: 'i' } },
          { assignedProctorName: { $regex: safe, $options: 'i' } },
          { description: { $regex: safe, $options: 'i' } },
        ],
      });
    }

    const filter: Filter<DbIcpTicketDocument> = andClauses.length > 0 ? { $and: andClauses } : {};
    const skip = (params.page - 1) * params.limit;
    const sortDir = params.sortOrder === 'asc' ? 1 : -1;

    const [items, total, openCount, solvedCount, verifiedCount] = await Promise.all([
      icpTickets
        .find(filter, { projection: { _id: 0 } })
        .sort({ updatedAt: sortDir, ticketId: -1 })
        .skip(skip)
        .limit(params.limit)
        .toArray(),
      icpTickets.countDocuments(filter),
      icpTickets.countDocuments({ ...(andClauses.length > 0 ? { $and: andClauses } : {}), status: 'OPEN' }),
      icpTickets.countDocuments({ ...(andClauses.length > 0 ? { $and: andClauses } : {}), status: 'SOLVED' }),
      icpTickets.countDocuments({ ...(andClauses.length > 0 ? { $and: andClauses } : {}), status: 'VERIFIED' }),
    ]);

    return {
      items,
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
      counts: {
        OPEN: openCount,
        SOLVED: solvedCount,
        VERIFIED: verifiedCount,
      },
    };
  }

  async createTicket(
    doc: Omit<DbIcpTicketDocument, '_id' | 'version' | 'createdAt' | 'updatedAt' | 'verifiedAt' | 'reopenedAt' | 'resolution' | 'verification' | 'reopen' | 'history'>,
    actor: { userId: string; name: string; role: UserRole },
    session?: ClientSession
  ): Promise<DbIcpTicketDocument> {
    const { icpTickets } = await getCollections();
    const now = new Date();
    const initialHistory: IcpTicketHistoryEntry = {
      fromStatus: null,
      toStatus: 'OPEN',
      actorId: actor.userId,
      actorName: actor.name,
      actorRole: actor.role,
      reason: 'Initial escalation ticket created.',
      timestamp: now,
    };

    const fullDoc: DbIcpTicketDocument = {
      ...doc,
      status: 'OPEN',
      resolution: null,
      verification: null,
      reopen: null,
      history: [initialHistory],
      version: 1,
      createdAt: now,
      updatedAt: now,
      verifiedAt: null,
      reopenedAt: null,
    };

    await icpTickets.insertOne(fullDoc, session ? { session } : undefined);
    return fullDoc;
  }

  async transitionTicket(
    params: {
      ticketId: string;
      expectedVersion: number;
      action: 'RESOLVE' | 'VERIFY' | 'REOPEN';
      actor: { userId: string; name: string; role: UserRole };
      remarks: string;
    },
    session?: ClientSession
  ): Promise<DbIcpTicketDocument> {
    const { icpTickets } = await getCollections();
    const current = await icpTickets.findOne(
      { ticketId: params.ticketId },
      { session }
    );

    if (!current) {
      throw new InvalidTransitionError(`Ticket ${params.ticketId} not found.`);
    }

    if (current.version !== params.expectedVersion) {
      throw new ConflictError(
        `Concurrent update detected on ticket ${params.ticketId} (expected v${params.expectedVersion}, found v${current.version}). Refresh and try again.`
      );
    }

    const now = new Date();
    let nextStatus: DbIcpStatus = current.status;
    const $set: Record<string, unknown> = { updatedAt: now };

    if (params.action === 'RESOLVE') {
      if (current.status !== 'OPEN') {
        throw new InvalidTransitionError(`Only OPEN tickets can be resolved (current: ${current.status}).`);
      }
      nextStatus = 'SOLVED';
      $set.status = 'SOLVED';
      $set.resolution = {
        remarks: params.remarks,
        resolvedBy: params.actor.name,
        resolvedById: params.actor.userId,
        resolvedAt: now,
      };
    } else if (params.action === 'VERIFY') {
      if (current.status !== 'SOLVED') {
        throw new InvalidTransitionError(`Only SOLVED tickets can be verified (current: ${current.status}).`);
      }
      nextStatus = 'VERIFIED';
      $set.status = 'VERIFIED';
      $set.verifiedAt = now;
      $set.verification = {
        remarks: params.remarks || 'Verified with satisfaction. Case closed.',
        verifiedBy: params.actor.name,
        verifiedById: params.actor.userId,
        verifiedAt: now,
      };
    } else if (params.action === 'REOPEN') {
      if (current.status !== 'SOLVED' && current.status !== 'VERIFIED') {
        throw new InvalidTransitionError(`Only SOLVED or VERIFIED tickets can be reopened (current: ${current.status}).`);
      }
      nextStatus = 'OPEN';
      $set.status = 'OPEN';
      $set.reopenedAt = now;
      $set.verification = null;
      $set.reopen = {
        reason: params.remarks,
        reopenedBy: params.actor.name,
        reopenedById: params.actor.userId,
        reopenedAt: now,
      };
    }

    const historyEntry: IcpTicketHistoryEntry = {
      fromStatus: current.status,
      toStatus: nextStatus,
      actorId: params.actor.userId,
      actorName: params.actor.name,
      actorRole: params.actor.role,
      reason: params.remarks,
      timestamp: now,
    };

    const updated = await icpTickets.findOneAndUpdate(
      {
        ticketId: params.ticketId,
        version: params.expectedVersion,
        status: current.status,
      },
      {
        $set,
        $push: { history: historyEntry },
        $inc: { version: 1 },
      },
      {
        session,
        returnDocument: 'after',
        projection: { _id: 0 },
      }
    );

    if (!updated) {
      throw new ConflictError(
        `Ticket ${params.ticketId} changed concurrently before update could commit.`
      );
    }

    return updated;
  }
}

export const icpTicketRepository = new IcpTicketRepository();
