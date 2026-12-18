import fs from 'fs';
import path from 'path';
import {
  AcademicSection,
  AuditLogEntry,
  DataQualityReport,
  Proctor,
  Staff,
  Student,
  SubjectAttendance,
  UserAccount,
} from '@/types/institutional';
import { maskPhoneNumber } from '@/lib/security/session';

const INST_DIR = path.join(process.cwd(), 'src', 'data', 'institutional');

function readJsonFile<T>(filename: string): T {
  const filePath = path.join(INST_DIR, filename);
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

// Deterministic seeded PRNG for clearly-labeled simulated telemetry & attendance metrics
function seededFloat(seedStr: string, salt: number): number {
  let hash = 2166136261 ^ salt;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 10000) / 10000;
}

const SUBJECT_COLORS = ['#004B87', '#D4AF37', '#10B981', '#6366F1', '#F59E0B', '#EC4899'];

const AVATAR_POOL_M = [
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=300&q=80',
];

const AVATAR_POOL_F = [
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=300&q=80',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=300&q=80',
];

interface RawStudentRecord {
  rollNo: string;
  name: string;
  gender?: 'M' | 'F';
  branch: string;
  degree: string;
  semester: 'IV' | 'VI';
  academicYear: string;
  section: string;
  ttCode: string;
  classCode: string;
  assignedRoom: string;
  building: string;
  floor: string;
  phone: string;
  email: string;
  academicProctor: {
    name: string;
    empId: string;
    rawName: string;
    source: string;
  } | null;
  cloudProgramProctor: {
    program: 'Microsoft' | 'Google Cloud';
    name: string;
    empId: string;
    rawName: string;
    source: string;
  } | null;
  proctorConflicts: Array<{
    existing: { name: string; empId: string; rawName: string; source: string };
    incoming: { name: string; empId: string; rawName: string; source: string };
  }>;
  courseAllocations: Array<{
    courseCode: string;
    facultyId: string;
    facultyName: string;
    raw: string;
  }>;
  sources: string[];
}

interface InstitutionalCache {
  staffRaw: Staff[];
  studentsRaw: Student[];
  proctors: Proctor[];
  sections: AcademicSection[];
  courseAllocations: unknown[];
  dataQualityReport: DataQualityReport;
  accounts: UserAccount[];
  auditLogs: AuditLogEntry[];
}

let auditSequence = 1;
let cachedStore: InstitutionalCache | null = null;

/** Rebuilds a portal student (with labelled simulated metrics) from a master record or a MongoDB document. */
export function hydrateStudentRecord(record: Student | RawStudentRecord, staffMap: Map<string, Staff>): Student {
  return hydrateStudent(record as RawStudentRecord, staffMap);
}

