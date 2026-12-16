import { Collection } from 'mongodb';
import {
  DbAttendanceRecordDocument,
  DbAuditLogDocument,
  DbDataImportJobDocument,
  DbDetentionNoticeDocument,
  DbIcpTicketDocument,
  DbInstitutionalTimetableDocument,
  DbUserDocument,
} from '@/types/database';
import { Staff, Student } from '@/types/institutional';
import { getDb } from './mongodb';

export const COLLECTION_NAMES = {
  USERS: 'users',
  STUDENTS: 'students',
  STAFF: 'staff',
  TIMETABLES: 'timetables',
  ICP_TICKETS: 'icp_tickets',
  AUDIT_LOGS: 'audit_logs',
  ATTENDANCE_RECORDS: 'attendance_records',
  DETENTION_NOTICES: 'detention_notices',
  DATA_IMPORT_JOBS: 'data_import_jobs',
} as const;

export async function getCollections() {
  const db = await getDb();
  return {
    db,
    users: db.collection<DbUserDocument>(COLLECTION_NAMES.USERS),
    students: db.collection<Student & { updatedAt?: Date }>(COLLECTION_NAMES.STUDENTS),
    staff: db.collection<Staff & { updatedAt?: Date }>(COLLECTION_NAMES.STAFF),
    timetables: db.collection<DbInstitutionalTimetableDocument>(COLLECTION_NAMES.TIMETABLES),
    icpTickets: db.collection<DbIcpTicketDocument>(COLLECTION_NAMES.ICP_TICKETS),
    auditLogs: db.collection<DbAuditLogDocument>(COLLECTION_NAMES.AUDIT_LOGS),
    attendanceRecords: db.collection<DbAttendanceRecordDocument>(COLLECTION_NAMES.ATTENDANCE_RECORDS),
    detentionNotices: db.collection<DbDetentionNoticeDocument>(COLLECTION_NAMES.DETENTION_NOTICES),
    dataImportJobs: db.collection<DbDataImportJobDocument>(COLLECTION_NAMES.DATA_IMPORT_JOBS),
  };
}

export async function getCollection<T extends object>(name: string): Promise<Collection<T>> {
  const db = await getDb();
  return db.collection<T>(name);
}

const g = globalThis as unknown as {
  __adityaIndexesReadyFor?: string;
};

/**
 * Ensures all institutional indexes exist idempotently.
 */
export async function ensureAllIndexes(force = false): Promise<{
  dbName: string;
  indexesVerified: number;
}> {
  const cols = await getCollections();
  if (!force && g.__adityaIndexesReadyFor === cols.db.databaseName) {
    return { dbName: cols.db.databaseName, indexesVerified: 14 };
  }

  await Promise.all([
    // users
    cols.users.createIndex({ empId: 1 }, { unique: true, name: 'idx_users_empId_unique' }),
    cols.users.createIndex({ normalizedEmail: 1 }, { unique: true, name: 'idx_users_email_unique' }),
    cols.users.createIndex({ role: 1, isActive: 1 }, { name: 'idx_users_role_active' }),

    // students (optional MongoDB master mirror)
    cols.students.createIndex({ rollNo: 1 }, { unique: true, name: 'idx_students_rollNo_unique' }),

    // staff (optional MongoDB master mirror)
    cols.staff.createIndex({ empId: 1 }, { unique: true, name: 'idx_staff_empId_unique' }),

    // timetables (optional MongoDB master mirror)
    cols.timetables.createIndex(
      { academicYear: 1, semester: 1, effectiveFrom: 1 },
      { name: 'idx_timetables_year_sem_eff' }
    ),
    cols.timetables.createIndex({ sectionKey: 1 }, { unique: true, name: 'idx_timetables_sectionKey_unique' }),

    // icp_tickets
    cols.icpTickets.createIndex({ ticketId: 1 }, { unique: true, name: 'idx_icp_ticketId_unique' }),
    cols.icpTickets.createIndex({ status: 1, updatedAt: -1 }, { name: 'idx_icp_status_updated' }),
    cols.icpTickets.createIndex({ assignedProctorEmpId: 1, status: 1 }, { name: 'idx_icp_proctor_status' }),
    cols.icpTickets.createIndex({ studentRollNo: 1, createdAt: -1 }, { name: 'idx_icp_student_created' }),

    // audit_logs
    cols.auditLogs.createIndex({ timestamp: -1 }, { name: 'idx_audit_timestamp_desc' }),
    cols.auditLogs.createIndex({ actorId: 1, timestamp: -1 }, { name: 'idx_audit_actor_timestamp' }),

    // attendance_records
    cols.attendanceRecords.createIndex(
      { studentRollNo: 1, date: 1, period: 1 },
      { unique: true, name: 'idx_att_roll_date_period_unique' }
    ),

    // detention_notices
    cols.detentionNotices.createIndex({ noticeId: 1 }, { unique: true, name: 'idx_detention_noticeId_unique' }),
    cols.detentionNotices.createIndex({ studentRollNo: 1, status: 1 }, { name: 'idx_detention_roll_status' }),

    // data_import_jobs
    cols.dataImportJobs.createIndex({ importId: 1 }, { unique: true, name: 'idx_import_id_unique' }),
    cols.dataImportJobs.createIndex({ startedAt: -1 }, { name: 'idx_import_startedAt_desc' }),
  ]);

  g.__adityaIndexesReadyFor = cols.db.databaseName;
  return { dbName: cols.db.databaseName, indexesVerified: 18 };
}
