import crypto from 'crypto';
import { getCollections } from '@/lib/db/collections';
import {
  DbDataImportJobDocument,
  DbInstitutionalTimetableDocument,
} from '@/types/database';
import { AcademicSection, Staff, Student } from '@/types/institutional';

export class ImportJobRepository {
  async recordJob(doc: Omit<DbDataImportJobDocument, '_id'>): Promise<DbDataImportJobDocument> {
    const { dataImportJobs } = await getCollections();
    await dataImportJobs.updateOne(
      { importId: doc.importId },
      { $set: doc },
      { upsert: true }
    );
    return doc;
  }

  async listPaginated(params: { page: number; limit: number }) {
    const { dataImportJobs } = await getCollections();
    const skip = (params.page - 1) * params.limit;
    const [items, total] = await Promise.all([
      dataImportJobs
        .find({}, { projection: { _id: 0 } })
        .sort({ startedAt: -1 })
        .skip(skip)
        .limit(params.limit)
        .toArray(),
      dataImportJobs.countDocuments({}),
    ]);

    return {
      items,
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
    };
  }

  /**
   * Idempotent batched upsert of canonical staff master (omitting unverified physical location assumptions).
   */
  async upsertStaffBatched(
    staffList: Staff[],
    batchSize = 100
  ): Promise<{ inserted: number; updated: number; unchanged: number }> {
    const { staff } = await getCollections();
    const now = new Date();
    let inserted = 0;
    let updated = 0;
    let unchanged = 0;

    for (let i = 0; i < staffList.length; i += batchSize) {
      const chunk = staffList.slice(i, i + batchSize);
      const ops = chunk.map((s) => ({
        updateOne: {
          filter: { empId: s.empId },
          update: {
            $set: {
              ...s,
              updatedAt: now,
            },
          },
          upsert: true,
        },
      }));
      if (ops.length > 0) {
        const res = await staff.bulkWrite(ops, { ordered: false });
        inserted += res.upsertedCount;
        updated += res.modifiedCount;
        unchanged += Math.max(0, res.matchedCount - res.modifiedCount);
      }
    }

    return { inserted, updated, unchanged };
  }

  /**
   * Idempotent batched upsert of institutional students WITHOUT copying simulated telemetry or simulated demo attendance!
   */
  async upsertStudentsBatched(
    studentsList: Student[],
    batchSize = 250
  ): Promise<{ inserted: number; updated: number; unchanged: number }> {
    const { students } = await getCollections();
    const now = new Date();
    let inserted = 0;
    let updated = 0;
    let unchanged = 0;

    for (let i = 0; i < studentsList.length; i += batchSize) {
      const chunk = studentsList.slice(i, i + batchSize);
      const ops = chunk.map((st) => {
        // Strip simulated attendance & telemetry so DB master never stores fabricated runtime values as fact
        const {
          overallAttendance: _oa,
          totalClassesConducted: _tc,
          totalClassesAttended: _ta,
          attendanceStatus: _as,
          subjects: _sb,
          defaultStatus: _ds,
          discrepancy: _disc,
          networkLocation: _nl,
          networkTime: _nt,
          telemetry: _tel,
          ...genuineMasterFields
        } = st;

        return {
          updateOne: {
            filter: { rollNo: st.rollNo },
            update: {
              $set: {
                ...genuineMasterFields,
                updatedAt: now,
              } as Partial<Student> & { updatedAt: Date },
            },
            upsert: true,
          },
        };
      });

      if (ops.length > 0) {
        const res = await students.bulkWrite(ops, { ordered: false });
        inserted += res.upsertedCount;
        updated += res.modifiedCount;
        unchanged += Math.max(0, res.matchedCount - res.modifiedCount);
      }
    }

    return { inserted, updated, unchanged };
  }

  async upsertTimetablesBatched(
    sections: AcademicSection[],
    academicYear = '2026-27',
    effectiveFrom = '2026-12-07'
  ): Promise<{ inserted: number; updated: number; unchanged: number }> {
    const { timetables } = await getCollections();
    const now = new Date();
    const ops = sections.map((sec) => {
      const doc: Omit<DbInstitutionalTimetableDocument, '_id'> = {
        ...sec,
        academicYear,
        semester: sec.semester,
        effectiveFrom,
        sectionKey: sec.sectionKey,
        ttCode: sec.ttCode,
        days: sec.days as Record<string, unknown>,
        classrooms: sec.classrooms as unknown[],
        updatedAt: now,
      };
      return {
        updateOne: {
          filter: { sectionKey: sec.sectionKey },
          update: { $set: doc },
          upsert: true,
        },
      };
    });

    if (ops.length === 0) return { inserted: 0, updated: 0, unchanged: 0 };
    const res = await timetables.bulkWrite(ops, { ordered: false });
    return {
      inserted: res.upsertedCount,
      updated: res.modifiedCount,
      unchanged: Math.max(0, res.matchedCount - res.modifiedCount),
    };
  }

  /**
   * Deletes master records whose key is no longer in the source data (e.g. merged duplicate staff),
   * so MongoDB matches the spreadsheets. An empty key list deletes nothing.
   */
  async removeRecordsNotIn(
    collection: 'staff' | 'students' | 'timetables',
    keys: string[]
  ): Promise<number> {
    if (keys.length === 0) return 0;
    const cols = await getCollections();
    const field = { staff: 'empId', students: 'rollNo', timetables: 'sectionKey' }[collection];
    const res = await cols[collection].deleteMany({ [field]: { $nin: keys } });
    return res.deletedCount;
  }

  static computeSourceHash(payload: unknown): string {
    return crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex').slice(0, 16);
  }
}

export const importJobRepository = new ImportJobRepository();
