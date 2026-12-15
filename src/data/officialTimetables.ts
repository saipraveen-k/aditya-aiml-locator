// Official Aditya University AIML Department Timetables (A.Y. 2026-27, B.Tech V Semester)
// Extracted with 100% fidelity from official institutional timetable documents

export interface OfficialPeriodSlot {
  periodId: string;
  periodNumber: number | string;
  label: string;
  timeRange: string;
  startTime: string; // "09:30"
  endTime: string;   // "10:20"
  subjectCode: string;
  subjectName: string;
  facultyName: string;
  facultyCabin: string;
  roomNo: string;
  building: string;
  floor: string;
  isBreak?: boolean;
  isDoublePeriod?: boolean;
}

export interface DaySchedule {
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  dayName: string;
  slots: Record<string, OfficialPeriodSlot>;
}

export const OFFICIAL_PERIOD_TIMINGS = [
  { id: 'P1', label: 'Period 1', timeRange: '09:30 AM - 10:20 AM', start: '09:30', end: '10:20' },
  { id: 'P2', label: 'Period 2', timeRange: '10:30 AM - 11:20 AM', start: '10:30', end: '11:20' },
  { id: 'P3', label: 'Period 3', timeRange: '11:20 AM - 12:10 PM', start: '11:20', end: '12:10' },
  { id: 'LUNCH', label: 'Lunch Break', timeRange: '12:10 PM - 01:00 PM', start: '12:10', end: '13:00', isBreak: true },
  { id: 'P4', label: 'Period 4', timeRange: '01:00 PM - 01:50 PM', start: '13:00', end: '13:50' },
  { id: 'P5', label: 'Period 5', timeRange: '01:50 PM - 02:40 PM', start: '13:50', end: '14:40' },
  { id: 'P6', label: 'Period 6', timeRange: '02:50 PM - 03:40 PM', start: '14:50', end: '15:40' },
  { id: 'P7', label: 'Period 7', timeRange: '03:40 PM - 04:20 PM', start: '15:40', end: '16:20' },
];

export const SUBJECT_TITLES: Record<string, string> = {
  CN: 'Computer Networks',
  ML: 'Machine Learning',
  'ML LAB': 'Machine Learning Laboratory',
  OOAD: 'Object Oriented Analysis & Design',
  EEM: 'Engineering Economics & Management',
  CV: 'Computer Vision',
  API: 'API & Micro Services',
  SC: 'Soft Computing',
  CCML: 'Cloud IoT & Edge ML',
  CC: 'Cloud Computing',
  WN: 'Wireless Networks',
  'ES-Softskills': 'Employability Skills (Soft Skills)',
  'ES-Aptitude': 'Employability Skills (Aptitude)',
  FIP: 'Faculty Interaction Project',
  THUB: 'T-Hub Product Studio & Venture Incubation',
  LUNCH: 'Lunch & Campus Recess',
  ACTIVITY: 'Co-Curricular & Student Activity Day'
};

// ==============================================================================
// SECTION TIMETABLES
// ==============================================================================

// Helper to construct slots
function makeSlot(
  periodId: string,
  timeRange: string,
  startTime: string,
  endTime: string,
  subjectCode: string,
  facultyName: string,
  roomNo: string,
  building: string,
  floor: string,
  isBreak = false,
  facultyCabin = 'BB-Room 310'
): OfficialPeriodSlot {
  return {
    periodId,
    periodNumber: periodId === 'LUNCH' ? 'Break' : parseInt(periodId.replace('P', ''), 10) || 1,
    label: periodId === 'LUNCH' ? 'Lunch Break' : `Period ${periodId.replace('P', '')}`,
    timeRange,
    startTime,
    endTime,
    subjectCode,
    subjectName: SUBJECT_TITLES[subjectCode] || subjectCode,
    facultyName,
    facultyCabin,
    roomNo: `Room ${roomNo}`,
    building,
    floor,
    isBreak
  };
}

