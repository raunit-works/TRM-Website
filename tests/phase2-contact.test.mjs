import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";

import { submitEnquiry, persistEnquiryAtomically } from "../src/server/submission.ts";
import { getPublicAvailability } from "../src/server/availability.ts";
import {
  MAX_SUBMISSION_BODY_CHARS,
  createInMemoryRateLimiter,
  isAllowedOrigin,
  isBodyWithinLimit,
  isHoneypotEmpty,
} from "../src/server/abuse-protection.ts";
import {
  CONTACT_FORM_STEPS,
  canAdvanceStep,
} from "../src/lib/form-steps.ts";
import { projectAvailabilitySlotToTimeZone } from "../src/lib/availability.ts";

const ROOT = process.cwd();
const UUID = "123e4567-e89b-42d3-a456-426614174000";

const hostileEnabledEnv = {
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "publishable-key",
  SUPABASE_SERVICE_ROLE_KEY: "service-role-key",
  OWNER_EMAIL: "talkreachmedia@gmail.com",
  ENQUIRY_SUBMISSION_ENABLED: "true",
  CONSULTATION_BOOKING_ENABLED: "true",
};

function generalPayload(overrides = {}) {
  return {
    submissionId: UUID,
    enquiryType: "general",
    fullName: "Dr Test User",
    professionalRole: "Cardiologist",
    email: "doctor@example.com",
    phone: "+917985820335",
    requirements: "I would like help with my professional profile and content plan.",
    serviceIds: ["profile-management"],
    source: "contact_page",
    privacyAcknowledged: true,
    ...overrides,
  };
}

function fakeClient(result) {
  const calls = [];
  return {
    calls,
    client: {
      rpc: async (name, args) => {
        calls.push({ name, args });
        return { data: result, error: null };
      },
    },
  };
}

function read(relativePath) {
  return readFileSync(resolve(ROOT, relativePath), "utf8");
}

