import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import { ForbiddenError } from '@/lib/services/icpService';
import { operationalService } from '@/lib/services/operationalService';
import {
  checkRateLimit,
  mapDatabaseErrorToResponse,
  requireAuthenticatedUser,
} from '@/lib/security/apiAuth';
import { AcknowledgeDetentionNoticeSchema } from '@/lib/validation/schemas';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { noticeId: string } }
) {
  const rl = checkRateLimit(req, 'detention_write', 30, 60_000);
  if (rl) return rl;

  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'MongoDB is not configured.' },
      { status: 503 }
    );
  }

  try {
    const json = await req.json();
    const parsed = AcknowledgeDetentionNoticeSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid detention notice update payload.', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const notice = await operationalService.updateDetentionNotice(
      auth.ctx.user,
      params.noticeId,
      parsed.data
    );
    return NextResponse.json({ notice });
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return mapDatabaseErrorToResponse(err);
  }
}
