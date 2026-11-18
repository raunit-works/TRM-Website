"use client";

import React, {
  useState,
  useCallback,
  useTransition,
  useEffect,
  useRef,
} from "react";
import {
  Mail,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Clock,
  ShieldCheck,
  RotateCcw,
  ArrowDown,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import {
  formContent,
  serviceOptions,
  specialtyOptions,
} from "@/data/contact";
import { submitContactForm } from "@/app/contact/actions";
import type { ContactField } from "@/types/contact";

function useInView(threshold = 0.12) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, isVisible };
}

function ContactFieldInput({
  field,
  value,
  onChange,
  error,
}: {
  field: ContactField;
  value: string;
  onChange: (value: string) => void;
  error?: string | null;
}) {
  const isSelect = field.type === "select";
  const isTextarea = field.type === "textarea";
  const hasError = Boolean(error);

  const selectOptions: { label: string; value: string }[] =
    field.id === "specialty" ? specialtyOptions : serviceOptions;

  const baseClasses =
    "min-h-[48px] w-full rounded-xl border border-[#DFEAE6] bg-[#F9FCFA] px-4 py-3 text-[14px] text-[#172C34] placeholder:text-[#8A97A5] transition-all duration-200 hover:border-[#087B24]/40 focus:bg-white focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#087B24]/15 focus-visible:border-[#087B24] disabled:cursor-not-allowed disabled:opacity-50";
  const errorClasses =
    "border-[#E85A4F] bg-[#FFF9F8] focus-visible:ring-[#E85A4F]/20 focus-visible:border-[#E85A4F]";

  return (
    <div
      className={`flex flex-col gap-1.5 ${
        isTextarea ? "md:col-span-2" : ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={field.id}
          className="text-[13.5px] font-semibold text-[#172C34]"
        >
          {field.label}
          {field.required && <span className="ml-1 text-[#087B24]">*</span>}
        </label>

        {isTextarea && field.maxLength && (
          <span className="text-[11px] font-medium text-[#61717C]">
            {value.length}/{field.maxLength}
          </span>
        )}
      </div>

      {isSelect ? (
        <div className="relative">
          <select
            id={field.id}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            required={field.required}
            aria-invalid={hasError}
            className={`${baseClasses} appearance-none pr-10 ${
              !value ? "text-[#8A97A5]" : "text-[#172C34]"
            } ${hasError ? errorClasses : ""}`}
          >
            <option value="" disabled>
              {field.placeholder}
            </option>
            {selectOptions.map((opt) => (
              <option key={opt.value} value={opt.value} className="text-[#172C34]">
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-[#526173]"
          />
        </div>
      ) : isTextarea ? (
        <textarea
          id={field.id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={field.required}
          placeholder={field.placeholder}
          maxLength={field.maxLength}
          rows={4}
          aria-invalid={hasError}
          className={`${baseClasses.replace(
            "min-h-[48px]",
            "min-h-[118px]"
          )} resize-y ${hasError ? errorClasses : ""}`}
        />
      ) : (
        <input
          id={field.id}
          type={field.type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={field.required}
          placeholder={field.placeholder}
          aria-invalid={hasError}
          className={`${baseClasses} ${hasError ? errorClasses : ""}`}
        />
      )}

      {error && (
        <p
          role="alert"
          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#E85A4F]"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

interface ContactFormProps {
  preferredDate: Date | null;
  preferredTime: string | null;
}

export function ContactForm({ preferredDate, preferredTime }: ContactFormProps) {
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isPending, startTransition] = useTransition();
  const [submitResult, setSubmitResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);
  const { ref, isVisible } = useInView(0.1);

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validatePhone = (phone: string): boolean => {
    return /^[\d\s\+\-\(\)]{7,}$/.test(phone.trim());
  };

  const validateForm = useCallback((): boolean => {
    const errors: Record<string, string> = {};

    formContent.fields.forEach((field) => {
      const value = (formData[field.id] || "").trim();

      if (field.required && !value) {
        errors[field.id] = `${field.label} is required.`;
        return;
      }

      if (field.id === "email" && value && !validateEmail(value)) {
        errors[field.id] = "Please enter a valid email address.";
        return;
      }

      if (field.id === "phone" && value && !validatePhone(value)) {
        errors[field.id] = "Please enter a valid phone number.";
        return;
      }

      if (field.id === "message" && value && value.length < 10) {
        errors[field.id] = "Please provide at least 10 characters about your requirement.";
        return;
      }
    });

    setFieldErrors(errors);

    // Focus the first field with an error
    const firstErrorKey = Object.keys(errors)[0];
    if (firstErrorKey) {
      const el = document.getElementById(firstErrorKey);
      el?.focus();
    }

    return Object.keys(errors).length === 0;
  }, [formData]);

  const handleChange = (fieldId: string, value: string) => {
    setFormData((prev) => ({ ...prev, [fieldId]: value }));
    if (fieldErrors[fieldId]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[fieldId];
        return next;
      });
    }
  };

  const handleReset = () => {
    setFormData({});
    setFieldErrors({});
    setSubmitResult(null);
  };

  const handleScrollToMethods = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const el = document.getElementById("contact-methods");
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitResult(null);

    startTransition(async () => {
      try {
        const payload = {
          fullName: formData.fullName || "",
          specialty: formData.specialty || "",
          email: formData.email || "",
          phone: formData.phone || "",
          service: formData.service || "",
          message: formData.message || "",
          preferredDate: preferredDate?.toISOString() || undefined,
          preferredTime: preferredTime || undefined,
        };

        const result = await submitContactForm(payload as any);
        setSubmitResult({ success: result.success, message: result.message });
      } catch {
        setSubmitResult({
          success: false,
          message:
            "We could not process your request right now. Please try again or reach us directly via our contact methods.",
        });
      }
    });
  };

  const formattedPreferredDate =
    preferredDate &&
    preferredDate.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <section
      id="enquiry"
      ref={ref}
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-10 sm:py-14 lg:py-16"
    >
      <Container>
        <div
          className={`mx-auto max-w-[760px] transition-all duration-700 ease-out ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"
          }`}
        >
          {/* Main Elevated Form Card */}
          <div className="relative overflow-hidden rounded-[26px] border border-[#DFEAE6] bg-white p-6 shadow-[0_16px_44px_rgba(11,49,66,0.06)] sm:p-9 md:p-11">
            {/* Top Brand Accent Bar */}
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B2239] via-[#005C5B] to-[#087B24]" />

            {submitResult ? (
              /* SUBMISSION RESPONSE STATE */
              <div className="mx-auto max-w-[500px] py-4 text-center">
                {submitResult.success ? (
                  <>
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-[#EAF7EF] text-[#087B24] ring-8 ring-[#EAF7EF]/50">
                      <CheckCircle2 className="h-8 w-8" strokeWidth={2.2} />
                    </div>

                    <h2 className="text-[clamp(1.5rem,3vw,1.85rem)] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#0B2239]">
                      Enquiry submitted
                    </h2>

                    <p className="mt-3 text-[15px] leading-[1.6] text-[#526173]">
                      {submitResult.message}
                    </p>

                    {(formattedPreferredDate || preferredTime) && (
                      <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#DFEAE6] bg-[#F7FBF9] px-4 py-2 text-xs font-semibold text-[#172C34]">
                        <Calendar className="h-3.5 w-3.5 text-[#087B24]" />
                        <span>
                          Requested Slot:{" "}
                          {[formattedPreferredDate, preferredTime]
                            .filter(Boolean)
                            .join(" at ")}
                        </span>
                      </div>
                    )}

                    <div className="mt-7 flex justify-center">
                      <button
                        type="button"
                        onClick={handleReset}
                        className="group inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full bg-[#086A22] px-6 py-3 text-[14px] font-bold text-white shadow-[0_10px_22px_-6px_rgba(8,106,34,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#06531A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2"
                      >
                        <RotateCcw className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-45" />
                        <span>Send another message</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-8 ring-amber-50/60">
                      <AlertCircle className="h-8 w-8" strokeWidth={2.2} />
                    </div>

                    <h2 className="text-[clamp(1.5rem,3vw,1.85rem)] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#0B2239]">
                      Submission not configured
                    </h2>

                    <p className="mt-3 text-[15px] leading-[1.6] text-[#526173]">
                      {submitResult.message}
                    </p>

                    <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
                      <a
                        href="#contact-methods"
                        onClick={handleScrollToMethods}
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#086A22] px-6 py-3 text-[14px] font-bold text-white transition-all duration-200 hover:bg-[#06531A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2"
                      >
                        <span>View contact methods</span>
                        <ArrowDown className="h-4 w-4" />
                      </a>

                      <button
                        type="button"
                        onClick={() => setSubmitResult(null)}
                        className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[#DFEAE6] bg-white px-5 py-3 text-[14px] font-semibold text-[#172C34] transition-colors hover:bg-[#EAF7EF]"
                      >
                        <span>Back to form</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              /* ACTIVE ENQUIRY FORM */
              <>
                <div className="mb-7 text-center sm:text-left">
                  <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#DFEAE6] bg-[#EAF7EF] px-3 py-1">
                    <Mail className="h-3.5 w-3.5 text-[#087B24]" />
                    <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#14313B]">
                      Send Us a Message
                    </span>
                  </div>

                  <h2 className="text-[clamp(1.65rem,3.2vw,2.15rem)] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#0B2239]">
                    {formContent.heading}
                  </h2>

                  <p className="mt-2.5 max-w-[540px] text-[15px] leading-[1.58] text-[#526173]">
                    {formContent.description}
                  </p>

                  {/* Dynamic Preferred Consultation Slot Banner (Synced with Calendar) */}
                  {(formattedPreferredDate || preferredTime) && (
                    <div className="mt-4 inline-flex flex-wrap items-center gap-2.5 rounded-xl border border-emerald-200/80 bg-[#EAF7EF]/75 px-3.5 py-2 text-xs font-semibold text-[#14313B]">
                      <span className="text-[#087B24]">
                        Consultation Preference Attached:
                      </span>
                      {formattedPreferredDate && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[#0B2239] shadow-2xs">
                          <Calendar className="h-3 w-3 text-[#087B24]" />
                          {formattedPreferredDate}
                        </span>
                      )}
                      {preferredTime && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#0B2239] px-2 py-0.5 text-white">
                          <Clock className="h-3 w-3 text-emerald-300" />
                          {preferredTime}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6"
                >
                  {formContent.fields.map((field) => (
                    <ContactFieldInput
                      key={field.id}
                      field={field}
                      value={formData[field.id] || ""}
                      onChange={(value) => handleChange(field.id, value)}
                      error={fieldErrors[field.id] || null}
                    />
                  ))}

                  {/* Privacy / HIPAA Reassurance Note */}
                  <div className="flex items-start gap-2 rounded-xl border border-slate-100 bg-[#F9FCFA] px-3.5 py-2.5 text-[12px] leading-[1.5] text-[#526173] md:col-span-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#087B24]" />
                    <span>{formContent.privacyNote}</span>
                  </div>

                  {/* Submit Button */}
                  <div className="flex flex-col items-stretch gap-3 pt-1 sm:flex-row sm:items-center md:col-span-2">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="group inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#086A22] px-7 py-3.5 text-[14.5px] font-bold text-white shadow-[0_10px_22px_-6px_rgba(8,106,34,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#06531A] hover:shadow-[0_14px_26px_-6px_rgba(8,106,34,0.52)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0 sm:w-auto"
                    >
                      {isPending ? (
                        <>
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          <span>Sending Enquiry...</span>
                        </>
                      ) : (
                        <>
                          <span>{formContent.buttonText}</span>
                          <Mail
                            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                            strokeWidth={2}
                          />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}