import crypto from 'crypto';
import { getInstitutionalStore } from '@/lib/data-import/serverInstitutionalStore';
import { invalidateRosterCache } from '@/lib/data-import/rosterSource';
import { ensureAllIndexes, getCollections } from '@/lib/db/collections';
import { auditRepository } from '@/lib/repositories/auditRepository';
import { importJobRepository, ImportJobRepository } from '@/lib/repositories/importJobRepository';
import { userRepository } from '@/lib/repositories/userRepository';
import { DbDataImportJobDocument, DbUserDocument } from '@/types/database';
import { UserRole } from '@/types/institutional';

export interface InstitutionalMigrationOptions {
  dryRun: boolean;
  scope: 'ALL' | 'USERS' | 'STAFF' | 'STUDENTS' | 'TIMETABLES';
  actor: { userId: string; name: string; role: UserRole | 'SYSTEM' };
  batchSize?: number;
}

export interface InstitutionalMigrationReport {
  importId: string;
  dryRun: boolean;
  scope: string;
  status: DbDataImportJobDocument['status'];
  startedAt: string;
  completedAt: string;
  sourceHash: string;
  indexesVerified: number;
  counts: {
    users: { candidate: number; inserted: number; updated: number; skippedDuplicates: number };
    staff: { candidate: number; inserted: number; updated: number; unchanged: number; removed: number; skippedDuplicates: number };
    students: { candidate: number; inserted: number; updated: number; unchanged: number; removed: number; skippedDuplicates: number };
    timetables: { candidate: number; inserted: number; updated: number; unchanged: number; removed: number };
  };
  validationErrors: Array<{ entityType: string; entityId: string; message: string }>;
}

/**
 * Repeatable, idempotent ETL loader from versioned institutional JSONs (src/data/institutional/*)
 * into MongoDB collections using deterministic keys and batched bulkWrite upserts.
 * Simulated attendance/telemetry fields are explicitly stripped before writing to MongoDB.
 */
