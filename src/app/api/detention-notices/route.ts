import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import { ForbiddenError } from '@/lib/services/icpService';
import { operationalService } from '@/lib/services/operationalService';
import {
  checkRateLimit,
  mapDatabaseErrorToResponse,
  requireAuthenticatedUser,
} from '@/lib/security/apiAuth';
import {
  IssueDetentionNoticeSchema,
  PaginationQuerySchema,
} from '@/lib/validation/schemas';
import { DetentionNoticeStatus } from '@/types/database';

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      items: [],
      total: 0,
      page: 1,
      limit: 25,
      totalPages: 1,
      configured: false,
    });
  }

  const sp = req.nextUrl.searchParams;
  const pag = PaginationQuerySchema.safeParse({
    page: sp.get('page') ?? 1,
    limit: sp.get('limit') ?? 25,
  });
  if (!pag.success) {
    return NextResponse.json({ error: 'Invalid pagination query.' }, { status: 400 });
  }

  const rawStatus = sp.get('status');
  const status: DetentionNoticeStatus | undefined =
    rawStatus === 'ISSUED' || rawStatus === 'ACKNOWLEDGED' || rawStatus === 'REVOKED'
      ? rawStatus
      : undefined;

  try {
    const res = await operationalService.listDetentionNotices(auth.ctx.user, {
      ...pag.data,
      status,
      studentRollNo: sp.get('studentRollNo') || undefined,
    });
    return NextResponse.json({ ...res, configured: true });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, 'detention_write', 25, 60_000);
  if (rl) return rl;

  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'MongoDB is not configured. Configure MONGODB_URI to issue detention notices.' },
      { status: 503 }
    );
  }

  try {
    const json = await req.json();
    const parsed = IssueDetentionNoticeSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid detention notice payload.', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const notice = await operationalService.issueDetentionNotice(auth.ctx.user, parsed.data);
    return NextResponse.json({ notice }, { status: 201 });
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return mapDatabaseErrorToResponse(err);
  }
}