test("atomic persistence adapter maps successful RPC payloads", async () => {
  const { client, calls } = fakeClient({
    enquiryReference: "ENQ-ABC123ABC123",
    duplicate: false,
  });

  const result = await persistEnquiryAtomically(client, {
    submissionId: UUID,
    idempotencyKey: `enq_${UUID}`,
    payloadFingerprint: "a".repeat(64),
    enquiryType: "general",
    fullName: "Dr Test User",
    professionalRole: "Cardiologist",
    email: "doctor@example.com",
    phone: "+917985820335",
    clinicName: null,
    city: null,
    socialProfileUrl: null,
    requirements: "I would like help with my professional profile and content plan.",
    serviceIds: ["profile-management"],
    source: "contact_page",
  });

  assert.deepEqual(result, {
    status: "persisted",
    enquiryReference: "ENQ-ABC123ABC123",
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, "submit_enquiry");
  assert.equal(calls[0].args.p_payload.idempotencyKey, `enq_${UUID}`);
});

test("atomic persistence adapter maps duplicates and missing migrations safely", async () => {
  const duplicateClient = fakeClient({
    enquiryReference: "ENQ-ABC123ABC123",
    duplicate: true,
  });
  const duplicate = await persistEnquiryAtomically(
    duplicateClient.client,
    {
      submissionId: UUID,
      idempotencyKey: `enq_${UUID}`,
      payloadFingerprint: "a".repeat(64),
      enquiryType: "general",
      fullName: "Dr Test User",
      professionalRole: "Cardiologist",
      email: "doctor@example.com",
      phone: "+917985820335",
      clinicName: null,
      city: null,
      socialProfileUrl: null,
      requirements: "I would like help with my professional profile and content plan.",
      serviceIds: ["profile-management"],
      source: "contact_page",
    },
  );
  assert.equal(duplicate.status, "duplicate");

  const failingClient = {
    rpc: async () => ({ data: null, error: { code: "PGRST202", message: "missing" } }),
  };
  const missing = await persistEnquiryAtomically(failingClient, {});
  assert.deepEqual(missing, { status: "unavailable", reason: "database_unavailable" });
});

test("submission stays closed even when environment flags are hostile", async () => {
  const { client, calls } = fakeClient({
    enquiryReference: "ENQ-ABC123ABC123",
    duplicate: false,
  });

  const result = await submitEnquiry(generalPayload(), {
    env: hostileEnabledEnv,
    client,
    durableRateLimitReady: true,
  });

  assert.equal(result.status, "unavailable");
  assert.equal(result.reason, "feature_disabled");
  assert.equal(calls.length, 0);
});

test("public availability stays disabled without touching Supabase", async () => {
  let touched = false;
  const client = {
    from: () => {
      touched = true;
      throw new Error("should not query while disabled");
    },
  };

  const result = await getPublicAvailability({
    env: hostileEnabledEnv,
    client,
  });

  assert.equal(result.status, "disabled");
  assert.deepEqual(result.slots, []);
  assert.equal(touched, false);
});

test("abuse-protection helpers reject hostile transport signals", () => {
  assert.equal(
    isAllowedOrigin({
      origin: "https://evil.example",
      host: "talkreach.example",
      fetchSite: "same-origin",
    }),
    false,
  );
  assert.equal(
    isAllowedOrigin({
      origin: "https://talkreach.example",
      host: "talkreach.example",
      fetchSite: "same-origin",
    }),
    true,
  );
  assert.equal(isHoneypotEmpty(""), true);
  assert.equal(isHoneypotEmpty("spam"), false);
  assert.equal(isBodyWithinLimit({ value: "x".repeat(MAX_SUBMISSION_BODY_CHARS) }), false);

  const limiter = createInMemoryRateLimiter(2, 60_000);
  assert.equal(limiter.consume("key", 0), true);
  assert.equal(limiter.consume("key", 1), true);
  assert.equal(limiter.consume("key", 2), false);
  assert.equal(limiter.consume("key", 60_001), true);
});

test("multi-step form advances only with complete authoritative choices", () => {
  const values = {
    enquiryType: "general",
    serviceIds: ["profile-management"],
    selectedSlotUtcISO: null,
    clientTimezone: "Asia/Kolkata",
    clientTimezoneDetected: "Asia/Kolkata",
    fullName: "Dr Test User",
    professionalRole: "Cardiologist",
    email: "doctor@example.com",
    phoneCountry: "IN",
    phone: "7985820335",
    clinicName: "",
    city: "",
    socialProfileUrl: "",
    requirements: "I would like help with my professional profile and content plan.",
    privacyAcknowledged: true,
  };

  assert.equal(CONTACT_FORM_STEPS.length, 4);
  assert.equal(canAdvanceStep(0, values, false), true);
  assert.equal(canAdvanceStep(1, values, false), true);
  assert.equal(canAdvanceStep(2, values, false), true);
  assert.equal(canAdvanceStep(3, values, false), true);
  assert.equal(canAdvanceStep(0, { ...values, serviceIds: [] }, false), false);
  assert.equal(canAdvanceStep(2, { ...values, privacyAcknowledged: false }, false), false);
  assert.equal(
    canAdvanceStep(1, { ...values, enquiryType: "consultation", selectedSlotUtcISO: null }, true),
    false,
  );
});

test("availability slots project to the selected client timezone", () => {
  const slot = {
    startUtcISO: "2026-07-15T03:30:00.000Z",
    endUtcISO: "2026-07-15T04:00:00.000Z",
    ownerDate: "2026-07-15",
    ownerStartTime: "09:00",
    ownerEndTime: "09:30",
    ownerTimezone: "Asia/Kolkata",
    clientDate: "2026-07-15",
    clientStartTime: "09:00",
    clientEndTime: "09:30",
    clientTimezone: "Asia/Kolkata",
  };

  const berlin = projectAvailabilitySlotToTimeZone(slot, "Europe/Berlin");
  assert.equal(berlin.clientTimezone, "Europe/Berlin");
  assert.equal(berlin.clientDate, "2026-07-15");
  assert.equal(berlin.clientStartTime, "05:30");
  assert.equal(berlin.clientEndTime, "06:00");
  assert.equal(berlin.startUtcISO, slot.startUtcISO);
  assert.equal(berlin.ownerStartTime, "09:00");

  const losAngeles = projectAvailabilitySlotToTimeZone(slot, "America/Los_Angeles");
  assert.equal(losAngeles.clientDate, "2026-07-14");
  assert.equal(losAngeles.clientStartTime, "20:30");
  assert.equal(losAngeles.clientEndTime, "21:00");
});

test("migration is forward-only, atomic and service-role only", () => {
  const sql = read("supabase/migrations/202611260001_talkreach_atomic_submission_rpc.sql");

  for (const fragment of [
    "create or replace function talkreach.submit_enquiry",
    "security definer",
    "set search_path = pg_catalog, talkreach",
    "insert into talkreach.enquiries",
    "insert into talkreach.enquiry_services",
    "insert into talkreach.consultation_requests",
    "'pending_approval'::talkreach.consultation_status",
    "(p_payload->>'privacyAcknowledged')::boolean",
    "insert into talkreach.audit_logs",
    "when unique_violation",
    "when exclusion_violation",
    "revoke all on function talkreach.submit_enquiry(jsonb) from public, anon, authenticated",
    "grant execute on function talkreach.submit_enquiry(jsonb) to service_role",
  ]) {
    assert.ok(sql.includes(fragment), `missing SQL guard: ${fragment}`);
  }

  for (const forbidden of ["drop table", "truncate", "delete from", "grant execute on function talkreach.submit_enquiry(jsonb) to anon"]) {
    assert.equal(sql.includes(forbidden), false, `forbidden SQL fragment: ${forbidden}`);
  }
});

test("contact interface removes duplicate forms and unsafe public bypasses", () => {
  const actions = read("src/app/contact/actions.ts");
  const form = read("src/components/contact/ContactForm.tsx");
  const hero = read("src/components/contact/ContactHero.tsx");
  const booking = read("src/components/contact/ConsultationBooking.tsx");
  const process = read("src/components/process/ProcessDifference.tsx");
  const page = read("src/app/contact/page.tsx");

  assert.ok(actions.includes("submitContactForm"));
  assert.ok(actions.includes("getContactSubmissionEnabled"));
  assert.ok(actions.includes("headers()"));
  assert.equal(actions.includes("CONTACT_FORM_ENDPOINT"), false);

  assert.ok(form.includes('id="enquiry"'));
  assert.ok(form.includes("ConsultationBooking"));
  assert.ok(form.includes("useSyncExternalStore"));
  assert.ok(form.includes("projectAvailabilitySlotToTimeZone"));
  assert.ok(form.includes("COUNTRY_DIAL_OPTIONS"));
  assert.ok(form.includes("focusFirstError"));
  assert.ok(form.includes("privacyAcknowledged: values.privacyAcknowledged"));
  assert.ok(form.includes("submissionEnabled: boolean"));
  assert.equal(form.includes("localStorage"), false);
  assert.equal(form.includes("searchParams"), false);
  assert.equal(form.includes("privacyAcknowledged: true"), false);

  assert.ok(hero.includes('href="#enquiry"'));
  assert.equal(hero.includes("Online enquiry submission is not available yet"), false);

  assert.ok(booking.includes("ContactAvailabilityView"));
  assert.ok(booking.includes("TimezoneSelect"));
  assert.equal(booking.includes("setHours"), false);

  assert.ok(process.includes("/contact?requestType=consultation&source=process_page#enquiry"));
  assert.equal(process.includes("isModalOpen"), false);
  assert.equal(process.includes("aria-modal"), false);

  assert.ok(page.includes("getPublicServiceCatalogue()"));
  assert.ok(page.includes("getPublicAvailability()"));
  assert.ok(page.includes("submissionEnabled={await getContactSubmissionEnabled()}"));
  assert.equal(page.includes("ENQUIRY_SUBMISSION_ENABLED=true"), false);
});
