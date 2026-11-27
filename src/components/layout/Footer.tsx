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
  { label: "Personal Branding & Strategy", href: "/services", Icon: UserRound },
  { label: "Profile Management", href: "/services", Icon: MonitorPlay },
  { label: "Medical Content & Scripting", href: "/services", Icon: Layers3 },
  { label: "Video Production & Design", href: "/services", Icon: Play },
  {
    label: "Social Media Management & Analytics",
    href: "/services",
    Icon: MessageCircle,
  },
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
      className="pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full opacity-70 sm:h-32"
    >
      <path d="M0 54C160 85 250 185 470 122S760 156 980 100 1350 150 1600 71V185H0Z" fill="#133B56" />
      <path d="M0 119C155 50 305 172 482 141S735 107 906 152 1304 102 1600 118V185H0Z" fill="#071D30" opacity=".85" />
      <path d="M0 140C210 86 345 185 566 146S910 174 1145 142 1440 110 1600 134V185H0Z" fill="#798C35" opacity=".48" />
    </svg>
  );
}

function FooterBrand({ logoSrc = "/images/talkreach-logo.png" }: FooterProps) {
  return (
    <div className="relative min-w-0">
      <Link
        href="/"
        aria-label="Talkreach Media, homepage"
        className="inline-flex items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary"
      >
        <span className="relative block h-[46px] w-[148px] rounded-xl bg-white/95 p-2 shadow-card sm:h-[56px] sm:w-[180px] xl:h-[60px] xl:w-[192px]">
          <Image
            src={logoSrc}
            alt="Talkreach Media"
            fill
            sizes="(max-width: 640px) 148px, (max-width: 1280px) 180px, 192px"
            className="object-contain object-left"
          />
        </span>
      </Link>
      <h2 className="mt-8 max-w-[450px] text-[25px] font-bold leading-[1.24] tracking-[-0.03em] text-white sm:text-[29px] xl:mt-9 xl:text-[25px] 2xl:text-[28px]">
        {siteConfig.brand.tagline}
      </h2>
      <p className="mt-6 max-w-[445px] border-l-[3px] border-brand-olive-light pl-5 text-[15px] leading-[1.7] text-[#DDE6ED] sm:text-[17px] xl:text-[15px] 2xl:text-[17px]">
        {siteConfig.brand.description}
      </p>
    </div>
  );
}

function FooterTitle({ Icon, children }: { Icon: LucideIcon; children: ReactNode }) {
  return (
    <h3 className="inline-flex items-center gap-2.5 whitespace-nowrap rounded-full bg-white/10 px-4 py-2 text-[16px] font-bold text-white 2xl:gap-3 2xl:text-[18px]">
      <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-brand-olive-light 2xl:h-6 2xl:w-6" strokeWidth={2.1} />
      <span>{children}</span>
    </h3>
  );
}

