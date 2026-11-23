"use client";

import { useEffect, useRef } from "react";

type ScrollRevealProps = {
  children: React.ReactNode;
  className?: string;
  once?: boolean;
  threshold?: number;
  rootMargin?: string;
  staggerDelay?: number;
};

export function ScrollReveal({
  children,
  className = "",
  once = true,
  threshold = 0.12,
  rootMargin = "0px 0px -10% 0px",
  staggerDelay,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const supportsObserver = typeof IntersectionObserver !== "undefined";

    // Always show content when motion is reduced or the API is unavailable.
    if (prefersReducedMotion || !supportsObserver) {
      el.classList.add("reveal-visible");
      return;
    }

    // If the element is already visible, animate it in immediately without
    // hiding content or causing a flash.
    const rect = el.getBoundingClientRect();
    const isInViewport =
      rect.top < window.innerHeight && rect.bottom > 0;

    if (isInViewport) {
      el.classList.add("reveal-visible", "reveal-enter");
      return;
    }

    // Only hide elements that are safely below the fold.
    el.classList.add("reveal-pending");

    let observer: IntersectionObserver | null = null;

    const reveal = () => {
      el.classList.remove("reveal-pending");
      el.classList.add("reveal-visible");

      if (once) {
        observer?.unobserve(el);
      }
    };

    observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal();
          } else if (!once) {
            el.classList.remove("reveal-visible");
            el.classList.add("reveal-pending");
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(el);

    return () => {
      observer?.disconnect();
      observer = null;
    };
  }, [once, threshold, rootMargin]);

  const delayStyle = staggerDelay
    ? {
        transitionDelay: `${staggerDelay}ms`,
        animationDelay: `${staggerDelay}ms`,
      }
    : undefined;

  return (
    <div
      ref={ref}
      className={[
        "relative isolate transition-[opacity,transform] duration-700 ease-out",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={delayStyle}
    >
      {children}
    </div>
  );
}
