"use client";

import React, { useMemo, useRef, useSyncExternalStore, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Info,
  ShieldCheck,
} from "lucide-react";
import { submitContactForm } from "@/app/contact/actions";
import { ConsultationBooking } from "@/components/contact/ConsultationBooking";
import { Container } from "@/components/ui/Container";
import { formContent } from "@/data/contact.ts";
import { serviceCatalogue, type ServiceId } from "@/data/serviceCatalogue.ts";
import { siteConfig } from "@/data/site.ts";
import { consultationConfig } from "@/lib/consultation-config.ts";
import {
  CONTACT_FORM_STEPS,
  canAdvanceStep,
  type ContactFormValues,
} from "@/lib/form-steps.ts";
import { projectAvailabilitySlotToTimeZone } from "@/lib/availability.ts";
import {
  normalisePhoneNumber,
  COUNTRY_DIAL_CODES,
  COUNTRY_DIAL_OPTIONS,
} from "@/lib/validation.ts";
import { detectBrowserTimeZone } from "@/lib/timezone.ts";
import type { EnquirySource } from "@/types/consultation.ts";
import {
  IDLE_CONTACT_FORM_STATE,
  type ContactAvailabilityView,
  type ContactFieldIssue,
  type ContactFormState,
  type PublicContactService,
} from "@/types/contact.ts";

const inputClass =
  "min-h-[48px] w-full rounded-xl border border-[#071D30]/15 bg-white px-3.5 py-2.5 text-[14px] text-[#071D30] outline-none transition-colors placeholder:text-[#071D30]/40 focus:border-[#006D77] focus:ring-2 focus:ring-[#006D77]/18";

function issueFor(
  issues: readonly ContactFieldIssue[],
  path: string,
): string | null {
  return issues.find((issue) => issue.path === path || issue.path.startsWith(`${path}.`))?.message ?? null;
}

function createSubmissionId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "";
}

function subscribeToTimezoneStore(): () => void {
  return () => {};
}

function getBrowserTimezoneSnapshot(): string {
  return detectBrowserTimeZone(consultationConfig.clientTimezoneFallback);
}

function getServerTimezoneSnapshot(): string {
  return consultationConfig.clientTimezoneFallback;
}

function getHydratedSnapshot(): boolean {
  return true;
}

function getUnhydratedSnapshot(): boolean {
  return false;
}

