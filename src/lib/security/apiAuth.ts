import { NextRequest, NextResponse } from 'next/server';
import { getInstitutionalStore } from '@/lib/data-import/serverInstitutionalStore';
import { isDatabaseConfigured, DatabaseConfigError, DatabaseUnavailableError } from '@/lib/db/mongodb';
import { ensureAllIndexes } from '@/lib/db/collections';
import { userRepository } from '@/lib/repositories/userRepository';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/security/session';
import { UserAccount } from '@/types/institutional';

export interface AuthenticatedContext {
  user: UserAccount;
  sessionUserId: string;
}

/**
 * Resolves authenticated user from HMAC-signed HttpOnly cookie and validates
 * authorization state against MongoDB `users` collection (when configured) and institutional roster.
 * Never trusts client-supplied role headers or query params.
 */
export async function requireAuthenticatedUser(
  req: NextRequest
): Promise<{ ok: true; ctx: AuthenticatedContext } | { ok: false; response: NextResponse }> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized. Valid institutional session required.' }, { status: 401 }),
    };
  }

  const store = getInstitutionalStore();
  let rosterAccount = store.accounts.find((a) => a.id === session.userId);

  if (isDatabaseConfigured()) {
    try {
      await ensureAllIndexes();
      const dbUser = await userRepository.findByUserId(session.userId);
      if (dbUser) {
        if (!dbUser.isActive) {
          return {
            ok: false,
            response: NextResponse.json({ error: 'Account is suspended or inactive.' }, { status: 403 }),
          };
        }
        rosterAccount = {
          id: dbUser.userId,
          empId: dbUser.empId,
          name: dbUser.name,
          email: dbUser.normalizedEmail,
          role: dbUser.role,
          title: dbUser.designation,
          department: dbUser.department,
          cabin: dbUser.cabin || 'Bhaskara Bhavan (AIML Block)',
          phone: rosterAccount?.phone || '',
          avatarUrl:
            dbUser.avatarUrl ||
            rosterAccount?.avatarUrl ||
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
          assignedWardRollNos: dbUser.assignedWardRollNos,
        };
      }
    } catch (err) {
      // If DB is explicitly configured but unreachable, fail gracefully on DB-backed routes rather than spoofing role
      if (err instanceof DatabaseUnavailableError || err instanceof DatabaseConfigError) {
        return {
          ok: false,
          response: NextResponse.json(
            { error: 'Institutional authentication database temporarily unavailable.', code: err.code },
            { status: 503 }
          ),
        };
      }
    }
  }

  if (!rosterAccount) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized institutional account.' }, { status: 401 }),
    };
  }

  return {
    ok: true,
    ctx: {
      user: rosterAccount,
      sessionUserId: rosterAccount.id,
    },
  };
}

/**
 * Simple sliding-window in-memory rate limiter per IP+route for sensitive endpoints.
 */
const rateMap = new Map<string, { count: number; resetAt: number }>();

export function checkRateLimit(
  req: NextRequest,
  bucket: string,
  maxRequests = 40,
  windowMs = 60_000
): NextResponse | null {
  const forwarded = req.headers.get('x-forwarded-for') || 'local';
  const ip = forwarded.split(',')[0].trim();
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const existing = rateMap.get(key);

  if (!existing || now > existing.resetAt) {
    rateMap.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  existing.count += 1;
  if (existing.count > maxRequests) {
    return NextResponse.json(
      { error: 'Rate limit exceeded for sensitive operation. Please retry shortly.' },
      { status: 429 }
    );
  }
  return null;
}

export function mapDatabaseErrorToResponse(err: unknown): NextResponse {
  if (err instanceof DatabaseConfigError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: 503 });
  }
  if (err instanceof DatabaseUnavailableError) {
    return NextResponse.json({ error: err.message, code: err.code }, { status: 503 });
  }
  const msg = err instanceof Error ? err.message : 'Internal server error';
  const code = (err as { code?: string | number })?.code;
  if (code === 11000) {
    return NextResponse.json({ error: 'Duplicate key conflict: record already exists.', code: 'DUPLICATE_KEY' }, { status: 409 });
  }
  if (code === 'VERSION_CONFLICT') {
    return NextResponse.json({ error: msg, code: 'VERSION_CONFLICT' }, { status: 409 });
  }
  if (code === 'INVALID_STATE_TRANSITION') {
    return NextResponse.json({ error: msg, code: 'INVALID_STATE_TRANSITION' }, { status: 400 });
  }
  return NextResponse.json({ error: msg }, { status: 500 });
}
