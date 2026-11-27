import type { AuthMFAListFactorsResponse, Factor } from '@supabase/auth-js';

export type OwnerMfaFactor = Factor;
export type OwnerMfaFactorData = NonNullable<AuthMFAListFactorsResponse['data']>;

export class OwnerMfaFactorDataError extends Error {
  constructor() {
    super('invalid_factor_data');
    this.name = 'OwnerMfaFactorDataError';
  }
}

function assertOwnerMfaFactorData(data: unknown): asserts data is OwnerMfaFactorData {
  if (!data || typeof data !== 'object' || !Array.isArray((data as { all?: unknown }).all)) {
    throw new OwnerMfaFactorDataError();
  }
  for (const factor of (data as { all: readonly unknown[] }).all) {
    if (
      !factor ||
      typeof factor !== 'object' ||
      typeof (factor as { id?: unknown }).id !== 'string' ||
      typeof (factor as { factor_type?: unknown }).factor_type !== 'string' ||
      typeof (factor as { status?: unknown }).status !== 'string' ||
      typeof (factor as { created_at?: unknown }).created_at !== 'string'
    ) {
      throw new OwnerMfaFactorDataError();
    }
  }
}

export function ownerCompleteFactors(data: OwnerMfaFactorData): readonly OwnerMfaFactor[] {
  assertOwnerMfaFactorData(data);
  return data.all;
}

export function ownerTotpFactors(data: OwnerMfaFactorData): readonly OwnerMfaFactor[] {
  return ownerCompleteFactors(data).filter(
    (factor) =>
      factor.factor_type === 'totp' &&
      (factor.status === 'verified' || factor.status === 'unverified'),
  );
}

export function ownerVerifiedTotpFactors(data: OwnerMfaFactorData): readonly OwnerMfaFactor[] {
  return ownerTotpFactors(data).filter((factor) => factor.status === 'verified');
}

export function ownerUnverifiedTotpFactors(data: OwnerMfaFactorData): readonly OwnerMfaFactor[] {
  return ownerTotpFactors(data).filter((factor) => factor.status === 'unverified');
}

export function ownerAbandonedUnverifiedFactors(
  data: OwnerMfaFactorData,
  now: number = Date.now(),
  minimumAgeMs = 10 * 60_000,
): readonly OwnerMfaFactor[] {
  return ownerUnverifiedTotpFactors(data).filter((factor) => {
    const createdAt = Date.parse(factor.created_at);
    if (!Number.isFinite(createdAt) || createdAt > now) return false;
    return now - createdAt >= minimumAgeMs;
  });
}

export function ownerFactorCounts(factors: readonly OwnerMfaFactor[]): {
  totp: number;
  verifiedTotp: number;
  unverifiedTotp: number;
} {
  const verifiedTotp = factors.filter((factor) => factor.status === 'verified').length;
  return {
    totp: factors.length,
    verifiedTotp,
    unverifiedTotp: factors.length - verifiedTotp,
  };
}

export function ownerMfaEnrollmentKey(userId: string): string {
  return `owner-mfa-enroll:${userId}`;
}

export class OwnerMfaEnrollmentGuard {
  private readonly active = new Set<string>();

  tryAcquire(key: string): boolean {
    if (this.active.has(key)) return false;
    this.active.add(key);
    return true;
  }

  release(key: string): void {
    this.active.delete(key);
  }
}

export const ownerMfaEnrollmentGuard = new OwnerMfaEnrollmentGuard();