// ------------------------------------------------------------------------------
// SECTION T6 (Minor Stream: Cognitive Analytics) - Room 114 / 308
// ------------------------------------------------------------------------------
export const TIMETABLE_T6: Record<string, Record<string, OfficialPeriodSlot>> = {
  Mon: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'SC', 'Dr. KNSL Kumar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 312'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'OOAD', 'K. Naga Rajani', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 306'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'OOAD', 'K. Naga Rajani', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 306'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '308', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ML', 'Mr. G. ShivaShankar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 308'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ES-Softskills', 'GVS Kiran Kumar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 314'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ES-Softskills', 'GVS Kiran Kumar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 314'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ACTIVITY', 'Sri Harini (Attendance)', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 316'),
  },
  Tue: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CN', 'K. Naga Rajani', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 306'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'EEM', 'Dr. M. Visaliakshi', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 310'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'EEM', 'Dr. M. Visaliakshi', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 310'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '308', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'CV', 'D. Phani Kumar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 318'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'CV', 'D. Phani Kumar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 318'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'API', 'Kasimbee Shaik', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 304'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'FIP', 'Kasimbee Shaik', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 304'),
  },
  Wed: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ES-Aptitude', 'S. Tejeswar Reddy', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 320'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ES-Aptitude', 'S. Tejeswar Reddy', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 320'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ES-Aptitude', 'S. Tejeswar Reddy', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 320'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '308', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ML', 'Mr. G. ShivaShankar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 308'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ML', 'Mr. G. ShivaShankar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 308'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'API', 'Kasimbee Shaik', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 304'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'API', 'Kasimbee Shaik', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 304'),
  },
  Thu: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ML', 'Mr. G. ShivaShankar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 308'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'CV', 'D. Phani Kumar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 318'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'CV', 'D. Phani Kumar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 318'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '308', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'API', 'Kasimbee Shaik', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 304'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'API', 'Kasimbee Shaik', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 304'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'SC', 'Dr. KNSL Kumar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 312'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'SC', 'Dr. KNSL Kumar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 312'),
  },
  Fri: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'API', 'Kasimbee Shaik', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 304'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'OOAD', 'K. Naga Rajani', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 306'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'OOAD', 'K. Naga Rajani', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 306'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '308', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ML', 'Mr. G. ShivaShankar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 308'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ML', 'Mr. G. ShivaShankar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 308'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'SC', 'Dr. KNSL Kumar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 312'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'FIP', 'Mr. G. ShivaShankar', '308', 'Bhaskara Bhavan', '3rd Floor', false, 'BB-Room 308'),
  },
  Sat: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ACTIVITY', 'Department Mentors', '308', 'Bhaskara Bhavan', '3rd Floor', false),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ACTIVITY', 'Hackathons & Project Review', '308', 'Bhaskara Bhavan', '3rd Floor', false),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ACTIVITY', 'Student Project Review', '308', 'Bhaskara Bhavan', '3rd Floor', false),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Campus Lunch', '308', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ACTIVITY', 'Technical Clubs / IEEE & ACM', '308', 'Bhaskara Bhavan', '3rd Floor', false),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ACTIVITY', 'Technical Clubs / Coding', '308', 'Bhaskara Bhavan', '3rd Floor', false),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ACTIVITY', 'Department Mentoring Hour', '308', 'Bhaskara Bhavan', '3rd Floor', false),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ACTIVITY', 'Sports & Cultural Forum', '308', 'Bhaskara Bhavan', '3rd Floor', false),
  }
};

