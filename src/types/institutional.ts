// Canonical Institutional Intelligence Types — Aditya University AIML

export type AcademicSemester = 'IV' | 'VI';
export type WeekdayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
export type UserRole = 'ADMIN' | 'PROCTOR';

export type StaffCategory =
  | 'LEADERSHIP'
  | 'PROFESSOR'
  | 'ASSOCIATE_PROFESSOR'
  | 'ASSISTANT_PROFESSOR'
  | 'TEACHING_ASST'
  | 'PROGRAMMER';

export type StaffAssignmentType =
  | 'TEACHING'
  | 'LAB_SUPPORT'
  | 'PROGRAMMER_LAB'
  | 'BREAK'
  | 'MEETING'
  | 'ON_DUTY'
  | 'RE_REGISTERED';

export type StaffStatus =
  | 'IN_CLASS'
  | 'FREE_HOUR'
  | 'BREAK'
  | 'IN_MEETING'
  | 'ON_DUTY'
  | 'SCHEDULE_UNKNOWN'
  | 'OFF_DUTY';

export interface TimetablePeriod {
  id: string; // S1..S8
  periodNo: number;
  label: string;
  start: string; // HH:mm (24h, Asia/Kolkata)
  end: string;   // HH:mm (24h, Asia/Kolkata)
  timeRange: string;
}

export interface StaffAssignment {
  slotId: string;
  startTime: string;
  endTime: string;
  timeRange: string;
  type: StaffAssignmentType;
  subjectCode: string;
  subjectName: string;
  semester: string;
  section: string;
  room: string;
  roomLabel?: string;
  building: string;
  floor: string;
  isMultiPeriod: boolean;
  blockSpan: number;
  source: string;
  rawText: string;
}

export interface Staff {
  sNo: number;
  empId: string;
  isSyntheticId: boolean;
  name: string;
  designation: string;
  department: string;
  category: StaffCategory;
  mobile: string; // Masked for unauthorized roles
  hasContact: boolean;
  email: string;
  duties?: string;
  teachingSubjects: string[];
  assignedSemesters: string[];
  assignedSections: string[];
  assignedClassrooms: string[];
  programmerResponsibilities: string[];
  hasVerifiedTimetable: boolean;
  timetableSource: string | null;
  reportedLoad: string | null;
  weeklyStats: {
    teachingPeriods: number;
    labSupportPeriods: number;
    programmerPeriods: number;
    totalAssignedPeriods: number;
  };
  weeklySchedule: Record<WeekdayKey, Record<string, StaffAssignment[]>>;
  sourceNames: string[];
  sources: string[];
}

export interface StaffAvailability {
  staff: Staff;
  day: WeekdayKey;
  dayName: string;
  slotId: string;
  periodLabel: string;
  timeRange: string;
  isLiveRealTime: boolean;
  status: StaffStatus;
  statusLabel: string;
  statusReason: string;
  currentAssignments: StaffAssignment[];
  primaryAssignment: StaffAssignment | null;
  nextAssignment: StaffAssignment | null;
  nextSlotLabel: string | null;
  remainingFreePeriodsToday: number;
  dailyFreePeriods: number;
  weeklyFreePeriods: number;
  continuousFreeBlockLength: number;
  locationDisplay: string;
  buildingDisplay: string;
  isPhysicalLocationVerified: false; // Strictly false until real Wi-Fi/presence feed exists
}

export interface ProctorAssignment {
  name: string;
  empId: string;
  rawName: string;
  source: string;
  designation?: string;
  department?: string;
  cabin?: string;
  phone?: string;
  email?: string;
}

export interface CloudProgramProctor {
  program: 'Microsoft' | 'Google Cloud';
  name: string;
  empId: string;
  rawName: string;
  source: string;
}

export interface CourseAllocation {
  courseCode: string;
  facultyId: string;
  facultyName: string;
  raw: string;
}

export interface SubjectAttendance {
  code: string;
  name: string;
  faculty: string;
  conducted: number;
  attended: number;
  percentage: number;
  color: string;
}

export interface DigitalTelemetry {
  isSimulated: true;
  wifiApId: string;
  wifiApLocation: string;
  signalStrengthDbm: number;
  macAddress: string;
  dhcpLeaseTime: string;
  erpAttendanceMarked: boolean;
  erpTimestamp: string;
  lmsStatus: 'Active Session' | 'Idle' | 'Logged Off';
  lmsLastActive: string;
  confidenceScore: number;
}

export interface DiscrepancyInfo {
  hasDiscrepancy: boolean;
  type: 'SCHEDULED_ABSENT_BUT_CAMPUS_ONLINE' | 'CLASS_ABSENT_NO_SIGNAL' | 'WRONG_LOCATION' | 'NONE';
  title: string;
  description: string;
  detectedLocation: string;
  scheduledLocation: string;
  timeDetected: string;
  recommendedAction: string;
}

