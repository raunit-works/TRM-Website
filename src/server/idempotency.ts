import 'server-only';
import { createHash, randomUUID } from 'node:crypto';

export type OperationPrefix =
  | 'enq'
  | 'con'
  | 'approval'
  | 'notification'
  | 'calendar';

export type ReferencePrefix = 'ENQ' | 'CON';

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);

  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(
      ([a], [b]) => a.localeCompare(b),
    );
    return entries.reduce<Record<string, unknown>>((result, [key, item]) => {
      result[key] = canonicalize(item);
      return result;
    }, {});
  }

  if (typeof value === 'undefined') return null;
  return value;
}

export function canonicalJson(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

export function fingerprintPayload(value: unknown): string {
  return createHash('sha256').update(canonicalJson(value)).digest('hex');
}

export function createOperationId(prefix: OperationPrefix): string {
  return `${prefix}_${randomUUID()}`;
}

export function createPublicReference(prefix: ReferencePrefix): string {
  const suffix = randomUUID().replace(/-/g, '').slice(0, 12).toUpperCase();
  return `${prefix}-${suffix}`;
}

export function hashReviewToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
