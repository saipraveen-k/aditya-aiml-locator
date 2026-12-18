/**
 * Comprehensive Phase 10 MongoDB Repository, Migration, Service & Live API Integration Suite
 *
 * Expects MONGODB_URI to point to an isolated test database (e.g. local mongod test instance).
 * Safety guard: refuses to drop collections unless database name includes "test".
 */

import assert from 'node:assert/strict';
import {
  closeMongoConnection,
  DatabaseConfigError,
  DatabaseUnavailableError,
  getDb,
  getValidatedDatabaseEnv,
  pingDatabase,
} from '../src/lib/db/mongodb';
import { ensureAllIndexes, getCollections } from '../src/lib/db/collections';
import { ConflictError, userRepository } from '../src/lib/repositories/userRepository';
import { InvalidTransitionError } from '../src/lib/repositories/icpTicketRepository';
import { auditRepository } from '../src/lib/repositories/auditRepository';
import { attendanceRepository } from '../src/lib/repositories/attendanceRepository';
import { detentionRepository } from '../src/lib/repositories/detentionRepository';
import { ForbiddenError, icpService } from '../src/lib/services/icpService';
import { runInstitutionalMigration } from '../src/lib/services/institutionalSyncService';
import { operationalService } from '../src/lib/services/operationalService';
import { getInstitutionalStore } from '../src/lib/data-import/serverInstitutionalStore';

