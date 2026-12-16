import crypto from 'crypto';
import { ClientSession, Filter } from 'mongodb';
import { getCollections } from '@/lib/db/collections';
import { DbAuditLogDocument } from '@/types/database';
import { UserRole } from '@/types/institutional';

export interface AppendAuditInput {
  actorId: string;
  actorName: string;
  actorRole: UserRole | 'SYSTEM';
  action: string;
  target: string;
  details: string;
  requestId?: string;
  metadata?: Record<string, unknown>;
}

export class AuditRepository {
  /**
   * Append-only audit persistence. Update and delete methods are intentionally omitted.
   */
  async append(input: AppendAuditInput, session?: ClientSession): Promise<DbAuditLogDocument> {
    const { auditLogs } = await getCollections();
    const doc: DbAuditLogDocument = {
      auditId: `AUD-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      actorId: input.actorId,
      actorName: input.actorName,
      actorRole: input.actorRole,
      action: input.action,
      target: input.target,
      details: input.details,
      timestamp: new Date(),
      requestId: input.requestId || crypto.randomUUID(),
      metadata: input.metadata || {},
    };

    const res = await auditLogs.insertOne(doc, session ? { session } : undefined);
    return { ...doc, _id: res.insertedId };
  }

  async listPaginated(params: {
    page: number;
    limit: number;
    sortOrder?: 'asc' | 'desc';
    actorId?: string;
    actorName?: string;
    action?: string;
    target?: string;
  }) {
    const { auditLogs } = await getCollections();
    const filter: Filter<DbAuditLogDocument> = {};
    if (params.actorId) filter.actorId = params.actorId;
    if (params.actorName) filter.actorName = params.actorName;
    if (params.action) filter.action = { $regex: params.action.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    if (params.target) filter.target = { $regex: params.target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };

    const skip = (params.page - 1) * params.limit;
    const sortDir = params.sortOrder === 'asc' ? 1 : -1;

    const [items, total] = await Promise.all([
      auditLogs
        .find(filter, { projection: { _id: 0 } })
        .sort({ timestamp: sortDir })
        .skip(skip)
        .limit(params.limit)
        .toArray(),
      auditLogs.countDocuments(filter),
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

export const auditRepository = new AuditRepository();
