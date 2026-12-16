import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import { ForbiddenError, icpService } from '@/lib/services/icpService';
import {
  checkRateLimit,
  mapDatabaseErrorToResponse,
  requireAuthenticatedUser,
} from '@/lib/security/apiAuth';
import {
  CreateIcpTicketSchema,
  IcpPrioritySchema,
  IcpStatusSchema,
  PaginationQuerySchema,
} from '@/lib/validation/schemas';

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: 'MongoDB is not configured. Configure MONGODB_URI for shared ICP ticket storage.',
        code: 'DB_CONFIG_ERROR',
        persisted: false,
      },
      { status: 503 }
    );
  }

  const sp = req.nextUrl.searchParams;
  const pag = PaginationQuerySchema.safeParse({
    page: sp.get('page') ?? 1,
    limit: sp.get('limit') ?? 25,
    sortOrder: sp.get('sortOrder') ?? 'desc',
  });
  if (!pag.success) {
    return NextResponse.json({ error: 'Invalid pagination query.' }, { status: 400 });
  }

  const rawStatus = sp.get('status');
  const statusParsed = rawStatus ? IcpStatusSchema.safeParse(rawStatus) : null;
  if (statusParsed && !statusParsed.success) {
    return NextResponse.json({ error: 'Invalid ticket status filter.' }, { status: 400 });
  }

  const rawPriority = sp.get('priority');
  const priorityParsed = rawPriority ? IcpPrioritySchema.safeParse(rawPriority) : null;
  if (priorityParsed && !priorityParsed.success) {
    return NextResponse.json({ error: 'Invalid priority filter.' }, { status: 400 });
  }

  try {
    const result = await icpService.listTicketsForUser(auth.ctx.user, {
      ...pag.data,
      status: statusParsed?.success ? statusParsed.data : undefined,
      priority: priorityParsed?.success ? priorityParsed.data : undefined,
      studentRollNo: sp.get('studentRollNo') || undefined,
      search: sp.get('search') || undefined,
    });
    return NextResponse.json({ ...result, persisted: true });
  } catch (err) {
    return mapDatabaseErrorToResponse(err);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, 'icp_ticket_write', 30, 60_000);
  if (rl) return rl;

  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      {
        error: 'MongoDB is not configured. Cannot persist shared ICP ticket without database.',
        code: 'DB_CONFIG_ERROR',
      },
      { status: 503 }
    );
  }

  try {
    const json = await req.json();
    const parsed = CreateIcpTicketSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid ICP ticket payload.', issues: parsed.error.issues },
        { status: 400 }
      );
    }

    const { ticket, transactional } = await icpService.createTicket(auth.ctx.user, parsed.data);
    return NextResponse.json({ ticket, transactional }, { status: 201 });
  } catch (err) {
    if (err instanceof ForbiddenError) {
      return NextResponse.json({ error: err.message }, { status: 403 });
    }
    return mapDatabaseErrorToResponse(err);
  }
}
