/**
 * Comprehensive Phase 10 Verification Suite
 * Aditya AIML Institutional Intelligence Platform
 */

import assert from 'node:assert/strict';
import {
  getInstitutionalStore,
  getSanitizedBootstrapForRole,
  appendAuditLog,
} from '../src/lib/data-import/serverInstitutionalStore';
import {
  calculateStaffAvailability,
  computeFreeHourIntelligence,
} from '../src/lib/availability/staffAvailability';
import {
  detectSemesterStudentPeriod,
  getKolkataNowSnapshot,
  INSTITUTIONAL_PERIODS,
} from '../src/lib/timetable/engine';
import {
  findStudentInRoster,
  searchStaffMembers,
  searchStudents,
} from '../src/lib/search/institutionalSearch';
import {
  signSessionToken,
  verifySessionToken,
  maskPhoneNumber,
} from '../src/lib/security/session';
import { Staff, WeekdayKey } from '../src/types/institutional';
import {
  INITIAL_ICP_TICKETS,
  loadIcpTickets,
  generateNextTicketNumber,
} from '../src/data/icpTickets';

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

export function runUnitAndDataTests() {
  console.log('\n=== Phase 10 Unit, Data Consistency & Logic Verification ===');
  const store = getInstitutionalStore();
  const {
    staffRaw: staffList,
    studentsRaw: students,
    proctors,
    sections,
    dataQualityReport,
    accounts,
  } = store;

  check('1. Data Consistency: Staff, Students (IV + VI), Proctors & Quality Report', () => {
    assert.equal(staffList.length, 137, 'Expected 137 canonical staff records (2026-27 timetable import, duplicates merged)');
    assert.equal(students.length, 2006, 'Expected 2006 student records (IV + VI)');
    const ivCount = students.filter((s) => s.semester === 'IV').length;
    const viCount = students.filter((s) => s.semester === 'VI').length;
    assert.equal(ivCount, 1467, 'Expected 1467 IV semester students');
    assert.equal(viCount, 539, 'Expected 539 VI semester students');
    assert.equal(proctors.length, 63, 'Expected 63 canonical proctors');
    assert.ok(dataQualityReport.summary.totalIssues >= 390, 'Data quality issues populated');

    const empIds = new Set(staffList.map((s) => s.empId));
    assert.equal(empIds.size, staffList.length, 'Staff empIds must be unique');
    const rolls = new Set(students.map((s) => s.rollNo));
    assert.equal(rolls.size, students.length, 'Student roll numbers must be unique');
  });

  check('2. Proctor Separation: Cloud Program Proctor does not overwrite Academic Proctor', () => {
    const conflictStudent = students.find((s) => s.rollNo === '26B21AI163');
    assert.ok(conflictStudent, 'Conflict student 26B21AI163 exists');
    assert.ok(
      conflictStudent.proctorConflicts.length > 0,
      '26B21AI163 proctor conflict must be flagged rather than silently dropped'
    );
    const cloudOnlyStudents = students.filter(
      (s) => s.cloudProgramProctor !== null && s.academicProctor === null
    );
    assert.equal(
      cloudOnlyStudents.length,
      120,
      '120 cloud-program students without academic proctor remain unmapped cleanly'
    );
    const bothStudents = students.filter(
      (s) => s.cloudProgramProctor !== null && s.academicProctor !== null
    );
    assert.ok(bothStudents.length > 0, 'Students with both academic and cloud proctor preserve both');
    assert.notEqual(
      bothStudents[0].academicProctor?.source,
      bothStudents[0].cloudProgramProctor?.source
    );
  });

  check('3. HOD & Proctor Authentication Catalog + Signed Session Verification', () => {
    assert.ok(accounts.some((a) => a.role === 'ADMIN'), 'HOD account in login catalog');
    assert.ok(
      accounts.filter((a) => a.role === 'PROCTOR').length >= 60,
      '60+ proctor accounts dynamically loaded'
    );
    const hod = accounts.find((a) => a.role === 'ADMIN');
    assert.ok(hod && hod.role === 'ADMIN', 'HOD account exists');
    const token = signSessionToken({
      userId: hod.id,
      empId: hod.empId,
      name: hod.name,
      email: hod.email,
      role: hod.role,
    });
    const verified = verifySessionToken(token);
    assert.ok(verified && verified.role === 'ADMIN' && verified.email === hod.email);
    assert.equal(verifySessionToken(`${token}tampered`), null, 'Tampered HMAC rejected');
  });

  check('4. Privacy & RBAC Scoping: Bulk contact masking and Proctor ward isolation', () => {
    const hod = accounts.find((a) => a.role === 'ADMIN')!;
    const hodBoot = getSanitizedBootstrapForRole(hod);
    assert.ok(
      hodBoot.staff.every((s) => !s.mobile || s.mobile.includes('•')),
      'Bulk staff mobile masked until explicitly requested'
    );
    assert.ok(
      hodBoot.students.every((s) => !s.phone || s.phone.includes('•')),
      'Bulk student phone masked until explicitly requested'
    );

    const proctorAcc = accounts.find(
      (u) => u.role === 'PROCTOR' && (u.assignedWardRollNos?.length || 0) > 0
    )!;
    assert.ok(proctorAcc, 'Proctor account with wards exists');
    const proctorBoot = getSanitizedBootstrapForRole(proctorAcc);
    const wardRoll = proctorAcc.assignedWardRollNos![0];
    const nonWard = students.find((s) => !proctorAcc.assignedWardRollNos!.includes(s.rollNo))!;

    const wardRec = proctorBoot.students.find((s) => s.rollNo === wardRoll)!;
    const nonWardRec = proctorBoot.students.find((s) => s.rollNo === nonWard.rollNo)!;
    assert.ok(!wardRec.phone || wardRec.phone.includes('•'), 'Ward phone masked in bulk');
    assert.equal(nonWardRec.phone, '', 'Non-ward phone redacted in bulk bootstrap');

    const logItem = appendAuditLog({
      actorName: hod.name,
      actorRole: 'ADMIN',
      action: 'TEST_AUDIT_EVENT',
      target: wardRoll,
      details: 'Verification check',
    });
    assert.ok(logItem.id.startsWith('AUD-'));
  });

  check('5. Student Search & Semester IV / VI Timetable Resolution', () => {
    const ivStudent = students.find((s) => s.semester === 'IV')!;
    const viStudent = students.find((s) => s.semester === 'VI')!;
    assert.equal(findStudentInRoster(students, ivStudent.rollNo)?.rollNo, ivStudent.rollNo);
    assert.equal(findStudentInRoster(students, viStudent.rollNo)?.rollNo, viStudent.rollNo);
    assert.ok(findStudentInRoster(students, `where is ${viStudent.name.split(' ')[0]}`));
    assert.equal(searchStudents(students, '', { semester: 'IV', limit: 5000 }).length, 1467);
    assert.equal(searchStudents(students, '', { semester: 'VI', limit: 5000 }).length, 539);

    const ivRes = detectSemesterStudentPeriod(
      sections,
      'IV',
      ivStudent.ttCode,
      ivStudent.classCode,
      ivStudent.assignedRoom,
      { simulatedDay: 'Mon', simulatedSlotId: 'S1' }
    );
    const viRes = detectSemesterStudentPeriod(
      sections,
      'VI',
      viStudent.ttCode,
      viStudent.classCode,
      viStudent.assignedRoom,
      { simulatedDay: 'Mon', simulatedSlotId: 'S1' }
    );
    assert.equal(ivRes.slotId, 'S1');
    assert.equal(viRes.slotId, 'S1');
    assert.notEqual(ivRes.subjectName, viRes.subjectName, 'IV & VI resolve independently');

    // Standard S4 lunch; VI-T5 follows its own timetable
    const regularLunch = detectSemesterStudentPeriod(sections, 'IV', 'T1', 'AIML-1', '101', {
      simulatedDay: 'Mon',
      simulatedSlotId: 'S4',
    });
    assert.equal(regularLunch.isBreak, true, 'Standard section has lunch at S4 (12:10-01:10)');

    const t5S4 = detectSemesterStudentPeriod(sections, 'VI', 'T5', 'AIML-10', 'THUB', {
      simulatedDay: 'Mon',
      simulatedSlotId: 'S4',
    });
    // The 16-12-2026 timetable gives VI-T5 the standard lunch; follow whatever the master says
    const t5Monday = sections.find((s) => s.sectionKey === 'VI-T5')?.days.Mon?.S4;
    assert.equal(t5S4.isBreak, Boolean(t5Monday?.isBreak), 'VI-T5 S4 break state follows its timetable');
    const t5Lunch = detectSemesterStudentPeriod(sections, 'VI', 'T5', 'AIML-10', 'THUB', {
      simulatedDay: 'Mon',
      simulatedSlotId: 'S5',
    });
    const t5MondayS5 = sections.find((s) => s.sectionKey === 'VI-T5')?.days.Mon?.S5;
    assert.equal(t5Lunch.isBreak, Boolean(t5MondayS5?.isBreak), 'VI-T5 S5 break state follows its timetable');
  });

  check('6. Staff Search & Profile Lookup', () => {
    const hodSearch = searchStaffMembers(staffList, 'Bhargavi');
    assert.ok(hodSearch.length >= 1, 'Search staff by name works');
    const byEmp = searchStaffMembers(staffList, hodSearch[0].empId);
    assert.equal(byEmp[0].empId, hodSearch[0].empId, 'Search staff by Emp ID works');
    const programmers = searchStaffMembers(staffList, '', { category: 'PROGRAMMER' });
    assert.ok(programmers.length >= 10, 'Programmer category filter returns programmers');
  });

  check('7. Staff Availability Classification (All Core Scenarios)', () => {
    let foundInClass = false;
    let foundFreeHour = false;
    let foundMultiAssign = false;
    let foundMultiSection = false;
    let foundProgrammer = false;

    for (const st of staffList) {
      if (st.assignedSections.length >= 2) foundMultiSection = true;
      for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as WeekdayKey[]) {
        for (const p of INSTITUTIONAL_PERIODS) {
          if (p.id === 'S4') continue;
          const av = calculateStaffAvailability(st, { simulatedDay: day, simulatedSlotId: p.id });
          assert.equal(
            av.isPhysicalLocationVerified,
            false,
            'Never fabricate physical presence confirmation from timetable'
          );
          if (av.status === 'IN_CLASS') {
            foundInClass = true;
            assert.ok(av.primaryAssignment !== null);
          }
          if (av.status === 'FREE_HOUR') {
            foundFreeHour = true;
            assert.ok(st.hasVerifiedTimetable, 'FREE_HOUR requires verified timetable');
            assert.equal(av.locationDisplay, 'LOCATION UNKNOWN');
          }
          if (av.currentAssignments.length >= 2) {
            foundMultiAssign = true;
          }
          if (st.category === 'PROGRAMMER' && av.status === 'IN_CLASS') {
            foundProgrammer = true;
          }
        }
      }
    }

    assert.ok(foundInClass, 'Scenario 9: IN_CLASS verified');
    assert.ok(foundFreeHour, 'Scenario 10: FREE_HOUR verified');
    assert.ok(foundMultiSection, 'Scenario 13: Multi-section teaching faculty verified');
    assert.ok(foundMultiAssign, 'Scenario 14: Multiple assignments in same period preserved');
    assert.ok(foundProgrammer, 'Scenario 15: Programmer lab schedule verified');

    const verifiedTeacher = staffList.find(
      (s) => s.hasVerifiedTimetable && (s.weeklySchedule.Mon?.S4 || []).every((e) => e.type === 'BREAK')
    )!;
    const lunchAv = calculateStaffAvailability(verifiedTeacher, {
      simulatedDay: 'Mon',
      simulatedSlotId: 'S4',
    });
    assert.equal(lunchAv.status, 'BREAK', 'Scenario 11: Lunch S4 classified as BREAK, never FREE_HOUR');

    const noTtStaff = staffList.find((s) => !s.hasVerifiedTimetable)!;
    assert.ok(noTtStaff, 'Staff without timetable exists');
    const unknownAv = calculateStaffAvailability(noTtStaff, {
      simulatedDay: 'Mon',
      simulatedSlotId: 'S1',
    });
    assert.equal(
      unknownAv.status,
      'SCHEDULE_UNKNOWN',
      'Scenario 12: Missing timetable classified as SCHEDULE_UNKNOWN, never FREE_HOUR'
    );

    // 2026-12-20 is Sunday 11:00 IST (05:30 UTC)
    const sundayDate = new Date('2026-12-20T05:30:00Z');
    const sunSnap = getKolkataNowSnapshot(sundayDate);
    assert.equal(sunSnap.isSunday, true, 'Sunday detected in Asia/Kolkata');
    const sunAv = calculateStaffAvailability(verifiedTeacher, { referenceDate: sundayDate });
    assert.equal(sunAv.status, 'OFF_DUTY', 'Scenario 16: Sunday classified as OFF_DUTY');

    // Monday 20:00 IST (14:30 UTC) => OFF_DUTY
    const nightDate = new Date('2026-12-14T14:30:00Z');
    const nightAv = calculateStaffAvailability(verifiedTeacher, { referenceDate: nightDate });
    assert.equal(nightAv.status, 'OFF_DUTY', 'After-hours classified as OFF_DUTY');

    // Saturday 10:30 IST (05:00 UTC on 2026-12-19) => working academic day!
    const satDate = new Date('2026-12-19T05:00:00Z');
    const satSnap = getKolkataNowSnapshot(satDate);
    assert.equal(satSnap.dayKey, 'Sat');
    assert.equal(satSnap.isWithinWorkingHours, true, 'Saturday is a working institutional day');
  });

  check('8. Synthetic MEETING & ON_DUTY Staff Status Classification', () => {
    const baseStaff: Staff = {
      ...staffList.find((s) => s.hasVerifiedTimetable)!,
      weeklySchedule: {
        Mon: {
          S1: [
            {
              slotId: 'S1',
              startTime: '09:30',
              endTime: '10:20',
              timeRange: '09:30 AM - 10:20 AM',
              type: 'MEETING',
              subjectCode: 'DEPT-MEET',
              subjectName: 'Department Review Meeting',
              semester: 'ALL',
              section: 'FACULTY',
              room: 'Conference Room',
              building: 'Bhaskara Bhavan',
              floor: '2nd Floor',
              isMultiPeriod: false,
              blockSpan: 1,
              source: 'synthetic-test',
              rawText: 'MEETING',
            },
          ],
          S2: [
            {
              slotId: 'S2',
              startTime: '10:20',
              endTime: '11:10',
              timeRange: '10:20 AM - 11:10 AM',
              type: 'ON_DUTY',
              subjectCode: 'EXAM-OD',
              subjectName: 'University Examination Squad',
              semester: 'ALL',
              section: 'OD',
              room: 'Exam Cell',
              building: 'Administrative Block',
              floor: 'Ground',
              isMultiPeriod: false,
              blockSpan: 1,
              source: 'synthetic-test',
              rawText: 'ON DUTY',
            },
          ],
        },
        Tue: {},
        Wed: {},
        Thu: {},
        Fri: {},
        Sat: {},
      },
    };
    const mAv = calculateStaffAvailability(baseStaff, { simulatedDay: 'Mon', simulatedSlotId: 'S1' });
    assert.equal(mAv.status, 'IN_MEETING');
    const odAv = calculateStaffAvailability(baseStaff, { simulatedDay: 'Mon', simulatedSlotId: 'S2' });
    assert.equal(odAv.status, 'ON_DUTY');
  });

  check('9. Free-Hour Intelligence & Attendance + Simulated Telemetry Integrity', () => {
    const avList = staffList.map((s) =>
      calculateStaffAvailability(s, { simulatedDay: 'Mon', simulatedSlotId: 'S2' })
    );
    const fhi = computeFreeHourIntelligence(avList);
    assert.equal(fhi.totalStaff, staffList.length);
    assert.ok(fhi.currentlyFreeHourCount + fhi.currentlyInClassCount <= staffList.length);
    assert.ok(
      students.every((s) => s.telemetry.isSimulated === true),
      'Every student telemetry object is explicitly tagged as simulated (isSimulated: true)'
    );
    assert.ok(
      students.every((s) => s.overallAttendance >= 0 && s.overallAttendance <= 100),
      'All student attendance percentages valid'
    );
  });

  check('10. Masking Helper Utility Verification', () => {
    assert.equal(maskPhoneNumber('9876543210'), '••••••3210');
    assert.equal(maskPhoneNumber(''), '');
  });

  check('10b. Bulk Payload Never Contains an Unmasked Mobile Number', () => {
    for (const account of [accounts.find((a) => a.role === 'ADMIN')!, accounts.find((a) => a.role === 'PROCTOR')!]) {
      const raw = JSON.stringify(getSanitizedBootstrapForRole(account)).match(/\b[6-9]\d{9}\b/g) || [];
      assert.equal(raw.length, 0, `${account.role} payload exposes ${raw.length} mobile numbers`);
    }
  });

  check('11. ICP Ticket Lifecycle & Next Ticket Number Generation', () => {
    const initial = loadIcpTickets();
    assert.ok(initial.length >= 1 && INITIAL_ICP_TICKETS.length === initial.length);
    assert.ok(initial.some((t) => t.status === 'OPEN'));
    assert.ok(initial.some((t) => t.status === 'SOLVED'));
    assert.ok(initial.some((t) => t.status === 'VERIFIED'));
    const nextNum = generateNextTicketNumber(initial);
    assert.match(nextNum, /^TK-\d{4}-\d{3,}$/);

    const year = new Date().getFullYear();
    const sparse = ['002', '1005'].map((n) => ({ ...initial[0], ticketNumber: `TK-${year}-${n}` }));
    assert.equal(generateNextTicketNumber(sparse), `TK-${year}-1006`, 'continues from the highest number, not the count');
  });

  check('12. Faculty Resolution Never Matches a Short Code Inside an Unrelated Title', () => {
    let softSkillSlots = 0;
    for (const section of sections) {
      for (const [day, slots] of Object.entries(section.days)) {
        for (const [slotId, entry] of Object.entries(slots || {})) {
          if (entry.subjectCode !== 'ESS') continue;
          for (const room of section.classrooms) {
            const result = detectSemesterStudentPeriod(sections, section.semester, section.ttCode, room.classCode, room.roomNo, {
              simulatedDay: day as WeekdayKey,
              simulatedSlotId: slotId,
            });
            const cyber = Object.entries(room.facultyBySubject).find(([k]) => /cyber/i.test(k))?.[1];
            const soft = Object.entries(room.facultyBySubject).find(([k]) => /soft\s*skills/i.test(k))?.[1];
            if (soft) assert.equal(result.facultyInCharge, soft.facultyName);
            else if (cyber) assert.notEqual(result.facultyInCharge, cyber.facultyName);
            softSkillSlots++;
          }
        }
      }
    }
    assert.ok(softSkillSlots > 0);
  });

  check('13. Short Breaks Count Down & Live Clock Uses IST', () => {
    const s = sections[0];
    const room = s.classrooms[0];
    // 11:13 IST on Wednesday 16 December 2026; the next period starts at 11:20
    const result = detectSemesterStudentPeriod(sections, s.semester, s.ttCode, room.classCode, room.roomNo, {
      referenceDate: new Date('2026-12-16T05:43:00Z'),
    });
    assert.equal(result.slotId, 'BREAK');
    assert.equal(result.minutesRemaining, 7);

    // 01:00 IST: nothing is running, so no period or faculty may be reported as current
    const night = detectSemesterStudentPeriod(sections, s.semester, s.ttCode, room.classCode, room.roomNo, {
      referenceDate: new Date('2026-12-15T19:30:00Z'),
    });
    assert.equal(night.isOffDuty, true);
    assert.equal(night.subjectCode, 'OFF HOURS');
    assert.equal(night.facultyId, '');
  });

  check('14. Student Search Requires Every Name Token & Supports Sections', () => {
    const target = students.find(
      (s) => s.name.split(' ').length >= 3 && students.filter((o) => o.name === s.name).length === 1
    )!;
    const [first, ...rest] = target.name.split(' ');
    const found = findStudentInRoster(students, `${rest[rest.length - 1]} ${first}`)!;
    const parts = found.name.toLowerCase().split(' ');
    for (const token of [first, rest[rest.length - 1]]) {
      if (token.length > 1) assert.ok(parts.some((p) => p.startsWith(token.toLowerCase())), `${found.name} lacks ${token}`);
    }
    const bySection = findStudentInRoster(students, `${target.semester} ${target.section}`)!;
    assert.equal(bySection.section, target.section);
    assert.equal(bySection.semester, target.semester);
  });

  console.log(`\nALL ${passed} UNIT & DATA VERIFICATION CHECKS PASSED!`);
}

runUnitAndDataTests();