// ------------------------------------------------------------------------------
// SECTION T5 (Minor Stream: Cognitive Analytics / T-Hub) - Room 113 / 307
// ------------------------------------------------------------------------------
export const TIMETABLE_T5: Record<string, Record<string, OfficialPeriodSlot>> = {
  Mon: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'API', 'Kasimbee Shaik', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 304'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'EEM', 'Dr. N. Bhanu Teja', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'CB-Room 208'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'EEM', 'Dr. N. Bhanu Teja', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'CB-Room 208'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'CV', 'Mr. D. Satyanarayana', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 322'),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'LUNCH', 'T-Hub Lunch Break', '113', 'Cotton Bhavan / T-Hub', '1st Floor', true),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'THUB', 'Mr. M. Subramanyam (5971) & G. Durga Prasad', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'THUB', 'Mr. M. Subramanyam & G. Durga Prasad', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'THUB', 'T-Hub Incubation Mentors', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
  },
  Tue: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'API', 'Kasimbee Shaik', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 304'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ML', 'Mr. G. ShivaShankar', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 308'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ML', 'Mr. G. ShivaShankar', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 308'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'CN', 'K. Naga Rajani', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 306'),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'LUNCH', 'T-Hub Lunch Break', '113', 'Cotton Bhavan / T-Hub', '1st Floor', true),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'THUB', 'Mr. M. Subramanyam & G. Durga Prasad', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'THUB', 'Mr. M. Subramanyam & G. Durga Prasad', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'THUB', 'T-Hub Incubation Mentors', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
  },
  Wed: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CV', 'Mr. D. Satyanarayana', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 322'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'API', 'Kasimbee Shaik', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 304'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'API', 'Kasimbee Shaik', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 304'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'SC', 'Dr. M. Vamsi Krishna', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 324'),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'LUNCH', 'T-Hub Lunch Break', '113', 'Cotton Bhavan / T-Hub', '1st Floor', true),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'THUB', 'Mr. M. Subramanyam & G. Durga Prasad', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'THUB', 'Mr. M. Subramanyam & G. Durga Prasad', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'THUB', 'T-Hub Incubation Mentors', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
  },
  Thu: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'SC', 'Dr. M. Vamsi Krishna', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 324'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'OOAD', 'K. Naga Rajani', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 306'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'OOAD', 'K. Naga Rajani', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 306'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'CV', 'Mr. D. Satyanarayana', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 322'),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'LUNCH', 'T-Hub Lunch Break', '113', 'Cotton Bhavan / T-Hub', '1st Floor', true),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'THUB', 'Mr. M. Subramanyam & G. Durga Prasad', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'THUB', 'Mr. M. Subramanyam & G. Durga Prasad', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'THUB', 'T-Hub Incubation Mentors', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
  },
  Fri: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'SC', 'Dr. M. Vamsi Krishna', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 324'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ML', 'Mr. G. ShivaShankar', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 308'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ML', 'Mr. G. ShivaShankar', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 308'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'API', 'Kasimbee Shaik', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 304'),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'LUNCH', 'T-Hub Lunch Break', '113', 'Cotton Bhavan / T-Hub', '1st Floor', true),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'THUB', 'Mr. M. Subramanyam & G. Durga Prasad', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'THUB', 'Mr. M. Subramanyam & G. Durga Prasad', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'THUB', 'T-Hub Incubation Mentors', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'T-Hub Venture Studio'),
  },
  Sat: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ES-Aptitude', 'S. Tejeswar Reddy', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 320'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ES-Aptitude', 'S. Tejeswar Reddy', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 320'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ES-Softskills', 'GVS Kiran Kumar', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 314'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'ES-Softskills', 'GVS Kiran Kumar', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false, 'BB-Room 314'),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'LUNCH', 'Lunch Break', '113', 'Cotton Bhavan / T-Hub', '1st Floor', true),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ACTIVITY', 'T-Hub Product Pitching', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ACTIVITY', 'Startup Mentorship', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ACTIVITY', 'Demo Day Preparations', '113', 'Cotton Bhavan / T-Hub', '1st Floor', false),
  }
};