function hydrateStudent(raw: RawStudentRecord, staffMap: Map<string, Staff>): Student {
  const r1 = seededFloat(raw.rollNo, 11);
  const r2 = seededFloat(raw.rollNo, 23);
  const r3 = seededFloat(raw.rollNo, 37);

  // Deterministic attendance distribution reflecting realistic university cohorts
  let overallAttendance: number;
  if (r1 < 0.08) {
    overallAttendance = Number((46 + r2 * 13.5).toFixed(1)); // Critical < 60%
  } else if (r1 < 0.22) {
    overallAttendance = Number((60 + r2 * 14.5).toFixed(1)); // Warning 60-74.9%
  } else {
    overallAttendance = Number((75 + r2 * 22).toFixed(1));   // Good >= 75%
  }

  const totalClassesConducted = 180 + Math.floor(r3 * 40);
  const totalClassesAttended = Math.round((overallAttendance / 100) * totalClassesConducted);
  const attendanceStatus: Student['attendanceStatus'] =
    overallAttendance >= 75
      ? 'Good Standing'
      : overallAttendance >= 60
      ? 'Low Attendance Alert'
      : 'Critical Shortage';

  const subjects: SubjectAttendance[] = (raw.courseAllocations.length > 0
    ? raw.courseAllocations
    : [
        {
          courseCode: raw.semester === 'IV' ? 'CORE-IV' : 'CORE-VI',
          facultyId: '',
          facultyName: 'Department Faculty',
          raw: '',
        },
      ]
  )
    .slice(0, 6)
    .map((ca, idx) => {
      const subRand = seededFloat(raw.rollNo + ca.courseCode, 50 + idx);
      const cond = 28 + Math.floor(subRand * 12);
      const pct = Math.min(99, Math.max(40, Math.round(overallAttendance + (subRand - 0.5) * 14)));
      const att = Math.round((pct / 100) * cond);
      return {
        code: ca.courseCode,
        name: ca.courseCode,
        faculty: ca.facultyName || 'Department Faculty',
        conducted: cond,
        attended: att,
        percentage: Number(((att / cond) * 100).toFixed(1)),
        color: SUBJECT_COLORS[idx % SUBJECT_COLORS.length],
      };
    });

  const hasDiscrepancy = r2 > 0.87;
  const defaultStatus: 'PRESENT' | 'ABSENT' = hasDiscrepancy ? 'ABSENT' : 'PRESENT';
  const roomDisplay = raw.assignedRoom ? `Room ${raw.assignedRoom}` : 'Unassigned';
  const bldgDisplay = raw.building || 'Bhaskara Bhavan';

  const proctorStaff = raw.academicProctor?.empId ? staffMap.get(raw.academicProctor.empId) : undefined;
  const proctorName = raw.academicProctor?.name || (raw.cloudProgramProctor ? `${raw.cloudProgramProctor.name} (${raw.cloudProgramProctor.program})` : 'Unassigned Academic Proctor');

  const isFemale = raw.gender === 'F';
  const avatarPool = isFemale ? AVATAR_POOL_F : AVATAR_POOL_M;
  const avatarUrl = avatarPool[Math.floor(r3 * avatarPool.length)];

  return {
    rollNo: raw.rollNo,
    name: raw.name,
    gender: raw.gender,
    branch: raw.branch || 'AIML',
    degree: raw.degree || 'B.Tech',
    year: raw.semester === 'IV' ? 'II Year' : 'III Year',
    semester: raw.semester,
    academicYear: raw.academicYear || '2026-27',
    section: raw.section || 'Unassigned',
    ttCode: raw.ttCode || '',
    classCode: raw.classCode || '',
    assignedRoom: raw.assignedRoom || '',
    building: bldgDisplay,
    floor: raw.floor || '',
    cgpa: Number((6.6 + r3 * 3.1).toFixed(2)),
    email: raw.email || `${raw.rollNo.toLowerCase()}@adityauniversity.in`,
    phone: raw.phone || '',
    avatarUrl,
    academicProctor: raw.academicProctor
      ? {
          ...raw.academicProctor,
          designation: proctorStaff?.designation || 'Faculty Proctor',
          department: proctorStaff?.department || 'Department of AIML',
          cabin: 'Bhaskara Bhavan',
          phone: proctorStaff?.mobile || '',
        }
      : null,
    cloudProgramProctor: raw.cloudProgramProctor,
    proctorConflicts: raw.proctorConflicts || [],
    proctor: {
      name: proctorName,
      empId: raw.academicProctor?.empId || raw.cloudProgramProctor?.empId || '',
      designation: proctorStaff?.designation || 'Faculty Proctor',
      department: proctorStaff?.department || 'Department of AIML',
      cabin: 'Bhaskara Bhavan (AIML Block)',
      phone: proctorStaff?.mobile || '',
      email: proctorName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) + '@aditya.ac.in',
      avatarUrl: AVATAR_POOL_M[0],
    },
    courseAllocations: raw.courseAllocations,
    overallAttendance,
    totalClassesConducted,
    totalClassesAttended,
    attendanceStatus,
    subjects,
    defaultStatus,
    discrepancy: hasDiscrepancy
      ? {
          hasDiscrepancy: true,
          type: 'SCHEDULED_ABSENT_BUT_CAMPUS_ONLINE',
          title: 'Scheduled Absent — Campus Wi-Fi Active (Simulated Telemetry)',
          description: `${raw.name} (${raw.rollNo}) is marked absent in ERP for ${roomDisplay}, while simulated campus Wi-Fi telemetry indicates a device lease near Central Library.`,
          detectedLocation: 'Central Library • 2nd Floor Digital Reading Hall (Simulated)',
          scheduledLocation: `${roomDisplay}, ${bldgDisplay}`,
          timeDetected: '10:38 AM IST',
          recommendedAction: 'Notify assigned proctor for verification.',
        }
      : {
          hasDiscrepancy: false,
          type: 'NONE',
          title: 'Verified Campus Presence (Simulated)',
          description: 'ERP and simulated Wi-Fi session align with scheduled lecture hall.',
          detectedLocation: `${roomDisplay}, ${bldgDisplay}`,
          scheduledLocation: `${roomDisplay}, ${bldgDisplay}`,
          timeDetected: 'Live',
          recommendedAction: 'No action required.',
        },
    networkLocation: hasDiscrepancy
      ? 'Central Library (Simulated Wi-Fi)'
      : `${roomDisplay}, ${bldgDisplay} (Simulated)`,
    networkTime: 'Simulated Sync',
    telemetry: {
      isSimulated: true,
      wifiApId: `AU-BB-AP-${(raw.assignedRoom || '301').slice(0, 3)}`,
      wifiApLocation: hasDiscrepancy ? 'Central Library 2F' : `${bldgDisplay} ${roomDisplay}`,
      signalStrengthDbm: hasDiscrepancy ? -64 : -48,
      macAddress: `A4:83:E7:${raw.rollNo.slice(-4, -2)}:${raw.rollNo.slice(-2)}:1B`,
      dhcpLeaseTime: 'Simulated Demo Feed',
      erpAttendanceMarked: !hasDiscrepancy,
      erpTimestamp: !hasDiscrepancy ? '09:36 AM IST' : 'Absent',
      lmsStatus: hasDiscrepancy ? 'Idle' : 'Active Session',
      lmsLastActive: 'Simulated',
      confidenceScore: hasDiscrepancy ? 74 : 96,
    },
    sources: raw.sources || [],
  };
}

