import { ObjectId } from 'mongodb';
import { AcademicSemester, UserRole } from './institutional';

export interface DbUserDocument {
  _id?: ObjectId;
  userId: string; // e.g. usr_admin, usr_4720
  empId: string;
  normalizedEmail: string;
  name: string;
  role: UserRole;
  designation: string;
  department: string;
  cabin?: string;
  avatarUrl?: string;
  assignedWardRollNos: string[];
  /** Stored hash or external credential provider reference; never plaintext */
  credentialRef: string | null;
  passwordHash?: string | null;
  isActive: boolean;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
}

export type DbIcpStatus = 'OPEN' | 'SOLVED' | 'VERIFIED';
export type DbIcpPriority = 'LOW' | 'MEDIUM' | 'URGENT';

export interface IcpTicketHistoryEntry {
  fromStatus: DbIcpStatus | null;
  toStatus: DbIcpStatus;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  reason: string;
  timestamp: Date;
}

export interface DbIcpTicketDocument {
  _id?: ObjectId;
  ticketId: string; // e.g. TK-2026-001
  studentRollNo: string;
  studentNameSnapshot: string;
  studentSectionSnapshot: string;
  studentRoomSnapshot: string;
  category: string;
  categories: string[];
  description: string;
  priority: DbIcpPriority;
  assignedProctorEmpId: string;
  assignedProctorName: string;
  assignedProctorCabin?: string;
  createdBy: {
    userId: string;
    empId?: string;
    name: string;
    role: UserRole;
  };
  status: DbIcpStatus;
  resolution: {
    remarks: string;
    resolvedBy: string;
    resolvedById: string;
    resolvedAt: Date;
  } | null;
  verification: {
    remarks: string;
    verifiedBy: string;
    verifiedById: string;
    verifiedAt: Date;
  } | null;
  reopen: {
    reason: string;
    reopenedBy: string;
    reopenedById: string;
    reopenedAt: Date;
  } | null;
  history: IcpTicketHistoryEntry[];
  version: number;
  createdAt: Date;
  updatedAt: Date;
  verifiedAt: Date | null;
  reopenedAt: Date | null;
}

export interface DbAuditLogDocument {
  _id?: ObjectId;
  auditId: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'SYSTEM';
  action: string;
  target: string;
  details: string;
  timestamp: Date;
  requestId: string;
  metadata?: Record<string, unknown>;
}

export type AttendanceMarkStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'OD';

export interface DbAttendanceRecordDocument {
  _id?: ObjectId;
  recordKey: string; // deterministic: rollNo|date|period
  studentRollNo: string;
  subjectCode: string;
  date: string; // YYYY-MM-DD (Asia/Kolkata)
  period: string; // S1..S8
  status: AttendanceMarkStatus;
  markedBy: string; // Emp ID or User ID
  markedByName?: string;
  source: string; // e.g. ERP_SYNC, FACULTY_MANUAL
  verifiedAt: Date | null;
  academicYear: string;
  semester: AcademicSemester;
  createdAt: Date;
  updatedAt: Date;
}

export type DetentionNoticeStatus = 'ISSUED' | 'ACKNOWLEDGED' | 'REVOKED';

export interface DbDetentionNoticeDocument {
  _id?: ObjectId;
  noticeId: string;
  studentRollNo: string;
  studentNameSnapshot: string;
  semester: AcademicSemester;
  section: string;
  attendancePercentage: number;
  shortage: number;
  issuedBy: {
    userId: string;
    empId?: string;
    name: string;
    role: UserRole;
  };
  issuedAt: Date;
  acknowledgedAt: Date | null;
  acknowledgedBy?: string | null;
  status: DetentionNoticeStatus;
  noticeVersion: number;
  version: number;
  remarks?: string;
  updatedAt: Date;
}

export interface DbDataImportJobDocument {
  _id?: ObjectId;
  importId: string;
  sourceFilename: string;
  sourceHash: string;
  importedBy: string;
  startedAt: Date;
  completedAt: Date | null;
  status: 'DRY_RUN' | 'COMPLETED' | 'PARTIAL' | 'FAILED';
  insertedCount: number;
  updatedCount: number;
  skippedCount: number;
  errorCount: number;
  validationSummary: Record<string, unknown>;
  errors?: Array<{ entityId?: string; message: string }>;
}

export interface DbInstitutionalTimetableDocument {
  _id?: ObjectId;
  academicYear: string;
  semester: AcademicSemester;
  effectiveFrom: string; // e.g. 2026-12-07
  sectionKey: string;
  ttCode: string;
  days: Record<string, unknown>;
  classrooms: unknown[];
  title?: string;
  wef?: string;
  sourceWorkbook?: string;
  sourceWorksheet?: string;
  updatedAt: Date;
}
