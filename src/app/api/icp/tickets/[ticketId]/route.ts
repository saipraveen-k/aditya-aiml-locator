import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import { ForbiddenError, icpService } from '@/lib/services/icpService';
import {
  checkRateLimit,
  mapDatabaseErrorToResponse,
  requireAuthenticatedUser,
} from '@/lib/security/apiAuth';
import { UpdateIcpTicketSchema } from '@/lib/validation/schemas';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { ticketId: string } }
) {
  const rl = checkRateLimit(req, 'icp_ticket_write', 40, 60_000);
  if (rl) return rl;

  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: 'MongoDB is not configured. Cannot mutate ICP ticket.', code: 'DB_CONFIG_ERROR' },
      { status: 503 }
    );
  }

  try {
    const json = await req.json();
    const parsed = UpdateIcpTicketSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid ICP ticket state transition payload.', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const { ticket, transactional } = await icpService.transitionTicket(
      auth.ctx.user,
      params.ticketId,
      parsed.data
    );
    return NextResponse.json({ ticket, transactional });
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return mapDatabaseErrorToResponse(err);
  }
}
