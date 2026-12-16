import { NextRequest, NextResponse } from 'next/server';
import { ensureAllIndexes } from '@/lib/db/collections';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import { auditRepository } from '@/lib/repositories/auditRepository';
import { userRepository } from '@/lib/repositories/userRepository';
import { operationalService } from '@/lib/services/operationalService';
import {
  checkRateLimit,
  mapDatabaseErrorToResponse,
  requireAuthenticatedUser,
} from '@/lib/security/apiAuth';
import { CreateUserSchema, PaginationQuerySchema } from '@/lib/validation/schemas';

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (auth.ctx.user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Forbidden: Only HOD/Admin can view or administer institutional user accounts.' },
      { status: 403 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'MongoDB is not configured. Configure MONGODB_URI to manage user accounts.' },
      { status: 503 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const parsed = PaginationQuerySchema.safeParse({
    page: sp.get('page') ?? 1,
    limit: sp.get('limit') ?? 25,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid pagination parameters.', details: parsed.error.issues }, { status: 400 });
  }

  const roleParam = sp.get('role');
  const role = roleParam === 'ADMIN' || roleParam === 'PROCTOR' ? roleParam : undefined;
  const search = sp.get('search') || undefined;

  try {
    const result = await operationalService.adminListUsers(auth.ctx.user, {
      ...parsed.data,
      role,
      search,
    });
    return NextResponse.json(result);
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, 'admin_users_write', 25, 60_000);
  if (rl) return rl;

  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (auth.ctx.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden: Admin privileges required.' }, { status: 403 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'MongoDB is not configured. Configure MONGODB_URI before creating users.' },
      { status: 503 }
    );
  }

  try {
    const json = await req.json();
    const parsed = CreateUserSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed.', issues: parsed.error.issues }, { status: 400 });
    }

    await ensureAllIndexes();
    const created = await userRepository.createUser(parsed.data);

    await auditRepository.append({
      actorId: auth.ctx.user.id,
      actorName: auth.ctx.user.name,
      actorRole: auth.ctx.user.role,
      action: 'USER_ACCOUNT_CREATED',
      target: created.empId,
      details: `Created ${created.role} user ${created.name} (${created.normalizedEmail})`,
    });

    return NextResponse.json({ user: created }, { status: 201 });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}
