import {
  AcademicSection,
  AcademicSemester,
  TimetableEntry,
  TimetablePeriod,
  WeekdayKey,
} from '@/types/institutional';

export const INSTITUTIONAL_TIMEZONE = 'Asia/Kolkata';

export const INSTITUTIONAL_PERIODS: TimetablePeriod[] = [
  { id: 'S1', periodNo: 1, label: 'Period 1', start: '09:30', end: '10:20', timeRange: '09:30 AM - 10:20 AM' },
  { id: 'S2', periodNo: 2, label: 'Period 2', start: '10:20', end: '11:10', timeRange: '10:20 AM - 11:10 AM' },
  { id: 'S3', periodNo: 3, label: 'Period 3', start: '11:20', end: '12:10', timeRange: '11:20 AM - 12:10 PM' },
  { id: 'S4', periodNo: 4, label: 'Slot 4 (12:10 - 01:10)', start: '12:10', end: '13:10', timeRange: '12:10 PM - 01:10 PM' },
  { id: 'S5', periodNo: 5, label: 'Period 5 (01:10 - 02:00)', start: '13:10', end: '14:00', timeRange: '01:10 PM - 02:00 PM' },
  { id: 'S6', periodNo: 6, label: 'Period 6 (02:00 - 02:50)', start: '14:00', end: '14:50', timeRange: '02:00 PM - 02:50 PM' },
  { id: 'S7', periodNo: 7, label: 'Period 7 (03:00 - 03:50)', start: '15:00', end: '15:50', timeRange: '03:00 PM - 03:50 PM' },
  { id: 'S8', periodNo: 8, label: 'Period 8 (03:50 - 04:30)', start: '15:50', end: '16:30', timeRange: '03:50 PM - 04:30 PM' },
];

export const DAYS_LIST: Array<{ key: WeekdayKey; full: string }> = [
  { key: 'Mon', full: 'Monday' },
  { key: 'Tue', full: 'Tuesday' },
  { key: 'Wed', full: 'Wednesday' },
  { key: 'Thu', full: 'Thursday' },
  { key: 'Fri', full: 'Friday' },
  { key: 'Sat', full: 'Saturday' },
];

export const DAY_FULL_NAMES: Record<WeekdayKey, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
};

export interface KolkataClockSnapshot {
  dayKey: WeekdayKey;
  dayName: string;
  isSunday: boolean;
  minutesSinceMidnight: number;
  timeFormatted: string;
  dateFormatted: string;
  activeSlot: TimetablePeriod | null;
  isWithinWorkingHours: boolean;
  isTransitionBreak: boolean;
  transitionBreakLabel: string | null;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/**
 * Resolves the exact current wall-clock time in Asia/Kolkata (IST),
 * independent of browser or server host timezone.
 */
export function getKolkataNowSnapshot(referenceDate: Date = new Date()): KolkataClockSnapshot {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: INSTITUTIONAL_TIMEZONE,
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(referenceDate);

  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }

  const weekdayShort = map.weekday || 'Mon';
  const isSunday = weekdayShort.toLowerCase().startsWith('sun');
  const dayKey: WeekdayKey = isSunday
    ? 'Mon'
    : (['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].find((d) =>
        weekdayShort.toLowerCase().startsWith(d.toLowerCase())
      ) as WeekdayKey) || 'Mon';

  let hour = parseInt(map.hour || '9', 10);
  if (hour === 24) hour = 0;
  const minute = parseInt(map.minute || '0', 10);
  const minutesSinceMidnight = hour * 60 + minute;

