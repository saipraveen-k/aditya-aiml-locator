import { NextRequest, NextResponse } from 'next/server';
import { appendAuditLog, getInstitutionalStore } from '@/lib/data-import/serverInstitutionalStore';
import { SESSION_COOKIE_NAME, verifySessionToken } from '@/lib/security/session';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const store = getInstitutionalStore();
  const user = store.accounts.find((a) => a.id === session.userId);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  const logs =
    user.role === 'ADMIN'
      ? store.auditLogs
      : store.auditLogs.filter((l) => l.actorName === user.name);

  return NextResponse.json({ logs });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { action: string; target: string; details: string };
    const entry = appendAuditLog({
      actorName: session.name,
      actorRole: session.role,
      action: String(body.action || 'ACTION').slice(0, 80),
      target: String(body.target || '').slice(0, 120),
      details: String(body.details || '').slice(0, 300),
    });
    return NextResponse.json({ entry });
  } catch {
    return NextResponse.json({ error: 'Invalid audit payload.' }, { status: 400 });
  }
}
