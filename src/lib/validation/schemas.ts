import { z } from 'zod';

export const EnvSchema = z.object({
  MONGODB_URI: z
    .string()
    .trim()
    .min(1, 'MONGODB_URI is required to connect to MongoDB.')
    .refine(
      (v) => v.startsWith('mongodb://') || v.startsWith('mongodb+srv://'),
      'MONGODB_URI must start with mongodb:// or mongodb+srv://'
    ),
  MONGODB_DB_NAME: z
    .string()
    .trim()
    .min(1)
    .default('aditya_aiml_institutional'),
  INSTITUTIONAL_SESSION_SECRET: z.string().optional(),
});

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// ICP Tickets
export const IcpPrioritySchema = z.enum(['LOW', 'MEDIUM', 'URGENT']);
export const IcpStatusSchema = z.enum(['OPEN', 'SOLVED', 'VERIFIED']);
export const IcpCategorySchema = z.enum([
  'RECORD_PENDING',
  'IRREGULAR_ATTENDANCE',
  'PROJECT_NOT_COMPLETED',
  'RASH_BEHAVIOUR',
  'OTHER',
]);

export const CreateIcpTicketSchema = z.object({
  studentRollNo: z.string().trim().min(4).max(32),
  categories: z.array(IcpCategorySchema).min(1).max(5),
  description: z.string().trim().min(5, 'Incident description must be at least 5 characters.').max(2000),
  priority: IcpPrioritySchema.default('MEDIUM'),
});

export const UpdateIcpTicketSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('RESOLVE'),
    expectedVersion: z.number().int().min(1),
    resolutionRemarks: z.string().trim().min(3, 'Resolution remarks are required.').max(2000),
  }),
  z.object({
    action: z.literal('VERIFY'),
    expectedVersion: z.number().int().min(1),
    verificationRemarks: z.string().trim().min(2).max(2000).optional(),
  }),
  z.object({
    action: z.literal('REOPEN'),
    expectedVersion: z.number().int().min(1),
    reopenReason: z.string().trim().min(3, 'Reopen reason is required.').max(2000),
  }),
]);

// Users Administration
export const CreateUserSchema = z.object({
  empId: z.string().trim().min(1).max(32),
  email: z.string().trim().email(),
  name: z.string().trim().min(2).max(160),
  role: z.enum(['ADMIN', 'PROCTOR']),
  designation: z.string().trim().min(1).max(160),
  department: z.string().trim().min(1).max(160).default('Department of AIML'),
  cabin: z.string().trim().max(160).optional(),
  assignedWardRollNos: z.array(z.string().trim().min(4).max(32)).default([]),
  credentialRef: z.string().trim().max(255).nullable().optional(),
  isActive: z.boolean().default(true),
});

export const UpdateUserSchema = z.object({
  expectedVersion: z.number().int().min(1).optional(),
  role: z.enum(['ADMIN', 'PROCTOR']).optional(),
  designation: z.string().trim().min(1).max(160).optional(),
  department: z.string().trim().min(1).max(160).optional(),
  cabin: z.string().trim().max(160).optional(),
  assignedWardRollNos: z.array(z.string().trim().min(4).max(32)).optional(),
  isActive: z.boolean().optional(),
});

// Attendance Records (Verified Actual Attendance — distinct from simulated KPIs)
export const CreateAttendanceRecordSchema = z.object({
  studentRollNo: z.string().trim().min(4).max(32),
  subjectCode: z.string().trim().min(1).max(40),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format')
    .refine((v) => {
      const d = new Date(`${v}T00:00:00Z`);
      return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
    }, 'Date is not a valid calendar date')
    .refine(
      (v) => v <= new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
      'Attendance cannot be recorded for a future date'
    ),
  period: z.enum(['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8']),
  status: z.enum(['PRESENT', 'ABSENT', 'LATE', 'OD']),
  source: z.string().trim().min(1).max(80).default('FACULTY_MANUAL'),
  academicYear: z.string().trim().min(4).max(20).default('2026-27'),
  semester: z.enum(['IV', 'VI']),
});

export const BulkAttendanceBatchSchema = z.object({
  records: z.array(CreateAttendanceRecordSchema).min(1).max(200),
});

// Detention Notices
export const IssueDetentionNoticeSchema = z.object({
  studentRollNo: z.string().trim().min(4).max(32),
  attendancePercentage: z.number().min(0).lt(75, 'Detention notices apply only below 75% attendance.'),
  remarks: z.string().trim().max(1000).optional(),
});

export const AcknowledgeDetentionNoticeSchema = z.object({
  expectedVersion: z.number().int().min(1),
  status: z.enum(['ACKNOWLEDGED', 'REVOKED']),
  remarks: z.string().trim().max(1000).optional(),
});

// Data Import Execution
export const ExecuteImportSchema = z.object({
  dryRun: z.boolean().default(true),
  scope: z.enum(['ALL', 'USERS', 'STAFF', 'STUDENTS', 'TIMETABLES']).default('ALL'),
});

// Audit Log Query
export const AuditQuerySchema = PaginationQuerySchema.extend({
  actorId: z.string().trim().max(64).optional(),
  action: z.string().trim().max(80).optional(),
  target: z.string().trim().max(120).optional(),
});
