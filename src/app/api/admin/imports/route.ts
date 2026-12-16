import { NextRequest, NextResponse } from 'next/server';
import { ensureAllIndexes } from '@/lib/db/collections';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import { importJobRepository } from '@/lib/repositories/importJobRepository';
import { runInstitutionalMigration } from '@/lib/services/institutionalSyncService';
import {
  checkRateLimit,
  mapDatabaseErrorToResponse,
  requireAuthenticatedUser,
} from '@/lib/security/apiAuth';
import { ExecuteImportSchema, PaginationQuerySchema } from '@/lib/validation/schemas';

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (auth.ctx.user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Forbidden: Only HOD/Admin can view institutional import job history.' },
      { status: 403 }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      items: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 1,
      configured: false,
    });
  }

  const sp = req.nextUrl.searchParams;
  const parsed = PaginationQuerySchema.safeParse({
    page: sp.get('page') ?? 1,
    limit: sp.get('limit') ?? 20,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid pagination parameters.' }, { status: 400 });
  }

  try {
    await ensureAllIndexes();
    const res = await importJobRepository.listPaginated(parsed.data);
    return NextResponse.json({ ...res, configured: true });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, 'admin_imports', 10, 60_000);
  if (rl) return rl;

  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (auth.ctx.user.role !== 'ADMIN') {
    return NextResponse.json(
      { error: 'Forbidden: Only HOD/Admin can execute database imports.' },
      { status: 403 }
    );
  }

  try {
    const json = await req.json();
    const parsed = ExecuteImportSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid import payload.', issues: parsed.error.issues }, { status: 400 });
    }

    if (!parsed.data.dryRun && !isDatabaseConfigured()) {
      return NextResponse.json(
        { error: 'Cannot execute live write import because MONGODB_URI is not configured.' },
        { status: 503 }
      );
    }

    const report = await runInstitutionalMigration({
      dryRun: parsed.data.dryRun,
      scope: parsed.data.scope,
      actor: {
        userId: auth.ctx.user.id,
        name: auth.ctx.user.name,
        role: auth.ctx.user.role,
      },
    });

    return NextResponse.json({ report }, { status: parsed.data.dryRun ? 200 : 201 });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}