export function getInstitutionalStore(): InstitutionalCache {
  if (cachedStore) return cachedStore;

  const staffRawList = readJsonFile<Omit<Staff, 'hasContact'>[]>('staffMaster.json');
  const staffRaw: Staff[] = staffRawList.map((s) => ({
    ...s,
    hasContact: Boolean(s.mobile),
  }));
  const staffMap = new Map<string, Staff>(staffRaw.map((s) => [s.empId, s]));

  const studentsJson = readJsonFile<RawStudentRecord[]>('studentsMaster.json');
  const studentsRaw = studentsJson.map((r) => hydrateStudent(r, staffMap));

  const proctors = readJsonFile<Proctor[]>('proctorsMaster.json');
  const ttFile = readJsonFile<{ sections: AcademicSection[] }>('timetablesMaster.json');
  const courseAllocations = readJsonFile<unknown[]>('courseAllocations.json');
  const dataQualityReport = readJsonFile<DataQualityReport>('dataQualityReport.json');

  // Build HOD + Proctor login accounts dynamically from official institutional data
  const hodStaff = staffMap.get('1330');
  const accounts: UserAccount[] = [
    {
      id: 'usr_admin',
      empId: '1330',
      name: hodStaff?.name || 'Dr. Kovvuri Naga Bhargavi',
      email: 'hod_aiml@aditya.ac.in',
      role: 'ADMIN',
      title: hodStaff?.designation || 'Associate Professor & HOD',
      department: 'Department of Artificial Intelligence & Machine Learning',
      cabin: 'BB-Room 301, Bhaskara Bhavan',
      phone: hodStaff?.mobile || '',
      avatarUrl: AVATAR_POOL_F[0],
    },
  ];

  for (const p of proctors) {
    const wardRolls = [...p.academicWardsVI, ...p.academicWardsIV, ...p.cloudWards.map((w) => w.rollNo)];
    const uniqueWards = Array.from(new Set(wardRolls));
    const slug = p.name.toLowerCase().replace(/^(dr|prof|mr|mrs|ms)\.?\s*/i, '').replace(/[^a-z0-9]/g, '').slice(0, 14) || 'proctor';
    const effectiveEmpId = p.empId || `EXT-${slug.toUpperCase()}`;
    const st = staffMap.get(effectiveEmpId);
    const email = `${slug}.${effectiveEmpId.toLowerCase()}@aditya.ac.in`;
    accounts.push({
      id: `usr_${effectiveEmpId}`,
      empId: effectiveEmpId,
      name: p.name,
      email,
      role: 'PROCTOR',
      title: st?.designation || p.designation || 'Faculty Proctor',
      department: st?.department || p.department || 'Department of AIML',
      cabin: 'Bhaskara Bhavan (AIML Block)',
      phone: st?.mobile || p.mobile || '',
      avatarUrl: AVATAR_POOL_M[accounts.length % AVATAR_POOL_M.length],
      assignedWardRollNos: uniqueWards,
    });
  }

  cachedStore = {
    staffRaw,
    studentsRaw,
    proctors,
    sections: ttFile.sections,
    courseAllocations,
    dataQualityReport,
    accounts,
    auditLogs: [
      {
        id: 'AUD-0001',
        timestamp: new Date().toISOString(),
        actorName: 'System ETL Pipeline',
        actorRole: 'ADMIN',
        action: 'INSTITUTIONAL_DATA_LOADED',
        target: 'Institutional Excel Workbooks',
        details: `Loaded ${staffRaw.length} staff, ${studentsRaw.length} students (IV: ${dataQualityReport.summary.studentsBySemester.IV}, VI: ${dataQualityReport.summary.studentsBySemester.VI}), ${proctors.length} proctors.`,
      },
    ],
  };

  return cachedStore;
}

