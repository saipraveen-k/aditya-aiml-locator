import { NextRequest, NextResponse } from 'next/server';
import {
  checkRateLimit,
  mapDatabaseErrorToResponse,
  requireAuthenticatedUser,
} from '@/lib/security/apiAuth';
import { operationalService } from '@/lib/services/operationalService';
import { AuditQuerySchema } from '@/lib/validation/schemas';

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  const sp = req.nextUrl.searchParams;
  const parsed = AuditQuerySchema.safeParse({
    page: sp.get('page') ?? 1,
    limit: sp.get('limit') ?? 50,
    sortOrder: sp.get('sortOrder') ?? 'desc',
    actorId: sp.get('actorId') || undefined,
    action: sp.get('action') || undefined,
    target: sp.get('target') || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid audit query parameters.', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const res = await operationalService.listAuditLogs(auth.ctx.user, parsed.data);
    // Keep both `logs` (backward-compatible) and `items` (standard paginated envelope)
    return NextResponse.json({
      logs: res.items,
      ...res,
    });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, 'audit_append', 60, 60_000);
  if (rl) return rl;

  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  try {
    const body = (await req.json()) as { action?: string; target?: string; details?: string };
    const entry = await operationalService.recordAudit({
      actorId: auth.ctx.user.id,
      actorName: auth.ctx.user.name,
      actorRole: auth.ctx.user.role,
      action: String(body.action || 'ACTION').slice(0, 80),
      target: String(body.target || '').slice(0, 120),
      details: String(body.details || '').slice(0, 300),
    });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}
