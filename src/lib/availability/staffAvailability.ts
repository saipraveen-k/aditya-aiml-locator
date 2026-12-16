import {
  Staff,
  StaffAssignment,
  StaffAvailability,
  StaffStatus,
  WeekdayKey,
} from '@/types/institutional';
import {
  DAY_FULL_NAMES,
  getKolkataNowSnapshot,
  INSTITUTIONAL_PERIODS,
} from '@/lib/timetable/engine';

export const STANDARD_LUNCH_SLOT_ID = 'S4'; // 12:10 PM - 01:10 PM

export const STATUS_META: Record<
  StaffStatus,
  { label: string; badgeClass: string; dotClass: string; description: string }
> = {
  IN_CLASS: {
    label: 'In Class',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40',
    dotClass: 'bg-emerald-500',
    description: 'Scheduled teaching, lab support, or programmer lab session in this period.',
  },
  FREE_HOUR: {
    label: 'Free Hour',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40',
    dotClass: 'bg-sky-500',
    description: 'Verified timetable has no teaching or duty assigned in this working period.',
  },
  BREAK: {
    label: 'On Break',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40',
    dotClass: 'bg-amber-500',
    description: 'Official lunch break or inter-period recess.',
  },
  IN_MEETING: {
    label: 'In Meeting',
    badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/40',
    dotClass: 'bg-indigo-500',
    description: 'Explicitly scheduled departmental or institutional meeting.',
  },
  ON_DUTY: {
    label: 'On Official Duty',
    badgeClass: 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/40',
    dotClass: 'bg-purple-500',
    description: 'Explicitly recorded official duty or examination assignment.',
  },
  SCHEDULE_UNKNOWN: {
    label: 'Schedule Unknown',
    badgeClass: 'bg-slate-500/15 text-slate-700 dark:text-slate-300 border-slate-400/50',
    dotClass: 'bg-slate-400',
    description: 'Timetable data is missing or unverified; cannot infer free hour.',
  },
  OFF_DUTY: {
    label: 'Off Duty',
    badgeClass: 'bg-zinc-500/15 text-zinc-700 dark:text-zinc-400 border-zinc-400/40',
    dotClass: 'bg-zinc-400',
    description: 'Outside configured institutional working hours (09:30 AM - 04:30 PM IST) or Sunday.',
  },
};

function isLunchForStaffOnSlot(staff: Staff, day: WeekdayKey, slotId: string): boolean {
  const entries = staff.weeklySchedule?.[day]?.[slotId] || [];
  if (entries.some((e) => e.type === 'BREAK')) return true;
  if (!staff.hasVerifiedTimetable) return false;
  // Standard institutional lunch is S4 (12:10-01:10) unless staff has an active class (e.g. VI-T5) in S4
  if (slotId === STANDARD_LUNCH_SLOT_ID) {
    const hasTeachingInS4 = entries.some(
      (e) => e.type === 'TEACHING' || e.type === 'LAB_SUPPORT' || e.type === 'PROGRAMMER_LAB'
    );
    return !hasTeachingInS4;
  }
  return false;
}

function isFreeForStaffOnSlot(staff: Staff, day: WeekdayKey, slotId: string): boolean {
  if (!staff.hasVerifiedTimetable) return false;
  if (isLunchForStaffOnSlot(staff, day, slotId)) return false;
  const entries = staff.weeklySchedule?.[day]?.[slotId] || [];
  return entries.length === 0;
}

