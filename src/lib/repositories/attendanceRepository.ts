import { Filter } from 'mongodb';
import { getCollections } from '@/lib/db/collections';
import { AttendanceMarkStatus, DbAttendanceRecordDocument } from '@/types/database';
import { AcademicSemester } from '@/types/institutional';

export class AttendanceRepository {
  async upsertBatch(
    records: Array<{
      studentRollNo: string;
      subjectCode: string;
      date: string;
      period: string;
      status: AttendanceMarkStatus;
      markedBy: string;
      markedByName?: string;
      source: string;
      academicYear: string;
      semester: AcademicSemester;
    }>,
    batchSize = 100
  ): Promise<{ insertedCount: number; updatedCount: number }> {
    const { attendanceRecords } = await getCollections();
    const now = new Date();
    let insertedCount = 0;
    let updatedCount = 0;

    for (let i = 0; i < records.length; i += batchSize) {
      const chunk = records.slice(i, i + batchSize);
      const ops = chunk.map((r) => {
        const roll = r.studentRollNo.trim().toUpperCase();
        const recordKey = `${roll}|${r.date}|${r.period}`;
        return {
          updateOne: {
            filter: { studentRollNo: roll, date: r.date, period: r.period },
            update: {
              $set: {
                recordKey,
                subjectCode: r.subjectCode.trim().toUpperCase(),
                status: r.status,
                markedBy: r.markedBy,
                markedByName: r.markedByName,
                source: r.source,
                verifiedAt: now,
                academicYear: r.academicYear,
                semester: r.semester,
                updatedAt: now,
              },
              $setOnInsert: {
                studentRollNo: roll,
                date: r.date,
                period: r.period,
                createdAt: now,
              },
            },
            upsert: true,
          },
        };
      });

      if (ops.length > 0) {
        const res = await attendanceRecords.bulkWrite(ops, { ordered: false });
        insertedCount += res.upsertedCount;
        updatedCount += res.modifiedCount;
      }
    }

    return { insertedCount, updatedCount };
  }

  async listPaginated(params: {
    page: number;
    limit: number;
    studentRollNo?: string;
    semester?: AcademicSemester;
    date?: string;
    subjectCode?: string;
    scopedWardRollNos?: string[];
  }) {
    const { attendanceRecords } = await getCollections();
    const filter: Filter<DbAttendanceRecordDocument> = {};

    if (params.studentRollNo) {
      const roll = params.studentRollNo.trim().toUpperCase();
      if (params.scopedWardRollNos && !params.scopedWardRollNos.includes(roll)) {
        return {
          items: [],
          total: 0,
          page: params.page,
          limit: params.limit,
          totalPages: 1,
        };
      }
      filter.studentRollNo = roll;
    } else if (params.scopedWardRollNos) {
      filter.studentRollNo = { $in: params.scopedWardRollNos };
    }

    if (params.semester) filter.semester = params.semester;
    if (params.date) filter.date = params.date;
    if (params.subjectCode) filter.subjectCode = params.subjectCode.trim().toUpperCase();

    const skip = (params.page - 1) * params.limit;
    const [items, total] = await Promise.all([
      attendanceRecords
        .find(filter, { projection: { _id: 0 } })
        .sort({ date: -1, period: 1 })
        .skip(skip)
        .limit(params.limit)
        .toArray(),
      attendanceRecords.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
    };
  }

  async summarizeVerified(scopedWardRollNos?: string[]) {
    const { attendanceRecords } = await getCollections();
    const match: Filter<DbAttendanceRecordDocument> = {};
    if (scopedWardRollNos) {
      match.studentRollNo = { $in: scopedWardRollNos };
    }

    const totalRecords = await attendanceRecords.countDocuments(match);
    if (totalRecords === 0) {
      return {
        hasVerifiedData: false,
        totalRecords: 0,
        presentCount: 0,
        absentCount: 0,
        lateCount: 0,
        odCount: 0,
      };
    }

    const agg = await attendanceRecords
      .aggregate<{ _id: AttendanceMarkStatus; count: number }>([
        { $match: match },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ])
      .toArray();

    const counts: Record<string, number> = {};
    for (const row of agg) counts[row._id] = row.count;

    return {
      hasVerifiedData: true,
      totalRecords,
      presentCount: counts.PRESENT || 0,
      absentCount: counts.ABSENT || 0,
      lateCount: counts.LATE || 0,
      odCount: counts.OD || 0,
    };
  }
}

export const attendanceRepository = new AttendanceRepository();
