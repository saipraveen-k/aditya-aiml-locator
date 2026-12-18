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

/** Timetable short codes whose faculty is listed under a longer subject title in the master workbook. */
const SUBJECT_CODE_ALIASES: Record<string, string | string[]> = {
  WADUMERNS: 'MERN',
  JP: 'JAVA',
  DM: 'DISCRETEMATHEMATICS',
  DMI: 'DATAMINING',
  FDS: 'DATASCIENCE',
  FF: 'FLUTTER',
  CSE: 'CYBERSECURITYESSENTIALS',
  CUD: 'DEVOPS',
  LP: 'LANGUAGEPROCESSOR',
  DL: 'DEEPLEARNING',
  DV: 'DATAVISUALIZATION',
  AIC: 'CHATBOT',
  NLPPE: 'NLP',
  EH: 'ETHICAL',
  SCT: 'SECURECODING',
  SPM: 'SOFTWAREPROJECT',
  OS: 'OPERATINGSYSTEMS',
  // Timetable headers spell these several ways: "Softskills", "Employability SS", "Employability-APT"
  ESS: ['SOFTSKILLS', 'EMPLOYABILITYSS'],
  EAPT: ['APTITUDE', 'EMPLOYABILITYAPT'],
  ESIII: ['EMPLOYABILITYSKILLSIII', 'APTITUDE'],
};

const normalizeSubject = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, '');

/**
 * Matches from most to least specific. Substring checks are limited to strings of 4+ characters, because
 * short codes occur inside unrelated titles ("ESS" is in "Cyber Security ESSentials").
 */
function matchFacultyForSubject<T>(facultyBySubject: Record<string, T>, entry: TimetableEntry): T | undefined {
  const code = normalizeSubject(entry.subjectCode);
  const title = normalizeSubject(entry.subjectName);
  const aliasValue = SUBJECT_CODE_ALIASES[code];
  const aliases = aliasValue ? (Array.isArray(aliasValue) ? aliasValue : [aliasValue]) : [];
  const candidates = Object.entries(facultyBySubject)
    .map(([subject, info]) => ({ key: normalizeSubject(subject), info }))
    .filter((c) => c.key);
  const overlaps = (x: string, y: string) =>
    Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x));

  const hit =
    candidates.find((c) => c.key === code || c.key === title) ||
    aliases.map((a) => candidates.find((c) => c.key.includes(a))).find(Boolean) ||
    candidates.find((c) => overlaps(c.key, title)) ||
    candidates.find((c) => overlaps(c.key, code)) ||
    (code === '103' ? candidates.find((c) => c.key.includes('103')) : undefined);
  return hit?.info;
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

  const info = matchFacultyForSubject(matchedClassroom.facultyBySubject || {}, entry);
  if (info) {
    return {
      facultyName: info.facultyName,
      facultyId: info.facultyId,
      roomNo: matchedClassroom.roomNo,
      building: matchedClassroom.building,
      floor: matchedClassroom.floor,
    };
  }

  return {
    facultyName: entry.isActivity ? 'Department Activity Mentors' : entry.isFree ? 'No faculty scheduled' : 'Assigned Faculty',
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

  // Outside 09:30-16:30 IST or on Sunday no period is running, so never present one as current
  if (isOffDuty) {
    const firstPeriod = INSTITUTIONAL_PERIODS[0];
    const firstEntry = section.days[dayKey]?.[firstPeriod.id];
    const startsLaterToday = !clock.isSunday && clock.minutesSinceMidnight < toMinutes(firstPeriod.start);
    const first = resolveFacultyForEntry(section, firstEntry, classCode, assignedRoom);
    return {
      dayKey,
      dayName: clock.dayName,
      slotId: slotMeta.id,
      periodLabel: 'Outside Working Hours',
      timeRange: clock.timeFormatted,
      isBreak: false,
      isFree: false,
      isOffDuty: true,
      isTimetableMissing: false,
      subjectCode: 'OFF HOURS',
      subjectName: 'No class in session (classes run Mon-Sat, 9:30 AM - 4:30 PM)',
      facultyInCharge: 'None at this time',
      facultyId: '',
      roomNo: first.roomNo,
      building: first.building,
      floor: first.floor,
      minutesRemaining: 0,
      progressPercent: 0,
      isLiveRealTime: false,
      nextSlot:
        startsLaterToday && firstEntry && !firstEntry.isFree
          ? {
              periodLabel: firstPeriod.label,
              timeRange: firstPeriod.timeRange,
              subjectCode: firstEntry.subjectCode,
              subjectName: firstEntry.subjectName,
              facultyInCharge: first.facultyName,
              roomNo: first.roomNo,
              building: first.building,
            }
          : undefined,
    };
  }

  const daySchedule = section.days[dayKey] || {};
  const entry = daySchedule[slotMeta.id];

  // If in transition break during live mode
  if (!isSimulated && clock.isTransitionBreak && clock.transitionBreakLabel) {
    const now = clock.minutesSinceMidnight;
    const breakStart = Math.max(...INSTITUTIONAL_PERIODS.map((p) => toMinutes(p.end)).filter((m) => m <= now));
    const breakEnd = Math.min(...INSTITUTIONAL_PERIODS.map((p) => toMinutes(p.start)).filter((m) => m > now));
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
      minutesRemaining: breakEnd - now,
      progressPercent: Math.round(((now - breakStart) / (breakEnd - breakStart)) * 100),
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
