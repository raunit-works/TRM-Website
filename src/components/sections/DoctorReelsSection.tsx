"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  ChartNoAxesColumnIncreasing,
  Clapperboard,
  Heart,
  Lightbulb,
  Play,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { ReelGalleryModal } from "@/components/portfolio/ReelGalleryModal";
import {
  reelGallery,
  type GalleryReel,
  type ReelFilter,
} from "@/data/reelGallery";

const FILTERS: ReadonlyArray<{
  id: ReelFilter;
  label: string;
  Icon: LucideIcon;
}> = [
  { id: "all", label: "All Reels", Icon: Clapperboard },
  { id: "patient-education", label: "Patient Education", Icon: Heart },
  { id: "treatments", label: "Treatments", Icon: ChartNoAxesColumnIncreasing },
  { id: "health-tips", label: "Health Tips", Icon: Lightbulb },
];

/** 3 visible cards on desktop, 2 on tablet, 1 on mobile. */
function useReelsPerPage() {
  const [perPage, setPerPage] = useState(3);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const tablet = window.matchMedia("(min-width: 640px)");
    const update = () =>
      setPerPage(desktop.matches ? 3 : tablet.matches ? 2 : 1);
    update();
    desktop.addEventListener("change", update);
    tablet.addEventListener("change", update);
    return () => {
      desktop.removeEventListener("change", update);
      tablet.removeEventListener("change", update);
    };
  }, []);

  return perPage;
}

