import { NextRequest, NextResponse } from 'next/server';
import { ensureAllIndexes } from '@/lib/db/collections';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import { auditRepository } from '@/lib/repositories/auditRepository';
import { userRepository } from '@/lib/repositories/userRepository';
import {
  checkRateLimit,
  mapDatabaseErrorToResponse,
  requireAuthenticatedUser,
} from '@/lib/security/apiAuth';
import { UpdateUserSchema } from '@/lib/validation/schemas';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { empId: string } }
) {
  const rl = checkRateLimit(req, 'admin_users_write', 25, 60_000);
  if (rl) return rl;

  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (auth.ctx.user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Forbidden: Proctors cannot modify user roles or accounts.' },
      { status: 403 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'MongoDB is not configured.' }, { status: 503 });
  }

  try {
    const json = await req.json();
    const parsed = UpdateUserSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid user update payload.', issues: parsed.error.issues }, { status: 400 });
    }

    if (
      params.empId === auth.ctx.user.empId &&
      (parsed.data.isActive === false || parsed.data.role === 'PROCTOR')
    ) {
      return NextResponse.json(
        { error: 'You cannot deactivate or demote the account you are signed in with.' },
        { status: 400 }
      );
    }

    await ensureAllIndexes();
    const updated = await userRepository.updateUser(params.empId, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: `User with Emp ID ${params.empId} not found.` }, { status: 404 });
    }

    await auditRepository.append({
      actorId: auth.ctx.user.id,
      actorName: auth.ctx.user.name,
      actorRole: auth.ctx.user.role,
      action: 'USER_ACCOUNT_UPDATED',
      target: params.empId,
      details: `Updated user ${params.empId} (role=${updated.role}, active=${updated.isActive}, wards=${updated.assignedWardRollNos.length})`,
    });

    return NextResponse.json({ user: updated });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}
