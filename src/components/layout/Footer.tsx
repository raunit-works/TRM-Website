"use client";

import { useId, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronDown,
  ChevronRight,
  HeartPulse,
  Layers3,
  Link2,
  Mail,
  MessageCircle,
  MonitorPlay,
  Play,
  Plus,
  ShieldPlus,
  Stethoscope,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { siteConfig } from "@/data/site";

type Panel = "links" | "services" | "contact";
type SocialName = "Instagram" | "YouTube" | "Facebook" | "WhatsApp";
type FooterProps = { logoSrc?: string };

const serviceLinks: { label: string; href: string; Icon: LucideIcon }[] = [
  { label: "Profile Management", href: "/#services", Icon: UserRound },
  { label: "Reels & Video", href: "/#reels", Icon: Play },
  { label: "Content Strategy", href: "/#services", Icon: Layers3 },
  { label: "YouTube Setup", href: "/#services", Icon: MonitorPlay },
  { label: "WhatsApp Business", href: "/#services", Icon: MessageCircle },
];

const permittedQuickLinks = new Set([
  "home",
  "services",
  "our work",
  "about",
  "contact",
]);

const quickLinks = siteConfig.navigation.filter((item) =>
  permittedQuickLinks.has(item.label.toLowerCase().trim()),
);

function hrefForSiteLink(href: string) {
  return href.startsWith("#") ? `/${href}` : href;
}

function FooterLandscape() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1600 185"
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full sm:h-32"
    >
      <path d="M0 54C160 85 250 185 470 122S760 156 980 100 1350 150 1600 71V185H0Z" fill="#E5F6E8" />
      <path d="M0 119C155 50 305 172 482 141S735 107 906 152 1304 102 1600 118V185H0Z" fill="#C8EDCF" opacity=".85" />
      <path d="M0 140C210 86 345 185 566 146S910 174 1145 142 1440 110 1600 134V185H0Z" fill="#A8DFBB" opacity=".48" />
    </svg>
  );
}

function FooterBrand({ logoSrc = "/images/talkreach-logo.png" }: FooterProps) {
  return (
    <div className="relative min-w-0">
      <Link
        href="/"
        aria-label="Talkreach Media, homepage"
        className="inline-flex items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#176978]"
      >
        <span className="relative block h-[46px] w-[148px] sm:h-[56px] sm:w-[180px] xl:h-[60px] xl:w-[192px]">
          <Image
            src={logoSrc}
            alt="Talkreach Media"
            fill
            sizes="(max-width: 640px) 148px, (max-width: 1280px) 180px, 192px"
            className="object-contain object-left"
          />
        </span>
      </Link>
      <h2 className="mt-8 max-w-[450px] text-[25px] font-extrabold leading-[1.24] tracking-[-0.035em] text-[#0A2037] sm:text-[29px] xl:mt-9 xl:text-[25px] 2xl:text-[28px]">
        Helping Doctors Build a Clearer, More <span className="text-[#148523]">Trusted Online Presence.</span>
      </h2>
      <p className="mt-6 max-w-[445px] border-l-[3px] border-[#148C26] pl-5 text-[15px] leading-[1.7] text-[#213246] sm:text-[17px] xl:text-[15px] 2xl:text-[17px]">
        A healthcare-focused content and digital communication agency helping doctors showcase their expertise, educate patients, and strengthen their professional presence ethically.
      </p>
    </div>
  );
}

