import type { AcademicSemester } from '@/types/institutional';

/** IV semester students are in their 2nd year (II B.Tech), VI semester students in their 3rd (III B.Tech). */
export const YEAR_GROUPS: ReadonlyArray<{
  semester: AcademicSemester;
  year: string;
  label: string;
  degreeYear: string;
}> = [
  { semester: 'IV', year: '2nd Year', label: '2nd Year • IV Semester', degreeYear: 'II B.Tech' },
  { semester: 'VI', year: '3rd Year', label: '3rd Year • VI Semester', degreeYear: 'III B.Tech' },
];

/** Short label for filters and pickers, e.g. "2nd Year • Sem IV". */
export function semesterYearLabel(semester: string): string {
  const group = YEAR_GROUPS.find((g) => g.semester === semester);
  return group ? `${group.year} • Sem ${semester}` : `Sem ${semester}`;
}
