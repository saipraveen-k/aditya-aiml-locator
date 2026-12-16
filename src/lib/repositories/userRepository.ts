import { Filter } from 'mongodb';
import { getCollections } from '@/lib/db/collections';
import { DbUserDocument } from '@/types/database';
import { UserRole } from '@/types/institutional';

export class ConflictError extends Error {
  readonly code = 'VERSION_CONFLICT';
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class UserRepository {
  async findByUserId(userId: string): Promise<DbUserDocument | null> {
    const { users } = await getCollections();
    return users.findOne({ userId }, { projection: { _id: 0, passwordHash: 0 } });
  }

  async findByEmpId(empId: string): Promise<DbUserDocument | null> {
    const { users } = await getCollections();
    return users.findOne({ empId }, { projection: { _id: 0, passwordHash: 0 } });
  }

  async findByNormalizedEmail(email: string): Promise<DbUserDocument | null> {
    const { users } = await getCollections();
    return users.findOne(
      { normalizedEmail: email.trim().toLowerCase() },
      { projection: { _id: 0, passwordHash: 0 } }
    );
  }

  async listPaginated(params: {
    page: number;
    limit: number;
    role?: UserRole;
    search?: string;
    isActive?: boolean;
  }) {
    const { users } = await getCollections();
    const filter: Filter<DbUserDocument> = {};
    if (params.role) filter.role = params.role;
    if (typeof params.isActive === 'boolean') filter.isActive = params.isActive;
    if (params.search?.trim()) {
      const safe = params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { empId: { $regex: safe, $options: 'i' } },
        { normalizedEmail: { $regex: safe, $options: 'i' } },
      ];
    }

    const skip = (params.page - 1) * params.limit;
    const [items, total] = await Promise.all([
      users
        .find(filter, { projection: { _id: 0, passwordHash: 0, credentialRef: 0 } })
        .sort({ role: 1, name: 1 })
        .skip(skip)
        .limit(params.limit)
        .toArray(),
      users.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
    };
  }

  async listLoginCatalog() {
    const { users } = await getCollections();
    return users
      .find(
        { isActive: true },
        {
          projection: {
            _id: 0,
            userId: 1,
            empId: 1,
            name: 1,
            normalizedEmail: 1,
            role: 1,
            designation: 1,
            cabin: 1,
            avatarUrl: 1,
            assignedWardRollNos: 1,
          },
        }
      )
      .sort({ role: 1, name: 1 })
      .toArray();
  }

  async createUser(input: {
    userId?: string;
    empId: string;
    email: string;
    name: string;
    role: UserRole;
    designation: string;
    department: string;
    cabin?: string;
    avatarUrl?: string;
    assignedWardRollNos?: string[];
    credentialRef?: string | null;
    isActive?: boolean;
  }): Promise<DbUserDocument> {
    const { users } = await getCollections();
    const now = new Date();
    const doc: DbUserDocument = {
      userId: input.userId || `usr_${input.empId.replace(/[^a-zA-Z0-9_-]/g, '')}`,
      empId: input.empId.trim(),
      normalizedEmail: input.email.trim().toLowerCase(),
      name: input.name.trim(),
      role: input.role,
      designation: input.designation.trim(),
      department: input.department.trim(),
      cabin: input.cabin,
      avatarUrl: input.avatarUrl,
      assignedWardRollNos: Array.from(new Set(input.assignedWardRollNos || [])),
      credentialRef: input.credentialRef ?? null,
      isActive: input.isActive ?? true,
      version: 1,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    };
    await users.insertOne(doc);
    return doc;
  }

  async updateUser(
    empId: string,
    patch: {
      expectedVersion?: number;
      role?: UserRole;
      designation?: string;
      department?: string;
      cabin?: string;
      assignedWardRollNos?: string[];
      isActive?: boolean;
    }
  ): Promise<DbUserDocument | null> {
    const { users } = await getCollections();
    const filter: Filter<DbUserDocument> = { empId };
    if (typeof patch.expectedVersion === 'number') {
      filter.version = patch.expectedVersion;
    }

    const $set: Record<string, unknown> = { updatedAt: new Date() };
    if (patch.role !== undefined) $set.role = patch.role;
    if (patch.designation !== undefined) $set.designation = patch.designation;
    if (patch.department !== undefined) $set.department = patch.department;
    if (patch.cabin !== undefined) $set.cabin = patch.cabin;
    if (patch.assignedWardRollNos !== undefined) {
      $set.assignedWardRollNos = Array.from(new Set(patch.assignedWardRollNos));
    }
    if (patch.isActive !== undefined) $set.isActive = patch.isActive;

    const updated = await users.findOneAndUpdate(
      filter,
      { $set, $inc: { version: 1 } },
      { returnDocument: 'after', projection: { _id: 0, passwordHash: 0 } }
    );

    if (!updated && typeof patch.expectedVersion === 'number') {
      const exists = await users.countDocuments({ empId });
      if (exists > 0) {
        throw new ConflictError(`User ${empId} was modified concurrently. Refresh and retry.`);
      }
    }

    return updated;
  }

  async recordLogin(userId: string): Promise<void> {
    const { users } = await getCollections();
    await users.updateOne(
      { userId },
      { $set: { lastLoginAt: new Date(), updatedAt: new Date() } }
    );
  }

  async bulkUpsertUsers(
    items: Array<Omit<DbUserDocument, '_id' | 'createdAt' | 'updatedAt' | 'version' | 'lastLoginAt'>>,
    batchSize = 100
  ): Promise<{ matchedCount: number; upsertedCount: number; modifiedCount: number }> {
    const { users } = await getCollections();
    let matchedCount = 0;
    let upsertedCount = 0;
    let modifiedCount = 0;
    const now = new Date();

    for (let i = 0; i < items.length; i += batchSize) {
      const chunk = items.slice(i, i + batchSize);
      const ops = chunk.map((u) => ({
        updateOne: {
          filter: { empId: u.empId },
          update: {
            $set: {
              userId: u.userId,
              normalizedEmail: u.normalizedEmail,
              name: u.name,
              designation: u.designation,
              department: u.department,
              cabin: u.cabin,
              avatarUrl: u.avatarUrl,
              assignedWardRollNos: u.assignedWardRollNos,
              credentialRef: u.credentialRef,
              updatedAt: now,
            },
            $setOnInsert: {
              empId: u.empId,
              role: u.role,
              isActive: u.isActive,
              version: 1,
              createdAt: now,
              lastLoginAt: null,
            },
          },
          upsert: true,
        },
      }));
      if (ops.length > 0) {
        const res = await users.bulkWrite(ops, { ordered: false });
        matchedCount += res.matchedCount;
        upsertedCount += res.upsertedCount;
        modifiedCount += res.modifiedCount;
      }
    }

    return { matchedCount, upsertedCount, modifiedCount };
  }
}

export const userRepository = new UserRepository();