function FooterTitle({ Icon, children }: { Icon: LucideIcon; children: ReactNode }) {
  return (
    <h3 className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-full bg-[#E5F5E9] px-4 py-2 text-[16px] font-extrabold text-[#0B4937] 2xl:gap-3 2xl:text-[18px]">
      <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-[#12692B] 2xl:h-6 2xl:w-6" strokeWidth={2.1} />
      <span>{children}</span>
    </h3>
  );
}

function QuickLinks() {
  return (
    <ul className="mt-5 space-y-0">
      {quickLinks.map((item) => (
        <li key={`${item.label}-${item.href}`} className="border-b border-[#DBE7E1] last:border-b-0">
          <Link
            href={hrefForSiteLink(item.href)}
            className="flex min-h-[48px] items-center justify-between gap-2 py-2 text-[16px] text-[#1A2E3E] transition-colors hover:text-[#13792E] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-[#13792E] 2xl:text-[17px]"
          >
            {item.label}
            <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[#0C5D41]" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function FooterServices() {
  return (
    <ul className="mt-5 space-y-1">
      {serviceLinks.map(({ label, href, Icon }) => (
        <li key={label}>
          <Link
            href={href}
            className="flex min-h-[44px] items-center gap-3.5 py-2 text-[15px] font-medium text-[#172B3D] transition-colors hover:text-[#13792E] focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-[#13792E] 2xl:text-[16px]"
          >
            <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-[#14762D] 2xl:h-6 2xl:w-6" strokeWidth={1.9} />
            <span>{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ContactDetails() {
  const { email, phone, whatsappNumber } = siteConfig.contact;
  const whatsappDigits = (whatsappNumber || "").replace(/\D/g, "");
  const displayPhone = phone?.trim() || (whatsappDigits ? `+${whatsappDigits}` : "");

  return (
    <div className="mt-5 space-y-4">
      {email ? (
        <a className="flex min-w-0 items-start gap-3 font-semibold text-[#0B2035] hover:text-[#126F30]" href={`mailto:${email}`}>
          <Mail aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-[#147A30]" />
          <span className="break-all text-[14px] sm:text-[16px]">{email}</span>
        </a>
      ) : null}
      {displayPhone ? (
        <div className="flex items-start gap-3">
          <MessageCircle aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-[#147A30]" />
          <div className="min-w-0">
            {whatsappDigits ? (
              <a className="font-semibold text-[#0B2035] hover:text-[#126F30]" href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noopener noreferrer">
                {displayPhone} <span className="font-normal text-[#596677]">(WhatsApp)</span>
              </a>
            ) : (
              <a className="font-semibold text-[#0B2035] hover:text-[#126F30]" href={`tel:${displayPhone.replace(/[^\d+]/g, "")}`}>
                {displayPhone}
              </a>
            )}
            <p className="mt-1 text-[13px] text-[#596677]">For professional enquiries only.</p>
          </div>
        </div>
      ) : null}
      {!email && !displayPhone && (
        <p className="text-sm text-[#586777]">Business contact details will appear here once configured.</p>
      )}
      <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[#E8F5E8] px-4 py-4 text-[#0E4731]">
        <ShieldPlus aria-hidden="true" className="h-9 w-9 shrink-0 text-[#126B33]" strokeWidth={1.7} />
        <div className="border-l border-[#B0D6C0] pl-3">
          <p className="text-[14px] font-extrabold leading-snug sm:text-[15px]">Your patients’ privacy is our priority.</p>
          <p className="mt-1 text-[12px] leading-relaxed text-[#2E4C43] sm:text-[13px]">Medical content should use appropriate approvals and privacy safeguards.</p>
        </div>
      </div>
    </div>
  );
}

function SocialMark({ name }: { name: SocialName }) {
  const gradientId = useId().replace(/:/g, "");
  if (name === "Instagram") {
    return (
      <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8">
        <defs>
          <linearGradient id={gradientId} x1="0" x2="1" y1="1" y2="0">
            <stop offset="0" stopColor="#F8C440" />
            <stop offset=".45" stopColor="#ED2456" />
            <stop offset="1" stopColor="#7937CE" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="26" height="26" rx="8" fill="none" stroke={`url(#${gradientId})`} strokeWidth="3.5" />
        <circle cx="16" cy="16" r="6" fill="none" stroke={`url(#${gradientId})`} strokeWidth="3" />
        <circle cx="23.5" cy="8.8" r="1.8" fill="#A632BB" />
      </svg>
    );
  }
  if (name === "YouTube") {
    return (
      <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8">
        <rect x="2" y="6" width="28" height="20" rx="6" fill="#FF0033" />
        <path d="M13 11.3v9.4L22 16Z" fill="white" />
      </svg>
    );
  }
  if (name === "Facebook") {
    return (
      <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8">
        <circle cx="16" cy="16" r="15" fill="#1877F2" />
        <path d="M18.7 29V18h3.2l.5-4h-3.7v-2.6c0-1.2.3-2 2-2h1.9V5.9a24 24 0 0 0-2.8-.2c-2.9 0-4.9 1.8-4.9 5.2V14h-3.2v4h3.2v11Z" fill="white" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8">
      <path d="M16 3a12.7 12.7 0 0 0-10.9 19.2A12.5 12.5 0 0 0 3.9 24L2 30l6.3-1.7A12.8 12.8 0 1 0 16 3Z" fill="none" stroke="#159D3A" strokeWidth="2.7" strokeLinejoin="round" />
      <path d="M11 10c-.8-.8-1.8-.5-2.3.2-1.4 1.8-.7 4.2 1.4 6.9 2.7 3.4 5.4 5 8.3 5.5 2.6.5 4.3-.5 4.7-1.9.2-.8-.2-1.1-.9-1.4l-3.3-1.5c-.5-.2-.8-.1-1 .2l-1.2 1.5a12.5 12.5 0 0 1-5-4.7l1.1-1.4c.3-.4.4-.7.2-1.2Z" fill="#159D3A" />
    </svg>
  );
}

function FooterSocials() {
  const phone = (siteConfig.contact.whatsappNumber || "").replace(/\D/g, "");
  const links: { name: SocialName; href: string }[] = [
    { name: "Instagram", href: siteConfig.contact.instagram || "" },
    { name: "YouTube", href: siteConfig.contact.youtube || "" },
    { name: "Facebook", href: siteConfig.contact.facebook || "" },
    { name: "WhatsApp", href: phone ? `https://wa.me/${phone}` : "" },
  ];

  return (
    <div className="mt-8">
      <div className="flex items-center gap-4 text-center">
        <span className="h-px flex-1 bg-[#C7D8D0]" />
        <h4 className="text-[18px] font-extrabold text-[#0A5239]">Follow Us</h4>
        <span className="h-px flex-1 bg-[#C7D8D0]" />
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-4 sm:gap-6">
        {links.map(({ name, href }) => {
          const icon = <SocialMark name={name} />;
          const classes = "flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F6F3] transition-colors hover:bg-[#E3F3E8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#176978]";
          return href.startsWith("https://") ? (
            <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Talkreach Media on ${name}`} className={classes}>
              {icon}
            </a>
          ) : (
            <span key={name} aria-label={`${name} link not configured`} title={`${name} link not configured`} className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F6F3] opacity-45 grayscale">
              {icon}
            </span>
          );
        })}
      </div>
    </div>
  );
}

function MobileGroup({
  title,
  Icon,
  id,
  open,
  onToggle,
  children,
}: {
  title: string;
  Icon: LucideIcon;
  id: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[24px] bg-white shadow-[0_10px_28px_rgba(11,65,49,0.07)]">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className="flex min-h-[66px] w-full items-center justify-between gap-4 rounded-[24px] bg-[#E5F5E6] px-5 py-4 text-left text-[19px] font-extrabold text-[#0B4937] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#176978]"
        >
          <span className="flex items-center gap-4">
            <Icon aria-hidden="true" className="h-7 w-7 shrink-0 text-[#0D752E]" strokeWidth={2} />
            {title}
          </span>
          <ChevronDown aria-hidden="true" className={`h-6 w-6 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <div id={`${id}-panel`} hidden={!open} className="px-5 pb-6 pt-1">
        {children}
      </div>
    </div>
  );
}

function FooterBottom() {
  return (
    <div className="relative isolate overflow-hidden rounded-t-[28px] bg-[linear-gradient(120deg,#004A36_0%,#003F30_54%,#004D3A_100%)] text-white sm:rounded-t-[36px]">
      <svg aria-hidden="true" viewBox="0 0 1600 130" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full opacity-45">
        <path d="M0 40C170 0 265 136 455 94S790 123 970 67 1400 88 1600 40V130H0Z" fill="#037A59" />
        <path d="M0 90C200 34 315 141 555 94S955 121 1190 92 1475 61 1600 105V130H0Z" fill="#005A47" />
      </svg>
      <div className="relative mx-auto flex w-full max-w-[1880px] flex-col items-center gap-5 px-5 py-7 text-center sm:px-8 xl:flex-row xl:justify-between xl:gap-4 xl:px-12 xl:py-6 2xl:px-20">
        <p className="text-[13px] text-white/95 sm:text-[15px] xl:whitespace-nowrap">© {new Date().getFullYear()} Talkreach Media. All rights reserved.</p>
        <div className="flex items-center gap-6 text-[14px] sm:text-[15px] xl:border-l xl:border-white/30 xl:pl-6">
          <Link className="transition-colors hover:text-[#D9FFE3]" href={siteConfig.legalPages.privacy}>Privacy Policy</Link>
          <span aria-hidden="true" className="h-5 w-px bg-white/35" />
          <Link className="transition-colors hover:text-[#D9FFE3]" href={siteConfig.legalPages.terms}>Terms</Link>
        </div>
        <p className="flex items-center gap-3 text-[13px] italic text-white/90 sm:text-[15px] xl:border-l xl:border-white/30 xl:pl-6">
          <HeartPulse aria-hidden="true" className="h-7 w-7 shrink-0" strokeWidth={1.6} />
          Built for Doctors &amp; Healthcare Practitioners
        </p>
        <span className="inline-flex items-center gap-2 rounded-full border border-white/70 px-4 py-2 text-[13px] font-semibold sm:text-[14px] xl:shrink-0">
          <Stethoscope aria-hidden="true" className="h-5 w-5" strokeWidth={1.7} />
          Healthcare Focused
        </span>
      </div>
    </div>
  );
}

export function Footer({ logoSrc }: FooterProps) {
  const [mobilePanel, setMobilePanel] = useState<Panel | null>("contact");
  const baseId = useId();

  const togglePanel = (panel: Panel) => {
    setMobilePanel((current) => (current === panel ? null : panel));
  };

  return (
    <footer className="bg-white">
      <div className="relative isolate overflow-hidden bg-[linear-gradient(110deg,#FFFFFF_0%,#FFFFFF_58%,#F2FBF5_100%)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-48 h-[420px] w-[590px] rounded-full bg-[#E2F8E8]/80 sm:-top-52" />
        <Plus aria-hidden="true" className="pointer-events-none absolute right-[5%] top-7 h-16 w-16 text-[#AEDFBE]/35" strokeWidth={6} />
        <FooterLandscape />

        <div className="relative z-10 mx-auto w-full max-w-[1880px] px-5 pb-20 pt-12 sm:px-8 sm:pb-24 sm:pt-16 xl:px-12 xl:pb-[135px] 2xl:px-20">
          {/* Four-column layout for large desktops */}
          <div className="hidden xl:grid xl:grid-cols-[minmax(0,1.35fr)_minmax(0,.78fr)_minmax(0,1fr)_minmax(0,1.25fr)] xl:gap-9 2xl:gap-12">
            <FooterBrand logoSrc={logoSrc} />
            <div className="border-l border-[#D9E4DE] pl-7">
              <FooterTitle Icon={Link2}>Quick Links</FooterTitle>
              <QuickLinks />
            </div>
            <div className="border-l border-[#D9E4DE] pl-7">
              <FooterTitle Icon={Layers3}>Our Services</FooterTitle>
              <FooterServices />
            </div>
            <div className="border-l border-[#D9E4DE] pl-7">
              <FooterTitle Icon={Mail}>Get in Touch</FooterTitle>
              <ContactDetails />
              <FooterSocials />
            </div>
          </div>

          {/* Mobile and tablet layout: accordion + separate social row */}
          <div className="xl:hidden">
            <FooterBrand logoSrc={logoSrc} />
            <div className="mt-6 space-y-4">
              <MobileGroup id={`${baseId}-links`} title="Quick Links" Icon={Link2} open={mobilePanel === "links"} onToggle={() => togglePanel("links")}>
                <QuickLinks />
              </MobileGroup>
              <MobileGroup id={`${baseId}-services`} title="Our Services" Icon={Layers3} open={mobilePanel === "services"} onToggle={() => togglePanel("services")}>
                <FooterServices />
              </MobileGroup>
              <MobileGroup id={`${baseId}-contact`} title="Get in Touch" Icon={Mail} open={mobilePanel === "contact"} onToggle={() => togglePanel("contact")}>
                <ContactDetails />
              </MobileGroup>
            </div>
            <FooterSocials />
          </div>
        </div>
      </div>
      <FooterBottom />
    </footer>
  );
}