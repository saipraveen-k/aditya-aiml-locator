/**
 * Phase 10 Live Next.js Server, API & Security Integration Verification
 * Run against a running Next.js server (default http://127.0.0.1:3009)
 */
import assert from 'node:assert/strict';

const BASE = process.env.TEST_BASE_URL || 'http://127.0.0.1:3009';

let passed = 0;
async function check(name, fn) {
  await fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

function extractCookie(setCookieHeader) {
  if (!setCookieHeader) return '';
  return setCookieHeader.split(';')[0];
}

async function main() {
  console.log(`\n=== Live API & Security Integration Verification (${BASE}) ===`);

  await check('1. Public SSR HTML has zero unauthenticated raw PII/rosters', async () => {
    const res = await fetch(`${BASE}/`);
    assert.equal(res.status, 200);
    const html = await res.text();
    assert.ok(html.includes('Aditya') || html.includes('AIML'), 'Main page renders');
    assert.ok(!html.includes('98490') && !html.includes('24B11AI001'), 'No raw bulk student/staff records leaked in public SSR HTML');
  });

  let catalog = [];
  await check('2. Unauthenticated GET /api/auth/session returns catalog without auth & accurate boot stats', async () => {
    const res = await fetch(`${BASE}/api/auth/session`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.authenticated, false);
    assert.equal(data.user, null);
    assert.equal(data.stats.totalStudents, 2006);
    assert.equal(data.stats.ivStudents, 1467);
    assert.equal(data.stats.viStudents, 539);
    assert.equal(data.stats.totalStaff, 137);
    assert.equal(data.stats.totalProctors, 63);
    catalog = data.loginCatalog;
    assert.ok(catalog.length >= 64);
  });

  await check('3. Unauthenticated access to bootstrap, contact & audit endpoints returns 401', async () => {
    const b = await fetch(`${BASE}/api/institutional/bootstrap`);
    assert.equal(b.status, 401);
    const c = await fetch(`${BASE}/api/institutional/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entityType: 'STAFF', entityId: '1330', channel: 'VIEW' }),
    });
    assert.equal(c.status, 401);
    const a = await fetch(`${BASE}/api/audit`);
    assert.equal(a.status, 401);
  });

  let hodCookie = '';
  let sampleWardStudentRoll = '';
  let nonWardStudentRoll = '';

  await check('4. HOD Login sets HttpOnly cookie & grants scoped full institutional bootstrap (with masked bulk contacts)', async () => {
    const hodRes = await fetch(`${BASE}/api/auth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: 'usr_admin', role: 'ADMIN' }),
    });
    assert.equal(hodRes.status, 200);
    const setCookie = hodRes.headers.get('set-cookie');
    assert.ok(setCookie && setCookie.includes('aditya_aiml_session='));
    assert.ok(setCookie.toLowerCase().includes('httponly'));
    hodCookie = extractCookie(setCookie);

    const bootRes = await fetch(`${BASE}/api/institutional/bootstrap`, {
      headers: { Cookie: hodCookie },
    });
    assert.equal(bootRes.status, 200);
    const boot = await bootRes.json();
    assert.equal(boot.user.role, 'ADMIN');
    assert.equal(boot.staff.length, 137);
    assert.equal(boot.students.length, 2006);
    assert.equal(boot.proctors.length, 63);
    assert.ok(boot.sections.length >= 16);
    assert.ok(boot.staff.every((s) => !s.mobile || s.mobile.includes('•')), 'HOD bulk payload still masks phone numbers until explicit reveal');
  });

  await check('5. HOD Authorized Contact Reveal unmasks single staff contact & writes Audit Trail', async () => {
    const cRes = await fetch(`${BASE}/api/institutional/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: hodCookie },
      body: JSON.stringify({ entityType: 'STAFF', entityId: '1330', channel: 'VIEW' }),
    });
    assert.equal(cRes.status, 200);
    const contact = await cRes.json();
    assert.ok(contact.mobile && !contact.mobile.includes('•'), 'Authorized lookup returns real mobile');

    const audRes = await fetch(`${BASE}/api/audit`, {
      headers: { Cookie: hodCookie },
    });
    assert.equal(audRes.status, 200);
    const audData = await audRes.json();
    assert.ok(audData.auditLogs.some((l) => l.action === 'AUTHORIZED_STAFF_CONTACT_VIEW'));
  });

  await check('6. Faculty Proctor Login enforces Ward Isolation (own ward 200 vs non-ward 403)', async () => {
    const proctorAcct = catalog.find((c) => c.role === 'PROCTOR' && c.wardCount > 0);
    assert.ok(proctorAcct, 'Proctor with wards exists in catalog');

    const loginRes = await fetch(`${BASE}/api/auth/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accountId: proctorAcct.id, role: 'PROCTOR' }),
    });
    assert.equal(loginRes.status, 200);
    const procCookie = extractCookie(loginRes.headers.get('set-cookie'));

    const bootRes = await fetch(`${BASE}/api/institutional/bootstrap`, {
      headers: { Cookie: procCookie },
    });
    assert.equal(bootRes.status, 200);
    const boot = await bootRes.json();
    assert.equal(boot.user.role, 'PROCTOR');
    const wardSet = new Set(boot.user.assignedWardRollNos || []);
    assert.ok(wardSet.size > 0);

    sampleWardStudentRoll = Array.from(wardSet)[0];
    nonWardStudentRoll = boot.students.find((s) => !wardSet.has(s.rollNo))?.rollNo;
    assert.ok(nonWardStudentRoll);

    // Proctor can reveal own ward contact
    const okRes = await fetch(`${BASE}/api/institutional/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: procCookie },
      body: JSON.stringify({ entityType: 'STUDENT', entityId: sampleWardStudentRoll, channel: 'VIEW' }),
    });
    assert.equal(okRes.status, 200);

    // Proctor CANNOT reveal non-ward student contact
    const denyRes = await fetch(`${BASE}/api/institutional/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: procCookie },
      body: JSON.stringify({ entityType: 'STUDENT', entityId: nonWardStudentRoll, channel: 'VIEW' }),
    });
    assert.equal(denyRes.status, 403);
  });

  await check('7. Logout clears session cookie cleanly', async () => {
    const delRes = await fetch(`${BASE}/api/auth/session`, {
      method: 'DELETE',
      headers: { Cookie: hodCookie },
    });
    assert.equal(delRes.status, 200);
    const setCookie = delRes.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('Max-Age=0') || setCookie.includes('aditya_aiml_session=;'));
  });

  console.log(`\nALL ${passed} LIVE SERVER & SECURITY INTEGRATION CHECKS PASSED!`);
}

main().catch((err) => {
  console.error('INTEGRATION TEST FAILED:', err);
  process.exit(1);
});
