import { getCollections } from '@/lib/db/collections';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import {
  getInstitutionalStore,
  hydrateStudentRecord,
} from '@/lib/data-import/serverInstitutionalStore';
import { AcademicSection, Proctor, Staff, Student } from '@/types/institutional';

/**
 * The institutional roster (staff, students, timetables) that every API route reads.
 * With MongoDB configured it comes from the `staff`, `students` and `timetables` collections,
 * so imports and edits made in the database are what the portal shows. The JSON master
 * files are used only in read-only mode, or before the first `npm run db:migrate`.
 * Simulated attendance and telemetry are never stored: they are recomputed per student.
 */
export interface InstitutionalRoster {
  staffRaw: Staff[];
  studentsRaw: Student[];
  proctors: Proctor[];
  sections: AcademicSection[];
  source: 'mongodb' | 'json';
}

const CACHE_TTL_MS = 30_000;
let cached: { roster: InstitutionalRoster; loadedAt: number } | null = null;
let inflight: Promise<InstitutionalRoster> | null = null;

export function getJsonRoster(): InstitutionalRoster {
  const store = getInstitutionalStore();
  return {
    staffRaw: store.staffRaw,
    studentsRaw: store.studentsRaw,
    proctors: store.proctors,
    sections: store.sections,
    source: 'json',
  };
}

/** Drop the cached roster, e.g. after an import, so the next request reads MongoDB again. */
export function invalidateRosterCache(): void {
  cached = null;
}

async function loadFromDatabase(): Promise<InstitutionalRoster> {
  const { staff, students, timetables } = await getCollections();
  const [staffDocs, studentDocs, timetableDocs] = await Promise.all([
    staff.find({}, { projection: { _id: 0, updatedAt: 0 } }).toArray(),
    students.find({}, { projection: { _id: 0, updatedAt: 0 } }).toArray(),
    timetables.find({}, { projection: { _id: 0, updatedAt: 0 } }).toArray(),
  ]);

  const json = getJsonRoster();
  if (studentDocs.length === 0 || staffDocs.length === 0) {
    // Database configured but never migrated: serve the master files rather than an empty portal
    return json;
  }

  const staffRaw = (staffDocs as Staff[])
    .map((s) => ({ ...s, hasContact: Boolean(s.mobile) }))
    .sort((a, b) => (a.sNo ?? Number.MAX_SAFE_INTEGER) - (b.sNo ?? Number.MAX_SAFE_INTEGER) || a.name.localeCompare(b.name));
  const staffMap = new Map(staffRaw.map((s) => [s.empId, s]));

  const studentsRaw = (studentDocs as Student[])
    .map((doc) => hydrateStudentRecord(doc, staffMap))
    .sort((a, b) => a.semester.localeCompare(b.semester) || a.rollNo.localeCompare(b.rollNo));

  const jsonSections = new Map(json.sections.map((s) => [s.sectionKey, s]));
  const sections = timetableDocs
    .map((doc) => {
      const d = doc as unknown as Partial<AcademicSection> & { sectionKey: string; effectiveFrom?: string };
      const fallback = jsonSections.get(d.sectionKey);
      return {
        ...fallback,
        ...d,
        title: d.title || fallback?.title || d.sectionKey,
        wef: d.wef || fallback?.wef || d.effectiveFrom || '',
      } as AcademicSection;
    })
    .sort((a, b) => a.sectionKey.localeCompare(b.sectionKey, undefined, { numeric: true }));

  return {
    staffRaw,
    studentsRaw,
    proctors: json.proctors,
    sections: sections.length > 0 ? sections : json.sections,
    source: 'mongodb',
  };
}

export async function getRoster(): Promise<InstitutionalRoster> {
  if (!isDatabaseConfigured()) return getJsonRoster();
  if (cached && Date.now() - cached.loadedAt < CACHE_TTL_MS) return cached.roster;
  if (!inflight) {
    inflight = loadFromDatabase()
      .then((roster) => {
        cached = { roster, loadedAt: Date.now() };
        return roster;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}
