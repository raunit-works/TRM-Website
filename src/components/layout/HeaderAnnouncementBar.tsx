"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowUpRight, Mail, Phone, ShieldCheck } from "lucide-react";

import {
  headerEmail,
  headerEmailHref,
  headerPhone,
  headerPhoneHref,
  headerSocialLinks,
} from "./header-data";

const contactLinkClass =
  "hidden items-center gap-1.5 text-[12.5px] font-medium text-brand-soft-light-light transition-colors duration-fast hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy";

export function HeaderAnnouncementBar() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (pathname !== "/") return;

    let ticking = false;

    const updateVisibility = () => {
      const y = window.scrollY;
      setVisible((prev) => {
        // Hysteresis buffer (48px gap) prevents scroll-height feedback loops
        if (prev && y > 56) return false;
        if (!prev && y < 8) return true;
        return prev;
      });
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateVisibility);
        ticking = true;
      }
    };

    updateVisibility();

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [pathname]);

  if (pathname !== "/") {
    return null;
  }

  const hasDetails =
    Boolean(headerPhone || headerEmail) || headerSocialLinks.length > 0;

  return (
    <div
      aria-hidden={!visible}
      className={`grid overflow-hidden bg-brand-navy text-white transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible
          ? "grid-rows-[1fr] opacity-100"
          : "pointer-events-none grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          className={`mx-auto flex h-[32px] w-full max-w-[1680px] items-center justify-between gap-3 px-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:h-[34px] sm:gap-4 sm:px-6 lg:h-[36px] lg:px-8 xl:px-10 2xl:px-12 ${
            visible ? "translate-y-0" : "-translate-y-full"
          }`}
        >
          {/* Left Trust Message & Pillars */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <ShieldCheck
              aria-hidden="true"
              size={15}
              strokeWidth={2}
              className="shrink-0 text-brand-soft-light"
            />

            <p className="truncate text-[11.5px] font-medium tracking-[0.01em] text-white sm:text-[12.5px] lg:text-[13px]">
              Doctor-Focused Digital Support
            </p>

            <span
              aria-hidden="true"
              className="mx-1 hidden h-3.5 w-px shrink-0 bg-white/20 md:block"
            />

            <p className="hidden whitespace-nowrap text-[12px] text-brand-soft-light md:block lg:text-[12.5px]">
              Social Media
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              Content
              <span aria-hidden="true" className="mx-2 text-white/30">
                ·
              </span>
              Growth
            </p>
          </div>

          {/* Right Contact Details / Socials / Fallback CTA */}
          {hasDetails ? (
            <div className="flex shrink-0 items-center gap-3.5 sm:gap-4 xl:gap-5">
              {headerPhone ? (
                <a
                  href={headerPhoneHref}
                  tabIndex={visible ? 0 : -1}
                  aria-label={`Call ${headerPhone}`}
                  className={`${contactLinkClass} group sm:inline-flex`}
                >
                  <Phone
                    aria-hidden="true"
                    size={13}
                    strokeWidth={2}
                    className="text-brand-soft-light transition-transform duration-fast group-hover:scale-110"
                  />
                  <span className="whitespace-nowrap">{headerPhone}</span>
                </a>
              ) : null}

              {headerEmail ? (
                <a
                  href={headerEmailHref}
                  tabIndex={visible ? 0 : -1}
                  aria-label={`Email ${headerEmail}`}
                  className={`${contactLinkClass} group xl:inline-flex`}
                >
                  <Mail
                    aria-hidden="true"
                    size={13}
                    strokeWidth={2}
                    className="text-brand-soft-light transition-transform duration-fast group-hover:scale-110"
                  />
                  <span className="max-w-[210px] truncate">{headerEmail}</span>
                </a>
              ) : null}

              {headerSocialLinks.length > 0 ? (
                <>
                  <span
                    aria-hidden="true"
                    className="hidden h-3.5 w-px bg-white/20 lg:block"
                  />
                  <ul className="hidden items-center gap-1 lg:flex">
                    {headerSocialLinks.map(({ name, href, Icon }) => (
                      <li key={name}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          tabIndex={visible ? 0 : -1}
                          aria-label={`Talkreach Media on ${name}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-brand-soft-light-light transition-all duration-fast hover:-translate-y-0.5 hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                        >
                          <Icon className="h-[14px] w-[14px]" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
          ) : (
            <Link
              href="/contact"
              tabIndex={visible ? 0 : -1}
              className="group inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-brand-soft-light-light transition-colors duration-fast hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-navy sm:gap-1.5 sm:text-[12.5px]"
            >
              <span>Talk to our team</span>
              <ArrowUpRight
                aria-hidden="true"
                size={14}
                strokeWidth={2}
                className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}