export function ContactForm({
  services,
  catalogueStatus,
  availability,
  initialServiceId,
  initialRequestType,
  source,
  submissionEnabled,
}: {
  services: readonly PublicContactService[];
  catalogueStatus: "live" | "unavailable";
  availability: ContactAvailabilityView;
  initialServiceId?: ServiceId;
  initialRequestType: "general" | "consultation";
  source: EnquirySource;
  submissionEnabled: boolean;
}) {
  const consultationSelectable =
    availability.status === "available" && availability.slots.length > 0;
  const browserTimezone = useSyncExternalStore(
    subscribeToTimezoneStore,
    getBrowserTimezoneSnapshot,
    getServerTimezoneSnapshot,
  );
  const timezoneReady = useSyncExternalStore(
    subscribeToTimezoneStore,
    getHydratedSnapshot,
    getUnhydratedSnapshot,
  );

  const [step, setStep] = useState(0);
  const [values, setValues] = useState<ContactFormValues>(() => ({
    enquiryType:
      consultationSelectable && initialRequestType === "consultation"
        ? "consultation"
        : "general",
    serviceIds: initialServiceId ? [initialServiceId] : [],
    selectedSlotUtcISO: null,
    clientTimezone: consultationConfig.clientTimezoneFallback,
    clientTimezoneDetected: consultationConfig.clientTimezoneFallback,
    fullName: "",
    professionalRole: "",
    email: "",
    phoneCountry: "IN",
    phone: "",
    clinicName: "",
    city: "",
    socialProfileUrl: "",
    requirements: "",
    privacyAcknowledged: false,
  }));
  const [submissionId, setSubmissionId] = useState(createSubmissionId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formState, setFormState] = useState<ContactFormState>(IDLE_CONTACT_FORM_STATE);
  const [localIssues, setLocalIssues] = useState<readonly ContactFieldIssue[]>([]);
  const [timezoneManuallySelected, setTimezoneManuallySelected] = useState(false);
  const [pendingConsultationRequest, setPendingConsultationRequest] = useState(
    initialRequestType === "consultation" && !consultationSelectable,
  );
  const formRef = useRef<HTMLFormElement>(null);

  const activeClientTimezone = timezoneManuallySelected
    ? values.clientTimezone
    : browserTimezone;

  const projectedSlots = useMemo(
    () =>
      availability.slots.map((slot) =>
        projectAvailabilitySlotToTimeZone(slot, activeClientTimezone),
      ),
    [availability.slots, activeClientTimezone],
  );

  const projectedAvailability = useMemo(
    () => ({
      ...availability,
      slots: projectedSlots,
      detectedClientTimezone: browserTimezone,
    }),
    [availability, projectedSlots, browserTimezone],
  );

  const selectedSlot = useMemo(
    () =>
      projectedSlots.find((slot) => slot.startUtcISO === values.selectedSlotUtcISO) ?? null,
    [projectedSlots, values.selectedSlotUtcISO],
  );

  const displayedServices: readonly PublicContactService[] =
    services.length > 0 ? services : serviceCatalogue;
  const allIssues = formState.issues ?? localIssues;
  const needsCalendar = values.enquiryType === "consultation" && consultationSelectable;
  const canContinue =
    canAdvanceStep(step, values, consultationSelectable) &&
    (step !== 1 || !pendingConsultationRequest) &&
    (!needsCalendar || timezoneReady);

  function update<K extends keyof ContactFormValues>(
    key: K,
    value: ContactFormValues[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
    setLocalIssues((current) => current.filter((issue) => !issue.path.startsWith(key)));
  }

  function focusFirstError() {
    requestAnimationFrame(() => {
      const target = formRef.current?.querySelector<HTMLElement>('[role="alert"]');
      target?.focus();
    });
  }

  function toggleService(id: ServiceId) {
    setValues((current) => ({
      ...current,
      serviceIds: current.serviceIds.includes(id)
        ? current.serviceIds.filter((item) => item !== id)
        : [...current.serviceIds, id],
    }));
    setLocalIssues((current) => current.filter((issue) => issue.path !== "serviceIds"));
  }

  function goNext() {
    if (!canContinue) {
      const message =
        step === 0
          ? "Select at least one service."
          : step === 1
            ? "Choose a consultation time or switch to a general enquiry."
            : "Complete the required details and accept the privacy note.";
      const path = step === 0 ? "serviceIds" : step === 1 ? "selectedSlotUtcISO" : "details";
      setLocalIssues([{ path, message }]);
      focusFirstError();
      return;
    }
    setLocalIssues([]);
    setStep((current) => Math.min(current + 1, CONTACT_FORM_STEPS.length - 1));
  }

  function goBack() {
    setLocalIssues([]);
    setStep((current) => Math.max(current - 1, 0));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!submissionId || isSubmitting) return;
    if (!submissionEnabled) {
      setFormState({
        status: "error",
        message: "Online submission is not active yet. Please call, WhatsApp or email us instead.",
      });
      focusFirstError();
      return;
    }
    if (!values.privacyAcknowledged) {
      setFormState({
        status: "error",
        message: "Please confirm the privacy acknowledgement before sending.",
        issues: [{ path: "privacyAcknowledged", message: "Confirm the acknowledgement on the details step." }],
      });
      setStep(2);
      focusFirstError();
      return;
    }

    setIsSubmitting(true);
    setFormState({ status: "idle", message: null });
    setLocalIssues([]);

    const phone = normalisePhoneNumber(
      values.phone,
      COUNTRY_DIAL_CODES[values.phoneCountry],
    );
    const detectedClientTimezone = browserTimezone;
    const submissionTimezone = activeClientTimezone;
    const payload = {
      enquiryType: values.enquiryType,
      fullName: values.fullName.trim(),
      professionalRole: values.professionalRole.trim(),
      email: values.email.trim(),
      phone: phone ?? values.phone.trim(),
      clinicName: values.clinicName.trim(),
      city: values.city.trim(),
      socialProfileUrl: values.socialProfileUrl.trim(),
      requirements: values.requirements.trim(),
      serviceIds: values.serviceIds,
      source,
      privacyAcknowledged: values.privacyAcknowledged,
      ...(values.enquiryType === "consultation" && values.selectedSlotUtcISO
        ? {
            selectedSlotUtcISO: values.selectedSlotUtcISO,
            clientTimezone: submissionTimezone,
            clientTimezoneDetected: detectedClientTimezone,
          }
        : {}),
    };

    const formData = new FormData();
    formData.set("payload", JSON.stringify(payload));
    formData.set("submissionId", submissionId);
    formData.set("honeypot", "");

    try {
      const result = await submitContactForm(formData);
      setFormState(result);
      if (result.status === "error") {
        const firstPath = result.issues?.[0]?.path ?? "";
        setStep(
          firstPath.startsWith("service")
            ? 0
            : firstPath.startsWith("selectedSlot") || firstPath.startsWith("clientTimezone")
              ? 1
              : 2,
        );
        focusFirstError();
      }
    } catch {
      setFormState({
        status: "error",
        message: "We could not submit your enquiry. Please use a direct contact method instead.",
      });
      focusFirstError();
    } finally {
      setIsSubmitting(false);
    }
  }

  function resetForm() {
    setFormState(IDLE_CONTACT_FORM_STATE);
    setLocalIssues([]);
    setStep(0);
    setPendingConsultationRequest(
      initialRequestType === "consultation" && !consultationSelectable,
    );
    setValues({
      enquiryType: "general",
      serviceIds: [],
      selectedSlotUtcISO: null,
      clientTimezone: values.clientTimezone,
      clientTimezoneDetected: values.clientTimezoneDetected,
      fullName: "",
      professionalRole: "",
      email: "",
      phoneCountry: "IN",
      phone: "",
      clinicName: "",
      city: "",
      socialProfileUrl: "",
      requirements: "",
      privacyAcknowledged: false,
    });
    setSubmissionId(createSubmissionId());
  }

  if (formState.status === "success") {
    return (
      <section id="enquiry" className="scroll-mt-32 bg-white py-12 sm:py-16">
        <Container>
          <div className="mx-auto max-w-2xl rounded-[28px] border border-brand-olive/30 bg-brand-olive/5 p-7 text-center sm:p-10">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#006D77] text-white">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-[24px] font-extrabold tracking-[-0.02em] text-[#071D30] sm:text-[30px]">
              Enquiry recorded
            </h2>
            <p className="mt-3 text-[15px] leading-[1.65] text-[#071D30]/70">
              {formState.message}
            </p>
            <div className="mt-5 rounded-xl border border-[#071D30]/10 bg-white px-4 py-3 text-left" role="status">
              <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#071D30]/70">
                Your reference
              </p>
              <p className="mt-1 font-mono text-[15px] font-bold text-[#006D77]">
                {formState.enquiryReference}
              </p>
              {formState.consultationReference ? (
                <p className="mt-2 text-[13px] text-[#071D30]/65">
                  Consultation reference: <span className="font-mono font-bold">{formState.consultationReference}</span>
                </p>
              ) : null}
              <p className="mt-2 text-[12px] leading-[1.6] text-[#071D30]/70">
                Owner review is pending. No email, calendar event or Google Meet link has been generated automatically.
              </p>
            </div>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-[#071D30]/15 bg-white px-6 text-[13.5px] font-bold text-[#071D30] transition-colors hover:border-[#006D77]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/25"
              >
                Send another enquiry
              </button>
              <a
                href={siteConfig.contact.whatsappHref}
                className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#006D77] px-6 text-[13.5px] font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/30"
              >
                Continue on WhatsApp
              </a>
            </div>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section id="enquiry" className="scroll-mt-32 bg-white py-12 sm:py-16">
      <Container>
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-[#F5F7F2] px-3.5 py-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-[#006D77]" aria-hidden="true" />
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#0B2942]">
                Structured enquiry
              </p>
            </div>
            <h2 className="mt-4 text-[clamp(1.7rem,3.2vw,2.35rem)] font-extrabold tracking-[-0.03em] text-[#071D30]">
              {formContent.heading}
            </h2>
            <p className="mx-auto mt-2 max-w-[560px] text-[14px] leading-[1.6] text-[#071D30]/60">
              {formContent.description}
            </p>
          </div>

          <ol className="mt-8 grid gap-2 sm:grid-cols-4" aria-label="Enquiry progress">
            {CONTACT_FORM_STEPS.map((item, index) => {
              const active = index === step;
              const complete = index < step;
              return (
                <li
                  key={item.id}
                  aria-current={active ? "step" : undefined}
                  className={`relative flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[12px] font-bold transition-colors ${
                    active
                      ? "border-[#006D77] bg-[#006D77] text-white"
                      : complete
                        ? "border-brand-olive/40 bg-brand-olive/8 text-[#071D30]"
                        : "border-[#071D30]/10 bg-white text-[#071D30]/70"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] ${
                      active
                        ? "bg-white text-[#006D77]"
                        : complete
                          ? "bg-brand-olive text-white"
                          : "bg-[#F3F5F1] text-[#071D30]/70"
                    }`}
                  >
                    {complete ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : index + 1}
                  </span>
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ol>

          <form
            ref={formRef}
            onSubmit={handleSubmit}
            className="mt-5 rounded-[26px] border border-[#DCE5E1] bg-white p-5 shadow-[0_18px_44px_-18px_rgba(7,29,48,0.14)] sm:p-8"
            noValidate
          >
            {submissionEnabled ? null : (
              <div className="mb-5 rounded-xl border border-[#DCE5E1] bg-[#F7F9F5] px-4 py-3" role="status">
                <p className="text-[13px] leading-[1.6] text-[#071D30]/70">
                  Online submission is not active yet. You can review the form, but sending is disabled until the owner enables it. Please call, WhatsApp or email us now.
                </p>
              </div>
            )}

            <div className="mb-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#006D77]">
                Step {step + 1} of {CONTACT_FORM_STEPS.length}
              </p>
              <h3 className="mt-1 text-[20px] font-extrabold tracking-[-0.02em] text-[#071D30]">
                {CONTACT_FORM_STEPS[step]?.title}
              </h3>
              <p className="mt-1 text-[13px] leading-[1.6] text-[#071D30]/60">
                {CONTACT_FORM_STEPS[step]?.description}
              </p>
            </div>

            {step === 0 ? (
              <div>
                {catalogueStatus === "unavailable" ? (
                  <p className="mb-3 rounded-xl border border-[#071D30]/10 bg-[#F7F9F5] px-3.5 py-2.5 text-[12px] leading-[1.6] text-[#071D30]/60" role="status">
                    The live service catalogue is temporarily unavailable. Showing the verified stable list.
                  </p>
                ) : null}
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {displayedServices.map((service) => {
                    const selected = values.serviceIds.includes(service.id);
                    return (
                      <button
                        key={service.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleService(service.id)}
                        className={`flex min-h-[64px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/25 ${
                          selected
                            ? "border-[#006D77] bg-[#006D77]/6"
                            : "border-[#071D30]/12 bg-white hover:border-[#006D77]/45"
                        }`}
                      >
                        <span>
                          <span className="block text-[13.5px] font-bold text-[#071D30]">
                            {service.label}
                          </span>
                          {service.combinedPackage ? (
                            <span className="mt-0.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F5E1F]">
                              Complete package
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                            selected
                              ? "border-[#006D77] bg-[#006D77] text-white"
                              : "border-[#071D30]/20"
                          }`}
                        >
                          {selected ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {issueFor(allIssues, "serviceIds") ? (
                  <p className="mt-2 text-[12px] font-semibold text-red-700" role="alert" tabIndex={-1}>
                    {issueFor(allIssues, "serviceIds")}
                  </p>
                ) : null}
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-4">
                <div role="radiogroup" aria-label="Enquiry type" className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={values.enquiryType === "general"}
                    onClick={() => {
                      setPendingConsultationRequest(false);
                      update("enquiryType", "general");
                    }}
                    className={`rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/25 ${
                      values.enquiryType === "general"
                        ? "border-[#006D77] bg-[#006D77]/6"
                        : "border-[#071D30]/12 bg-white hover:border-[#006D77]/45"
                    }`}
                  >
                    <span className="block text-[14px] font-bold text-[#071D30]">Send an enquiry</span>
                    <span className="mt-1 block text-[12px] leading-[1.55] text-[#071D30]/60">
                      The owner reviews your brief and replies with next steps.
                    </span>
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={values.enquiryType === "consultation"}
                    disabled={!consultationSelectable}
                    onClick={() => update("enquiryType", "consultation")}
                    className={`rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/25 disabled:cursor-not-allowed disabled:opacity-55 ${
                      values.enquiryType === "consultation"
                        ? "border-[#006D77] bg-[#006D77]/6"
                        : "border-[#071D30]/12 bg-white hover:border-[#006D77]/45"
                    }`}
                  >
                    <span className="block text-[14px] font-bold text-[#071D30]">Request a free 30-min call</span>
                    <span className="mt-1 block text-[12px] leading-[1.55] text-[#071D30]/60">
                      {consultationSelectable
                        ? "Pick a real available slot in your timezone."
                        : "Opens when owner scheduling is enabled."}
                    </span>
                  </button>
                </div>

                {pendingConsultationRequest ? (
                  <div className="rounded-xl border border-[#DCE5E1] bg-[#F7F9F5] px-4 py-3" role="alert" tabIndex={-1}>
                    <p className="text-[13px] leading-[1.6] text-[#071D30]/70">
                      A consultation request was selected, but the owner&apos;s consultation diary is not open yet. No appointment has been reserved. Choose a general enquiry, or contact the owner directly.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingConsultationRequest(false);
                        update("enquiryType", "general");
                      }}
                      className="mt-2 text-[13px] font-bold text-[#006D77] underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/25"
                    >
                      Send a general enquiry instead
                    </button>
                  </div>
                ) : null}

                {values.enquiryType === "consultation" && !timezoneReady ? (
                  <div className="rounded-xl border border-[#DCE5E1] bg-[#F7F9F5] px-4 py-3" role="status">
                    <p className="text-[13px] leading-[1.6] text-[#071D30]/70">
                      Detecting your timezone before showing consultation dates and times…
                    </p>
                  </div>
                ) : null}

                {values.enquiryType === "consultation" && timezoneReady ? (
                  <ConsultationBooking
                    availability={projectedAvailability}
                    selectedSlotUtcISO={values.selectedSlotUtcISO}
                    clientTimezone={activeClientTimezone}
                    detectedClientTimezone={browserTimezone}
                    onTimezoneChange={(timezone) => {
                      setTimezoneManuallySelected(true);
                      update("clientTimezone", timezone);
                    }}
                    onSelectSlot={(slot) =>
                      update("selectedSlotUtcISO", slot ? slot.startUtcISO : null)
                    }
                  />
                ) : values.enquiryType === "general" ? (
                  <div className="rounded-xl border border-[#071D30]/10 bg-[#F7F9F5] px-4 py-3" role="status">
                    <p className="flex items-start gap-2 text-[13px] leading-[1.6] text-[#071D30]/65">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#006D77]" aria-hidden="true" />
                      No consultation slot will be requested. You can still mention preferred times in your requirements.
                    </p>
                  </div>
                ) : null}
                {issueFor(allIssues, "selectedSlotUtcISO") ? (
                  <p className="text-[12px] font-semibold text-red-700" role="alert" tabIndex={-1}>
                    {issueFor(allIssues, "selectedSlotUtcISO")}
                  </p>
                ) : null}
              </div>
            ) : null}

            {step === 2 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Full name"
                  id="fullName"
                  value={values.fullName}
                  onChange={(value) => update("fullName", value)}
                  placeholder="Dr. Sarah Patel"
                  error={issueFor(allIssues, "fullName")}
                  autoComplete="name"
                />
                <Field
                  label="Professional role"
                  id="professionalRole"
                  value={values.professionalRole}
                  onChange={(value) => update("professionalRole", value)}
                  placeholder="Cardiologist / Clinic Director"
                  error={issueFor(allIssues, "professionalRole")}
                />
                <Field
                  label="Email address"
                  id="email"
                  type="email"
                  value={values.email}
                  onChange={(value) => update("email", value)}
                  placeholder="sarah@clinic.com"
                  error={issueFor(allIssues, "email")}
                  autoComplete="email"
                />
                <div>
                  <label htmlFor="phone" className="mb-1.5 block text-[12px] font-bold uppercase tracking-[0.1em] text-[#071D30]/65">
                    Phone number
                  </label>
                  <div className="flex gap-2">
                    <select
                      aria-label="Country dial code"
                      value={values.phoneCountry}
                      onChange={(event) =>
                        update("phoneCountry", event.target.value as keyof typeof COUNTRY_DIAL_CODES)
                      }
                       className={`${inputClass} w-[150px] shrink-0 px-2`}
                     >
                       {COUNTRY_DIAL_OPTIONS.map((option) => (
                         <option key={option.code} value={option.code}>
                           {option.name} ({option.dial})
                         </option>
                       ))}
                     </select>
                    <input
                      id="phone"
                      type="tel"
                      inputMode="tel"
                      value={values.phone}
                      onChange={(event) => update("phone", event.target.value)}
                      placeholder="79858 20335"
                      className={inputClass}
                      autoComplete="tel"
                    />
                  </div>
                  {issueFor(allIssues, "phone") ? (
                    <p className="mt-1 text-[12px] font-semibold text-red-700" role="alert" tabIndex={-1}>
                      {issueFor(allIssues, "phone")}
                    </p>
                  ) : null}
                </div>
                <Field
                  label="Clinic / hospital (optional)"
                  id="clinicName"
                  value={values.clinicName}
                  onChange={(value) => update("clinicName", value)}
                  placeholder="Clinic name"
                  error={issueFor(allIssues, "clinicName")}
                />
                <Field
                  label="City (optional)"
                  id="city"
                  value={values.city}
                  onChange={(value) => update("city", value)}
                  placeholder="Lucknow"
                  error={issueFor(allIssues, "city")}
                />
                <div className="sm:col-span-2">
                  <Field
                    label="Social profile URL (optional)"
                    id="socialProfileUrl"
                    value={values.socialProfileUrl}
                    onChange={(value) => update("socialProfileUrl", value)}
                    placeholder="https://instagram.com/your-profile"
                    error={issueFor(allIssues, "socialProfileUrl")}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="requirements" className="mb-1.5 block text-[12px] font-bold uppercase tracking-[0.1em] text-[#071D30]/65">
                    What would you like help with?
                  </label>
                  <textarea
                    id="requirements"
                    value={values.requirements}
                    onChange={(event) => update("requirements", event.target.value)}
                    maxLength={5000}
                    rows={5}
                    placeholder="Tell us about your practice, goals and any timing constraints..."
                    className={`${inputClass} min-h-[130px] resize-y`}
                  />
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <span className="text-[12px] font-semibold text-red-700" role={issueFor(allIssues, "requirements") ? "alert" : undefined}>
                      {issueFor(allIssues, "requirements")}
                    </span>
                    <span className="text-[11px] text-[#071D30]/45">{values.requirements.length}/5000</span>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="flex items-start gap-3 rounded-xl border border-[#071D30]/10 bg-[#F7F9F5] px-4 py-3">
                    <input
                      type="checkbox"
                      checked={values.privacyAcknowledged}
                      onChange={(event) => update("privacyAcknowledged", event.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#006D77]"
                    />
                    <span className="text-[12.5px] leading-[1.6] text-[#071D30]/70">
                      I understand this is an enquiry, not patient care, and I will not submit patient-identifiable information.
                    </span>
                  </label>
                  {issueFor(allIssues, "privacyAcknowledged") ? (
                    <p className="mt-1 text-[12px] font-semibold text-red-700" role="alert" tabIndex={-1}>
                      {issueFor(allIssues, "privacyAcknowledged")}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-3">
                <ReviewCard
                  title="Enquiry type"
                  onEdit={() => setStep(1)}
                  lines={[
                    values.enquiryType === "consultation"
                      ? "Free 30-minute consultation request"
                      : "General enquiry — no consultation slot requested",
                  ]}
                />
                <ReviewCard
                  title="Services"
                  onEdit={() => setStep(0)}
                  lines={values.serviceIds.map(
                    (id) => displayedServices.find((service) => service.id === id)?.label ?? id,
                  )}
                />
                <ReviewCard
                  title="Consultation"
                  onEdit={() => setStep(1)}
                  lines={
                    values.enquiryType === "consultation" && selectedSlot
                      ? [
                          `Your time: ${selectedSlot.clientDate}, ${selectedSlot.clientStartTime}–${selectedSlot.clientEndTime} ${selectedSlot.clientTimezone}`,
                          `Owner time: ${selectedSlot.ownerDate}, ${selectedSlot.ownerStartTime} ${selectedSlot.ownerTimezone}`,
                          `UTC: ${selectedSlot.startUtcISO}`,
                          timezoneManuallySelected
                            ? `Timezone manually selected: ${values.clientTimezone}`
                            : `Timezone detected automatically: ${browserTimezone}`,
                          "Owner confirmation is required. No appointment, email, calendar event or Google Meet link is generated automatically.",
                        ]
                      : ["No consultation slot requested."]
                  }
                />
                <ReviewCard
                  title="Your details"
                  onEdit={() => setStep(2)}
                  lines={[
                    `Name: ${values.fullName.trim()}`,
                    `Professional role: ${values.professionalRole.trim()}`,
                    `Email: ${values.email.trim()}`,
                    `Phone: ${normalisePhoneNumber(values.phone, COUNTRY_DIAL_CODES[values.phoneCountry]) ?? values.phone.trim()}`,
                    values.clinicName.trim() ? `Clinic / hospital: ${values.clinicName.trim()}` : "Clinic / hospital: not provided",
                    values.city.trim() ? `City: ${values.city.trim()}` : "City: not provided",
                    values.socialProfileUrl.trim()
                      ? `Social profile: ${values.socialProfileUrl.trim()}`
                      : "Social profile: not provided",
                  ]}
                />
                <ReviewCard
                  title="Requirements"
                  onEdit={() => setStep(2)}
                  lines={[]}
                >
                  {values.requirements.trim().length > 180 ? (
                    <details className="mt-2 text-[13px] leading-[1.65] text-[#071D30]/70">
                      <summary className="cursor-pointer font-bold text-[#006D77]">
                        Read full requirements ({values.requirements.trim().length} characters)
                      </summary>
                      <p className="mt-2 whitespace-pre-wrap">{values.requirements.trim()}</p>
                    </details>
                  ) : (
                    <p className="mt-2 whitespace-pre-wrap text-[13px] leading-[1.65] text-[#071D30]/70">
                      {values.requirements.trim()}
                    </p>
                  )}
                </ReviewCard>
                <div className="rounded-xl border border-[#071D30]/10 bg-[#F7F9F5] px-4 py-3 text-[12.5px] leading-[1.6] text-[#071D30]/60" role="status">
                  <Info className="mr-1.5 inline h-3.5 w-3.5 text-[#006D77]" aria-hidden="true" />
                  {formContent.privacyNote} Privacy acknowledgement: {values.privacyAcknowledged ? "confirmed" : "not confirmed"}. One authoritative submission; no duplicate forms.
                </div>
              </div>
            ) : null}

            {formState.status === "error" && formState.message ? (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] font-semibold text-red-800" role="alert" tabIndex={-1}>
                {formState.message}
              </p>
            ) : null}

            <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-[#071D30]/8 pt-5 sm:flex-row sm:items-center sm:justify-between">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={goBack}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[#071D30]/15 px-6 text-[13.5px] font-bold text-[#071D30] transition-colors hover:border-[#006D77]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/25"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Back
                </button>
              ) : (
                <span className="text-[12px] leading-[1.5] text-[#071D30]/70">
                  Takes about 2 minutes.
                </span>
              )}

              {step < CONTACT_FORM_STEPS.length - 1 ? (
                <button
                  key="continue"
                  type="button"
                  onClick={goNext}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#006D77] px-7 text-[13.5px] font-bold text-white transition-all hover:bg-[#00565E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/30"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  key="submit"
                  type="submit"
                  disabled={!submissionEnabled || !submissionId || isSubmitting || !canContinue}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-brand-olive px-7 text-[13.5px] font-bold text-navy transition-all hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-olive/40 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting
                    ? "Submitting…"
                    : submissionEnabled
                      ? formContent.buttonText
                      : "Online submission unavailable"}
                  {!isSubmitting ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
                </button>
              )}
            </div>

            <p className="mt-4 text-center text-[12px] leading-[1.6] text-[#071D30]/70">
              Prefer a direct channel?{" "}
              <Link href={siteConfig.contact.phoneHref} className="font-bold text-[#006D77] underline underline-offset-2">
                Call
              </Link>
              {" · "}
              <Link href={siteConfig.contact.whatsappHref} className="font-bold text-[#006D77] underline underline-offset-2">
                WhatsApp
              </Link>
              {" · "}
              <Link href={siteConfig.contact.emailHref} className="font-bold text-[#006D77] underline underline-offset-2">
                Email
              </Link>
            </p>
          </form>
        </div>
      </Container>
    </section>
  );
}

function Field({
  label,
  id,
  value,
  onChange,
  placeholder,
  error,
  type = "text",
  autoComplete,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string | null;
  type?: string;
  autoComplete?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[12px] font-bold uppercase tracking-[0.1em] text-[#071D30]/65">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={inputClass}
      />
      {error ? (
        <p className="mt-1 text-[12px] font-semibold text-red-700" role="alert" tabIndex={-1}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

function ReviewCard({
  title,
  lines,
  onEdit,
  children,
}: {
  title: string;
  lines: readonly string[];
  onEdit: () => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#071D30]/10 bg-white px-4 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-[13px] font-extrabold uppercase tracking-[0.1em] text-[#071D30]/60">
          {title}
        </h4>
        <button
          type="button"
          onClick={onEdit}
          className="text-[12px] font-bold text-[#006D77] underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/25"
        >
          Edit
        </button>
      </div>
      <ul className="mt-2 space-y-1 text-[13px] leading-[1.6] text-[#071D30]/75">
        {lines.map((line, index) => (
          <li key={`${title}-${index}`} className="flex items-start gap-2">
            <Clock3 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#006D77]" aria-hidden="true" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}
