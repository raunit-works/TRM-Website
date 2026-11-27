"use server";

import { appendFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import {
  assertOwnerMutationOrigin,
  assertOwnerMutationRequest,
  OwnerAuthorizationError,
  ownerCsrfToken,
} from "@/server/owner/authorization.ts";

import { verifyConsultationAvailabilityForOwner } from "@/server/owner/approval.ts";
import { AUTHORIZED_OWNER_EMAIL } from "@/server/owner/config.ts";
import {
  ownerAbandonedUnverifiedFactors,
  ownerCompleteFactors,
  ownerFactorCounts,
  ownerMfaEnrollmentGuard,
  ownerMfaEnrollmentKey,
  ownerTotpFactors,
  ownerUnverifiedTotpFactors,
  ownerVerifiedTotpFactors,
  type OwnerMfaFactor,
} from "@/server/owner/mfa-factors.ts";
import {
  InvalidOwnerQrError,
  normalizeOwnerQrDataUrl,
  OWNER_QR_DATA_URL_PREFIX,
} from "@/server/owner/mfa-qr.ts";
import {
  newOwnerCorrelationId,
  newOwnerIdempotencyKey,
  safeOwnerNextPath,
  verifyOwnerContext,
} from "@/server/owner/session-security.ts";
import {
  clearOwnerContextCookie,
  clearOwnerSessionCookies,
  readOwnerContextCookie,
  readOwnerSession,
  setOwnerContextCookie,
  setOwnerSessionCookies,
} from "@/server/owner/session.ts";
import { resolveZonedLocalTime } from "@/lib/timezone.ts";
import { SUPABASE_ENV_KEYS } from "@/server/supabase.ts";
import { TALKREACH_SCHEMA, type Database } from "@/types/database.ts";

export type OwnerFormState = {
  status: "idle" | "success" | "error";
  message: string;
};

export type OwnerMfaEnrollmentState = {
  status: "idle" | "qr" | "error";
  qrDataUrl: string;
  factorId: string;
  message: string;
};

function createAnonClient() {
  const url = process.env[SUPABASE_ENV_KEYS.url];
  const publishableKey = process.env[SUPABASE_ENV_KEYS.publishableKey];
  if (!url || !publishableKey) throw new Error("supabase_not_configured");

  return createClient<Database, typeof TALKREACH_SCHEMA>(url, publishableKey, {
    db: { schema: TALKREACH_SCHEMA },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

function textField(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

async function readPreMfaSession() {
  const result = await readOwnerSession({ requireAal2: false, allowRefresh: true });
  return result.status === "mfa_required" ? result.session : null;
}

async function requireAuthorizedOwner() {
  const result = await readOwnerSession({ requireAal2: true, allowRefresh: true });
  if (result.status === "authorized") return result.session;
  if (result.status === "mfa_required") {
    throw new OwnerAuthorizationError("mfa_required");
  }
  throw new OwnerAuthorizationError("unauthenticated");
}

function safeOwnerError(error: unknown): OwnerFormState {
  if (error instanceof OwnerAuthorizationError) {
    if (error.code === "mfa_required") {
      return { status: "error", message: "Multi-factor verification is required." };
    }
    return { status: "error", message: "Your session could not be verified. Please sign in again." };
  }
  return { status: "error", message: "The action could not be completed. Please try again." };
}

type OwnerMfaDiagnostic = {
  operation: string;
  correlationId: string;
  sessionPresent: boolean;
  sessionRefreshed?: boolean;
  originValid?: boolean;
  csrfValid?: boolean;
  aal?: string;
  verifyAalClaim?: string;
  getSessionAalClaim?: string;
  accessTokenPresent?: boolean;
  refreshTokenPresent?: boolean;
  nextPath?: string;
  factorCounts?: { totp: number; verifiedTotp: number; unverifiedTotp: number };
  errorCode?: string;
  status?: number;
};

const MFA_DIAGNOSTIC_PATH = join(
  tmpdir(),
  "opencode",
  "phase5-1",
  "owner-mfa-diagnostic.log",
);

function logOwnerMfaDiagnostic(diagnostic: OwnerMfaDiagnostic): void {
  if (process.env.NODE_ENV === "production") return;
  console.warn("[owner-mfa]", JSON.stringify(diagnostic));
  try {
    mkdirSync(dirname(MFA_DIAGNOSTIC_PATH), { recursive: true });
    appendFileSync(
      MFA_DIAGNOSTIC_PATH,
      `${JSON.stringify({ at: new Date().toISOString(), ...diagnostic })}\n`,
    );
  } catch {}
}

function ownerJwtAal(token: string | undefined): string | undefined {
  if (!token) return undefined;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return undefined;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
    return typeof payload.aal === "string" ? payload.aal : undefined;
  } catch {
    return undefined;
  }
}

function decisionErrorMessage(message: string): string {
  if (message.includes("reservation_conflict")) {
    return "That time now conflicts with another reserved consultation.";
  }
  if (message.includes("calendar_verification")) {
    return "Calendar availability could not be verified. No decision was recorded.";
  }
  if (message.includes("owner_availability") || message.includes("outside_owner_availability")) {
    return "The requested time is outside the approved owner availability. No decision was recorded.";
  }
  if (message.includes("invalid_transition")) {
    return "This request has already changed status and cannot be updated again.";
  }
  if (message.includes("outside_scheduling_window")) {
    return "The requested time is outside the scheduling window. No decision was recorded.";
  }
  return "The decision could not be recorded. Please reload the request and try again.";
}

export async function ownerSignIn(
  _state: OwnerFormState,
  formData: FormData,
): Promise<OwnerFormState> {
  const email = textField(formData, "email").toLowerCase();
  const password = textField(formData, "password");
  const next = safeOwnerNextPath(formData.get("next"));

  if (email !== AUTHORIZED_OWNER_EMAIL || !password || password.length > 200) {
    return { status: "error", message: "The credentials could not be verified." };
  }

  try {
    await assertOwnerMutationOrigin();
  } catch {
    return { status: "error", message: "The sign-in request could not be verified." };
  }

  const client = createAnonClient();
  const result = await client.auth.signInWithPassword({ email, password });
  if (result.error || !result.data.session) {
    return { status: "error", message: "The credentials could not be verified." };
  }

  await setOwnerSessionCookies({
    accessToken: result.data.session.access_token,
    refreshToken: result.data.session.refresh_token ?? "",
  });

  const factors = await client.auth.mfa.listFactors();
  if (factors.error || !factors.data) {
    return { status: "error", message: "MFA verification could not be started. Please sign in again." };
  }
  const verifiedTotp = ownerVerifiedTotpFactors(factors.data)[0];

  if (!verifiedTotp) {
    await setOwnerContextCookie({
      purpose: "enroll",
      next,
      expiresAt: Date.now() + 10 * 60_000,
    });
    redirect("/owner/mfa?setup=required");
  }

  const challenge = await client.auth.mfa.challenge({ factorId: verifiedTotp.id });
  if (challenge.error || !challenge.data?.id) {
    return { status: "error", message: "MFA verification could not be started. Please sign in again." };
  }

  await setOwnerContextCookie({
    purpose: "challenge",
    factorId: verifiedTotp.id,
    challengeId: challenge.data.id,
    next,
    expiresAt: Date.now() + 10 * 60_000,
  });
  redirect("/owner/mfa?reason=verification_required");
}

function safeMfaErrorCode(error: unknown): string | undefined {
  if (!error || typeof error !== "object") return undefined;
  const code = (error as { code?: unknown }).code;
  return typeof code === "string" && /^[a-z0-9_]+$/i.test(code) ? code : undefined;
}

function safeMfaStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" ? status : undefined;
}

type AnonClient = ReturnType<typeof createAnonClient>;

function enrollmentErrorMessage(code: string | undefined): string {
  switch (code) {
    case "mfa_totp_enroll_not_enabled":
      return "Authenticator enrolment is not enabled for this account. Please contact support.";
    case "mfa_factor_name_conflict":
      return "An incomplete enrolment still exists. Please sign in again before generating a QR code.";
    case "too_many_enrolled_mfa_factors":
      return "The maximum number of authenticators has been reached. Please contact support.";
    case "insufficient_aal":
    case "mfa_ip_address_mismatch":
      return "Your session expired. Please sign in again.";
    default:
      return "Authenticator enrolment could not be started. Please try again or sign in again.";
  }
}

async function unenrollAbandonedFactors(
  client: AnonClient,
  factors: readonly OwnerMfaFactor[],
  correlationId: string,
  aal: string | undefined,
): Promise<{ ok: true } | { ok: false; errorCode?: string; status?: number }> {
  for (const factor of factors) {
    const unenrolled = await client.auth.mfa.unenroll({ factorId: factor.id });
    if (unenrolled.error) {
      logOwnerMfaDiagnostic({
        operation: "mfa.unenroll",
        correlationId,
        sessionPresent: true,
        aal,
        factorCounts: ownerFactorCounts(factors),
        errorCode: safeMfaErrorCode(unenrolled.error),
        status: safeMfaStatus(unenrolled.error),
      });
      return {
        ok: false,
        errorCode: safeMfaErrorCode(unenrolled.error),
        status: safeMfaStatus(unenrolled.error),
      };
    }
  }
  return { ok: true };
}

async function retireCreatedEnrollmentFactor(
  client: AnonClient,
  factorId: string,
  correlationId: string,
  aal: string | undefined,
  sessionRefreshed: boolean,
): Promise<{ ok: true } | { ok: false; errorCode?: string; status?: number }> {
  const fail = (errorCode: string, status?: number) => {
    logOwnerMfaDiagnostic({
      operation: "mfa.enroll.orphan_cleanup",
      correlationId,
      sessionPresent: true,
      sessionRefreshed,
      aal,
      errorCode,
      status,
    });
    return { ok: false as const, errorCode, status };
  };

  try {
    const factors = await client.auth.mfa.listFactors();
    if (factors.error || !factors.data) {
      return fail(safeMfaErrorCode(factors.error) ?? "factor_data_unavailable", safeMfaStatus(factors.error));
    }
    const target = ownerCompleteFactors(factors.data).find((factor) => factor.id === factorId);
    if (!target || target.factor_type !== "totp" || target.status !== "unverified") {
      return fail("created_factor_not_retirable");
    }

    const unenrolled = await client.auth.mfa.unenroll({ factorId });
    if (unenrolled.error) {
      return fail(safeMfaErrorCode(unenrolled.error) ?? "unenroll_failed", safeMfaStatus(unenrolled.error));
    }

    const check = await client.auth.mfa.listFactors();
    if (check.error || !check.data) {
      return fail(safeMfaErrorCode(check.error) ?? "cleanup_check_unavailable", safeMfaStatus(check.error));
    }
    if (ownerCompleteFactors(check.data).some((factor) => factor.id === factorId)) {
      return fail("created_factor_still_present");
    }
    return { ok: true };
  } catch {
    return fail("cleanup_exception");
  }
}

export async function startOwnerMfaEnrollment(
  _state: OwnerMfaEnrollmentState,
  formData: FormData,
): Promise<OwnerMfaEnrollmentState> {
  const session = await readPreMfaSession();
  if (!session) {
    return {
      status: "error",
      qrDataUrl: "",
      factorId: "",
      message: "Your session expired. Please sign in again.",
    };
  }

  const correlationId = newOwnerCorrelationId();
  try {
    await assertOwnerMutationOrigin();
    await assertOwnerMutationRequest(formData, session.csrfTokens);
  } catch (error) {
    const code = error instanceof OwnerAuthorizationError ? error.code : safeMfaErrorCode(error);
    logOwnerMfaDiagnostic({
      operation: "mfa.enroll.authorization",
      correlationId,
      sessionPresent: true,
      sessionRefreshed: session.refreshed,
      originValid: code !== "invalid_origin" && code !== "origin_mismatch" && code !== "cross_site_request",
      csrfValid: code !== "invalid_csrf",
      errorCode: code,
      status: safeMfaStatus(error),
    });
    return {
      status: "error",
      qrDataUrl: "",
      factorId: "",
      message:
        code === "invalid_csrf"
          ? "Your session changed. Reload the MFA page and try again."
          : "The enrolment request could not be verified. Reload the page and try again.",
    };
  }

  const enrollmentGuardKey = ownerMfaEnrollmentKey(session.user.id);
  let enrollmentGuardHeld = false;
  try {
    const assurance = await session.client.auth.mfa.getAuthenticatorAssuranceLevel();
    const currentLevel = assurance.data?.currentLevel ?? undefined;
    logOwnerMfaDiagnostic({
      operation: "mfa.enroll.request",
      correlationId,
      sessionPresent: true,
      sessionRefreshed: session.refreshed,
      originValid: true,
      csrfValid: true,
      aal: currentLevel,
    });

    if (!ownerMfaEnrollmentGuard.tryAcquire(enrollmentGuardKey)) {
      logOwnerMfaDiagnostic({
        operation: "mfa.enroll.concurrent",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        aal: currentLevel,
        errorCode: "enrollment_in_progress",
      });
      return {
        status: "error",
        qrDataUrl: "",
        factorId: "",
        message: "An authenticator enrolment is already in progress. Please wait and try again.",
      };
    }
    enrollmentGuardHeld = true;

    const factorsResult = await session.client.auth.mfa.listFactors();
    if (factorsResult.error) {
      logOwnerMfaDiagnostic({
        operation: "mfa.listFactors",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        aal: currentLevel,
        errorCode: safeMfaErrorCode(factorsResult.error),
        status: safeMfaStatus(factorsResult.error),
      });
      return {
        status: "error",
        qrDataUrl: "",
        factorId: "",
        message: "Authenticator enrolment could not be read. Please sign in again.",
      };
    }

    let factors: readonly OwnerMfaFactor[] = ownerTotpFactors(factorsResult.data);
    if (ownerVerifiedTotpFactors(factorsResult.data).length > 0) {
      logOwnerMfaDiagnostic({
        operation: "mfa.enroll.verified_exists",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        aal: currentLevel,
        factorCounts: ownerFactorCounts(factors),
      });
      return {
        status: "error",
        qrDataUrl: "",
        factorId: "",
        message: "A verified authenticator is already configured. Please sign in to verify it.",
      };
    }

    const abandoned = ownerAbandonedUnverifiedFactors(factorsResult.data);
    const activeUnverified = ownerUnverifiedTotpFactors(factorsResult.data).filter(
      (factor) => !abandoned.some((candidate) => candidate.id === factor.id),
    );
    if (activeUnverified.length > 0) {
      logOwnerMfaDiagnostic({
        operation: "mfa.enroll.active_exists",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        aal: currentLevel,
        factorCounts: ownerFactorCounts(factors),
        errorCode: "enrollment_waiting_for_code",
      });
      return {
        status: "error",
        qrDataUrl: "",
        factorId: "",
        message: "An authenticator enrolment is already waiting for a code. Enter that code or try again after it expires.",
      };
    }

    const cleanup = await unenrollAbandonedFactors(
      session.client,
      abandoned,
      correlationId,
      currentLevel,
    );
    if (!cleanup.ok) {
      logOwnerMfaDiagnostic({
        operation: "mfa.enroll.cleanup_failed",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        aal: currentLevel,
        factorCounts: ownerFactorCounts(factors),
        errorCode: cleanup.errorCode,
        status: cleanup.status,
      });
      return {
        status: "error",
        qrDataUrl: "",
        factorId: "",
        message: "A previous incomplete enrolment could not be cleared. Please sign in again.",
      };
    }

    const enrollParams = {
      factorType: "totp" as const,
      issuer: "Talkreach Media",
      friendlyName: "Owner Authenticator",
    };
    let enrolled = await session.client.auth.mfa.enroll(enrollParams);
    if (safeMfaErrorCode(enrolled.error) === "mfa_factor_name_conflict") {
      logOwnerMfaDiagnostic({
        operation: "mfa.enroll_name_conflict",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        aal: currentLevel,
        factorCounts: ownerFactorCounts(factors),
        errorCode: "mfa_factor_name_conflict",
        status: safeMfaStatus(enrolled.error),
      });
      const retryFactorsResult = await session.client.auth.mfa.listFactors();
      if (retryFactorsResult.error) {
        logOwnerMfaDiagnostic({
          operation: "mfa.listFactors.retry",
          correlationId,
          sessionPresent: true,
          sessionRefreshed: session.refreshed,
          aal: currentLevel,
          errorCode: safeMfaErrorCode(retryFactorsResult.error),
          status: safeMfaStatus(retryFactorsResult.error),
        });
        return {
          status: "error",
          qrDataUrl: "",
          factorId: "",
          message: "Authenticator enrolment could not be read. Please sign in again.",
        };
      }
      factors = ownerTotpFactors(retryFactorsResult.data);
      if (ownerVerifiedTotpFactors(retryFactorsResult.data).length > 0) {
        return {
          status: "error",
          qrDataUrl: "",
          factorId: "",
          message: "A verified authenticator is already configured. Please sign in to verify it.",
        };
      }
      const retryAbandoned = ownerAbandonedUnverifiedFactors(retryFactorsResult.data);
      const retryActiveUnverified = ownerUnverifiedTotpFactors(retryFactorsResult.data).filter(
        (factor) => !retryAbandoned.some((candidate) => candidate.id === factor.id),
      );
      if (retryActiveUnverified.length > 0) {
        return {
          status: "error",
          qrDataUrl: "",
          factorId: "",
          message: "Another enrolment is already waiting for a code. Enter that code or try again after it expires.",
        };
      }
      const retryCleanup = await unenrollAbandonedFactors(
        session.client,
        retryAbandoned,
        correlationId,
        currentLevel,
      );
      if (!retryCleanup.ok) {
        return {
          status: "error",
          qrDataUrl: "",
          factorId: "",
          message: "An incomplete enrolment still exists. Please sign in again.",
        };
      }
      enrolled = await session.client.auth.mfa.enroll(enrollParams);
    }

    const errorCode = safeMfaErrorCode(enrolled.error);
    const qrCode = enrolled.data?.totp?.qr_code;
    if (enrolled.error || !enrolled.data?.id || !qrCode) {
      logOwnerMfaDiagnostic({
        operation: "mfa.enroll",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        aal: currentLevel,
        factorCounts: ownerFactorCounts(factors),
        errorCode,
        status: safeMfaStatus(enrolled.error),
      });
      return {
        status: "error",
        qrDataUrl: "",
        factorId: "",
        message: enrollmentErrorMessage(errorCode),
      };
    }

    const failAfterEnroll = async (errorCode: string, recoverableMessage: string) => {
      const cleanup = await retireCreatedEnrollmentFactor(
        session.client,
        enrolled.data.id,
        correlationId,
        currentLevel,
        session.refreshed,
      );
      return {
        status: "error" as const,
        qrDataUrl: "",
        factorId: "",
        message: cleanup.ok
          ? recoverableMessage
          : "The enrolment could not be completed or safely cleared. Please reload and try again.",
      };
    };

    let qrDataUrl: string;
    try {
      qrDataUrl = normalizeOwnerQrDataUrl(qrCode);
    } catch (error) {
      logOwnerMfaDiagnostic({
        operation: "mfa.enroll.qr_response",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        aal: currentLevel,
        errorCode: error instanceof InvalidOwnerQrError ? "invalid_qr_response" : "qr_normalization_failed",
      });
      return failAfterEnroll("invalid_qr_response", "The authenticator response was invalid. Please try again.");
    }
    if (!qrDataUrl.startsWith(OWNER_QR_DATA_URL_PREFIX)) {
      logOwnerMfaDiagnostic({
        operation: "mfa.enroll.qr_response",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        aal: currentLevel,
        errorCode: "invalid_qr_response",
      });
      return failAfterEnroll("invalid_qr_response", "The authenticator response was invalid. Please try again.");
    }

    const next = safeOwnerNextPath(formData.get("next"));
    try {
      await setOwnerContextCookie({
        purpose: "enroll",
        factorId: enrolled.data.id,
        next,
        expiresAt: Date.now() + 10 * 60_000,
      });
    } catch (error) {
      logOwnerMfaDiagnostic({
        operation: "mfa.enroll.context",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        aal: currentLevel,
        errorCode: safeMfaErrorCode(error) ?? "context_persistence_failed",
      });
      return failAfterEnroll("context_persistence_failed", "The enrolment could not be saved. Please try again.");
    }

    return {
      status: "qr",
      qrDataUrl,
      factorId: enrolled.data.id,
      message: "Scan the QR code with your authenticator app, then enter the six-digit code.",
    };
  } catch (error) {
    const code = error instanceof OwnerAuthorizationError ? error.code : safeMfaErrorCode(error);
    logOwnerMfaDiagnostic({
      operation: "mfa.enroll.exception",
      correlationId,
      sessionPresent: true,
      sessionRefreshed: session.refreshed,
      errorCode: code,
      status: safeMfaStatus(error),
    });
    return {
      status: "error",
      qrDataUrl: "",
      factorId: "",
      message:
        code === "invalid_csrf"
          ? "Your session changed. Reload the MFA page and try again."
          : "Authenticator enrolment could not be started. Please try again or sign in again.",
    };
  } finally {
    if (enrollmentGuardHeld) ownerMfaEnrollmentGuard.release(enrollmentGuardKey);
  }
}

export async function ownerVerifyMfa(
  _state: OwnerFormState,
  formData: FormData,
): Promise<OwnerFormState> {
  const context = verifyOwnerContext(await readOwnerContextCookie());
  if (
    !context?.factorId ||
    (context.purpose === "challenge" && !context.challengeId)
  ) {
    return { status: "error", message: "The MFA challenge expired. Please sign in again." };
  }

  const session = await readPreMfaSession();
  if (!session) {
    return { status: "error", message: "Your session expired. Please sign in again." };
  }

  try {
    await assertOwnerMutationRequest(formData, session.csrfTokens);
  } catch (error) {
    const code = error instanceof OwnerAuthorizationError ? error.code : safeMfaErrorCode(error);
    logOwnerMfaDiagnostic({
      operation: "mfa.verify.authorization",
      correlationId: newOwnerCorrelationId(),
      sessionPresent: true,
      sessionRefreshed: session.refreshed,
      errorCode: code,
      status: safeMfaStatus(error),
    });
    return {
      status: "error",
      message:
        code === "invalid_csrf"
          ? "Your session changed. Reload the MFA page and try again."
          : "The verification request could not be verified.",
    };
  }

  const code = textField(formData, "code");
  if (!/^\d{6}$/.test(code)) {
    return { status: "error", message: "Enter the six-digit authenticator code." };
  }

  let challengeId =
    context.purpose === "challenge" ? context.challengeId : undefined;
  const factorId = context.factorId;
  const correlationId = newOwnerCorrelationId();

  if (!challengeId) {
    const factors = await session.client.auth.mfa.listFactors();
    if (factors.error) {
      logOwnerMfaDiagnostic({
        operation: "mfa.listFactors.verify",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        errorCode: safeMfaErrorCode(factors.error),
        status: safeMfaStatus(factors.error),
      });
      return { status: "error", message: "MFA verification could not be read. Please sign in again." };
    }
    const active = ownerTotpFactors(factors.data).find(
      (factor) => factor.id === factorId,
    );
    if (!active) {
      return { status: "error", message: "The authenticator enrolment expired. Please start again." };
    }
    const challenge = await session.client.auth.mfa.challenge({ factorId });
    if (challenge.error || !challenge.data?.id) {
      logOwnerMfaDiagnostic({
        operation: "mfa.challenge",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        errorCode: safeMfaErrorCode(challenge.error),
        status: safeMfaStatus(challenge.error),
      });
      return { status: "error", message: "MFA verification could not be started. Please sign in again." };
    }
    challengeId = challenge.data.id;
  }

  const verification = await session.client.auth.mfa.verify({
    factorId,
    challengeId,
    code,
  });
  if (verification.error) {
    logOwnerMfaDiagnostic({
        operation: "mfa.verify",
        correlationId,
        sessionPresent: true,
        sessionRefreshed: session.refreshed,
        errorCode: safeMfaErrorCode(verification.error),
        status: safeMfaStatus(verification.error),
      });
      return { status: "error", message: "That authenticator code was not accepted." };
    }


  const assurance = await session.client.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance.error || assurance.data?.currentLevel !== "aal2") {
    logOwnerMfaDiagnostic({
      operation: "mfa.assurance",
      correlationId,
      sessionPresent: true,
      sessionRefreshed: session.refreshed,
      aal: assurance.data?.currentLevel ?? undefined,
      errorCode: safeMfaErrorCode(assurance.error),
      status: safeMfaStatus(assurance.error),
    });
    return { status: "error", message: "MFA verification did not upgrade the session." };
  }
  logOwnerMfaDiagnostic({
    operation: "mfa.verified",
    correlationId,
    sessionPresent: true,
    sessionRefreshed: session.refreshed,
    originValid: true,
    csrfValid: true,
    aal: assurance.data.currentLevel,
  });

  const current = await session.client.auth.getSession();
  if (!current.data.session) {
    return { status: "error", message: "Your session expired. Please sign in again." };
  }

  logOwnerMfaDiagnostic({
    operation: "mfa.session.cookies",
    correlationId,
    sessionPresent: true,
    sessionRefreshed: session.refreshed,
    verifyAalClaim: ownerJwtAal(verification.data.access_token),
    getSessionAalClaim: ownerJwtAal(current.data.session.access_token),
    accessTokenPresent: Boolean(current.data.session.access_token),
    refreshTokenPresent: Boolean(current.data.session.refresh_token),
    nextPath: safeOwnerNextPath(context.next),
  });

  await setOwnerSessionCookies({
    accessToken: current.data.session.access_token,
    refreshToken: current.data.session.refresh_token ?? session.refreshToken,
  });
  await clearOwnerContextCookie();
  redirect(safeOwnerNextPath(context.next));
}

export async function cancelOwnerMfaEnrollment(formData: FormData): Promise<void> {
  const context = verifyOwnerContext(await readOwnerContextCookie());
  const session = await readPreMfaSession();
  if (!session) redirect("/owner/login?reason=session_required");

  try {
    await assertOwnerMutationOrigin();
    await assertOwnerMutationRequest(formData, session.csrfTokens);
  } catch {
    redirect("/owner/mfa?setup=required");
  }

  if (context?.purpose === "enroll" && context.factorId) {
    const factors = await session.client.auth.mfa.listFactors();
    if (!factors.error) {
      const target = ownerUnverifiedTotpFactors(factors.data).find(
        (factor) => factor.id === context.factorId,
      );
      if (target) await session.client.auth.mfa.unenroll({ factorId: target.id });
    }
  }

  await clearOwnerContextCookie();
  redirect("/owner/mfa?setup=required");
}

export async function ownerSignOut(formData: FormData): Promise<void> {
  const result = await readOwnerSession({ requireAal2: true, allowRefresh: false });
  if (result.status === "authorized") {
    try {
      await assertOwnerMutationRequest(formData, result.session.csrfTokens);
      await result.session.client.auth.signOut();
    } catch {}
  }
  await clearOwnerSessionCookies();
  await clearOwnerContextCookie();
  redirect("/owner/login?reason=signed_out");
}

async function submitConsultationDecision(
  formData: FormData,
  action: "approve" | "decline" | "propose_alternative",
): Promise<OwnerFormState> {
  try {
    const session = await requireAuthorizedOwner();
    await assertOwnerMutationRequest(formData, session.csrfTokens);

    const reference = textField(formData, "reference");
    const note = textField(formData, "note");
    if (!/^CON-[0-9A-F]{12}$/.test(reference)) {
      return { status: "error", message: "The consultation reference is invalid." };
    }
    if (note.length > 2000) {
      return { status: "error", message: "Owner notes must be 2000 characters or fewer." };
    }

    let proposedDate: string | null = null;
    let proposedTime: string | null = null;
    let proposedStart: string | null = null;

    if (action === "propose_alternative") {
      proposedDate = textField(formData, "proposedDate");
      proposedTime = textField(formData, "proposedTime");
      const resolved = resolveZonedLocalTime(proposedDate, proposedTime, "Asia/Kolkata");
      if (resolved.status !== "valid") {
        return { status: "error", message: "Enter a valid Asia/Kolkata date and time." };
      }
      proposedStart = resolved.utc.toISOString();
    }

    if (action !== "decline") {
      const consultationResult = await session.client
        .from("consultation_requests")
        .select("*")
        .eq("public_reference", reference)
        .maybeSingle();
      if (consultationResult.error || !consultationResult.data) {
        return { status: "error", message: "The consultation request could not be found." };
      }

      const verification = await verifyConsultationAvailabilityForOwner({
        client: session.client,
        consultation: consultationResult.data,
        ownerUserId: session.user.id,
        ...(proposedStart ? { proposedStartUtcISO: proposedStart } : {}),
      });
      if (!verification.ok) {
        return { status: "error", message: decisionErrorMessage(verification.error) };
      }
    }

    const result = await session.client.rpc("owner_decide_consultation", {
      p_public_reference: reference,
      p_action: action,
      p_note: note || null,
      p_proposed_owner_local_date: proposedDate,
      p_proposed_owner_local_time: proposedTime,
      p_idempotency_key: newOwnerIdempotencyKey(),
      p_correlation_id: newOwnerCorrelationId(),
    });

    if (result.error) {
      return { status: "error", message: decisionErrorMessage(result.error.message) };
    }

    revalidatePath("/owner");
    revalidatePath("/owner/enquiries");
    revalidatePath("/owner/consultations");
    revalidatePath(`/owner/consultations/${reference}`);

    return {
      status: "success",
      message:
        action === "approve"
          ? "Owner approval was recorded. Final confirmation remains pending external meeting registration."
          : action === "decline"
            ? "The consultation request was declined."
            : "The alternative time was proposed. Final confirmation remains pending.",
    };
  } catch (error) {
    return safeOwnerError(error);
  }
}

export async function ownerApproveConsultation(
  _state: OwnerFormState,
  formData: FormData,
): Promise<OwnerFormState> {
  return submitConsultationDecision(formData, "approve");
}

export async function ownerDeclineConsultation(
  _state: OwnerFormState,
  formData: FormData,
): Promise<OwnerFormState> {
  return submitConsultationDecision(formData, "decline");
}

export async function ownerProposeAlternative(
  _state: OwnerFormState,
  formData: FormData,
): Promise<OwnerFormState> {
  return submitConsultationDecision(formData, "propose_alternative");
}

export async function ownerAddPrivateNote(
  _state: OwnerFormState,
  formData: FormData,
): Promise<OwnerFormState> {
  try {
    const session = await requireAuthorizedOwner();
    await assertOwnerMutationRequest(formData, session.csrfTokens);

    const reference = textField(formData, "reference");
    const note = textField(formData, "note");
    if (!/^CON-[0-9A-F]{12}$/.test(reference)) {
      return { status: "error", message: "The consultation reference is invalid." };
    }
    if (!note || note.length > 2000) {
      return { status: "error", message: "Enter a private note of 2000 characters or fewer." };
    }

    const result = await session.client.rpc("owner_record_note", {
      p_public_reference: reference,
      p_note: note,
      p_idempotency_key: newOwnerIdempotencyKey(),
      p_correlation_id: newOwnerCorrelationId(),
    });
    if (result.error) {
      return { status: "error", message: "The private note could not be saved." };
    }

    revalidatePath(`/owner/consultations/${reference}`);
    return { status: "success", message: "Private note saved." };
  } catch (error) {
    return safeOwnerError(error);
  }
}

