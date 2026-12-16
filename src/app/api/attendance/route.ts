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
  BulkAttendanceBatchSchema,
  PaginationQuerySchema,
} from '@/lib/validation/schemas';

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
      summary: {
        hasVerifiedData: false,
        totalRecords: 0,
        presentCount: 0,
        absentCount: 0,
        lateCount: 0,
        odCount: 0,
      },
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

  const rawSem = sp.get('semester');
  const semester = rawSem === 'IV' || rawSem === 'VI' ? rawSem : undefined;

  try {
    const res = await operationalService.listVerifiedAttendance(auth.ctx.user, {
      ...pag.data,
      studentRollNo: sp.get('studentRollNo') || undefined,
      semester,
      date: sp.get('date') || undefined,
      subjectCode: sp.get('subjectCode') || undefined,
    });
    return NextResponse.json({ ...res, configured: true });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, 'attendance_write', 30, 60_000);
  if (rl) return rl;

  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'MongoDB is not configured. Configure MONGODB_URI to store verified attendance.' },
      { status: 503 }
    );
  }

  try {
    const json = await req.json();
    const parsed = BulkAttendanceBatchSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid attendance payload.', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const result = await operationalService.recordVerifiedAttendanceBatch(
      auth.ctx.user,
      parsed.data.records
    );
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return mapDatabaseErrorToResponse(err);
  }
}
