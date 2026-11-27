import 'server-only';

export const MAX_SUBMISSION_BODY_CHARS = 12_000;

export type OriginCheckInput = {
  origin: string | null | undefined;
  host: string | null | undefined;
  fetchSite: string | null | undefined;
  allowedOrigins?: readonly string[];
};

export type RateLimiter = {
  consume: (key: string, now?: number) => boolean;
};

export function isAllowedOrigin(input: OriginCheckInput): boolean {
  if (input.fetchSite && !['same-origin', 'same-site', 'none'].includes(input.fetchSite)) {
    return false;
  }
  if (!input.origin) return true;
  if (!input.host) return false;

  try {
    const originHost = new URL(input.origin).host;
    if (originHost === input.host) return true;
    return (input.allowedOrigins ?? []).some((allowed) => {
      try {
        return new URL(allowed).origin === new URL(input.origin as string).origin;
      } catch {
        return false;
      }
    });
  } catch {
    return false;
  }
}

export function isHoneypotEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === '';
}

export function createInMemoryRateLimiter(
  limit: number,
  windowMs: number,
): RateLimiter {
  const buckets = new Map<string, { count: number; resetAt: number }>();

  return {
    consume(key, now = Date.now()) {
      const bucket = buckets.get(key);
      if (!bucket || now >= bucket.resetAt) {
        buckets.set(key, { count: 1, resetAt: now + windowMs });
        return true;
      }
      if (bucket.count >= limit) return false;
      bucket.count += 1;
      return true;
    },
  };
}

export function isBodyWithinLimit(value: unknown): boolean {
  try {
    return JSON.stringify(value ?? null).length <= MAX_SUBMISSION_BODY_CHARS;
  } catch {
    return false;
  }
}
