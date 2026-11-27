import 'server-only';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { assertOwnerSecurityConfigured } from './config.ts';

type OwnerContext = {
  purpose: 'challenge' | 'enroll';
  factorId?: string;
  challengeId?: string;
  next?: string;
  expiresAt: number;
};

function ownerSecret(): string {
  assertOwnerSecurityConfigured();
  return process.env.OWNER_SESSION_SECRET as string;
}

function signValue(value: string): string {
  return createHmac('sha256', ownerSecret()).update(value).digest('base64url');
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function signOwnerContext(context: OwnerContext): string {
  const payload = Buffer.from(JSON.stringify(context)).toString('base64url');
  return `${payload}.${signValue(payload)}`;
}

export function verifyOwnerContext(raw: string | undefined): OwnerContext | null {
  if (!raw || typeof raw !== 'string') return null;
  const [payload, signature, extra] = raw.split('.');
  if (!payload || !signature || extra !== undefined) return null;
  if (!safeEqual(signature, signValue(payload))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<OwnerContext>;
    if (parsed.purpose !== 'challenge' && parsed.purpose !== 'enroll') return null;
    if (typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= Date.now()) return null;
    if (parsed.factorId !== undefined && (typeof parsed.factorId !== 'string' || !parsed.factorId)) return null;
    if (parsed.challengeId !== undefined && (typeof parsed.challengeId !== 'string' || !parsed.challengeId)) return null;
    if (parsed.next !== undefined && typeof parsed.next !== 'string') return null;

    return {
      purpose: parsed.purpose,
      ...(parsed.factorId ? { factorId: parsed.factorId } : {}),
      ...(parsed.challengeId ? { challengeId: parsed.challengeId } : {}),
      ...(parsed.next ? { next: parsed.next } : {}),
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

export function createOwnerCsrfToken(accessToken: string): string {
  if (!accessToken) throw new Error('missing_owner_session');
  return signValue(`owner-csrf:${accessToken}`);
}

export function verifyOwnerCsrfToken(
  accessToken: string | readonly string[],
  token: unknown,
): boolean {
  if (typeof token !== 'string') return false;
  const tokens = Array.isArray(accessToken) ? accessToken : [accessToken];
  return tokens.some(
    (candidate) => candidate && safeEqual(token, createOwnerCsrfToken(candidate)),
  );
}

export function safeOwnerNextPath(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/owner')) return '/owner';
  if (/[\r\n\u0000-\u001f\u007f]/.test(value)) return '/owner';

  try {
    const parsed = new URL(value, 'http://owner.internal');
    if (parsed.origin !== 'http://owner.internal') return '/owner';
    if (parsed.search || parsed.hash) return '/owner';
    if (!/^\/owner(?:\/[A-Za-z0-9_-]+)*\/?$/.test(parsed.pathname)) return '/owner';
    return parsed.pathname.replace(/\/+$/, '') || '/owner';
  } catch {
    return '/owner';
  }
}

export function newOwnerIdempotencyKey(): string {
  return randomUUID();
}

export function newOwnerCorrelationId(): string {
  return randomUUID();
}
