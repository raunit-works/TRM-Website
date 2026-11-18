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
  "hidden items-center gap-1.5 text-[12.5px] font-medium text-[#DCEFE2] transition-colors hover:text-white focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#064A2B]";

// Eligible only on the homepage. Visible when at the absolute top (scrollY <=
// 10); hidden once the user scrolls down. Reappears when they return to top.
// Kept in the document flow (translate/opacity) so showing/hiding does not
// reflow the sticky header or cause layout shifts.
export function HeaderAnnouncementBar() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY <= 10);
    };

    handleScroll();

    const scrollOptions: AddEventListenerOptions = { passive: true };

    window.addEventListener("scroll", handleScroll, scrollOptions);

    return () => {
      window.removeEventListener("scroll", handleScroll, scrollOptions);
    };
  }, [pathname]);

  if (pathname !== "/" || !visible) {
    return null;
  }

  const hasDetails =
    Boolean(headerPhone || headerEmail) || headerSocialLinks.length > 0;

  return (
    <div className="bg-[#064A2B] text-white">
      <div className="mx-auto flex h-[30px] w-full max-w-[1680px] items-center justify-between gap-4 px-4 sm:h-[32px] sm:px-6 lg:h-[34px] lg:px-8 xl:px-10 2xl:px-12">
        <div className="flex min-w-0 items-center gap-2.5">
          <ShieldCheck
            aria-hidden="true"
            size={16}
            strokeWidth={1.9}
            className="shrink-0 text-[#A8D5B6]"
          />
          <p className="truncate text-[12px] font-medium tracking-[0.005em] text-[#F2FAF4] sm:text-[13px]">
            Trusted Digital Partner for Doctors
          </p>
          <span
            aria-hidden="true"
            className="mx-1 hidden h-3.5 w-px shrink-0 bg-white/20 md:block"
          />
          <p className="hidden whitespace-nowrap text-[12.5px] text-[#A9C9B6] md:block">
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

        {hasDetails ? (
          <div className="flex shrink-0 items-center gap-4 xl:gap-5">
            {headerPhone ? (
              <a
                href={headerPhoneHref}
                aria-label={`Call ${headerPhone}`}
                className={`${contactLinkClass} sm:inline-flex`}
              >
                <Phone
                  aria-hidden="true"
                  size={13}
                  strokeWidth={2}
                  className="text-[#A8D5B6]"
                />
                <span className="whitespace-nowrap">{headerPhone}</span>
              </a>
            ) : null}

            {headerEmail ? (
              <a
                href={headerEmailHref}
                aria-label={`Email ${headerEmail}`}
                className={`${contactLinkClass} xl:inline-flex`}
              >
                <Mail
                  aria-hidden="true"
                  size={13}
                  strokeWidth={2}
                  className="text-[#A8D5B6]"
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
                        aria-label={`Talkreach Media on ${name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#C6DECE] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                      >
                        <Icon className="h-[15px] w-[15px]" />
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
            className="
              hidden shrink-0 items-center gap-1.5 text-[12.5px] font-semibold
              text-[#DCEFE2] transition-colors hover:text-white
              focus-visible:rounded-sm focus-visible:outline-none
              focus-visible:ring-2 focus-visible:ring-white/70
              focus-visible:ring-offset-2 focus-visible:ring-offset-[#064A2B]
              sm:inline-flex
            "
          >
            Talk to our team
            <ArrowUpRight aria-hidden="true" size={14} strokeWidth={2} />
          </Link>
        )}
      </div>
    </div>
  );
}
