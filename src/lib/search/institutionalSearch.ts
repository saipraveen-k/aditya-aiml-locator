import { Staff, Student } from '@/types/institutional';

export function searchStaffMembers(
  staffList: Staff[],
  query: string,
  filters?: {
    department?: string;
    category?: string;
    semester?: string;
    section?: string;
    room?: string;
  }
): Staff[] {
  const q = query.trim().toLowerCase();

  return staffList.filter((s) => {
    if (filters?.department && filters.department !== 'ALL' && s.department !== filters.department) {
      return false;
    }
    if (filters?.category && filters.category !== 'ALL' && s.category !== filters.category) {
      return false;
    }
    if (filters?.semester && filters.semester !== 'ALL' && !s.assignedSemesters.includes(filters.semester)) {
      return false;
    }
    if (
      filters?.section &&
      filters.section !== 'ALL' &&
      !s.assignedSections.some((sec) => sec.toLowerCase().includes(filters.section!.toLowerCase()))
    ) {
      return false;
    }
    if (
      filters?.room &&
      filters.room !== 'ALL' &&
      !s.assignedClassrooms.some((r) => r.toLowerCase().includes(filters.room!.toLowerCase()))
    ) {
      return false;
    }

    if (!q) return true;

    return (
      s.name.toLowerCase().includes(q) ||
      s.empId.toLowerCase().includes(q) ||
      s.designation.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q) ||
      s.teachingSubjects.some((sub) => sub.toLowerCase().includes(q)) ||
      s.assignedSections.some((sec) => sec.toLowerCase().includes(q)) ||
      s.assignedClassrooms.some((rm) => rm.toLowerCase().includes(q)) ||
      s.assignedSemesters.some((sem) => sem.toLowerCase() === q) ||
      s.sourceNames.some((alias) => alias.toLowerCase().includes(q))
    );
  });
}

/** Staff member whose employee ID or full name is exactly the query. */
export function findExactStaffMember(staffList: Staff[], query: string): Staff | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return staffList.find(
    (s) =>
      s.empId.toLowerCase() === q ||
      s.name.toLowerCase() === q ||
      s.sourceNames.some((alias) => alias.toLowerCase() === q)
  );
}

export function findStudentInRoster(students: Student[], query: string): Student | undefined {
  if (!query || !query.trim()) return undefined;
  const cleanQuery = query.trim().toLowerCase();

  // 1. Exact Roll No Match
  const exactRoll = students.find((s) => s.rollNo.toLowerCase() === cleanQuery);
  if (exactRoll) return exactRoll;

  // 2. Exact Name Match
  const exactName = students.find((s) => s.name.toLowerCase() === cleanQuery);
  if (exactName) return exactName;

  // 3. Section such as "T3(CA1)", "IV T3(CA1)" or "VI-T5"
  const compact = (v: string) => v.toLowerCase().replace(/[^a-z0-9]/g, '');
  const sectionQuery = compact(cleanQuery.replace(/^section\s+/, ''));
  const sectionMatch =
    sectionQuery.length >= 2
      ? students.find((s) =>
          [s.section, `${s.semester}${s.section}`, s.ttCode, `${s.semester}${s.ttCode}`].some(
            (v) => Boolean(v) && compact(v) === sectionQuery
          )
        )
      : undefined;
  if (sectionMatch) return sectionMatch;

  // 4. Roll Number Suffix or Substring
  const rollMatch = students.find(
    (s) => s.rollNo.toLowerCase().endsWith(cleanQuery) || s.rollNo.toLowerCase().includes(cleanQuery)
  );
  if (rollMatch) return rollMatch;

  // 5. Natural Language Extraction
  const stopWords = new Set([
    'where', 'is', 'locate', 'find', 'right', 'now', 'student', 'the', 'can', 'you', 'show', 'me', 'tell', 'about', 'who',
  ]);
  const tokens = cleanQuery
    .replace(/[?.,!]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !stopWords.has(w));

  // Every name token must match before falling back to any single one, so "naga bhargavi" finds that person
  if (tokens.length > 1) {
    const matchByAllTokens = students.find((s) => {
      const parts = s.name.toLowerCase().split(/\s+/);
      return tokens.every((token) => parts.some((part) => part.startsWith(token)));
    });
    if (matchByAllTokens) return matchByAllTokens;
  }

  for (const token of tokens) {
    const matchByRoll = students.find((s) => s.rollNo.toLowerCase().includes(token));
    if (matchByRoll) return matchByRoll;

    const matchByName = students.find((s) =>
      s.name
        .toLowerCase()
        .split(/\s+/)
        .some((part) => part.startsWith(token) || part === token)
    );
    if (matchByName) return matchByName;
  }

  // 6. General Substring
  return students.find((s) => s.name.toLowerCase().includes(cleanQuery));
}

export function searchStudents(
  students: Student[],
  query: string,
  filters?: {
    semester?: 'ALL' | 'IV' | 'VI';
    section?: string;
    limit?: number;
  }
): Student[] {
  const q = query.trim().toLowerCase();
  const limit = filters?.limit ?? 12;

  const filtered = students.filter((s) => {
    if (filters?.semester && filters.semester !== 'ALL' && s.semester !== filters.semester) {
      return false;
    }
    if (filters?.section && filters.section !== 'ALL' && s.section !== filters.section) {
      return false;
    }
    if (!q) return true;
    return (
      s.rollNo.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.section.toLowerCase().includes(q) ||
      s.proctor.name.toLowerCase().includes(q) ||
      (s.cloudProgramProctor?.name.toLowerCase().includes(q) ?? false)
    );
  });

  return filtered.slice(0, limit);
}
