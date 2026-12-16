// Lightweight Type & Period Compatibility Layer
// Institutional records are hydrated securely via InstitutionalDataContext (/api/institutional/bootstrap).
import type {
  Student,
  UserAccount,
  SubjectAttendance,
  DigitalTelemetry,
  DiscrepancyInfo,
} from '@/types/institutional';
import { INSTITUTIONAL_PERIODS } from '@/lib/timetable/engine';
import { findStudentInRoster } from '@/lib/search/institutionalSearch';

export type {
  Student,
  UserAccount,
  SubjectAttendance,
  DigitalTelemetry,
  DiscrepancyInfo,
};

export interface TimetableSlot {
  periodId: string;
  periodNumber: number | string;
  timeRange: string;
  subjectCode: string;
  subjectName: string;
  roomNo: string;
  building: string;
  floor: string;
  roomType: 'Lecture Hall' | 'Computer Lab' | 'Seminar Hall' | 'Library' | 'Cafeteria';
  facultyInCharge: string;
  facultyCabin: string;
  isBreak?: boolean;
}

export const PERIODS_CONFIG = INSTITUTIONAL_PERIODS.map((p) => ({
  id: p.id,
  label: p.label,
  timeRange: p.timeRange,
  start: p.start,
  end: p.end,
}));

// Empty client-bundle fallback; live data is provided by useInstitutionalData().
export const MOCK_STUDENTS: Student[] = [];
export const MOCK_USERS: Record<string, UserAccount> = {};

export function findStudent(query: string, list: Student[] = MOCK_STUDENTS): Student | undefined {
  return findStudentInRoster(list, query);
}
