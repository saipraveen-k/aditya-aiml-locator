import { NextRequest, NextResponse } from 'next/server';
import {
  appendAuditLog,
  getInstitutionalStore,
} from '@/lib/data-import/serverInstitutionalStore';
import {
  sanitizeUserAccount,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
} from '@/lib/security/session';

export async function GET(req: NextRequest) {
  const store = getInstitutionalStore();
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);

  const currentUser = session
    ? store.accounts.find((a) => a.id === session.userId) || null
    : null;

  // Public role directory for LoginPage (no phones, no private ward roll numbers)
  const loginCatalog = store.accounts.map((a) => ({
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

  return NextResponse.json({
    authenticated: Boolean(currentUser),
    user: currentUser ? sanitizeUserAccount(currentUser) : null,
    stats: {
      totalStudents: store.dataQualityReport.summary.totalStudents,
      ivStudents: store.dataQualityReport.summary.studentsBySemester.IV,
      viStudents: store.dataQualityReport.summary.studentsBySemester.VI,
      totalStaff: store.dataQualityReport.summary.totalUniqueStaff,
      totalProctors: store.dataQualityReport.summary.totalProctors,
    },
    loginCatalog,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      accountId?: string;
      email?: string;
      role?: 'ADMIN' | 'PROCTOR';
      passcode?: string;
      isRoleSwitch?: boolean;
    };

    const store = getInstitutionalStore();

    // Validate passcode only when supplied from login form (demo mode allows 1-click evaluation)
    const configuredPasscode = process.env.INSTITUTIONAL_PASSCODE;
    if (configuredPasscode && !body.isRoleSwitch && body.passcode !== configuredPasscode) {
      return NextResponse.json({ error: 'Invalid institutional passcode.' }, { status: 401 });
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

    appendAuditLog({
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
  const store = getInstitutionalStore();
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (session) {
    const acc = store.accounts.find((a) => a.id === session.userId);
    if (acc) {
      appendAuditLog({
        actorName: acc.name,
        actorRole: acc.role,
        action: 'PORTAL_SIGN_OUT',
        target: acc.id,
        details: 'Session terminated by user.',
      });
    }
  }
  const res = NextResponse.json({ authenticated: false });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}
