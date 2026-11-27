import Link from "next/link";
import { ArrowRight, CalendarCheck, Mail, Phone } from "lucide-react";

import { siteConfig } from "@/data/site";
import {
  headerEmail,
  headerEmailHref,
  headerPhone,
  headerPhoneHref,
  headerSocialLinks,
} from "./header-data";
import { isActiveHref, resolveHref } from "./header-utils";

type MobileMenuProps = {
  open: boolean;
  onClose: () => void;
  pathname: string;
  reviewHref: string;
};

const contactRowClass =
  "flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-[14px] font-medium text-primary transition-colors duration-fast hover:bg-brand-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary";

export function MobileMenu({
  open,
  onClose,
  pathname,
  reviewHref,
}: MobileMenuProps) {
  const hasDetails =
    Boolean(headerPhone || headerEmail) || headerSocialLinks.length > 0;

  return (
    <div
      id="mobile-navigation"
      aria-hidden={!open}
      inert={!open}
      className={`
        overflow-hidden bg-white
        transition-[max-height,opacity] duration-300 ease-out
        xl:hidden
        ${
          open
            ? "max-h-[calc(100dvh-7.5rem)] opacity-100 lg:max-h-[calc(100dvh-9rem)]"
            : "max-h-0 opacity-0"
        }
      `}
    >
      <div className="max-h-[calc(100dvh-7.5rem)] overflow-y-auto overscroll-contain border-t border-border bg-brand-background shadow-[0_16px_32px_rgba(11,41,66,0.10)] lg:max-h-[calc(100dvh-9rem)]">
        <div className="mx-auto w-full max-w-[1680px] px-4 py-4 sm:px-6 sm:py-5">
          <nav aria-label="Mobile navigation">
            <ul className="space-y-1">
              {siteConfig.navigation.map((item) => {
                const href = resolveHref(item.href);
                const active = isActiveHref(pathname, item.href);

                return (
                  <li key={`mobile-${item.label}-${href}`}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      onClick={onClose}
                      className={`
                        flex min-h-[48px] items-center justify-between gap-3
                        rounded-xl px-4 text-[16px] font-semibold
                        transition-colors duration-fast
                        focus-visible:outline-none
                        focus-visible:ring-2
                        focus-visible:ring-secondary
                        ${
                          active
                            ? "bg-brand-soft-light text-primary"
                            : "text-primary hover:bg-white"
                        }
                      `}
                    >
                      {item.label}
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-secondary"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <Link
              href={reviewHref}
              onClick={onClose}
              className="
                mt-4 flex min-h-[52px] w-full items-center justify-center gap-2.5
                rounded-full bg-secondary px-5 text-[15px] font-semibold text-white
                shadow-[0_10px_24px_-12px_rgba(0,109,119,0.7)]
                transition-colors duration-fast
                hover:bg-secondary-hover
                focus-visible:outline-none
                focus-visible:ring-2
                focus-visible:ring-secondary
                focus-visible:ring-offset-2
              "
            >
              <CalendarCheck
                aria-hidden="true"
                size={17}
                strokeWidth={1.9}
                className="text-brand-soft"
              />
              <span>{siteConfig.cta.label}</span>
              <ArrowRight aria-hidden="true" size={16} strokeWidth={2} />
            </Link>

            {hasDetails ? (
                <div className="mt-5 border-t border-border pt-4">
                <p className="px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-text-muted">
                  Get in touch
                </p>

                <div className="mt-2 space-y-0.5">
                  {headerPhone ? (
                    <a
                      href={headerPhoneHref}
                      aria-label={`Call ${headerPhone}`}
                      className={contactRowClass}
                    >
                      <Phone
                        aria-hidden="true"
                        size={16}
                        strokeWidth={1.9}
                        className="shrink-0 text-secondary"
                      />
                      <span className="truncate">{headerPhone}</span>
                    </a>
                  ) : null}

                  {headerEmail ? (
                    <a
                      href={headerEmailHref}
                      aria-label={`Email ${headerEmail}`}
                      className={contactRowClass}
                    >
                      <Mail
                        aria-hidden="true"
                        size={16}
                        strokeWidth={1.9}
                        className="shrink-0 text-secondary"
                      />
                      <span className="truncate">{headerEmail}</span>
                    </a>
                  ) : null}
                </div>

                {headerSocialLinks.length > 0 ? (
                  <ul className="mt-3 flex items-center gap-2 px-3">
                    {headerSocialLinks.map(({ name, href, Icon }) => (
                      <li key={`mobile-${name}`}>
                        <a
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Talkreach Media on ${name}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-white text-secondary transition-colors duration-fast hover:bg-brand-soft-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
                        >
                          <Icon className="h-[17px] w-[17px]" />
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </nav>
        </div>
      </div>
    </div>
  );
}
