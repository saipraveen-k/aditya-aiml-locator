import { appendAuditLog, getInstitutionalStore } from '@/lib/data-import/serverInstitutionalStore';
import { getRoster } from '@/lib/data-import/rosterSource';
import { ensureAllIndexes } from '@/lib/db/collections';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import { attendanceRepository } from '@/lib/repositories/attendanceRepository';
import { auditRepository } from '@/lib/repositories/auditRepository';
import { detentionRepository } from '@/lib/repositories/detentionRepository';
import { userRepository } from '@/lib/repositories/userRepository';
import { AttendanceMarkStatus, DetentionNoticeStatus } from '@/types/database';
import { AcademicSemester, UserAccount, UserRole } from '@/types/institutional';
import { ForbiddenError } from './icpService';
import { InvalidTransitionError } from '@/lib/repositories/icpTicketRepository';

export class OperationalService {
  async recordAudit(input: {
    actorId: string;
    actorName: string;
    actorRole: UserRole | 'SYSTEM';
    action: string;
    target: string;
    details: string;
    metadata?: Record<string, unknown>;
  }) {
    if (!isDatabaseConfigured()) {
      return appendAuditLog({
        actorName: input.actorName,
        actorRole: input.actorRole === 'SYSTEM' ? 'ADMIN' : input.actorRole,
        action: input.action,
        target: input.target,
        details: input.details,
      });
    }

    await ensureAllIndexes();
    return auditRepository.append(input);
  }

  async listAuditLogs(
    user: UserAccount,
    query: {
      page: number;
      limit: number;
      sortOrder?: 'asc' | 'desc';
      actorId?: string;
      action?: string;
      target?: string;
    }
  ) {
    if (!isDatabaseConfigured()) {
      const store = getInstitutionalStore();
      const filtered = store.auditLogs.filter((l) => {
        if (user.role !== 'ADMIN' && l.actorName !== user.name) return false;
        if (query.action && !l.action.toLowerCase().includes(query.action.toLowerCase())) return false;
        if (query.target && !l.target.toLowerCase().includes(query.target.toLowerCase())) return false;
        return true;
      });
      const start = (query.page - 1) * query.limit;
      return {
        items: filtered.slice(start, start + query.limit),
        total: filtered.length,
        page: query.page,
        limit: query.limit,
        totalPages: Math.max(1, Math.ceil(filtered.length / query.limit)),
        source: 'IN_MEMORY_FALLBACK',
      };
    }

    await ensureAllIndexes();
    const res = await auditRepository.listPaginated({
      ...query,
      // Proctors only inspect their own actor audit logs; Admins see all
      actorId: user.role === 'ADMIN' ? query.actorId : user.id,
    });
    return {
      ...res,
      items: res.items.map((log) => ({ ...log, id: log.auditId })),
      source: 'MONGODB',
    };
  }

  async recordVerifiedAttendanceBatch(
    user: UserAccount,
    records: Array<{
      studentRollNo: string;
      subjectCode: string;
      date: string;
      period: string;
      status: AttendanceMarkStatus;
      source: string;
      academicYear: string;
      semester: AcademicSemester;
    }>
  ) {
    await ensureAllIndexes();
    const store = await getRoster();
    const semesterByRoll = new Map(store.studentsRaw.map((s) => [s.rollNo, s.semester]));
    const wardSet = new Set(user.assignedWardRollNos || []);

    for (const r of records) {
      const roll = r.studentRollNo.trim().toUpperCase();
      if (!semesterByRoll.has(roll)) {
        throw new InvalidTransitionError(`Student ${roll} does not exist in institutional master.`);
      }
      if (user.role === 'PROCTOR' && !wardSet.has(roll)) {
        throw new ForbiddenError(`Proctor cannot submit verified attendance for non-ward student ${roll}.`);
      }
    }

    const enriched = records.map((r) => ({
      ...r,
      semester: semesterByRoll.get(r.studentRollNo.trim().toUpperCase()) ?? r.semester,
      markedBy: user.empId || user.id,
      markedByName: user.name,
    }));

    const result = await attendanceRepository.upsertBatch(enriched);
    await auditRepository.append({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'VERIFIED_ATTENDANCE_RECORDED',
      target: `${records.length} record(s)`,
      details: `Upserted verified attendance: +${result.insertedCount} inserted, ${result.updatedCount} updated.`,
    });
    return result;
  }