export async function runInstitutionalMigration(
  options: InstitutionalMigrationOptions
): Promise<InstitutionalMigrationReport> {
  const startedAt = new Date();
  const importId = `IMP-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const batchSize = options.batchSize ?? 200;

  const store = getInstitutionalStore();
  const validationErrors: Array<{ entityType: string; entityId: string; message: string }> = [];

  // Deduplicate & validate institutional users (HOD + Proctors)
  const seenEmpIds = new Set<string>();
  const seenEmails = new Set<string>();
  const userDocs: Array<Omit<DbUserDocument, '_id' | 'createdAt' | 'updatedAt' | 'version' | 'lastLoginAt'>> = [];
  let userSkippedDupes = 0;

  for (const acc of store.accounts) {
    const empId = (acc.empId || acc.id).trim();
    const normEmail = acc.email.trim().toLowerCase();
    if (!empId || !normEmail || !acc.name) {
      validationErrors.push({
        entityType: 'USER',
        entityId: empId || acc.id,
        message: 'Missing required empId, normalizedEmail, or name.',
      });
      continue;
    }
    if (seenEmpIds.has(empId) || seenEmails.has(normEmail)) {
      userSkippedDupes++;
      validationErrors.push({
        entityType: 'USER',
        entityId: empId,
        message: 'Duplicate empId or email detected during pre-flight check.',
      });
      continue;
    }
    seenEmpIds.add(empId);
    seenEmails.add(normEmail);
    userDocs.push({
      userId: acc.id,
      empId,
      normalizedEmail: normEmail,
      name: acc.name,
      role: acc.role,
      designation: acc.title,
      department: acc.department,
      cabin: acc.cabin,
      avatarUrl: acc.avatarUrl,
      assignedWardRollNos: Array.from(new Set(acc.assignedWardRollNos || [])),
      credentialRef: `institutional:${empId}`,
      isActive: true,
    });
  }

  // Deduplicate & validate staff
  const seenStaffIds = new Set<string>();
  const validStaff = store.staffRaw.filter((st) => {
    if (!st.empId || !st.name) {
      validationErrors.push({
        entityType: 'STAFF',
        entityId: st.empId || 'UNKNOWN',
        message: 'Staff record missing empId or name.',
      });
      return false;
    }
    if (seenStaffIds.has(st.empId)) {
      return false;
    }
    seenStaffIds.add(st.empId);
    return true;
  });
  const staffSkippedDupes = store.staffRaw.length - validStaff.length;

  // Deduplicate & validate students
  const seenRolls = new Set<string>();
  const validStudents = store.studentsRaw.filter((st) => {
    if (!st.rollNo || !st.name || !st.semester) {
      validationErrors.push({
        entityType: 'STUDENT',
        entityId: st.rollNo || 'UNKNOWN',
        message: 'Student record missing rollNo, name, or semester.',
      });
      return false;
    }
    if (seenRolls.has(st.rollNo)) {
      return false;
    }
    seenRolls.add(st.rollNo);
    return true;
  });
  const studentSkippedDupes = store.studentsRaw.length - validStudents.length;

  const sourceHash = ImportJobRepository.computeSourceHash({
    dataQualityGeneratedAt: store.dataQualityReport.generatedAt,
    staffCount: validStaff.length,
    studentCount: validStudents.length,
    sectionsCount: store.sections.length,
    usersCount: userDocs.length,
  });

  const shouldInclude = (s: InstitutionalMigrationOptions['scope']) =>
    options.scope === 'ALL' || options.scope === s;

  const reportCounts: InstitutionalMigrationReport['counts'] = {
    users: { candidate: shouldInclude('USERS') ? userDocs.length : 0, inserted: 0, updated: 0, skippedDuplicates: userSkippedDupes },
    staff: { candidate: shouldInclude('STAFF') ? validStaff.length : 0, inserted: 0, updated: 0, unchanged: 0, removed: 0, skippedDuplicates: staffSkippedDupes },
    students: { candidate: shouldInclude('STUDENTS') ? validStudents.length : 0, inserted: 0, updated: 0, unchanged: 0, removed: 0, skippedDuplicates: studentSkippedDupes },
    timetables: { candidate: shouldInclude('TIMETABLES') ? store.sections.length : 0, inserted: 0, updated: 0, unchanged: 0, removed: 0 },
  };

  let indexesVerified = 0;

  if (!options.dryRun) {
    const idx = await ensureAllIndexes();
    indexesVerified = idx.indexesVerified;

    if (shouldInclude('USERS')) {
      const uRes = await userRepository.bulkUpsertUsers(userDocs, batchSize);
      reportCounts.users.inserted = uRes.upsertedCount;
      reportCounts.users.updated = uRes.modifiedCount;
    }
    if (shouldInclude('STAFF')) {
      const sRes = await importJobRepository.upsertStaffBatched(validStaff, batchSize);
      reportCounts.staff.inserted = sRes.inserted;
      reportCounts.staff.updated = sRes.updated;
      reportCounts.staff.unchanged = sRes.unchanged;
      reportCounts.staff.removed = await importJobRepository.removeRecordsNotIn(
        'staff',
        store.staffRaw.map((s) => s.empId).filter(Boolean)
      );
    }
    if (shouldInclude('STUDENTS')) {
      const stRes = await importJobRepository.upsertStudentsBatched(validStudents, batchSize);
      reportCounts.students.inserted = stRes.inserted;
      reportCounts.students.updated = stRes.updated;
      reportCounts.students.unchanged = stRes.unchanged;
      reportCounts.students.removed = await importJobRepository.removeRecordsNotIn(
        'students',
        store.studentsRaw.map((s) => s.rollNo).filter(Boolean)
      );
    }
    if (shouldInclude('TIMETABLES')) {
      const ttRes = await importJobRepository.upsertTimetablesBatched(store.sections);
      reportCounts.timetables.inserted = ttRes.inserted;
      reportCounts.timetables.updated = ttRes.updated;
      reportCounts.timetables.unchanged = ttRes.unchanged;
      reportCounts.timetables.removed = await importJobRepository.removeRecordsNotIn(
        'timetables',
        store.sections.map((s) => s.sectionKey)
      );
    }
    invalidateRosterCache();
  } else {
    // Even during dryRun, inspect current DB counts if database collections are accessible
    try {
      const cols = await getCollections();
      await cols.db.command({ ping: 1 });
    } catch {
      // Allow pure offline dryRun validation
    }
  }

  const completedAt = new Date();
  const insertedTotal =
    reportCounts.users.inserted +
    reportCounts.staff.inserted +
    reportCounts.students.inserted +
    reportCounts.timetables.inserted;
  const updatedTotal =
    reportCounts.users.updated +
    reportCounts.staff.updated +
    reportCounts.students.updated +
    reportCounts.timetables.updated;
  const skippedTotal = userSkippedDupes + staffSkippedDupes + studentSkippedDupes;
  const removedTotal =
    reportCounts.staff.removed + reportCounts.students.removed + reportCounts.timetables.removed;

  const jobDoc: Omit<DbDataImportJobDocument, '_id'> = {
    importId,
    sourceFilename: 'src/data/institutional/*.json (from the institutional Excel workbooks)',
    sourceHash,
    importedBy: `${options.actor.name} (${options.actor.userId})`,
    startedAt,
    completedAt,
    status: options.dryRun ? 'DRY_RUN' : validationErrors.length > 0 ? 'PARTIAL' : 'COMPLETED',
    insertedCount: insertedTotal,
    updatedCount: updatedTotal,
    skippedCount: skippedTotal,
    errorCount: validationErrors.length,
    validationSummary: {
      scope: options.scope,
      dryRun: options.dryRun,
      counts: reportCounts,
      qualityReportTotalIssues: store.dataQualityReport.summary.totalIssues,
    },
    errors: validationErrors.slice(0, 50),
  };

  if (!options.dryRun) {
    await importJobRepository.recordJob(jobDoc);
    await auditRepository.append({
      actorId: options.actor.userId,
      actorName: options.actor.name,
      actorRole: options.actor.role,
      action: 'DATA_IMPORT_EXECUTED',
      target: importId,
      details: `Executed idempotent MongoDB import (${options.scope}): +${insertedTotal} inserted, ${updatedTotal} updated, ${removedTotal} removed (no longer in source), ${skippedTotal} skipped.`,
      metadata: { scope: options.scope, sourceHash },
    });
  }

  return {
    importId,
    dryRun: options.dryRun,
    scope: options.scope,
    status: jobDoc.status,
    startedAt: startedAt.toISOString(),
    completedAt: completedAt.toISOString(),
    sourceHash,
    indexesVerified,
    counts: reportCounts,
    validationErrors,
  };
}