function QuickLinks() {
  return (
    <ul className="mt-5 space-y-0">
      {quickLinks.map((item) => (
        <li key={`${item.label}-${item.href}`} className="border-b border-white/20 last:border-b-0">
          <Link
            href={hrefForSiteLink(item.href)}
            className="flex min-h-[48px] items-center justify-between gap-2 py-2 text-[16px] text-white/90 transition-colors duration-fast hover:text-brand-olive-light focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-secondary 2xl:text-[17px]"
          >
            {item.label}
            <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-brand-olive-light" />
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
            className="flex min-h-[44px] items-center gap-3.5 py-2 text-[15px] font-medium text-[#DDE6ED] transition-colors duration-fast hover:text-brand-olive-light focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-secondary 2xl:text-[16px]"
          >
            <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-brand-olive-light 2xl:h-6 2xl:w-6" strokeWidth={1.9} />
            <span>{label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ContactDetails() {
  const { email, emailHref, phone, phoneHref, whatsappHref } = siteConfig.contact;

  return (
    <div className="mt-5 space-y-4">
      <a className="flex min-w-0 items-start gap-3 font-semibold text-white/90 transition-colors duration-fast hover:text-brand-olive-light" href={emailHref}>
        <Mail aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-brand-olive-light" />
        <span className="break-all text-[14px] sm:text-[16px]">{email}</span>
      </a>
      <div className="flex items-start gap-3">
        <MessageCircle aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-brand-olive-light" />
        <div className="min-w-0">
          <a className="font-semibold text-white/90 transition-colors duration-fast hover:text-brand-olive-light" href={phoneHref}>
            {phone}
          </a>
          <a className="mt-1 block font-semibold text-white/90 transition-colors duration-fast hover:text-brand-olive-light" href={whatsappHref} target="_blank" rel="noopener noreferrer">
            WhatsApp <span className="font-normal text-[#DDE6ED]/80">({phone})</span>
          </a>
          <p className="mt-1 text-[13px] text-[#DDE6ED]/80">
            {siteConfig.contact.hours} · {siteConfig.contact.serviceArea}
          </p>
        </div>
      </div>
      <div className="mt-5 flex items-start gap-3 rounded-2xl bg-white/10 px-4 py-4 text-white/90">
        <ShieldPlus aria-hidden="true" className="h-9 w-9 shrink-0 text-brand-olive-light" strokeWidth={1.7} />
        <div className="border-l border-brand-soft pl-3">
          <p className="text-[14px] font-bold leading-snug sm:text-[15px]">Please protect patient privacy.</p>
          <p className="mt-1 text-[12px] leading-relaxed text-[#DDE6ED] sm:text-[13px]">Do not send patient-identifiable or confidential medical information.</p>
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
  const links: { name: SocialName; href: string }[] = [
    { name: "Instagram", href: siteConfig.contact.instagram },
    { name: "WhatsApp", href: siteConfig.contact.whatsappHref },
  ];

  return (
    <div className="mt-8">
      <div className="flex items-center gap-4 text-center">
        <span className="h-px flex-1 bg-border" />
        <h4 className="text-[18px] font-bold text-white/90">Follow Us</h4>
        <span className="h-px flex-1 bg-border" />
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-4 sm:gap-6">
        {links
          .filter(({ href }) => href.startsWith("https://"))
          .map(({ name, href }) => {
            const classes = "flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 transition-colors duration-fast hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary";
            return (
              <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Talkreach Media on ${name}`} className={classes}>
                <SocialMark name={name} />
              </a>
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
    <div className="overflow-hidden rounded-card bg-white/10 shadow-card">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={onToggle}
          className="flex min-h-[66px] w-full items-center justify-between gap-4 rounded-card bg-white/10 px-5 py-4 text-left text-[19px] font-bold text-white/90 transition-colors duration-fast hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-secondary"
        >
          <span className="flex items-center gap-4">
            <Icon aria-hidden="true" className="h-7 w-7 shrink-0 text-brand-olive-light" strokeWidth={2} />
            {title}
          </span>
          <ChevronDown aria-hidden="true" className={`h-6 w-6 shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </h3>
      <div id={`${id}-panel`} hidden={!open} className="px-5 pb-6 pt-1 text-white/90">
        {children}
      </div>
    </div>
  );
}

function FooterBottom() {
  return (
    <div className="relative isolate overflow-hidden rounded-t-[28px] bg-[linear-gradient(120deg,#071D30_0%,#0B2942_54%,#133B56_100%)] text-white sm:rounded-t-[36px]">
      <svg aria-hidden="true" viewBox="0 0 1600 130" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full opacity-45">
        <path d="M0 40C170 0 265 136 455 94S790 123 970 67 1400 88 1600 40V130H0Z" fill="#798C35" />
        <path d="M0 90C200 34 315 141 555 94S955 121 1190 92 1475 61 1600 105V130H0Z" fill="#006D77" />
      </svg>
      <div className="relative mx-auto flex w-full max-w-[1880px] flex-col items-center gap-5 px-5 py-7 text-center sm:px-8 xl:flex-row xl:justify-between xl:gap-4 xl:px-12 xl:py-6 2xl:px-20">
        <p className="text-[13px] text-white/95 sm:text-[15px] xl:whitespace-nowrap">© {new Date().getFullYear()} Talkreach Media. All rights reserved.</p>
        <div className="flex items-center gap-6 text-[14px] sm:text-[15px] xl:border-l xl:border-white/30 xl:pl-6">
          <Link className="inline-flex min-h-[24px] items-center rounded-sm transition-colors duration-fast hover:text-brand-olive-light" href={siteConfig.legalPages.privacy}>Privacy Policy</Link>
          <span aria-hidden="true" className="h-5 w-px bg-white/35" />
          <Link className="inline-flex min-h-[24px] items-center rounded-sm transition-colors duration-fast hover:text-brand-olive-light" href={siteConfig.legalPages.terms}>Terms</Link>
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
    <footer className="bg-brand-navy text-white">
      <div className="relative isolate overflow-hidden bg-[linear-gradient(110deg,#071D30_0%,#0B2942_58%,#133B56_100%)]">
        <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-48 h-[420px] w-[590px] rounded-full bg-brand-navy-surface/80 sm:-top-52" />
        <Plus aria-hidden="true" className="pointer-events-none absolute right-[5%] top-7 h-16 w-16 text-brand-olive-light/40" strokeWidth={6} />
        <FooterLandscape />

        <div className="relative z-10 mx-auto w-full max-w-[1880px] px-5 pb-12 pt-10 sm:px-8 sm:pb-14 sm:pt-12 xl:px-12 xl:pb-[100px] 2xl:px-20">
          {/* Four-column layout for large desktops */}
          <div className="hidden xl:grid xl:grid-cols-[minmax(0,1.35fr)_minmax(0,.78fr)_minmax(0,1fr)_minmax(0,1.25fr)] xl:gap-9 2xl:gap-12">
            <FooterBrand logoSrc={logoSrc} />
            <div className="border-l border-white/20 pl-7">
              <FooterTitle Icon={Link2}>Quick Links</FooterTitle>
              <QuickLinks />
            </div>
            <div className="border-l border-white/20 pl-7">
              <FooterTitle Icon={Layers3}>Our Services</FooterTitle>
              <FooterServices />
            </div>
            <div className="border-l border-white/20 pl-7">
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