  const timeFormatted = new Intl.DateTimeFormat('en-US', {
    timeZone: INSTITUTIONAL_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(referenceDate);

  const dateFormatted = new Intl.DateTimeFormat('en-GB', {
    timeZone: INSTITUTIONAL_TIMEZONE,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(referenceDate);

  const workStart = toMinutes('09:30'); // 570
  const workEnd = toMinutes('16:30');   // 990
  const isWithinWorkingHours = !isSunday && minutesSinceMidnight >= workStart && minutesSinceMidnight < workEnd;

  let activeSlot: TimetablePeriod | null = null;
  for (const slot of INSTITUTIONAL_PERIODS) {
    const s = toMinutes(slot.start);
    const e = toMinutes(slot.end);
    if (minutesSinceMidnight >= s && minutesSinceMidnight < e) {
      activeSlot = slot;
      break;
    }
  }

  let isTransitionBreak = false;
  let transitionBreakLabel: string | null = null;
  if (isWithinWorkingHours && !activeSlot) {
    if (minutesSinceMidnight >= toMinutes('11:10') && minutesSinceMidnight < toMinutes('11:20')) {
      isTransitionBreak = true;
      transitionBreakLabel = 'Morning Short Break (11:10 AM - 11:20 AM)';
    } else if (minutesSinceMidnight >= toMinutes('14:50') && minutesSinceMidnight < toMinutes('15:00')) {
      isTransitionBreak = true;
      transitionBreakLabel = 'Afternoon Short Break (02:50 PM - 03:00 PM)';
    }
  }

  return {
    dayKey,
    dayName: isSunday ? 'Sunday' : DAY_FULL_NAMES[dayKey],
    isSunday,
    minutesSinceMidnight,
    timeFormatted,
    dateFormatted,
    activeSlot,
    isWithinWorkingHours,
    isTransitionBreak,
    transitionBreakLabel,
  };
}

export interface StudentRunningPeriodResult {
  dayKey: WeekdayKey;
  dayName: string;
  slotId: string;
  periodLabel: string;
  timeRange: string;
  isBreak: boolean;
  isFree: boolean;
  isOffDuty: boolean;
  isTimetableMissing: boolean;
  subjectCode: string;
  subjectName: string;
  facultyInCharge: string;
  facultyId: string;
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

/**
 * Finds the best matching faculty for a given subject entry in a section's classroom.
 */
function resolveFacultyForEntry(
  section: AcademicSection | undefined,
  entry: TimetableEntry | undefined,
  classCode: string,
  assignedRoom: string
): { facultyName: string; facultyId: string; roomNo: string; building: string; floor: string } {
  if (!section || !entry) {
    return {
      facultyName: 'Unassigned',
      facultyId: '',
      roomNo: assignedRoom || 'Unassigned',
      building: 'Bhaskara Bhavan',
      floor: '',
    };
  }

  const classrooms = section.classrooms || [];
  const matchedClassroom =
    classrooms.find((c) => c.classCode === classCode || c.roomNo === assignedRoom) || classrooms[0];

  if (!matchedClassroom) {
    return {
      facultyName: entry.isBreak ? 'Campus Lunch Recess' : 'Department Faculty',
      facultyId: '',
      roomNo: assignedRoom || 'Unassigned',
      building: 'Bhaskara Bhavan',
      floor: '',
    };
  }

  if (entry.isBreak) {
    return {
      facultyName: 'Lunch Recess',
      facultyId: '',
      roomNo: matchedClassroom.roomNo,
      building: matchedClassroom.building,
      floor: matchedClassroom.floor,
    };
  }

  const codeNorm = entry.subjectCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const titleNorm = entry.subjectName.toUpperCase().replace(/[^A-Z0-9]/g, '');

  for (const [subjTitle, info] of Object.entries(matchedClassroom.facultyBySubject || {})) {
    const kNorm = subjTitle.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (
      kNorm.includes(codeNorm) ||
      codeNorm.includes(kNorm) ||
      kNorm.includes(titleNorm) ||
      titleNorm.includes(kNorm) ||
      (codeNorm === 'WADUMERNS' && kNorm.includes('MERN')) ||
      (codeNorm === 'JP' && kNorm.includes('JAVA')) ||
      (codeNorm === 'DM' && kNorm.includes('DISCRETEMATHEMATICS')) ||
      (codeNorm === 'DMI' && kNorm.includes('DATAMINING')) ||
      (codeNorm === 'FDS' && kNorm.includes('DATASCIENCE')) ||
      (codeNorm === 'FF' && kNorm.includes('FLUTTER')) ||
      (codeNorm === 'CSE' && kNorm.includes('CYBERSECURITYESSENTIALS')) ||
      (codeNorm === 'CUD' && kNorm.includes('DEVOPS')) ||
      (codeNorm === 'LP' && kNorm.includes('LANGUAGEPROCESSOR')) ||
      (codeNorm === 'DL' && kNorm.includes('DEEPLEARNING')) ||
      (codeNorm === 'DV' && kNorm.includes('DATAVISUALIZATION')) ||
      (codeNorm === 'AIC' && kNorm.includes('CHATBOT')) ||
      (codeNorm === 'NLPPE' && kNorm.includes('NLP')) ||
      (codeNorm === 'EH' && kNorm.includes('ETHICAL')) ||
      (codeNorm === 'SCT' && kNorm.includes('SECURECODING')) ||
      (codeNorm === 'SPM' && kNorm.includes('SOFTWAREPROJECT')) ||
      (codeNorm === 'OS' && kNorm.includes('OPERATINGSYSTEMS')) ||
      (codeNorm === 'ESS' && kNorm.includes('SOFTSKILLS')) ||
      ((codeNorm === 'EAPT' || codeNorm === 'ESIII') && kNorm.includes('APTITUDE')) ||
      (codeNorm === '103' && kNorm.includes('103'))
    ) {
      return {
        facultyName: info.facultyName,
        facultyId: info.facultyId,
        roomNo: matchedClassroom.roomNo,
        building: matchedClassroom.building,
        floor: matchedClassroom.floor,
      };
    }
  }

  return {
    facultyName: entry.isActivity ? 'Department Activity Mentors' : 'Assigned Faculty',
    facultyId: '',
    roomNo: matchedClassroom.roomNo,
    building: matchedClassroom.building,
    floor: matchedClassroom.floor,
  };
}

/**
 * Semester-aware student period detector supporting both IV and VI semesters.
 */
export function detectSemesterStudentPeriod(
  sections: AcademicSection[],
  semester: AcademicSemester,
  ttCode: string,
  classCode: string,
  assignedRoom: string,
  options?: {
    simulatedDay?: WeekdayKey;
    simulatedSlotId?: string;
    referenceDate?: Date;
  }
): StudentRunningPeriodResult {
  const clock = getKolkataNowSnapshot(options?.referenceDate);
  const isSimulated = Boolean(options?.simulatedDay || options?.simulatedSlotId);
  const dayKey: WeekdayKey = options?.simulatedDay || clock.dayKey;

  const section = sections.find(
    (s) => s.semester === semester && (s.ttCode === ttCode || s.sectionKey === `${semester}-${ttCode}`)
  );

  // Determine slot
  let slotMeta: TimetablePeriod =
    (options?.simulatedSlotId && INSTITUTIONAL_PERIODS.find((p) => p.id === options.simulatedSlotId)) ||
    clock.activeSlot ||
    INSTITUTIONAL_PERIODS[0];

  const isOffDuty = !isSimulated && (!clock.isWithinWorkingHours && !clock.isTransitionBreak);

  if (!section) {
    return {
      dayKey,
      dayName: DAY_FULL_NAMES[dayKey],
      slotId: slotMeta.id,
      periodLabel: slotMeta.label,
      timeRange: slotMeta.timeRange,
      isBreak: false,
      isFree: false,
      isOffDuty,
      isTimetableMissing: true,
      subjectCode: 'UNMAPPED',
      subjectName: `Timetable Not Mapped (${semester} Sem)`,
      facultyInCharge: 'Not Assigned in Master Timetable',
      facultyId: '',
      roomNo: assignedRoom || 'Unassigned',
      building: 'Unknown',
      floor: '',
      minutesRemaining: 0,
      progressPercent: 0,
      isLiveRealTime: !isSimulated && clock.isWithinWorkingHours,
    };
  }

  const daySchedule = section.days[dayKey] || {};
  const entry = daySchedule[slotMeta.id];

  // If in transition break during live mode
  if (!isSimulated && clock.isTransitionBreak && clock.transitionBreakLabel) {
    return {
      dayKey,
      dayName: clock.dayName,
      slotId: 'BREAK',
      periodLabel: 'Transition Break',
      timeRange: clock.transitionBreakLabel,
      isBreak: true,
      isFree: false,
      isOffDuty: false,
      isTimetableMissing: false,
      subjectCode: 'BREAK',
      subjectName: clock.transitionBreakLabel,
      facultyInCharge: 'Short Recess',
      facultyId: '',
      roomNo: assignedRoom || section.classrooms[0]?.roomNo || 'Campus',
      building: section.classrooms[0]?.building || 'Bhaskara Bhavan',
      floor: section.classrooms[0]?.floor || '',
      minutesRemaining: 5,
      progressPercent: 50,
      isLiveRealTime: true,
    };
  }

  const resolved = resolveFacultyForEntry(section, entry, classCode, assignedRoom);

  // Compute next slot
  const idx = INSTITUTIONAL_PERIODS.findIndex((p) => p.id === slotMeta.id);
  let nextSlot: StudentRunningPeriodResult['nextSlot'];
  if (idx >= 0 && idx < INSTITUTIONAL_PERIODS.length - 1) {
    const nextMeta = INSTITUTIONAL_PERIODS[idx + 1];
    const nextEntry = daySchedule[nextMeta.id];
    if (nextEntry && !nextEntry.isFree) {
      const nextFac = resolveFacultyForEntry(section, nextEntry, classCode, assignedRoom);
      nextSlot = {
        periodLabel: nextMeta.label,
        timeRange: nextMeta.timeRange,
        subjectCode: nextEntry.subjectCode,
        subjectName: nextEntry.subjectName,
        facultyInCharge: nextFac.facultyName,
        roomNo: nextFac.roomNo,
        building: nextFac.building,
      };
    }
  }

  // Compute live progress
  let minutesRemaining = 25;
  let progressPercent = 50;
  if (!isSimulated && clock.activeSlot) {
    const s = toMinutes(slotMeta.start);
    const e = toMinutes(slotMeta.end);
    minutesRemaining = Math.max(1, e - clock.minutesSinceMidnight);
    progressPercent = Math.min(100, Math.max(5, Math.round(((clock.minutesSinceMidnight - s) / (e - s)) * 100)));
  }

  return {
    dayKey,
    dayName: DAY_FULL_NAMES[dayKey],
    slotId: slotMeta.id,
    periodLabel: entry?.isBreak ? 'Lunch Break' : slotMeta.label,
    timeRange: slotMeta.timeRange,
    isBreak: Boolean(entry?.isBreak),
    isFree: Boolean(entry?.isFree),
    isOffDuty,
    isTimetableMissing: false,
    subjectCode: entry?.subjectCode || 'FREE',
    subjectName: entry?.subjectName || 'Free / Unscheduled Period',
    facultyInCharge: resolved.facultyName,
    facultyId: resolved.facultyId,
    roomNo: resolved.roomNo,
    building: resolved.building,
    floor: resolved.floor,
    minutesRemaining,
    progressPercent,
    isLiveRealTime: !isSimulated && clock.isWithinWorkingHours,
    nextSlot,
  };
}