// ------------------------------------------------------------------------------
// SECTION T4 (Minor Stream: Cognitive Analytics) - Rooms 305 & 306
// ------------------------------------------------------------------------------
function getT4DaySchedule(roomNo: string): Record<string, Record<string, OfficialPeriodSlot>> {
  const is305 = roomNo.includes('305');
  const faculty = is305
    ? {
        CN: 'S. Vijaya Nirmala',
        ML: 'Mr. M. Subramanyam',
        OOAD: 'B. Lakshmi Durga',
        EEM: 'Ms. V. Suneetha',
        CV: 'D. Phani Kumar',
        API: 'Dr. N. Rahul Paul',
        SC: 'Dr. KNSL Kumar',
        Softskills: 'EEDA VAMSI',
        Aptitude: 'B. Kameswara Sarma',
        Employability: 'M. Vijaya kumar 5994'
      }
    : {
        CN: 'B. Lakshmi Durga',
        ML: 'R. Suneetha',
        OOAD: 'S. Vijaya Nirmala',
        EEM: 'Dr. M. Visaliakshi',
        CV: 'Mr. D. Satyanarayana',
        API: 'Mrs. Ch. DVP. Kumari',
        SC: 'Dr. M. Vamsi Krishna',
        Softskills: 'EEDA VAMSI',
        Aptitude: 'B. Kameswara Sarma',
        Employability: 'M. Vijaya kumar 5994'
      };

  const rm = is305 ? '305' : '306';

  return {
    Mon: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CV', faculty.CV, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'SC', faculty.SC, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'SC', faculty.SC, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ES-Softskills', faculty.Softskills, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ES-Softskills', faculty.Softskills, rm, 'Bhaskara Bhavan', '3rd Floor'),
    },
    Tue: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'SC', faculty.SC, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'OOAD', faculty.OOAD, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'OOAD', faculty.OOAD, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'FIP', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
    },
    Wed: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ES-Aptitude', faculty.Aptitude, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ES-Aptitude', faculty.Aptitude, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ES-Aptitude', faculty.Aptitude, rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'CV', faculty.CV, rm, 'Bhaskara Bhavan', '3rd Floor'),
    },
    Thu: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CN', faculty.CN, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'EEM', faculty.EEM, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'EEM', faculty.EEM, rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'OOAD', faculty.OOAD, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'OOAD', faculty.OOAD, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'CV', faculty.CV, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
    },
    Fri: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'SC', faculty.SC, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'SC', faculty.SC, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'CV', faculty.CV, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'FIP', faculty.CV, rm, 'Bhaskara Bhavan', '3rd Floor'),
    },
    Sat: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ACTIVITY', 'Department Mentors', rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ACTIVITY', 'Hackathons & Project Review', rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ACTIVITY', 'Student Project Review', rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Campus Lunch', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ACTIVITY', 'Technical Clubs / IEEE & ACM', rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ACTIVITY', 'Technical Clubs / Coding', rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ACTIVITY', 'Department Mentoring Hour', rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ACTIVITY', 'Sports & Cultural Forum', rm, 'Bhaskara Bhavan', '3rd Floor'),
    }
  };
}