  async listVerifiedAttendance(
    user: UserAccount,
    query: {
      page: number;
      limit: number;
      studentRollNo?: string;
      semester?: AcademicSemester;
      date?: string;
      subjectCode?: string;
    }
  ) {
    await ensureAllIndexes();
    const scopedWards = user.role === 'PROCTOR' ? user.assignedWardRollNos || [] : undefined;
    const [list, summary] = await Promise.all([
      attendanceRepository.listPaginated({ ...query, scopedWardRollNos: scopedWards }),
      attendanceRepository.summarizeVerified(scopedWards),
    ]);
    return { ...list, summary };
  }

  async issueDetentionNotice(
    user: UserAccount,
    input: {
      studentRollNo: string;
      attendancePercentage: number;
      remarks?: string;
    }
  ) {
    await ensureAllIndexes();
    const store = await getRoster();
    const roll = input.studentRollNo.trim().toUpperCase();
    const student = store.studentsRaw.find((s) => s.rollNo === roll);
    if (!student) {
      throw new InvalidTransitionError(`Student ${roll} not found in institutional roster.`);
    }

    if (user.role === 'PROCTOR' && !user.assignedWardRollNos?.includes(roll)) {
      throw new ForbiddenError(`Proctor cannot issue detention notice for non-ward student ${roll}.`);
    }

    const notice = await detentionRepository.issueNotice({
      studentRollNo: roll,
      studentNameSnapshot: student.name,
      semester: student.semester,
      section: student.section,
      attendancePercentage: input.attendancePercentage,
      issuedBy: {
        userId: user.id,
        empId: user.empId,
        name: user.name,
        role: user.role,
      },
      remarks: input.remarks,
    });

    await auditRepository.append({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: 'DETENTION_NOTICE_ISSUED',
      target: notice.noticeId,
      details: `Issued notice ${notice.noticeId} for ${roll} (${notice.attendancePercentage}%)`,
    });

    return notice;
  }

  async updateDetentionNotice(
    user: UserAccount,
    noticeId: string,
    payload: {
      expectedVersion: number;
      status: 'ACKNOWLEDGED' | 'REVOKED';
      remarks?: string;
    }
  ) {
    await ensureAllIndexes();
    if (payload.status === 'REVOKED' && user.role !== 'ADMIN') {
      throw new ForbiddenError('Only HOD/Admin can revoke an issued detention notice.');
    }
    if (user.role === 'PROCTOR') {
      const existing = await detentionRepository.findByNoticeId(noticeId);
      if (existing && !user.assignedWardRollNos?.includes(existing.studentRollNo)) {
        throw new ForbiddenError('Proctors can only acknowledge detention notices for their assigned wards.');
      }
    }
    const updated = await detentionRepository.updateNoticeStatus({
      noticeId,
      expectedVersion: payload.expectedVersion,
      status: payload.status,
      actorName: user.name,
      remarks: payload.remarks,
    });
    if (!updated) {
      throw new InvalidTransitionError(`Detention notice ${noticeId} not found.`);
    }
    await auditRepository.append({
      actorId: user.id,
      actorName: user.name,
      actorRole: user.role,
      action: `DETENTION_NOTICE_${payload.status}`,
      target: noticeId,
      details: `Updated detention notice ${noticeId} to ${payload.status}.`,
    });
    return updated;
  }

  async listDetentionNotices(
    user: UserAccount,
    query: {
      page: number;
      limit: number;
      status?: DetentionNoticeStatus;
      studentRollNo?: string;
    }
  ) {
    await ensureAllIndexes();
    const scopedWards = user.role === 'PROCTOR' ? user.assignedWardRollNos || [] : undefined;
    return detentionRepository.listPaginated({ ...query, scopedWardRollNos: scopedWards });
  }

  async adminListUsers(
    user: UserAccount,
    query: { page: number; limit: number; role?: UserRole; search?: string }
  ) {
    if (user.role !== 'ADMIN') {
      throw new ForbiddenError('Only HOD/Admin can manage institutional user accounts.');
    }
    await ensureAllIndexes();
    return userRepository.listPaginated(query);
  }
}

export const operationalService = new OperationalService();
