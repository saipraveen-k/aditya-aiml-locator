/**
 * Live API regression checks for account scoping, ward isolation and concurrent writes.
 * Needs a running server backed by a migrated, disposable test database (see run-integration-tests.ts).
 */

import assert from 'node:assert/strict';
import { MongoClient } from 'mongodb';

type Json = Record<string, any>;

const json = (cookie: string, method: string, body?: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json', Cookie: cookie },
  body: body === undefined ? undefined : JSON.stringify(body),
});

export async function runAccessControlTests(base: string, db?: { uri: string; dbName: string }) {
  console.log(`\n=== Access Control & Concurrency Regression Checks (${base}) ===`);
  let passed = 0;
  async function check(name: string, fn: () => Promise<void>) {
    await fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  }

  const login = async (body: unknown) => {
    const res = await fetch(`${base}/api/auth/session`, json('', 'POST', body));
    return { status: res.status, cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
  };
  const call = async (path: string, init: RequestInit) => {
    const res = await fetch(`${base}${path}`, init);
    return { status: res.status, body: (await res.json()) as Json };
  };

  const hod = (await login({ accountId: 'usr_admin' })).cookie;
  const catalog = (await call('/api/auth/session', {})).body.loginCatalog as Json[];
  const [procA, procB] = catalog.filter((a) => a.role === 'PROCTOR' && a.wardCount > 1);
  const cookieA = (await login({ accountId: procA.id })).cookie;
  const cookieB = (await login({ accountId: procB.id })).cookie;
  const bootA = (await call('/api/institutional/bootstrap', json(cookieA, 'GET'))).body;
  const bootB = (await call('/api/institutional/bootstrap', json(cookieB, 'GET'))).body;
  const wardsA: string[] = bootA.user.assignedWardRollNos;
  const wardB: string = bootB.user.assignedWardRollNos.find((r: string) => !wardsA.includes(r));

  await check('1. Unknown account ID or email never falls back to a default account', async () => {
    assert.equal((await login({ accountId: 'usr_nobody', role: 'ADMIN' })).status, 404);
    assert.equal((await login({ email: 'nobody@example.test', role: 'ADMIN' })).status, 404);
  });

  await check('2. Malformed JSON returns 400 and impossible or future dates are rejected', async () => {
    const bad = await fetch(`${base}/api/icp/tickets`, { ...json(hod, 'POST'), body: '{oops' });
    assert.equal(bad.status, 400);
    for (const date of ['2026-02-31', '2999-01-01']) {
      const record = { studentRollNo: wardB, subjectCode: 'X', date, period: 'S1', status: 'PRESENT', semester: 'IV' };
      assert.equal((await call('/api/attendance', json(hod, 'POST', { records: [record] }))).status, 400, date);
    }
  });

  const newTicket = (studentRollNo: string) => ({
    studentRollNo,
    categories: ['RECORD_PENDING'],
    description: 'Laboratory record has not been submitted.',
    priority: 'MEDIUM',
    assignedProctorName: 'Spoofed Name',
  });

  let wardTicketIds: string[] = [];
  await check('3. Simultaneous tickets get unique IDs and server-derived proctor details', async () => {
    const results = await Promise.all(
      Array.from({ length: 8 }, () => call('/api/icp/tickets', json(hod, 'POST', newTicket(wardsA[0]))))
    );
    assert.deepEqual(results.map((r) => r.status), Array(8).fill(201));
    wardTicketIds = results.map((r) => r.body.ticket.ticketId);
    assert.equal(new Set(wardTicketIds).size, 8);
    assert.ok(results.every((r) => r.body.ticket.assignedProctorName !== 'Spoofed Name'));
  });

  await check('4. Proctor sees ward tickets but not those of unrelated students', async () => {
    const other = await call('/api/icp/tickets', json(hod, 'POST', newTicket(wardB)));
    assert.equal(other.status, 201);
    const list = (await call('/api/icp/tickets?limit=100', json(cookieA, 'GET'))).body.items as Json[];
    assert.ok(wardTicketIds.every((id) => list.some((t) => t.ticketId === id)));
    assert.ok(!list.some((t) => t.ticketId === other.body.ticket.ticketId));
  });

  await check('5. Detention notices: ward isolation, 75% ceiling and terminal REVOKED state', async () => {
    const tooHigh = await call('/api/detention-notices', json(hod, 'POST', { studentRollNo: wardB, attendancePercentage: 80 }));
    assert.equal(tooHigh.status, 400);
    const issued = await call('/api/detention-notices', json(hod, 'POST', { studentRollNo: wardB, attendancePercentage: 50 }));
    assert.equal(issued.status, 201);
    const { noticeId, version } = issued.body.notice;

    const peek = await call(`/api/detention-notices?studentRollNo=${wardB}`, json(cookieA, 'GET'));
    assert.equal(peek.body.items.length, 0, 'another proctor cannot list it by roll number');
    const own = await call(`/api/detention-notices?studentRollNo=${wardB}`, json(cookieB, 'GET'));
    assert.ok(own.body.items.length >= 1);

    const path = `/api/detention-notices/${noticeId}`;
    const foreignAck = await call(path, json(cookieA, 'PATCH', { status: 'ACKNOWLEDGED', expectedVersion: version }));
    assert.equal(foreignAck.status, 403);
    const revoke = await call(path, json(hod, 'PATCH', { status: 'REVOKED', expectedVersion: version }));
    assert.equal(revoke.status, 200);
    const revive = await call(path, json(hod, 'PATCH', { status: 'ACKNOWLEDGED', expectedVersion: version + 1 }));
    assert.ok(revive.status >= 400 && revive.status < 500, `got ${revive.status}`);
  });

  await check('6. Suspension ends access immediately, and an admin cannot suspend themselves', async () => {
    const path = `/api/admin/users/${procB.empId}`;
    assert.equal((await call(path, json(hod, 'PATCH', { isActive: false }))).status, 200);
    const blocked = await call('/api/institutional/bootstrap', json(cookieB, 'GET'));
    assert.ok([401, 403].includes(blocked.status), `got ${blocked.status}`);
    assert.equal((await login({ accountId: procB.id })).status, 403);
    assert.equal((await call(path, json(hod, 'PATCH', { isActive: true }))).status, 200);

    const admin = (await call('/api/auth/session', json(hod, 'GET'))).body.user;
    const self = await call(`/api/admin/users/${admin.empId}`, json(hod, 'PATCH', { isActive: false }));
    assert.equal(self.status, 400);
  });

  await check('7. Bootstrap serves the MongoDB audit trail with stable IDs', async () => {
    const logs = (await call('/api/institutional/bootstrap', json(hod, 'GET'))).body.auditLogs as Json[];
    assert.ok(logs.some((l) => l.action === 'ICP_TICKET_CREATED'));
    assert.equal(new Set(logs.map((l) => l.id)).size, logs.length);
  });

  if (db) {
    await check('8. The portal roster is read from MongoDB, so database edits reach every user', async () => {
      const client = new MongoClient(db.uri);
      await client.connect();
      const students = client.db(db.dbName).collection('students');
      const target = await students.findOne({ semester: 'VI' }, { sort: { rollNo: 1 } });
      assert.ok(target, 'migrated students exist');
      const marker = `${target!.name} (DB EDIT CHECK)`;
      try {
        await students.updateOne({ rollNo: target!.rollNo }, { $set: { name: marker } });
        await new Promise((r) => setTimeout(r, 31_000)); // roster cache lives 30 s
        const boot = (await call('/api/institutional/bootstrap', json(hod, 'GET'))).body;
        assert.equal(boot.rosterSource, 'mongodb');
        assert.equal(boot.students.find((s: Json) => s.rollNo === target!.rollNo)?.name, marker);
        assert.equal(boot.students.length, await students.countDocuments({}));
      } finally {
        await students.updateOne({ rollNo: target!.rollNo }, { $set: { name: target!.name } });
        await client.close();
      }
    });
  }

  console.log(`\nALL ${passed} ACCESS CONTROL CHECKS PASSED!`);
}