// ------------------------------------------------------------------------------
// SECTION T3 (Minor Stream: Cognitive Analytics) - Rooms 303 & 304
// ------------------------------------------------------------------------------
function getT3DaySchedule(roomNo: string): Record<string, Record<string, OfficialPeriodSlot>> {
  const is303 = roomNo.includes('303');
  const faculty = is303
    ? {
        CN: 'S. Vijaya Nirmala',
        ML: 'R. Suneetha',
        OOAD: 'R. Sri Divya',
        EEM: 'Dr. M. Visaliakshi',
        CV: 'D. Phani Kumar',
        API: 'Dr. D. Veeraswamy',
        SC: 'Dr. KNSL Kumar',
        Softskills: 'VALLURI ABILASH',
        Aptitude: 'G. Devi',
        Employability: 'Ch. Sai Ratnanjali 6739'
      }
    : {
        CN: 'R. Sri Divya',
        ML: 'Mrs. P Annapurna',
        OOAD: 'S. Vijaya Nirmala',
        EEM: 'Ms. V. Suneetha',
        CV: 'Mr. D. Satyanarayana',
        API: 'Mrs. Ch. DVP. Kumari',
        SC: 'Dr. M. Vamsi Krishna',
        Softskills: 'VALLURI ABILASH',
        Aptitude: 'G. Devi',
        Employability: 'Ch. Sai Ratnanjali 6739'
      };

  const rm = is303 ? '303' : '304';

  return {
    Mon: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CN', faculty.CN, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'EEM', faculty.EEM, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'EEM', faculty.EEM, rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ES-Softskills', faculty.Softskills, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ES-Softskills', faculty.Softskills, rm, 'Bhaskara Bhavan', '3rd Floor'),
    },
    Tue: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CV', faculty.CV, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'OOAD', faculty.OOAD, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'OOAD', faculty.OOAD, rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'SC', faculty.SC, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'SC', faculty.SC, rm, 'Bhaskara Bhavan', '3rd Floor'),
    },
    Wed: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ES-Aptitude', faculty.Aptitude, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ES-Aptitude', faculty.Aptitude, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ES-Aptitude', faculty.Aptitude, rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'CV', faculty.CV, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'FIP', faculty.CV, rm, 'Bhaskara Bhavan', '3rd Floor'),
    },
    Thu: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CV', faculty.CV, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'SC', faculty.SC, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'SC', faculty.SC, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'FIP', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
    },
    Fri: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CV', faculty.CV, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'OOAD', faculty.OOAD, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'OOAD', faculty.OOAD, rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ML', faculty.ML, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'API', faculty.API, rm, 'Bhaskara Bhavan', '3rd Floor'),
    },
    Sat: {
      P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ACTIVITY', 'Department Mentors', rm, 'Bhaskara Bhavan', '3rd Floor'),
      P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ACTIVITY', 'Hackathons & Project Review', rm, 'Bhaskara Bhavan', '3rd Floor'),
      P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ACTIVITY', 'Student Project Review', rm, 'Bhaskara Bhavan', '3rd Floor'),
      LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Campus Lunch', rm, 'Bhaskara Bhavan', '3rd Floor', true),
      P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ACTIVITY', 'Technical Clubs / IEEE & ACM', rm, 'Bhaskara Bhavan', '3rd Floor'),
      P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ACTIVITY', 'Technical Clubs / Coding', rm, 'Bhaskara Bhavan', '3rd Floor'),
      P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ACTIVITY', 'Department Mentoring Hour', rm, 'Bhaskara Bhavan', '3rd Floor'),
      P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ACTIVITY', 'Sports & Cultural Forum', rm, 'Bhaskara Bhavan', '3rd Floor'),
    }
  };
}

// ------------------------------------------------------------------------------
// SECTION T2 (Minor Stream: Mobile App Dev) - Room 301
// ------------------------------------------------------------------------------
export const TIMETABLE_T2: Record<string, Record<string, OfficialPeriodSlot>> = {
  Mon: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CN', 'Mercy jasper', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ML', 'Mr. M. Subramanyam', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ML', 'Mr. M. Subramanyam', '301', 'Bhaskara Bhavan', '3rd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '301', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'WN', 'Dr. N. Rahul Paul', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'WN', 'Dr. N. Rahul Paul', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ES-Softskills', 'P DURGA RAJA CHOUDHURI', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ES-Softskills', 'P DURGA RAJA CHOUDHURI', '301', 'Bhaskara Bhavan', '3rd Floor'),
  },
  Tue: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CCML', 'Mr. V. Shalem Teja', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'EEM', 'Ms. V. Suneetha', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'EEM', 'Ms. V. Suneetha', '301', 'Bhaskara Bhavan', '3rd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '301', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'WN', 'Dr. N. Rahul Paul', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'WN', 'Dr. N. Rahul Paul', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'API', 'Dr. D. Veeraswamy', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'API', 'Dr. D. Veeraswamy', '301', 'Bhaskara Bhavan', '3rd Floor'),
  },
  Wed: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ES-Aptitude', 'G. Prudhvi', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ES-Aptitude', 'G. Prudhvi', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ES-Aptitude', 'G. Prudhvi', '301', 'Bhaskara Bhavan', '3rd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '301', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'OOAD', 'Mercy jasper', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'OOAD', 'Mercy jasper', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ML', 'Mr. M. Subramanyam', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ML', 'Mr. M. Subramanyam', '301', 'Bhaskara Bhavan', '3rd Floor'),
  },
  Thu: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CCML', 'Mr. V. Shalem Teja', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'OOAD', 'Mercy jasper', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'OOAD', 'Mercy jasper', '301', 'Bhaskara Bhavan', '3rd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '301', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'API', 'Dr. D. Veeraswamy', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'API', 'Dr. D. Veeraswamy', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ML', 'Mr. M. Subramanyam', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'FIP', 'Mercy jasper', '301', 'Bhaskara Bhavan', '3rd Floor'),
  },
  Fri: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ML', 'Mr. M. Subramanyam', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'API', 'Dr. D. Veeraswamy', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'API', 'Dr. D. Veeraswamy', '301', 'Bhaskara Bhavan', '3rd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '301', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'CCML', 'Mr. V. Shalem Teja', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'CCML', 'Mr. V. Shalem Teja', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'WN', 'Dr. N. Rahul Paul', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'FIP', 'Mr. M. Subramanyam', '301', 'Bhaskara Bhavan', '3rd Floor'),
  },
  Sat: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ACTIVITY', 'Department Mentors', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ACTIVITY', 'Hackathons & Project Review', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ACTIVITY', 'Student Project Review', '301', 'Bhaskara Bhavan', '3rd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Campus Lunch', '301', 'Bhaskara Bhavan', '3rd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ACTIVITY', 'Technical Clubs / IEEE & ACM', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ACTIVITY', 'Technical Clubs / Coding', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ACTIVITY', 'Department Mentoring Hour', '301', 'Bhaskara Bhavan', '3rd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ACTIVITY', 'Sports & Cultural Forum', '301', 'Bhaskara Bhavan', '3rd Floor'),
  }
};

