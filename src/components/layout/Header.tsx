"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, CalendarCheck, Menu, X } from "lucide-react";

import { siteConfig } from "@/data/site";
import { HeaderAnnouncementBar } from "./HeaderAnnouncementBar";
import { MobileMenu } from "./MobileMenu";
import { isActiveHref, resolveHref } from "./header-utils";

function HeaderBloom() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 right-0 hidden w-[56%] max-w-[900px] overflow-hidden lg:block"
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 760 100"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <path
          d="M760 0H286c-42 0-63 9-88 25C156 52 100 72 0 80V100h760Z"
          fill="#E8EDDA"
          fillOpacity="0.9"
        />
        <path
          d="M760 0H286c-42 0-63 9-88 25C156 52 100 72 0 80"
          fill="none"
          stroke="#798C35"
          strokeOpacity="0.6"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

export function Header() {
  const [openPathname, setOpenPathname] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  const mobileOpen = openPathname === pathname;
  const reviewHref = resolveHref(siteConfig.cta.reviewHref);

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileOpen]);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const isScrolled = window.scrollY > 24;
          setScrolled((prev) => (prev === isScrolled ? prev : isScrolled));
          ticking = false;
        });
        ticking = true;
      }
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenPathname(null);
        menuButtonRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 1280px)");

    function handleDesktopChange(event: MediaQueryListEvent) {
      if (event.matches) {
        setOpenPathname(null);
      }
    }

    desktopQuery.addEventListener("change", handleDesktopChange);

    return () => {
      desktopQuery.removeEventListener("change", handleDesktopChange);
    };
  }, []);

  return (
    <>
      {/* Announcement bar sits in normal flow above sticky header so collapsing never shifts scrollY */}
      <HeaderAnnouncementBar />

      <header
        className={`sticky top-0 z-50 w-full transition-shadow duration-300 ${
          scrolled
            ? "shadow-[0_12px_32px_-18px_rgba(11,41,66,0.35)]"
            : "shadow-[0_10px_30px_-24px_rgba(11,41,66,0.5)]"
        }`}
      >
        <div
          className={`relative border-b border-border transition-colors duration-fast ${
            scrolled ? "bg-white/95 backdrop-blur-md" : "bg-white"
          }`}
        >
          <HeaderBloom />

          <div className="relative z-10 mx-auto flex h-[68px] w-full max-w-[1680px] items-center gap-4 px-4 sm:h-[74px] sm:px-6 lg:h-[84px] lg:gap-5 lg:px-8 xl:h-[88px] xl:px-10 2xl:px-12">
            <Link
              href="/"
              aria-label="Talkreach Media, homepage"
              onClick={() => setOpenPathname(null)}
              className="shrink-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-4"
            >
              <span className="relative block h-[42px] w-[126px] sm:h-[52px] sm:w-[156px] xl:h-[56px] xl:w-[168px]">
                <Image
                  src="/images/talkreach-logo.png"
                  alt="Talkreach Media"
                  fill
                  priority
                  sizes="(max-width: 640px) 126px, (max-width: 1280px) 156px, 168px"
                  className="object-contain object-left"
                />
              </span>
            </Link>

            <span
              aria-hidden="true"
              className="hidden h-9 w-px shrink-0 bg-border xl:block"
            />

            <nav
              aria-label="Primary navigation"
              className="hidden flex-1 items-center justify-center gap-x-6 xl:flex 2xl:gap-x-9"
            >
              {siteConfig.navigation.map((item) => {
                const href = resolveHref(item.href);
                const active = isActiveHref(pathname, item.href);

                return (
                  <Link
                    key={`${item.label}-${href}`}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`
                      group relative whitespace-nowrap rounded-sm py-2
                      text-[15px] font-semibold
                      transition-colors duration-fast
                      focus-visible:outline-none
                      focus-visible:ring-2
                      focus-visible:ring-secondary
                      focus-visible:ring-offset-4
                      ${
                        active
                          ? "text-secondary"
                          : "text-primary hover:text-secondary"
                      }
                    `}
                  >
                    {item.label}

                    <span
                      aria-hidden="true"
                      className={`
                        absolute inset-x-0 -bottom-0.5 h-[2px]
                        origin-left rounded-full bg-secondary
                        transition-transform duration-200
                        ${
                          active
                            ? "scale-x-100"
                            : "scale-x-0 group-hover:scale-x-100"
                        }
                      `}
                    />
                  </Link>
                );
              })}
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-2.5 xl:ml-0">
              <Link
                href={reviewHref}
                className="
                  group hidden h-[48px] shrink-0 items-center justify-center gap-2.5
                  whitespace-nowrap rounded-full bg-secondary px-5
                  text-[14px] font-semibold text-white
                  shadow-[0_12px_26px_-14px_rgba(0,109,119,0.8)]
                  transition-[background-color,box-shadow,transform] duration-fast
                  hover:bg-secondary-hover
                  hover:shadow-[0_16px_30px_-14px_rgba(0,109,119,0.75)]
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-secondary
                  focus-visible:ring-offset-4
                  active:translate-y-px
                  lg:inline-flex
                  xl:h-[50px] xl:px-6
                "
              >
                <CalendarCheck
                  aria-hidden="true"
                  size={16}
                  strokeWidth={1.9}
                  className="shrink-0 text-white"
                />
                <span>{siteConfig.cta.label}</span>
                <ArrowRight
                  aria-hidden="true"
                  size={16}
                  strokeWidth={2}
                  className="shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                />
              </Link>

              <button
                ref={menuButtonRef}
                type="button"
                aria-label={mobileOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation"
                onClick={() =>
                  setOpenPathname((current) =>
                    current === pathname ? null : pathname
                  )
                }
                className="
                  inline-flex h-11 w-11 shrink-0 items-center justify-center
                  rounded-xl border border-border bg-white text-primary
                  transition-colors duration-fast
                  hover:bg-brand-background
                  focus-visible:outline-none
                  focus-visible:ring-2
                  focus-visible:ring-secondary
                  focus-visible:ring-offset-2
                  xl:hidden
                "
              >
                {mobileOpen ? (
                  <X aria-hidden="true" size={22} strokeWidth={1.9} />
                ) : (
                  <Menu aria-hidden="true" size={22} strokeWidth={1.9} />
                )}
              </button>
            </div>
          </div>
        </div>

        <MobileMenu
          open={mobileOpen}
          onClose={() => setOpenPathname(null)}
          pathname={pathname}
          reviewHref={reviewHref}
        />
      </header>
    </>
  );
}