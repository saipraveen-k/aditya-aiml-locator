import { NextRequest, NextResponse } from 'next/server';
import { getInstitutionalStore } from '@/lib/data-import/serverInstitutionalStore';
import { ensureAllIndexes } from '@/lib/db/collections';
import { isDatabaseConfigured } from '@/lib/db/mongodb';
import { userRepository } from '@/lib/repositories/userRepository';
import { operationalService } from '@/lib/services/operationalService';
import {
  checkRateLimit,
  requireAuthenticatedUser,
} from '@/lib/security/apiAuth';
import {
  sanitizeUserAccount,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from '@/lib/security/session';

export async function GET(req: NextRequest) {
  const store = getInstitutionalStore();
  let currentUser = null;

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const auth = await requireAuthenticatedUser(req);
    if (auth.ok) {
      currentUser = auth.ctx.user;
    }
  }

  let catalogSource = store.accounts.map((a) => ({
    id: a.id,
    empId: a.empId,
    name: a.name,
    email: a.email,
    role: a.role,
    title: a.title,
    cabin: a.cabin,
    avatarUrl: a.avatarUrl,
    wardCount: a.assignedWardRollNos?.length || 0,
  }));

  if (isDatabaseConfigured()) {
    try {
      await ensureAllIndexes();
      const dbCatalog = await userRepository.listLoginCatalog();
      if (dbCatalog.length > 0) {
        const avatarMap = new Map(store.accounts.map((a) => [a.id, a.avatarUrl]));
        catalogSource = dbCatalog.map((u) => ({
          id: u.userId,
          empId: u.empId,
          name: u.name,
          email: u.normalizedEmail,
          role: u.role,
          title: u.designation,
          cabin: u.cabin || 'Bhaskara Bhavan (AIML Block)',
          avatarUrl:
            u.avatarUrl ||
            avatarMap.get(u.userId) ||
            'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
          wardCount: u.assignedWardRollNos?.length || 0,
        }));
      }
    } catch {
      // Fallback safely to roster catalog on GET /session so login page remains visible
    }
  }

  return NextResponse.json({
    authenticated: Boolean(currentUser),
    user: currentUser ? sanitizeUserAccount(currentUser) : null,
    dbConfigured: isDatabaseConfigured(),
    stats: {
      totalStudents: store.dataQualityReport.summary.totalStudents,
      ivStudents: store.dataQualityReport.summary.studentsBySemester.IV,
      viStudents: store.dataQualityReport.summary.studentsBySemester.VI,
      totalStaff: store.dataQualityReport.summary.totalUniqueStaff,
      totalProctors: store.dataQualityReport.summary.totalProctors,
    },
    loginCatalog: catalogSource,
  });
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(req, 'auth_session_login', 30, 60_000);
  if (rl) return rl;

  try {
    const body = (await req.json()) as {
      accountId?: string;
      email?: string;
      role?: 'ADMIN' | 'PROCTOR';
      passcode?: string;
      isRoleSwitch?: boolean;
    };

    const store = getInstitutionalStore();
    const configuredPasscode = process.env.INSTITUTIONAL_PASSCODE;

    if (configuredPasscode) {
      if (body.isRoleSwitch) {
        // Require existing valid ADMIN session before permitting role context switching when passcode protection is active
        const existingAuth = await requireAuthenticatedUser(req);
        if (!existingAuth.ok || existingAuth.ctx.user.role !== 'ADMIN') {
          return NextResponse.json(
            { error: 'Role switching requires an active ADMIN session when passcode mode is enabled.' },
            { status: 403 }
          );
        }
      } else if (body.passcode !== configuredPasscode) {
        return NextResponse.json({ error: 'Invalid institutional passcode.' }, { status: 401 });
      }
    }

    let account = body.accountId
      ? store.accounts.find((a) => a.id === body.accountId)
      : undefined;

    if (!account && body.email) {
      const cleanEmail = body.email.trim().toLowerCase();
      account = store.accounts.find((a) => a.email.toLowerCase() === cleanEmail);
    }

    if (!account && body.role === 'ADMIN') {
      account = store.accounts.find((a) => a.role === 'ADMIN');
    } else if (!account && body.role === 'PROCTOR') {
      account = store.accounts.find((a) => a.role === 'PROCTOR');
    }

    if (isDatabaseConfigured()) {
      try {
        await ensureAllIndexes();
        const dbUser = account
          ? await userRepository.findByUserId(account.id)
          : body.email
          ? await userRepository.findByNormalizedEmail(body.email)
          : null;

        if (dbUser) {
          if (!dbUser.isActive) {
            return NextResponse.json(
              { error: 'This institutional account is currently disabled.' },
              { status: 403 }
            );
          }
          account = {
            id: dbUser.userId,
            empId: dbUser.empId,
            name: dbUser.name,
            email: dbUser.normalizedEmail,
            role: dbUser.role,
            title: dbUser.designation,
            department: dbUser.department,
            cabin: dbUser.cabin || 'Bhaskara Bhavan (AIML Block)',
            phone: account?.phone || '',
            avatarUrl:
              dbUser.avatarUrl ||
              account?.avatarUrl ||
              'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=300&q=80',
            assignedWardRollNos: dbUser.assignedWardRollNos,
          };
          await userRepository.recordLogin(dbUser.userId);
        }
      } catch {
        // Proceed with institutional roster login cleanly if DB isn't seeded yet
      }
    }

    if (!account) {
      return NextResponse.json(
        { error: 'Matching institutional account not found.' },
        { status: 404 }
      );
    }

    const token = signSessionToken({
      userId: account.id,
      empId: account.empId,
      name: account.name,
      email: account.email,
      role: account.role,
    });

    await operationalService.recordAudit({
      actorId: account.id,
      actorName: account.name,
      actorRole: account.role,
      action: body.isRoleSwitch ? 'ROLE_CONTEXT_SWITCH' : 'PORTAL_SIGN_IN',
      target: account.id,
      details: `${account.role} session initiated (${account.email})`,
    });

    const res = NextResponse.json({
      authenticated: true,
      user: sanitizeUserAccount(account),
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 8 * 3600,
    });

    return res;
  } catch {
    return NextResponse.json({ error: 'Invalid login payload.' }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (session) {
    await operationalService.recordAudit({
      actorId: session.userId,
      actorName: session.name,
      actorRole: session.role,
      action: 'PORTAL_SIGN_OUT',
      target: session.userId,
      details: 'Session terminated by user.',
    });
  }
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
