"use server";

import { headers } from "next/headers";
import { isEnquirySubmissionAuthorized } from "@/lib/feature-flags.ts";
import { createInMemoryRateLimiter } from "@/server/abuse-protection";
import { fingerprintPayload } from "@/server/idempotency";
import { submitEnquiry } from "@/server/submission";
import type { ContactFormState } from "@/types/contact";

const submissionRateLimiter = createInMemoryRateLimiter(8, 10 * 60 * 1000);

export async function getContactSubmissionEnabled(): Promise<boolean> {
  return isEnquirySubmissionAuthorized(process.env, {
    controlledServerPathConfigured: true,
  });
}

function labelForPath(path: string): string {
  const labels: Record<string, string> = {
    fullName: "Full name",
    professionalRole: "Professional role",
    email: "Email address",
    phone: "Phone number",
    clinicName: "Clinic name",
    city: "City",
    socialProfileUrl: "Social profile URL",
    requirements: "Requirements",
    serviceIds: "Services",
    selectedSlotUtcISO: "Consultation time",
    clientTimezone: "Timezone",
    privacyAcknowledged: "Privacy acknowledgement",
  };
  const root = path.split(".")[0] ?? path;
  return labels[root] ?? "Submission";
}

function mapResult(result: Awaited<ReturnType<typeof submitEnquiry>>): ContactFormState {
  if (result.status === "accepted" || result.status === "duplicate") {
    return {
      status: "success",
      message:
        result.status === "duplicate"
          ? "We already received this enquiry. No duplicate was created."
          : "Your enquiry was received. Our team reviews requests manually; no email or meeting has been sent yet.",
      enquiryReference: result.enquiryReference,
      ...(result.consultationReference
        ? { consultationReference: result.consultationReference }
        : {}),
    };
  }

  if (result.status === "validation_error") {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      issues: result.issues.map((issue) => ({
        path: issue.path,
        message: `${labelForPath(issue.path)}: ${issue.message}`,
      })),
    };
  }

  if (result.status === "unexpected_failure") {
    return {
      status: "error",
      message: "We could not submit your enquiry right now. Please use a direct contact method instead.",
    };
  }

  if (result.status !== "unavailable") {
    return { status: "error", message: "We could not submit your enquiry right now." };
  }

  const messages: Record<string, string> = {
    feature_disabled:
      "Online submission is not active yet. Please use the direct contact methods on this page.",
    booking_disabled:
      "Consultation scheduling is not open yet. Please send a general enquiry instead.",
    missing_configuration:
      "Online submission is not configured yet. Please use the direct contact methods on this page.",
    body_too_large: "Your message is too long. Please shorten it and try again.",
    invalid_origin: "This submission could not be verified. Please reload the page and try again.",
    rate_limited: "Too many attempts. Please wait a few minutes and try again.",
    spam_rejected: "This submission could not be accepted.",
    slot_unavailable: "That consultation time is no longer available. Please choose another slot.",
    database_unavailable:
      "Online submission is temporarily unavailable. Please use the direct contact methods on this page.",
    payload_mismatch:
      "This submission was already used with different details. Please refresh the page and try again.",
  };

  return {
    status: "error",
    message: messages[result.reason] ?? messages.database_unavailable,
  };
}

export async function submitContactForm(
  formData: FormData,
): Promise<ContactFormState> {
  if (!(await getContactSubmissionEnabled())) {
    return {
      status: "error",
      message: "Online submission is not active yet. Please call, WhatsApp or email us instead.",
    };
  }

  const payloadField = formData.get("payload");
  const submissionIdField = formData.get("submissionId");
  const honeypotField = formData.get("honeypot");

  if (typeof payloadField !== "string" || typeof submissionIdField !== "string") {
    return { status: "error", message: "This submission could not be read. Please try again." };
  }

  let parsedPayload: unknown;
  try {
    parsedPayload = JSON.parse(payloadField);
  } catch {
    return { status: "error", message: "This submission could not be read. Please try again." };
  }

  if (!parsedPayload || typeof parsedPayload !== "object" || Array.isArray(parsedPayload)) {
    return { status: "error", message: "This submission could not be read. Please try again." };
  }

  const payload = {
    ...(parsedPayload as Record<string, unknown>),
    submissionId: submissionIdField,
    honeypot: typeof honeypotField === "string" ? honeypotField : "",
  };

  const requestHeaders = await headers();
  const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL;
  const forwardedFor = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  const result = await submitEnquiry(payload, {
    rawBodyLength: payloadField.length,
    rateLimiter: submissionRateLimiter,
    rateLimitKey: fingerprintPayload({ forwardedFor }),
    durableRateLimitReady: false,
    originCheck: {
      origin: requestHeaders.get("origin"),
      host: requestHeaders.get("host"),
      fetchSite: requestHeaders.get("sec-fetch-site"),
      allowedOrigins: configuredOrigin ? [configuredOrigin] : [],
    },
  });

  return mapResult(result);
}