export function appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
  const store = getInstitutionalStore();
  const item: AuditLogEntry = {
    ...entry,
    id: `AUD-${String(++auditSequence).padStart(4, '0')}`,
    timestamp: new Date().toISOString(),
  };
  store.auditLogs.unshift(item);
  if (store.auditLogs.length > 200) {
    store.auditLogs.length = 200;
  }
  return item;
}

/** Masks every mobile number inside free text and nested details of the quality report. */
function maskEmbeddedPhones<T>(value: T): T {
  return JSON.parse(JSON.stringify(value).replace(/\b(?:91)?[6-9]\d{9}\b/g, (n) => maskPhoneNumber(n))) as T;
}

export function getSanitizedBootstrapForRole(
  user: UserAccount,
  roster?: { staffRaw: Staff[]; studentsRaw: Student[]; proctors: Proctor[]; sections: AcademicSection[]; source: 'mongodb' | 'json' }
) {
  const store = getInstitutionalStore();
  const source = roster ?? { ...store, source: 'json' as const };
  const isAdmin = user.role === 'ADMIN';
  const wardSet = new Set(user.assignedWardRollNos || []);

  // Mask all bulk staff mobiles in the initial payload; unmasked mobiles fetched only via authorized /api/institutional/contact
  const staff: Staff[] = source.staffRaw.map((s) => ({
    ...s,
    mobile: s.mobile ? maskPhoneNumber(s.mobile) : '',
  }));

  // Scope student PII by role: Proctors see masked phone/email for wards and redacted contacts for non-wards
  const students: Student[] = source.studentsRaw.map((st) => {
    const isWard = isAdmin || wardSet.has(st.rollNo);
    return {
      ...st,
      phone: isWard ? maskPhoneNumber(st.phone) : '',
      email: isWard ? st.email : `${st.rollNo.toLowerCase()}@adityauniversity.in`,
      proctor: {
        ...st.proctor,
        phone: st.proctor.phone ? maskPhoneNumber(st.proctor.phone) : '',
      },
      academicProctor: st.academicProctor
        ? {
            ...st.academicProctor,
            phone: st.academicProctor.phone ? maskPhoneNumber(st.academicProctor.phone) : '',
          }
        : null,
    };
  });

  const proctors: Proctor[] = source.proctors.map((p) => ({
    ...p,
    mobile: p.mobile ? maskPhoneNumber(p.mobile) : '',
  }));

  return {
    staff,
    students,
    proctors,
    sections: source.sections,
    rosterSource: source.source,
    dataQualityReport: maskEmbeddedPhones(
      isAdmin
        ? store.dataQualityReport
        : { ...store.dataQualityReport, issues: store.dataQualityReport.issues.slice(0, 25) }
    ),
    auditLogs: isAdmin ? store.auditLogs : store.auditLogs.filter((l) => l.actorName === user.name).slice(0, 25),
  };
}