let passed = 0;
async function check(name: string, fn: () => Promise<void> | void) {
  await fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

export async function runMongoUnitAndServiceTests() {
  console.log('\n=== MongoDB Repository, Migration & Service Verification ===');
  const env = getValidatedDatabaseEnv();
  assert.ok(
    env.dbName.toLowerCase().includes('test'),
    `Safety guard: test suite only runs against a *test* database name (got "${env.dbName}")`
  );

  // Clean slate in test DB
  const db = await getDb();
  await db.dropDatabase();

  await check('1. Database Connection Handling, Ping & Indexes', async () => {
    const ping = await pingDatabase();
    assert.equal(ping.connected, true);
    assert.equal(ping.configured, true);
    assert.equal(ping.dbName, env.dbName);

    const idx = await ensureAllIndexes(true);
    assert.ok(idx.indexesVerified >= 14);
  });

  await check('2. Idempotent Migration & Zero Simulated Telemetry Leakage into DB Master', async () => {
    // Dry-run first
    const dryReport = await runInstitutionalMigration({
      dryRun: true,
      scope: 'ALL',
      actor: { userId: 'test_admin', name: 'Test Admin', role: 'SYSTEM' },
    });
    assert.equal(dryReport.status, 'DRY_RUN');
    assert.equal(dryReport.counts.students.inserted, 0);

    // Run 1: Real batched upsert
    const run1 = await runInstitutionalMigration({
      dryRun: false,
      scope: 'ALL',
      batchSize: 200,
      actor: { userId: 'test_admin', name: 'Test Admin', role: 'SYSTEM' },
    });
    assert.equal(run1.status, 'COMPLETED');
    assert.equal(run1.counts.users.inserted, 64); // 1 HOD + 63 Proctors
    assert.equal(run1.counts.staff.inserted, 137);
    assert.equal(run1.counts.students.inserted, 2006);
    assert.equal(run1.counts.timetables.inserted, 17);

    // Verify simulated attendance/telemetry were NEVER saved in students collection
    const cols = await getCollections();
    const rawStudentDoc = (await cols.students.findOne({})) as unknown as Record<string, unknown> | null;
    assert.ok(rawStudentDoc);
    assert.equal(rawStudentDoc.telemetry, undefined, 'Simulated telemetry stripped from DB master');
    assert.equal(rawStudentDoc.overallAttendance, undefined, 'Simulated attendance stripped from DB master');
    assert.equal(rawStudentDoc.discrepancy, undefined, 'Simulated discrepancy stripped from DB master');

    // A record that is no longer in the source (e.g. a merged duplicate) is removed on the next sync
    await cols.staff.insertOne({ empId: 'EXT-STALE-DUPLICATE', name: 'Stale Duplicate' } as never);

    // Run 2: Idempotent repeat must insert 0 duplicates
    const run2 = await runInstitutionalMigration({
      dryRun: false,
      scope: 'ALL',
      batchSize: 200,
      actor: { userId: 'test_admin', name: 'Test Admin', role: 'SYSTEM' },
    });
    assert.equal(run2.counts.users.inserted, 0);
    assert.equal(run2.counts.staff.inserted, 0);
    assert.equal(run2.counts.students.inserted, 0);
    assert.equal(run2.counts.timetables.inserted, 0);
    assert.equal(run2.counts.staff.removed, 1, 'Stale staff record removed');
    assert.equal(run2.counts.students.removed, 0);
    assert.equal(await cols.staff.countDocuments({ empId: 'EXT-STALE-DUPLICATE' }), 0);
    assert.equal(await cols.students.countDocuments({}), 2006);
    assert.equal(await cols.staff.countDocuments({}), 137);
    assert.equal(await cols.users.countDocuments({}), 64);
    assert.equal(await cols.dataImportJobs.countDocuments({}), 2);
  });

  await check('3. Duplicate Prevention & User Repository CRUD + Concurrency', async () => {
    const created = await userRepository.createUser({
      empId: '9999',
      email: 'Test.User@Aditya.ac.in',
      name: 'Test Faculty',
      role: 'PROCTOR',
      designation: 'Assistant Professor',
      department: 'Department of AIML',
      assignedWardRollNos: ['24B11AI001'],
    });
    assert.equal(created.normalizedEmail, 'test.user@aditya.ac.in');

    // Duplicate empId must fail with E11000
    await assert.rejects(
      () =>
        userRepository.createUser({
          empId: '9999',
          email: 'other@aditya.ac.in',
          name: 'Dup EmpId',
          role: 'PROCTOR',
          designation: 'Prof',
          department: 'AIML',
        }),
      (err: unknown) => (err as { code?: number })?.code === 11000
    );

    const updated = await userRepository.updateUser('9999', {
      expectedVersion: 1,
      assignedWardRollNos: ['24B11AI001', '24B11AI002'],
    });
    assert.equal(updated?.version, 2);

    await assert.rejects(
      () =>
        userRepository.updateUser('9999', {
          expectedVersion: 1,
          isActive: false,
        }),
      ConflictError
    );
  });

  const store = getInstitutionalStore();
  const hod = store.accounts.find((a) => a.role === 'ADMIN')!;
  const proctor = store.accounts.find((a) => a.role === 'PROCTOR' && (a.assignedWardRollNos?.length || 0) > 0)!;
  const wardRoll = proctor.assignedWardRollNos![0];
  const nonWardStudent = store.studentsRaw.find((s) => !proctor.assignedWardRollNos!.includes(s.rollNo))!;

  await check('4. ICP Ticket Lifecycle (OPEN -> SOLVED -> VERIFIED -> REOPEN), Concurrency & Audit Trail', async () => {
    const { ticket: created } = await icpService.createTicket(hod, {
      studentRollNo: wardRoll,
      categories: ['RECORD_PENDING'],
      description: 'Lab observation record overdue in ML lab.',
      priority: 'URGENT',
    });
    assert.equal(created.status, 'OPEN');
    assert.equal(created.version, 1);
    assert.equal(created.history.length, 1);

    // Resolve by assigned proctor
    const { ticket: solved } = await icpService.transitionTicket(proctor, created.ticketId, {
      action: 'RESOLVE',
      expectedVersion: 1,
      resolutionRemarks: 'Counselled student; record book verified.',
    });
    assert.equal(solved.status, 'SOLVED');
    assert.equal(solved.version, 2);
    assert.equal(solved.history.length, 2);

    // Concurrent stale version fails cleanly with ConflictError
    await assert.rejects(
      () =>
        icpService.transitionTicket(hod, created.ticketId, {
          action: 'VERIFY',
          expectedVersion: 1,
          verificationRemarks: 'Stale write attempt',
        }),
      ConflictError
    );

    // Reopen before verifying
    const { ticket: reopened } = await icpService.transitionTicket(hod, created.ticketId, {
      action: 'REOPEN',
      expectedVersion: 2,
      reopenReason: 'Index page signature missing.',
    });
    assert.equal(reopened.status, 'OPEN');
    assert.equal(reopened.version, 3);
    assert.equal(reopened.history.length, 3);

    // Invalid direct transition OPEN -> VERIFIED must fail
    await assert.rejects(
      () =>
        icpService.transitionTicket(hod, created.ticketId, {
          action: 'VERIFY',
          expectedVersion: 3,
        }),
      InvalidTransitionError
    );

    // Non-ward proctor denied from resolving
    const otherProctor = store.accounts.find(
      (a) => a.role === 'PROCTOR' && a.id !== proctor.id && !a.assignedWardRollNos?.includes(wardRoll)
    )!;
    await assert.rejects(
      () =>
        icpService.transitionTicket(otherProctor, created.ticketId, {
          action: 'RESOLVE',
          expectedVersion: 3,
          resolutionRemarks: 'Unauthorized proctor attempt',
        }),
      ForbiddenError
    );

    // Re-solve then verify
    const { ticket: solved2 } = await icpService.transitionTicket(proctor, created.ticketId, {
      action: 'RESOLVE',
      expectedVersion: 3,
      resolutionRemarks: 'Completed full signature.',
    });
    const { ticket: verified } = await icpService.transitionTicket(hod, created.ticketId, {
      action: 'VERIFY',
      expectedVersion: solved2.version,
      verificationRemarks: 'Closed satisfactorily.',
    });
    assert.equal(verified.status, 'VERIFIED');
    assert.equal(verified.history.length, 5);

    // Audit trail contains every transition
    const auditPage = await auditRepository.listPaginated({
      page: 1,
      limit: 20,
      target: created.ticketId,
    });
    assert.ok(auditPage.total >= 5, 'All lifecycle audit entries persisted');
  });

  await check('5. Verified Attendance Records & Detention Notice Persistence + Ward Isolation', async () => {
    const attRes = await operationalService.recordVerifiedAttendanceBatch(proctor, [
      {
        studentRollNo: wardRoll,
        subjectCode: 'DL-VI',
        date: '2026-12-16',
        period: 'S1',
        status: 'PRESENT',
        source: 'FACULTY_MANUAL',
        academicYear: '2026-27',
        semester: 'VI',
      },
    ]);
    assert.equal(attRes.insertedCount, 1);

    // Proctor denied recording attendance for non-ward student
    await assert.rejects(
      () =>
        operationalService.recordVerifiedAttendanceBatch(proctor, [
          {
            studentRollNo: nonWardStudent.rollNo,
            subjectCode: 'DL-VI',
            date: '2026-12-16',
            period: 'S1',
            status: 'ABSENT',
            source: 'FACULTY_MANUAL',
            academicYear: '2026-27',
            semester: 'VI',
          },
        ]),
      ForbiddenError
    );

    const summary = await attendanceRepository.summarizeVerified([wardRoll]);
    assert.equal(summary.hasVerifiedData, true);
    assert.equal(summary.presentCount, 1);

    const notice = await operationalService.issueDetentionNotice(hod, {
      studentRollNo: wardRoll,
      attendancePercentage: 54.2,
      remarks: 'Critical shortage notice',
    });
    assert.equal(notice.status, 'ISSUED');
    assert.equal(notice.shortage, 20.8);

    // Proctor cannot revoke notice
    await assert.rejects(
      () =>
        operationalService.updateDetentionNotice(proctor, notice.noticeId, {
          expectedVersion: 1,
          status: 'REVOKED',
        }),
      ForbiddenError
    );

    const ack = await operationalService.updateDetentionNotice(proctor, notice.noticeId, {
      expectedVersion: 1,
      status: 'ACKNOWLEDGED',
      remarks: 'Parent notified',
    });
    assert.equal(ack.status, 'ACKNOWLEDGED');
    assert.equal(ack.version, 2);

    // Pagination check
    const page1 = await detentionRepository.listPaginated({ page: 1, limit: 1 });
    assert.equal(page1.items.length, 1);
  });

  await check('6. Env Validation & Database Outage Error Handling', async () => {
    const savedUri = process.env.MONGODB_URI;
    try {
      process.env.MONGODB_URI = '';
      assert.throws(() => getValidatedDatabaseEnv(), DatabaseConfigError);

      await closeMongoConnection();
      process.env.MONGODB_URI = 'mongodb://127.0.0.1:29999/?serverSelectionTimeoutMS=500';
      const downPing = await pingDatabase();
      assert.equal(downPing.connected, false);
      await assert.rejects(() => getDb(), DatabaseUnavailableError);
    } finally {
      process.env.MONGODB_URI = savedUri;
      await closeMongoConnection();
    }
  });

  console.log(`\nALL ${passed} MONGODB REPOSITORY & SERVICE CHECKS PASSED!`);
}

export async function runLiveMongoApiTests(baseUrl: string) {
  console.log(`\n=== Live MongoDB-Backed Next.js API Tests (${baseUrl}) ===`);
  let apiPassed = 0;
  async function apiCheck(name: string, fn: () => Promise<void>) {
    await fn();
    apiPassed++;
    console.log(`  [PASS] ${name}`);
  }

  const getCookie = (res: Response) => (res.headers.get('set-cookie') || '').split(';')[0];

  // Authenticate HOD & Proctor
  const hodLogin = await fetch(`${baseUrl}/api/auth/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountId: 'usr_admin', role: 'ADMIN' }),
  });
  assert.equal(hodLogin.status, 200);
  const hodCookie = getCookie(hodLogin);

  const sessRes = await fetch(`${baseUrl}/api/auth/session`);
  const sessJson = await sessRes.json();
  const proctorAcct = sessJson.loginCatalog.find((a: { role: string; wardCount: number }) => a.role === 'PROCTOR' && a.wardCount > 0);
  assert.ok(proctorAcct);

  const procLogin = await fetch(`${baseUrl}/api/auth/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ accountId: proctorAcct.id, role: 'PROCTOR' }),
  });
  assert.equal(procLogin.status, 200);
  const procCookie = getCookie(procLogin);

  await apiCheck('API-1. Health Endpoint Restricted to ADMIN (403 Proctor, 200 Admin)', async () => {
    const pRes = await fetch(`${baseUrl}/api/admin/health`, { headers: { Cookie: procCookie } });
    assert.equal(pRes.status, 403);
    const aRes = await fetch(`${baseUrl}/api/admin/health`, { headers: { Cookie: hodCookie } });
    assert.equal(aRes.status, 200);
    const health = await aRes.json();
    assert.equal(health.connected, true);
    assert.equal(health.mode, 'MONGODB_CONNECTED');
    assert.ok(health.collections.students === 2006);
  });

  await apiCheck('API-2. Validation & RBAC on /api/admin/users & /api/admin/imports', async () => {
    const badUser = await fetch(`${baseUrl}/api/admin/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({ empId: '', email: 'not-an-email' }),
    });
    assert.equal(badUser.status, 400);

    const procRoleMod = await fetch(`${baseUrl}/api/admin/users/1330`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: procCookie },
      body: JSON.stringify({ role: 'ADMIN' }),
    });
    assert.equal(procRoleMod.status, 403);

    const dryImp = await fetch(`${baseUrl}/api/admin/imports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({ dryRun: true, scope: 'USERS' }),
    });
    assert.equal(dryImp.status, 200);

    const procImp = await fetch(`${baseUrl}/api/admin/imports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: procCookie },
      body: JSON.stringify({ dryRun: true, scope: 'ALL' }),
    });
    assert.equal(procImp.status, 403);
  });

  await apiCheck('API-3. ICP Tickets HTTP Lifecycle, Pagination & 409 Conflict Guard', async () => {
    const badTicket = await fetch(`${baseUrl}/api/icp/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({ studentRollNo: '24B11AI001', categories: [], description: 'x' }),
    });
    assert.equal(badTicket.status, 400);

    const createRes = await fetch(`${baseUrl}/api/icp/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({
        studentRollNo: '24B11AI001',
        categories: ['IRREGULAR_ATTENDANCE'],
        description: 'Missed 3 consecutive ML labs.',
        priority: 'URGENT',
      }),
    });
    assert.equal(createRes.status, 201);
    const { ticket } = await createRes.json();

    const listRes = await fetch(`${baseUrl}/api/icp/tickets?page=1&limit=5&status=OPEN`, {
      headers: { Cookie: hodCookie },
    });
    assert.equal(listRes.status, 200);
    const listData = await listRes.json();
    assert.ok(listData.items.some((t: { ticketId: string }) => t.ticketId === ticket.ticketId));

    // Stale version conflict returns 409
    const staleRes = await fetch(`${baseUrl}/api/icp/tickets/${ticket.ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({ action: 'RESOLVE', expectedVersion: 99, resolutionRemarks: 'Should conflict' }),
    });
    assert.equal(staleRes.status, 409);

    // Valid Resolve + Verify
    const rRes = await fetch(`${baseUrl}/api/icp/tickets/${ticket.ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({ action: 'RESOLVE', expectedVersion: 1, resolutionRemarks: 'Parent informed' }),
    });
    assert.equal(rRes.status, 200);

    const vRes = await fetch(`${baseUrl}/api/icp/tickets/${ticket.ticketId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({ action: 'VERIFY', expectedVersion: 2 }),
    });
    assert.equal(vRes.status, 200);
  });

  await apiCheck('API-4. Attendance, Detention & Paginated Audit Endpoints', async () => {
    const attBad = await fetch(`${baseUrl}/api/attendance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({ records: [{ studentRollNo: '24B11AI001', date: 'bad-date' }] }),
    });
    assert.equal(attBad.status, 400);

    const attOk = await fetch(`${baseUrl}/api/attendance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({
        records: [
          {
            studentRollNo: '24B11AI001',
            subjectCode: 'DL-VI',
            date: '2026-12-16',
            period: 'S2',
            status: 'PRESENT',
            semester: 'VI',
          },
        ],
      }),
    });
    assert.equal(attOk.status, 201);

    const detOk = await fetch(`${baseUrl}/api/detention-notices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({ studentRollNo: '24B11AI001', attendancePercentage: 55 }),
    });
    assert.equal(detOk.status, 201);

    const audRes = await fetch(`${baseUrl}/api/audit?page=1&limit=10`, {
      headers: { Cookie: hodCookie },
    });
    assert.equal(audRes.status, 200);
    const audJson = await audRes.json();
    assert.equal(audJson.source, 'MONGODB');
    assert.ok(audJson.total >= 5);
  });

  console.log(`\nALL ${apiPassed} LIVE MONGODB API TESTS PASSED!`);
}

if (require.main === module) {
  const mode = process.argv[2] || 'unit';
  if (mode === 'api') {
    const url = process.env.TEST_BASE_URL || 'http://127.0.0.1:3010';
    runLiveMongoApiTests(url).catch((e) => {
      console.error(e);
      process.exit(1);
    });
  } else {
    runMongoUnitAndServiceTests()
      .then(() => closeMongoConnection())
      .catch(async (e) => {
        console.error(e);
        await closeMongoConnection();
        process.exit(1);
      });
  }
}