export function calculateStaffAvailability(
  staff: Staff,
  options?: {
    simulatedDay?: WeekdayKey;
    simulatedSlotId?: string;
    referenceDate?: Date;
  }
): StaffAvailability {
  const clock = getKolkataNowSnapshot(options?.referenceDate);
  const isSimulated = Boolean(options?.simulatedDay || options?.simulatedSlotId);
  const day: WeekdayKey = options?.simulatedDay || clock.dayKey;
  const dayName = DAY_FULL_NAMES[day];

  const slotMeta =
    (options?.simulatedSlotId && INSTITUTIONAL_PERIODS.find((p) => p.id === options.simulatedSlotId)) ||
    clock.activeSlot ||
    INSTITUTIONAL_PERIODS[0];

  const rawEntries: StaffAssignment[] = staff.weeklySchedule?.[day]?.[slotMeta.id] || [];
  const activeWorkEntries = rawEntries.filter((e) => e.type !== 'BREAK');
  const meetingEntries = rawEntries.filter((e) => e.type === 'MEETING');
  const onDutyEntries = rawEntries.filter((e) => e.type === 'ON_DUTY');
  const breakEntries = rawEntries.filter((e) => e.type === 'BREAK');

  // Compute daily & weekly free periods (strictly verified timetables only, never counting lunch!)
  let dailyFreePeriods = 0;
  let remainingFreePeriodsToday = 0;
  let weeklyFreePeriods = 0;
  let continuousFreeBlockLength = 0;

  if (staff.hasVerifiedTimetable) {
    const currentIdx = INSTITUTIONAL_PERIODS.findIndex((p) => p.id === slotMeta.id);
    for (let i = 0; i < INSTITUTIONAL_PERIODS.length; i++) {
      const pid = INSTITUTIONAL_PERIODS[i].id;
      if (isFreeForStaffOnSlot(staff, day, pid)) {
        dailyFreePeriods++;
        if (i >= currentIdx) {
          remainingFreePeriodsToday++;
        }
      }
    }

    // Continuous free block starting at or spanning current slot
    if (currentIdx >= 0 && isFreeForStaffOnSlot(staff, day, slotMeta.id)) {
      continuousFreeBlockLength = 1;
      for (let i = currentIdx + 1; i < INSTITUTIONAL_PERIODS.length; i++) {
        if (isFreeForStaffOnSlot(staff, day, INSTITUTIONAL_PERIODS[i].id)) {
          continuousFreeBlockLength++;
        } else {
          break;
        }
      }
    }

    for (const d of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as WeekdayKey[]) {
      for (const p of INSTITUTIONAL_PERIODS) {
        if (isFreeForStaffOnSlot(staff, d, p.id)) {
          weeklyFreePeriods++;
        }
      }
    }
  }

  // Next scheduled assignment today
  let nextAssignment: StaffAssignment | null = null;
  let nextSlotLabel: string | null = null;
  const currentIdx = INSTITUTIONAL_PERIODS.findIndex((p) => p.id === slotMeta.id);
  if (staff.hasVerifiedTimetable && currentIdx >= 0) {
    for (let i = currentIdx + 1; i < INSTITUTIONAL_PERIODS.length; i++) {
      const nextPeriod = INSTITUTIONAL_PERIODS[i];
      const nextList = (staff.weeklySchedule?.[day]?.[nextPeriod.id] || []).filter((e) => e.type !== 'BREAK');
      if (nextList.length > 0) {
        nextAssignment = nextList[0];
        nextSlotLabel = `${nextPeriod.label} (${nextPeriod.timeRange})`;
        break;
      }
    }
  }

  // Status Classification (strict priority order)
  let status: StaffStatus;
  let statusReason = '';

  if (!isSimulated && (clock.isSunday || !clock.isWithinWorkingHours)) {
    if (!isSimulated && clock.isTransitionBreak) {
      status = staff.hasVerifiedTimetable ? 'BREAK' : 'SCHEDULE_UNKNOWN';
      statusReason = clock.transitionBreakLabel || 'Short transition break';
    } else {
      status = 'OFF_DUTY';
      statusReason = clock.isSunday
        ? 'Sunday — Institutional Holiday'
        : `Outside working hours (09:30 AM – 04:30 PM IST). Current IST: ${clock.timeFormatted}`;
    }
  } else if (!isSimulated && clock.isTransitionBreak) {
    status = 'BREAK';
    statusReason = clock.transitionBreakLabel || 'Short transition break';
  } else if (!staff.hasVerifiedTimetable) {
    status = 'SCHEDULE_UNKNOWN';
    statusReason = 'No individual timetable found in institutional workbooks; cannot infer free hour.';
  } else if (meetingEntries.length > 0) {
    status = 'IN_MEETING';
    statusReason = meetingEntries.map((m) => m.subjectName).join('; ');
  } else if (onDutyEntries.length > 0) {
    status = 'ON_DUTY';
    statusReason = onDutyEntries.map((m) => m.subjectName).join('; ');
  } else if (activeWorkEntries.length > 0) {
    status = 'IN_CLASS';
    statusReason = activeWorkEntries
      .map((a) => `${a.subjectCode}${a.section ? ` (${a.section})` : ''}`)
      .join(' + ');
  } else if (breakEntries.length > 0 || isLunchForStaffOnSlot(staff, day, slotMeta.id)) {
    status = 'BREAK';
    statusReason = 'Official Lunch Break (12:10 PM – 01:10 PM IST)';
  } else {
    status = 'FREE_HOUR';
    statusReason =
      continuousFreeBlockLength >= 2
        ? `Scheduled Free Hour (${continuousFreeBlockLength} consecutive free periods; physical presence unverified)`
        : 'Scheduled Free Hour (physical presence unverified)';
  }

  const primaryAssignment = activeWorkEntries[0] || null;
  const locationDisplay =
    status === 'IN_CLASS' && primaryAssignment
      ? primaryAssignment.room
        ? `Room ${primaryAssignment.room}${primaryAssignment.roomLabel ? ` (${primaryAssignment.roomLabel})` : ''}`
        : primaryAssignment.section
        ? `${primaryAssignment.section} (Room not specified in sheet)`
        : 'Classroom Scheduled (Room unspecified)'
      : status === 'BREAK'
      ? 'BREAK / LUNCH'
      : status === 'OFF_DUTY'
      ? 'OFF DUTY'
      : 'LOCATION UNKNOWN';

  const buildingDisplay =
    status === 'IN_CLASS' && primaryAssignment?.building
      ? primaryAssignment.building
      : 'LOCATION UNKNOWN';

  return {
    staff,
    day,
    dayName,
    slotId: slotMeta.id,
    periodLabel: slotMeta.label,
    timeRange: slotMeta.timeRange,
    isLiveRealTime: !isSimulated && clock.isWithinWorkingHours,
    status,
    statusLabel: STATUS_META[status].label,
    statusReason,
    currentAssignments: activeWorkEntries,
    primaryAssignment,
    nextAssignment,
    nextSlotLabel,
    remainingFreePeriodsToday,
    dailyFreePeriods,
    weeklyFreePeriods,
    continuousFreeBlockLength,
    locationDisplay,
    buildingDisplay,
    isPhysicalLocationVerified: false,
  };
}

