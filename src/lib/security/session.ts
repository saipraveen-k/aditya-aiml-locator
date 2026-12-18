import crypto from 'crypto';
import { UserAccount, UserRole } from '@/types/institutional';

// Held on globalThis so dev hot-reloads and separately bundled routes share one secret
const globalForSession = globalThis as unknown as { __adityaEphemeralSecret?: string };

function getSessionSecret(): string {
  const configured = process.env.INSTITUTIONAL_SESSION_SECRET?.trim();
  if (configured) return configured;
  if (!globalForSession.__adityaEphemeralSecret) {
    globalForSession.__adityaEphemeralSecret = crypto.randomBytes(32).toString('hex');
    if (process.env.NODE_ENV === 'production') {
      console.warn(
        '[auth] INSTITUTIONAL_SESSION_SECRET is not set. Sessions end on every restart and will not work across multiple instances.'
      );
    }
  }
  return globalForSession.__adityaEphemeralSecret;
}

export const SESSION_COOKIE_NAME = 'aditya_aiml_session';

export interface SessionPayload {
  userId: string;
  empId?: string;
  name: string;
  email: string;
  role: UserRole;
  exp: number;
}

export function signSessionToken(payload: Omit<SessionPayload, 'exp'>, ttlSeconds = 8 * 3600): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;

  const expected = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  try {
    const a = Buffer.from(sig, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (!decoded.exp || decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function maskPhoneNumber(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length <= 4) return '••••';
  return `${'•'.repeat(digits.length - 4)}${digits.slice(-4)}`;
}

export function sanitizeUserAccount(user: UserAccount): UserAccount {
  return {
    ...user,
    phone: user.phone ? maskPhoneNumber(user.phone) : undefined,
  };
}
