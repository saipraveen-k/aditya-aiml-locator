// Compatibility wrapper around the Semester-Aware Timetable Engine (src/lib/timetable/engine.ts)
import {
  INSTITUTIONAL_PERIODS,
  detectSemesterStudentPeriod,
  StudentRunningPeriodResult,
} from '@/lib/timetable/engine';
import type { AcademicSection, AcademicSemester, WeekdayKey } from '@/types/institutional';

export const OFFICIAL_PERIOD_TIMINGS = INSTITUTIONAL_PERIODS.map((p) => ({
  id: p.id,
  label: p.label,
  timeRange: p.timeRange,
  start: p.start,
  end: p.end,
  isBreak: p.id === 'S4',
}));

export type RunningPeriodResult = StudentRunningPeriodResult;

export function detectStudentCurrentPeriod(
  sections: AcademicSection[],
  semester: AcademicSemester,
  ttCode: string,
  classCode: string,
  roomNo: string,
  options?: {
    simulatedDay?: WeekdayKey;
    simulatedPeriodId?: string;
  }
): RunningPeriodResult {
  return detectSemesterStudentPeriod(sections, semester, ttCode, classCode, roomNo, {
    simulatedDay: options?.simulatedDay,
    simulatedSlotId: options?.simulatedPeriodId,
  });
}