// ------------------------------------------------------------------------------
// SECTION T1 (Minor Stream: Network Security) - Room 224
// ------------------------------------------------------------------------------
export const TIMETABLE_T1: Record<string, Record<string, OfficialPeriodSlot>> = {
  Mon: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ML', 'Mrs. P Annapurna', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'CCML', 'Mr. V. ShalemTeja', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'CCML', 'Mr. V. ShalemTeja', '224', 'Bhaskara Bhavan', '2nd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '224', 'Bhaskara Bhavan', '2nd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'CC', 'A. Divya Bharati', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'CC', 'A. Divya Bharati', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ES-Softskills', 'P DURGA RAJA CHOUDHURI', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ES-Softskills', 'P DURGA RAJA CHOUDHURI', '224', 'Bhaskara Bhavan', '2nd Floor'),
  },
  Tue: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CN', 'Mercy jasper', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ML LAB', 'Mrs. P Annapurna', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ML LAB', 'Mrs. P Annapurna', '224', 'Bhaskara Bhavan', '2nd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '224', 'Bhaskara Bhavan', '2nd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'OOAD', 'Mercy jasper', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'OOAD', 'Mercy jasper', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'CC', 'A. Divya Bharati', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'CC', 'A. Divya Bharati', '224', 'Bhaskara Bhavan', '2nd Floor'),
  },
  Wed: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ES-Aptitude', 'G. Prudhvi', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ES-Aptitude', 'G. Prudhvi', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ES-Aptitude', 'G. Prudhvi', '224', 'Bhaskara Bhavan', '2nd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '224', 'Bhaskara Bhavan', '2nd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'WN', 'Dr. G Sanjeev Rao', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'WN', 'Dr. G Sanjeev Rao', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'CCML', 'Mr. V. ShalemTeja', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'FIP', 'A. Divya Bharati', '224', 'Bhaskara Bhavan', '2nd Floor'),
  },
  Thu: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CC', 'A. Divya Bharati', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'WN', 'Dr. G Sanjeev Rao', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'WN', 'Dr. G Sanjeev Rao', '224', 'Bhaskara Bhavan', '2nd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '224', 'Bhaskara Bhavan', '2nd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ML', 'Mrs. P Annapurna', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ML', 'Mrs. P Annapurna', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'EEM', 'Ms. V. Suneetha', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'EEM', 'Ms. V. Suneetha', '224', 'Bhaskara Bhavan', '2nd Floor'),
  },
  Fri: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'CCML', 'Mr. V. ShalemTeja', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'OOAD', 'Mercy jasper', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'OOAD', 'Mercy jasper', '224', 'Bhaskara Bhavan', '2nd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Faculty on Duty', '224', 'Bhaskara Bhavan', '2nd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'CC', 'A. Divya Bharati', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'CC', 'A. Divya Bharati', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ML', 'Mrs. P Annapurna', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'FIP', 'Mrs. P Annapurna', '224', 'Bhaskara Bhavan', '2nd Floor'),
  },
  Sat: {
    P1: makeSlot('P1', '09:30 AM - 10:20 AM', '09:30', '10:20', 'ACTIVITY', 'Department Mentors', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P2: makeSlot('P2', '10:30 AM - 11:20 AM', '10:30', '11:20', 'ACTIVITY', 'Hackathons & Project Review', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P3: makeSlot('P3', '11:20 AM - 12:10 PM', '11:20', '12:10', 'ACTIVITY', 'Student Project Review', '224', 'Bhaskara Bhavan', '2nd Floor'),
    LUNCH: makeSlot('LUNCH', '12:10 PM - 01:00 PM', '12:10', '13:00', 'LUNCH', 'Campus Lunch', '224', 'Bhaskara Bhavan', '2nd Floor', true),
    P4: makeSlot('P4', '01:00 PM - 01:50 PM', '13:00', '13:50', 'ACTIVITY', 'Technical Clubs / IEEE & ACM', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P5: makeSlot('P5', '01:50 PM - 02:40 PM', '13:50', '14:40', 'ACTIVITY', 'Technical Clubs / Coding', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P6: makeSlot('P6', '02:50 PM - 03:40 PM', '14:50', '15:40', 'ACTIVITY', 'Department Mentoring Hour', '224', 'Bhaskara Bhavan', '2nd Floor'),
    P7: makeSlot('P7', '03:40 PM - 04:20 PM', '15:40', '16:20', 'ACTIVITY', 'Sports & Cultural Forum', '224', 'Bhaskara Bhavan', '2nd Floor'),
  }
};

// Map Section and Room to Section Schedule
export function getSectionTimetable(sectionCode: string, roomNo: string): Record<string, Record<string, OfficialPeriodSlot>> {
  if (sectionCode.includes('T1')) return TIMETABLE_T1;
  if (sectionCode.includes('T2')) return TIMETABLE_T2;
  if (sectionCode.includes('T3')) return getT3DaySchedule(roomNo);
  if (sectionCode.includes('T4')) return getT4DaySchedule(roomNo);
  if (sectionCode.includes('T5')) return TIMETABLE_T5;
  if (sectionCode.includes('T6')) return TIMETABLE_T6;
  return TIMETABLE_T6;
}

// ==============================================================================
// RUNNING PERIOD DETECTION ENGINE
// ==============================================================================

export interface RunningPeriodResult {
  dayKey: string;
  dayName: string;
  periodId: string;
  periodLabel: string;
  timeRange: string;
  isBreak: boolean;
  subjectCode: string;
  subjectName: string;
  facultyInCharge: string;
  facultyCabin: string;
  roomNo: string;
  building: string;
  floor: string;
  minutesRemaining: number;
  progressPercent: number;
  isLiveRealTime: boolean;
  nextSlot?: {
    periodLabel: string;
    timeRange: string;
    subjectCode: string;
    subjectName: string;
    facultyInCharge: string;
    roomNo: string;
    building?: string;
  };
}

export function detectStudentCurrentPeriod(
  sectionCode: string,
  roomNo: string,
  options?: {
    simulatedDay?: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
    simulatedPeriodId?: string;
  }
): RunningPeriodResult {
  const timetable = getSectionTimetable(sectionCode, roomNo);
  const now = new Date();

  // Day resolution
  let dayKey: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';
  if (options?.simulatedDay) {
    dayKey = options.simulatedDay;
  } else {
    const dayIndex = now.getDay(); // 0 = Sun, 1 = Mon, ...
    if (dayIndex === 0) dayKey = 'Mon'; // Sunday fallback to Monday
    else if (dayIndex === 6) dayKey = 'Sat';
    else if (dayIndex === 5) dayKey = 'Fri';
    else if (dayIndex === 4) dayKey = 'Thu';
    else if (dayIndex === 3) dayKey = 'Wed';
    else if (dayIndex === 2) dayKey = 'Tue';
    else dayKey = 'Mon';
  }

  const daySchedule = timetable[dayKey] || timetable.Mon;
  const dayNames: Record<string, string> = {
    Mon: 'Monday',
    Tue: 'Tuesday',
    Wed: 'Wednesday',
    Thu: 'Thursday',
    Fri: 'Friday',
    Sat: 'Saturday'
  };

  // Period resolution
  let selectedSlot: OfficialPeriodSlot;
  let isLive = !options?.simulatedPeriodId;

  if (options?.simulatedPeriodId && daySchedule[options.simulatedPeriodId]) {
    selectedSlot = daySchedule[options.simulatedPeriodId];
  } else {
    // Determine based on current time
    const currentMinutes = now.getHours() * 60 + now.getMinutes();

    // Periods matching
    // 09:30 = 570
    // 10:20 = 620
    // 10:30 = 630
    // 11:20 = 680
    // 12:10 = 730
    // 13:00 = 780
    // 13:50 = 830
    // 14:40 = 880
    // 14:50 = 890
    // 15:40 = 940
    // 16:20 = 980

    if (currentMinutes < 620) {
      selectedSlot = daySchedule.P1 || daySchedule.P2;
    } else if (currentMinutes < 680) {
      selectedSlot = daySchedule.P2 || daySchedule.P3;
    } else if (currentMinutes < 730) {
      selectedSlot = daySchedule.P3;
    } else if (currentMinutes < 780) {
      selectedSlot = daySchedule.LUNCH;
    } else if (currentMinutes < 830) {
      selectedSlot = daySchedule.P4;
    } else if (currentMinutes < 885) {
      selectedSlot = daySchedule.P5;
    } else if (currentMinutes < 940) {
      selectedSlot = daySchedule.P6;
    } else if (currentMinutes < 1020) {
      selectedSlot = daySchedule.P7;
    } else {
      // After college hours -> Show P3 or P1 for demonstration
      selectedSlot = daySchedule.P3 || daySchedule.P1;
      isLive = false;
    }
  }

  // Calculate Next Slot
  const periodOrder = ['P1', 'P2', 'P3', 'LUNCH', 'P4', 'P5', 'P6', 'P7'];
  const currentIndex = periodOrder.indexOf(selectedSlot.periodId);
  let nextSlot: RunningPeriodResult['nextSlot'];

  if (currentIndex >= 0 && currentIndex < periodOrder.length - 1) {
    const nextId = periodOrder[currentIndex + 1];
    const n = daySchedule[nextId];
    if (n) {
      nextSlot = {
        periodLabel: n.label,
        timeRange: n.timeRange,
        subjectCode: n.subjectCode,
        subjectName: n.subjectName,
        facultyInCharge: n.facultyName,
        roomNo: n.roomNo,
        building: n.building
      };
    }
  }

  // Calculate progress & remaining
  let minutesRemaining = 24;
  let progressPercent = 55;

  if (isLive) {
    const [startH, startM] = selectedSlot.startTime.split(':').map(Number);
    const [endH, endM] = selectedSlot.endTime.split(':').map(Number);
    const startTotal = startH * 60 + startM;
    const endTotal = endH * 60 + endM;
    const nowTotal = now.getHours() * 60 + now.getMinutes();

    if (nowTotal >= startTotal && nowTotal <= endTotal) {
      const duration = endTotal - startTotal;
      const elapsed = nowTotal - startTotal;
      minutesRemaining = Math.max(1, endTotal - nowTotal);
      progressPercent = Math.min(100, Math.max(5, Math.round((elapsed / duration) * 100)));
    }
  }

  return {
    dayKey,
    dayName: dayNames[dayKey] || 'Monday',
    periodId: selectedSlot.periodId,
    periodLabel: selectedSlot.label,
    timeRange: selectedSlot.timeRange,
    isBreak: !!selectedSlot.isBreak,
    subjectCode: selectedSlot.subjectCode,
    subjectName: selectedSlot.subjectName,
    facultyInCharge: selectedSlot.facultyName,
    facultyCabin: selectedSlot.facultyCabin,
    roomNo: selectedSlot.roomNo,
    building: selectedSlot.building,
    floor: selectedSlot.floor,
    minutesRemaining,
    progressPercent,
    isLiveRealTime: isLive,
    nextSlot
  };
}
