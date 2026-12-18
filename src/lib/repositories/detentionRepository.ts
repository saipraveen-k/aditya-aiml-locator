import { Filter } from 'mongodb';
import { getCollections } from '@/lib/db/collections';
import { DbDetentionNoticeDocument, DetentionNoticeStatus } from '@/types/database';
import { AcademicSemester, UserRole } from '@/types/institutional';
import { withDuplicateKeyRetry } from '@/lib/db/mongodb';
import { InvalidTransitionError } from './icpTicketRepository';
import { ConflictError } from './userRepository';

export class DetentionRepository {
  async findByNoticeId(noticeId: string): Promise<DbDetentionNoticeDocument | null> {
    const { detentionNotices } = await getCollections();
    return detentionNotices.findOne({ noticeId }, { projection: { _id: 0 } });
  }

  async generateNextNoticeId(): Promise<string> {
    const { detentionNotices } = await getCollections();
    const year = new Date().getFullYear();
    const prefix = `DN-${year}-`;
    const latest = await detentionNotices
      .find({ noticeId: { $regex: `^${prefix}` } }, { projection: { noticeId: 1 } })
      .sort({ noticeId: -1 })
      .collation({ locale: 'en', numericOrdering: true })
      .limit(1)
      .toArray();

    let nextSeq = 1;
    if (latest.length > 0) {
      const parts = latest[0].noticeId.split('-');
      const num = parseInt(parts[2] || '0', 10);
      if (!Number.isNaN(num)) nextSeq = num + 1;
    }
    return `${prefix}${String(nextSeq).padStart(4, '0')}`;
  }

  async issueNotice(input: {
    studentRollNo: string;
    studentNameSnapshot: string;
    semester: AcademicSemester;
    section: string;
    attendancePercentage: number;
    issuedBy: { userId: string; empId?: string; name: string; role: UserRole };
    remarks?: string;
  }): Promise<DbDetentionNoticeDocument> {
    const { detentionNotices } = await getCollections();
    const roll = input.studentRollNo.trim().toUpperCase();
    const existingCount = await detentionNotices.countDocuments({ studentRollNo: roll });
    const now = new Date();

    const baseDoc: Omit<DbDetentionNoticeDocument, 'noticeId'> = {
      studentRollNo: roll,
      studentNameSnapshot: input.studentNameSnapshot,
      semester: input.semester,
      section: input.section,
      attendancePercentage: Number(input.attendancePercentage.toFixed(1)),
      shortage: Number(Math.max(0, 75 - input.attendancePercentage).toFixed(1)),
      issuedBy: input.issuedBy,
      issuedAt: now,
      acknowledgedAt: null,
      acknowledgedBy: null,
      status: 'ISSUED',
      noticeVersion: existingCount + 1,
      version: 1,
      remarks: input.remarks,
      updatedAt: now,
    };

    return withDuplicateKeyRetry(async () => {
      const doc: DbDetentionNoticeDocument = { noticeId: await this.generateNextNoticeId(), ...baseDoc };
      await detentionNotices.insertOne(doc);
      delete doc._id;
      return doc;
    });
  }

  async updateNoticeStatus(params: {
    noticeId: string;
    expectedVersion: number;
    status: 'ACKNOWLEDGED' | 'REVOKED';
    actorName: string;
    remarks?: string;
  }): Promise<DbDetentionNoticeDocument | null> {
    const { detentionNotices } = await getCollections();
    const now = new Date();
    const $set: Record<string, unknown> = {
      status: params.status,
      updatedAt: now,
    };
    if (params.status === 'ACKNOWLEDGED') {
      $set.acknowledgedAt = now;
      $set.acknowledgedBy = params.actorName;
    }
    if (params.remarks) $set.remarks = params.remarks;

    const updated = await detentionNotices.findOneAndUpdate(
      {
        noticeId: params.noticeId,
        version: params.expectedVersion,
        // ISSUED -> ACKNOWLEDGED | REVOKED, ACKNOWLEDGED -> REVOKED; REVOKED is terminal
        status: { $in: params.status === 'REVOKED' ? ['ISSUED', 'ACKNOWLEDGED'] : ['ISSUED'] },
      },
      { $set, $inc: { version: 1 } },
      { returnDocument: 'after', projection: { _id: 0 } }
    );

    if (!updated) {
      const current = await this.findByNoticeId(params.noticeId);
      if (current && current.version === params.expectedVersion) {
        throw new InvalidTransitionError(
          `Detention notice ${params.noticeId} is ${current.status} and cannot become ${params.status}.`
        );
      }
      if (current) {
        throw new ConflictError(`Detention notice ${params.noticeId} was modified concurrently.`);
      }
    }

    return updated;
  }

  async listPaginated(params: {
    page: number;
    limit: number;
    status?: DetentionNoticeStatus;
    studentRollNo?: string;
    scopedWardRollNos?: string[];
  }) {
    const { detentionNotices } = await getCollections();
    const filter: Filter<DbDetentionNoticeDocument> = {};
    if (params.status) filter.status = params.status;
    if (params.studentRollNo) {
      const roll = params.studentRollNo.trim().toUpperCase();
      if (params.scopedWardRollNos && !params.scopedWardRollNos.includes(roll)) {
        return { items: [], total: 0, page: params.page, limit: params.limit, totalPages: 1 };
      }
      filter.studentRollNo = roll;
    } else if (params.scopedWardRollNos) {
      filter.studentRollNo = { $in: params.scopedWardRollNos };
    }

    const skip = (params.page - 1) * params.limit;
    const [items, total] = await Promise.all([
      detentionNotices
        .find(filter, { projection: { _id: 0 } })
        .sort({ issuedAt: -1 })
        .skip(skip)
        .limit(params.limit)
        .toArray(),
      detentionNotices.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
    };
  }
}

export const detentionRepository = new DetentionRepository();
