"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Phone,
  Mail,
  MessageCircle,
  ArrowRight,
  Copy,
  Check,
  Sparkles,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { contactMethodsContent } from "@/data/contact";
import { siteConfig } from "@/data/site";

const contactIcons: Record<
  string,
  React.ComponentType<{ className?: string }>
> = {
  phone: Phone,
  mail: Mail,
  "message-circle": MessageCircle,
};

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

export function ContactMethods() {
  const { phone, email, whatsappNumber } = siteConfig.contact;
  const whatsappDigits = (whatsappNumber || "").replace(/\D/g, "");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { ref, isVisible } = useInView(0.12);

  const handleCopy = (
    e: React.MouseEvent<HTMLButtonElement>,
    id: string,
    text: string
  ) => {
    e.preventDefault();
    e.stopPropagation();
    if (!text) return;
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1800);
  };

  const methods = [
    {
      id: "call",
      badge: "FAST RESPONSE",
      label: "Call Us",
      icon: "phone",
      value: phone || "Phone number not configured",
      copyValue: phone || "",
      subtext: "Available Mon–Fri, 9am – 6pm",
      ctaLabel: "Call Now",
      href: phone ? `tel:${phone.replace(/\s+/g, "")}` : undefined,
      configured: Boolean(phone),
      featured: false,
      external: false,
    },
    {
      id: "email",
      badge: "WITHIN 24 HOURS",
      label: "Email Us",
      icon: "mail",
      value: email || "Email not configured",
      copyValue: email || "",
      subtext: "For partnerships & general inquiries",
      ctaLabel: "Send Email",
      href: email ? `mailto:${email}` : undefined,
      configured: Boolean(email),
      featured: false,
      external: false,
    },
    {
      id: "whatsapp",
      badge: "POPULAR",
      label: "Chat on WhatsApp",
      icon: "message-circle",
      value: whatsappNumber
        ? `+${whatsappDigits}`
        : "Quick practice queries",
      copyValue: whatsappNumber ? `+${whatsappDigits}` : "",
      subtext: "Fastest way to get in touch",
      ctaLabel: "Start WhatsApp Chat",
      href: whatsappDigits
        ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(
            "Hi Talkreach Media, I'd like to enquire about building my medical practice's digital presence."
          )}`
        : undefined,
      configured: Boolean(whatsappNumber),
      featured: true,
      external: true,
    },
  ];

  const staggerDelays = ["delay-0", "delay-100", "delay-200"];

  return (
    <section
      id="contact-methods"
      ref={ref}
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-10 sm:py-14 lg:py-16"
    >
      <Container>
        {/* Centered Header */}
        <div
          className={`mx-auto mb-8 max-w-[560px] text-center transition-all duration-700 ease-out sm:mb-10 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
          }`}
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#DFEAE6] bg-[#EAF7EF] px-3.5 py-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#087B24]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#14313B]">
              Direct Channels
            </span>
          </div>

          <h2 className="text-[clamp(1.75rem,3.2vw,2.35rem)] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#0B2239]">
            {contactMethodsContent.heading}
          </h2>

          <p className="mt-3 text-[15.5px] leading-[1.58] text-[#526173]">
            Reach us through your preferred channel.
          </p>
        </div>

        {/* 3-Column Direct Contact Cards */}
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 md:grid-cols-3 md:gap-6 lg:gap-7">
          {methods.map((method, index) => {
            const Icon = contactIcons[method.icon] || MessageCircle;
            const isCopied = copiedId === method.id;

            return (
              <div
                key={method.id}
                className={`group relative flex h-full flex-col items-center justify-between overflow-hidden rounded-[26px] border bg-white p-7 text-center shadow-[0_12px_36px_rgba(11,49,66,0.05)] transition-all duration-500 ease-out sm:p-8 ${
                  staggerDelays[index % staggerDelays.length]
                } ${
                  isVisible
                    ? "translate-y-0 opacity-100"
                    : "translate-y-6 opacity-0"
                } ${
                  method.configured
                    ? "hover:-translate-y-1.5 hover:border-[#087B24]/45 hover:shadow-[0_20px_44px_rgba(11,49,66,0.09)]"
                    : "opacity-70"
                } ${
                  method.featured
                    ? "border-emerald-200/90 bg-gradient-to-b from-[#F7FBF9]/70 to-white"
                    : "border-[#DFEAE6]"
                }`}
              >
                {/* Top Curved Brand Accent Bar */}
                <div
                  className={`absolute inset-x-0 top-0 h-1.5 transition-opacity duration-300 ${
                    method.featured
                      ? "bg-gradient-to-r from-[#0B2239] via-[#087B24] to-emerald-400 opacity-100"
                      : "bg-gradient-to-r from-[#005C5B] to-[#087B24] opacity-85 group-hover:opacity-100"
                  }`}
                />

                {/* Top Response-Time Pill Badge */}
                <div className="mb-5">
                  <span
                    className={`inline-flex items-center rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] ${
                      method.featured
                        ? "bg-[#086A22] text-white shadow-2xs"
                        : "border border-[#DFEAE6] bg-[#EAF7EF] text-[#087B24]"
                    }`}
                  >
                    {method.badge}
                  </span>
                </div>

                {/* Circular Icon Container */}
                <div className="mb-5 flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#DFEAE6] bg-[#EAF7EF] text-[#087B24] transition-all duration-300 group-hover:scale-105 group-hover:border-[#086A22] group-hover:bg-[#086A22] group-hover:text-white">
                  <Icon className="h-6 w-6 shrink-0" />
                </div>

                {/* Title, Primary Contact Value & Subtext */}
                <div className="mb-6 flex-1">
                  <h3 className="text-[18px] font-extrabold leading-[1.2] tracking-[-0.015em] text-[#0B2239]">
                    {method.label}
                  </h3>

                  <div className="mt-2 flex items-center justify-center gap-1.5">
                    <span
                      className={`break-all text-[14.5px] font-bold leading-[1.4] ${
                        method.configured
                          ? "text-[#14313B]"
                          : "italic text-[#8A97A5]"
                      }`}
                    >
                      {method.value}
                    </span>

                    {method.configured && method.copyValue && (
                      <button
                        type="button"
                        onClick={(e) =>
                          handleCopy(e, method.id, method.copyValue)
                        }
                        aria-label={`Copy ${method.label}`}
                        title={isCopied ? "Copied!" : "Copy to clipboard"}
                        className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#61717C] transition-colors hover:bg-[#EAF7EF] hover:text-[#087B24]"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-[#087B24]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>

                  <p className="mt-1.5 text-[13px] leading-[1.45] text-[#526173]">
                    {method.subtext}
                  </p>
                </div>

                {/* Action Link / Button */}
                <div className="w-full pt-1">
                  {method.configured && method.href ? (
                    <a
                      href={method.href}
                      target={method.external ? "_blank" : undefined}
                      rel={
                        method.external ? "noopener noreferrer" : undefined
                      }
                      className={
                        method.featured
                          ? "inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#086A22] px-5 py-2.5 text-[13.5px] font-bold text-white shadow-[0_8px_18px_-4px_rgba(8,106,34,0.4)] transition-all duration-200 hover:bg-[#06531A] hover:shadow-[0_12px_24px_-4px_rgba(8,106,34,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2 sm:w-auto sm:px-6"
                          : "inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-bold text-[#086A22] transition-all duration-200 hover:bg-[#EAF7EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2"
                      }
                    >
                      <span>{method.ctaLabel}</span>
                      {method.featured ? (
                        <MessageCircle className="h-4 w-4 shrink-0" />
                      ) : (
                        <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                      )}
                    </a>
                  ) : (
                    <span className="inline-flex min-h-[40px] cursor-not-allowed items-center justify-center rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-400">
                      Channel Unavailable
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}