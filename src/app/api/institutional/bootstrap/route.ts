import { NextRequest, NextResponse } from 'next/server';
import {
  getInstitutionalStore,
  getSanitizedBootstrapForRole,
} from '@/lib/data-import/serverInstitutionalStore';
import {
  sanitizeUserAccount,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/security/session';

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized. Please sign in.' }, { status: 401 });
  }

  const store = getInstitutionalStore();
  const user = store.accounts.find((a) => a.id === session.userId);
  if (!user) {
    return NextResponse.json({ error: 'Account not found.' }, { status: 401 });
  }

  const payload = getSanitizedBootstrapForRole(user);
  return NextResponse.json({
    user: sanitizeUserAccount(user),
    ...payload,
  });
}