function formatViews(value: number) {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function ReelTile({ reel, onOpen }: { reel: GalleryReel; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${
        reel.illustrative ? "View design preview" : "Play reel"
      }: ${reel.title}`}
      className="group relative block aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-[26px] border border-[#DFEAE6] bg-[#E8F1EE] text-left shadow-[0_12px_36px_rgba(11,49,66,0.06)] outline-none transition-all duration-300 hover:-translate-y-1.5 hover:border-svc-green-healthcare/40 hover:shadow-[0_20px_48px_rgba(11,49,66,0.1)] focus-visible:ring-4 focus-visible:ring-svc-green-healthcare focus-visible:ring-offset-4 sm:aspect-[4/5] lg:aspect-[1.15/1]"
    >
      <Image
        src={reel.posterSrc}
        alt=""
        fill
        sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) 45vw, 30vw"
        className="object-cover object-center transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"
      />
      {/* Editorial Gradient Overlay */}
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#061D2D]/90 via-[#061D2D]/20 to-transparent"
      />

      {/* Top Badge */}
      <span className="absolute left-4 top-4 rounded-full border border-white/20 bg-white/90 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0B3142] shadow-sm backdrop-blur-xs">
        {reel.illustrative ? "Design preview" : "Doctor reel"}
      </span>

      {/* Center Play Button Overlay */}
      {!reel.illustrative && (
        <span
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/80 bg-svc-navy/70 text-white shadow-xl backdrop-blur-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-svc-green-healthcare group-hover:border-white"
        >
          <Play className="ml-1 h-6 w-6 fill-current" />
        </span>
      )}

      {/* Bottom Title & Views */}
      <span className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3 text-white">
        <span className="text-[15px] font-extrabold leading-snug tracking-tight sm:text-base">
          {reel.title}
        </span>
        {typeof reel.verifiedViews === "number" && !reel.illustrative && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-xs font-bold text-emerald-300 backdrop-blur-xs">
            <Play aria-hidden="true" className="h-3 w-3 fill-current" />
            {formatViews(reel.verifiedViews)} views
          </span>
        )}
      </span>
    </button>
  );
}

export function DoctorReelsSection() {
  const [filter, setFilter] = useState<ReelFilter>("all");
  const [page, setPage] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [selectedReel, setSelectedReel] = useState<GalleryReel | null>(null);
  const perPage = useReelsPerPage();

  const matchingReels = useMemo(
    () =>
      reelGallery.filter(
        (reel) => filter === "all" || reel.category === filter
      ),
    [filter]
  );
  const totalPages = Math.max(1, Math.ceil(matchingReels.length / perPage));
  const currentPage = Math.min(page, totalPages - 1);
  const visibleReels = showAll
    ? matchingReels
    : matchingReels.slice(currentPage * perPage, (currentPage + 1) * perPage);

  function chooseFilter(nextFilter: ReelFilter) {
    setFilter(nextFilter);
    setPage(0);
  }

  return (
    <section
      id="reels"
      aria-labelledby="reels-heading"
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-12 text-svc-navy sm:py-16 lg:py-20"
    >
      <div className="relative mx-auto w-full max-w-[1480px] px-5 sm:px-8 lg:px-10">
        {/* Section Header */}
        <div className="mx-auto max-w-[1200px] text-center">
          <div className="mb-3.5 inline-flex items-center gap-2 rounded-full border border-[#DFEAE6] bg-[#EAF7EF] px-3.5 py-1.5">
            <Sparkles
              aria-hidden="true"
              className="h-3.5 w-3.5 text-svc-green-healthcare"
            />
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#14313B]">
              Our Reels
            </p>
          </div>

          <h2
            id="reels-heading"
            className="text-[clamp(2.1rem,4.4vw,3.3rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-svc-navy"
          >
            Reels that build trust & {" "}
            <span className="text-svc-green-healthcare">Attracts Patients.</span>
          </h2>
          <p className="mx-auto mt-3.5 max-w-[820px] text-[15.5px] leading-[1.68] text-svc-navy/70 sm:text-[17px]">
            A showcase of thoughtfully developed medical education,
            specialty-focused content and professional communication created for
            healthcare audiences.
          </p>
        </div>

        {/* Filter Buttons */}
        <div
          aria-label="Filter doctor reels"
          className="mx-auto mt-8 flex max-w-[1220px] flex-wrap items-center justify-center gap-2.5 sm:mt-10 sm:gap-3.5"
        >
          {FILTERS.map(({ id, label, Icon }) => {
            const active = filter === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => chooseFilter(id)}
                className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-[13px] font-bold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare focus-visible:ring-offset-2 sm:min-h-[48px] sm:gap-2.5 sm:px-6 sm:text-[14.5px] ${
                  active
                    ? "border-svc-green-healthcare bg-svc-green-healthcare text-white shadow-[0_8px_20px_rgba(8,106,34,0.35)]"
                    : "border-[#DFEAE6] bg-white text-svc-navy hover:border-svc-green-healthcare/40 hover:bg-[#EAF7EF]/70 hover:text-svc-green-healthcare"
                }`}
              >
                <Icon
                  aria-hidden="true"
                  className={`h-4 w-4 sm:h-4.5 sm:w-4.5 ${
                    active ? "text-white" : "text-svc-teal-blue"
                  }`}
                  strokeWidth={2.1}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Reels Grid */}
        <div aria-live="polite" className="mt-10 sm:mt-12">
          {matchingReels.length ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
              {visibleReels.map((reel) => (
                <ReelTile
                  key={reel.id}
                  reel={reel}
                  onOpen={() => setSelectedReel(reel)}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-[#DFEAE6] bg-[#F7FBF9] p-10 text-center text-svc-navy/70">
              No reels are available in this category yet.
            </p>
          )}
        </div>

        {/* Pagination Dots */}
        {!showAll && totalPages > 1 && (
          <nav
            aria-label="Reel gallery pages"
            className="mt-8 flex items-center justify-center gap-2.5 sm:mt-10"
          >
            {Array.from({ length: totalPages }, (_, index) => (
              <button
                key={index}
                type="button"
                onClick={() => setPage(index)}
                aria-label={`Show reels page ${index + 1} of ${totalPages}`}
                aria-current={currentPage === index ? "page" : undefined}
                className={`h-3 rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-svc-green-healthcare ${
                  currentPage === index
                    ? "w-8 bg-svc-green-healthcare"
                    : "w-3 bg-slate-200 hover:bg-slate-300"
                }`}
              />
            ))}
          </nav>
        )}

        {/* Explore All / Show Featured Button */}
        <div className="mt-9 flex justify-center sm:mt-11">
          <button
            type="button"
            onClick={() => {
              setShowAll((current) => !current);
              setPage(0);
            }}
            className="group inline-flex min-h-[50px] cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#086A22] px-7 py-3 text-[14.5px] font-bold text-white shadow-[0_10px_22px_-6px_rgba(8,106,34,0.4)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#06531A] hover:shadow-[0_14px_26px_-6px_rgba(8,106,34,0.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2 sm:min-h-[54px] sm:px-8 sm:text-[15.5px]"
          >
            <span>{showAll ? "Show Featured Reels" : "Explore All Reels"}</span>
            <ArrowRight
              aria-hidden="true"
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
            />
          </button>
        </div>
      </div>

      <ReelGalleryModal
        reel={selectedReel}
        onClose={() => setSelectedReel(null)}
      />
    </section>
  );
}