export interface FreeHourIntelligenceSummary {
  totalStaff: number;
  verifiedScheduleStaff: number;
  unknownScheduleStaff: number;
  currentlyInClassCount: number;
  currentlyFreeHourCount: number;
  currentlyOnBreakCount: number;
  currentlyOffDutyCount: number;
  continuousFreeStaff: StaffAvailability[];
  withUpcomingClassStaff: StaffAvailability[];
  byCategory: Array<{ category: string; freeCount: number; totalCount: number }>;
  byDepartment: Array<{ department: string; freeCount: number; totalCount: number }>;
}

export function computeFreeHourIntelligence(availabilities: StaffAvailability[]): FreeHourIntelligenceSummary {
  const freeList = availabilities.filter((a) => a.status === 'FREE_HOUR');
  const continuousFreeStaff = freeList.filter((a) => a.continuousFreeBlockLength >= 2);
  const withUpcomingClassStaff = freeList.filter((a) => a.nextAssignment !== null);

  const catMap = new Map<string, { free: number; total: number }>();
  const deptMap = new Map<string, { free: number; total: number }>();

  for (const a of availabilities) {
    const cat = a.staff.category;
    const cEntry = catMap.get(cat) || { free: 0, total: 0 };
    cEntry.total++;
    if (a.status === 'FREE_HOUR') cEntry.free++;
    catMap.set(cat, cEntry);

    const dept = a.staff.department || 'Department of AIML';
    const dEntry = deptMap.get(dept) || { free: 0, total: 0 };
    dEntry.total++;
    if (a.status === 'FREE_HOUR') dEntry.free++;
    deptMap.set(dept, dEntry);
  }

  return {
    totalStaff: availabilities.length,
    verifiedScheduleStaff: availabilities.filter((a) => a.staff.hasVerifiedTimetable).length,
    unknownScheduleStaff: availabilities.filter((a) => a.status === 'SCHEDULE_UNKNOWN').length,
    currentlyInClassCount: availabilities.filter((a) => a.status === 'IN_CLASS').length,
    currentlyFreeHourCount: freeList.length,
    currentlyOnBreakCount: availabilities.filter((a) => a.status === 'BREAK').length,
    currentlyOffDutyCount: availabilities.filter((a) => a.status === 'OFF_DUTY').length,
    continuousFreeStaff,
    withUpcomingClassStaff,
    byCategory: Array.from(catMap.entries()).map(([category, v]) => ({
      category,
      freeCount: v.free,
      totalCount: v.total,
    })),
    byDepartment: Array.from(deptMap.entries()).map(([department, v]) => ({
      department,
      freeCount: v.free,
      totalCount: v.total,
    })),
  };
}