export interface Student {
  rollNo: string;
  name: string;
  gender?: 'M' | 'F';
  branch: string;
  degree: string;
  year: string;
  semester: AcademicSemester;
  academicYear: string;
  section: string;
  ttCode: string;
  classCode: string;
  assignedRoom: string;
  building: string;
  floor: string;
  cgpa: number;
  email: string;
  phone: string;
  avatarUrl: string;
  academicProctor: ProctorAssignment | null;
  cloudProgramProctor: CloudProgramProctor | null;
  proctorConflicts: Array<{ existing: ProctorAssignment; incoming: ProctorAssignment }>;
  // Backwards-compatible proctor summary used by Locator/ICP/Modals
  proctor: {
    name: string;
    empId: string;
    designation: string;
    department: string;
    cabin: string;
    phone: string;
    email: string;
    avatarUrl: string;
  };
  courseAllocations: CourseAllocation[];
  overallAttendance: number;
  totalClassesConducted: number;
  totalClassesAttended: number;
  attendanceStatus: 'Good Standing' | 'Low Attendance Alert' | 'Critical Shortage';
  subjects: SubjectAttendance[];
  defaultStatus: 'PRESENT' | 'ABSENT';
  discrepancy: DiscrepancyInfo;
  networkLocation: string;
  networkTime: string;
  telemetry: DigitalTelemetry;
  sources: string[];
}

export interface Proctor {
  empId: string;
  name: string;
  designation: string;
  department: string;
  mobile: string;
  academicWardsVI: string[];
  academicWardsIV: string[];
  cloudWards: Array<{ rollNo: string; program: string }>;
  totalWards: number;
}

export interface TimetableEntry {
  slotId: string;
  startTime: string;
  endTime: string;
  timeRange: string;
  subjectCode: string;
  subjectName: string;
  isBreak: boolean;
  isActivity: boolean;
  isFree: boolean;
  blockSpan: number;
  isMergedContinuation: boolean;
}

export interface AcademicSectionClassroom {
  classCode: string;
  roomLabel: string;
  roomNo: string;
  building: string;
  floor: string;
  facultyBySubject: Record<
    string,
    {
      subjectTitle: string;
      facultyRaw: string;
      facultyId: string;
      facultyName: string;
    }
  >;
  /** Room-wise faculty allocation (lead faculty, lab sessions with 2nd faculty and programmer) */
  courses?: AcademicSectionCourse[];
}

export interface AcademicSectionCourse {
  courseTitle: string;
  courseCode: string;
  hoursPerWeek: number | null;
  faculty: string;
  facultyId: string;
  labSessions: Array<{
    day: string;
    time: string;
    secondFaculty: string;
    secondFacultyId: string;
    programmer: string;
    programmerId: string;
  }>;
  remarks: string[];
}

export interface AcademicSection {
  sectionKey: string; // e.g. VI-T1, IV-T1
  semester: AcademicSemester;
  ttCode: string;     // e.g. T1..T11
  title: string;
  wef: string;
  academicYear: string;
  sourceWorkbook: string;
  sourceWorksheet: string;
  classrooms: AcademicSectionClassroom[];
  days: Record<WeekdayKey, Record<string, TimetableEntry>>;
}

export interface DataQualityIssue {
  id: string;
  severity: 'ERROR' | 'WARNING' | 'INFO';
  category: string;
  entityType: 'STAFF' | 'STUDENT' | 'TIMETABLE' | 'PROCTOR';
  entityId: string;
  message: string;
  source: string;
  details: Record<string, unknown>;
}

export interface DataQualityReport {
  generatedAt: string;
  summary: {
    totalUniqueStaff: number;
    aimlCoreStaffWithEmpId: number;
    staffWithVerifiedTimetable: number;
    staffWithoutTimetable: number;
    totalStudents: number;
    studentsBySemester: { IV: number; VI: number };
    totalProctors: number;
    unmappedAcademicProctorStudents: number;
    missingTimetableStudents: number;
    unmatchedFacultyWithoutEmpId: number;
    invalidOrMissingContacts: number;
    totalIssues: number;
    errorsCount: number;
    warningsCount: number;
    infoCount: number;
  };
  issues: DataQualityIssue[];
}

export interface UserAccount {
  id: string;
  empId?: string;
  name: string;
  email: string;
  role: UserRole;
  title: string;
  department: string;
  cabin: string;
  phone?: string;
  avatarUrl: string;
  assignedWardRollNos?: string[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  details: string;
}
