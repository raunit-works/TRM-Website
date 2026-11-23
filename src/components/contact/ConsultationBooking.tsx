"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  Clock,
  Mail,
  CheckCircle2,
  Globe,
  RotateCcw,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { consultationContent } from "@/data/contact";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
];

function getDaysInMonth(year: number, month: number): Date[] {
  const date = new Date(year, month, 1);
  const days: Date[] = [];
  while (date.getMonth() === month) {
    days.push(new Date(date));
    date.setDate(date.getDate() + 1);
  }
  return days;
}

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

interface ConsultationBookingProps {
  selectedDate: Date | null;
  setSelectedDate: (date: Date | null) => void;
  selectedTime: string | null;
  setSelectedTime: (time: string | null) => void;
}

export function ConsultationBooking({
  selectedDate,
  setSelectedDate,
  selectedTime,
  setSelectedTime,
}: ConsultationBookingProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [timezone, setTimezone] = useState("Asia/Calcutta");
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const { ref, isVisible } = useInView(0.1);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (tz) setTimezone(tz);
      } catch {
        setTimezone("IST");
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDayOfMonth = daysInMonth[0].getDay();

  // Prevent navigating into months strictly before the current month
  const isAtCurrentMonth =
    year === today.getFullYear() && month === today.getMonth();

  const handlePrevMonth = () => {
    if (isAtCurrentMonth) return;
    setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1));
  };

  const handleDateClick = (date: Date) => {
    setSelectedDate(date);
    setValidationMsg(null);
  };

  const handleTimeSelect = (time: string) => {
    setSelectedTime(time);
    setValidationMsg(null);
  };

  const handleClearSelection = () => {
    setSelectedDate(null);
    setSelectedTime(null);
    setValidationMsg(null);
  };

  const handleProceedToEnquiry = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!selectedDate || !selectedTime) {
      e.preventDefault();
      if (!selectedDate && !selectedTime) {
        setValidationMsg("Please choose a preferred date and time slot first.");
      } else if (!selectedDate) {
        setValidationMsg("Please select a preferred date on the calendar.");
      } else {
        setValidationMsg("Please select a preferred time slot.");
      }
      return;
    }

    setValidationMsg(null);
    const enquiryEl = document.getElementById("enquiry");
    if (enquiryEl) {
      e.preventDefault();
      enquiryEl.scrollIntoView({ behavior: "smooth", block: "start" });
      const firstInput = enquiryEl.querySelector<HTMLInputElement>(
        "input, textarea, select"
      );
      if (firstInput) {
        setTimeout(() => firstInput.focus(), 400);
      }
    }
  };

  const isPastDate = (date: Date) => {
    const normalized = new Date(date);
    normalized.setHours(0, 0, 0, 0);
    return normalized < today;
  };

  const isTodayDate = (date: Date) => {
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const isSelectedDate = (date: Date) => {
    if (!selectedDate) return false;
    return (
      date.getDate() === selectedDate.getDate() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getFullYear() === selectedDate.getFullYear()
    );
  };

  const monthYear = `${MONTHS[month]} ${year}`;

  const selectedDateLabel =
    selectedDate &&
    selectedDate.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  return (
    <section
      id="consultation"
      ref={ref}
      className="relative isolate overflow-hidden border-t border-slate-100 bg-white py-10 sm:py-14 lg:py-16"
    >
      <Container>
        {/* Centered Header */}
        <div
          className={`mx-auto mb-8 max-w-[640px] text-center transition-all duration-700 ease-out sm:mb-10 ${
            isVisible ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0"
          }`}
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#DFEAE6] bg-[#EAF7EF] px-3.5 py-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#087B24]" />
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#14313B]">
              Book Your Consultation
            </span>
          </div>

          <h2 className="text-[clamp(1.7rem,3.4vw,2.35rem)] font-extrabold leading-[1.15] tracking-[-0.03em] text-[#0B2239]">
            {consultationContent.heading}
          </h2>

          <p className="mx-auto mt-3 max-w-[520px] text-[15px] leading-[1.58] text-[#526173]">
            {consultationContent.description}
          </p>
        </div>

        {/* Main 2-Column Booking Grid */}
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 lg:grid-cols-[1fr_1.05fr] lg:gap-8">
          {/* LEFT CARD: INTERACTIVE CALENDAR */}
          <div
            className={`group relative overflow-hidden rounded-[24px] border border-[#DFEAE6] bg-white p-6 shadow-[0_12px_36px_rgba(11,49,66,0.05)] transition-all duration-700 delay-100 ease-out hover:border-[#087B24]/30 sm:p-8 ${
              isVisible
                ? "translate-y-0 opacity-100"
                : "translate-y-6 opacity-0"
            }`}
          >
            {/* Top Emerald Accent Strip */}
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B2239] via-[#005C5B] to-[#087B24]" />

            {/* Month Navigation Header */}
            <div className="mb-6 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handlePrevMonth}
                disabled={isAtCurrentMonth}
                aria-label="Previous month"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DFEAE6] bg-[#F7FBF9] text-[#172C34] transition-all duration-200 hover:border-[#087B24]/40 hover:bg-[#EAF7EF] hover:text-[#087B24] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C5B] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-[#F7FBF9]"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <h3 className="whitespace-nowrap text-[17px] font-extrabold tracking-[-0.01em] text-[#0B2239] sm:text-[18px]">
                {monthYear}
              </h3>

              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DFEAE6] bg-[#F7FBF9] text-[#172C34] transition-all duration-200 hover:border-[#087B24]/40 hover:bg-[#EAF7EF] hover:text-[#087B24] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C5B]"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            {/* Weekday Column Headers */}
            <div className="mb-2.5 grid grid-cols-7 gap-1 text-center">
              {DAYS.map((day) => (
                <div
                  key={day}
                  className="py-1 text-[11.5px] font-semibold uppercase tracking-wider text-[#61717C]"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 place-items-center gap-1 sm:gap-1.5">
              {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                <div key={`empty-${i}`} className="h-10 w-10 sm:h-11 sm:w-11" />
              ))}

              {daysInMonth.map((date) => {
                const past = isPastDate(date);
                const selected = isSelectedDate(date);
                const isToday = isTodayDate(date);

                return (
                  <button
                    key={date.getDate()}
                    type="button"
                    disabled={past}
                    onClick={() => handleDateClick(date)}
                    aria-pressed={selected}
                    aria-label={date.toDateString()}
                    className={`relative flex h-10 w-10 items-center justify-center rounded-full text-[13.5px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C5B] sm:h-11 sm:w-11 sm:text-[14px] ${
                      past
                        ? "cursor-not-allowed text-[#B9C4CC]"
                        : selected
                        ? "scale-105 cursor-pointer bg-[#0B2239] text-white shadow-[0_6px_16px_rgba(11,34,57,0.28)] ring-2 ring-[#087B24]/40"
                        : isToday
                        ? "cursor-pointer border border-[#087B24]/40 bg-[#EAF7EF]/70 text-[#087B24] hover:bg-[#EAF7EF]"
                        : "cursor-pointer text-[#172C34] hover:scale-105 hover:bg-[#EAF7EF] hover:text-[#087B24] active:scale-95"
                    }`}
                  >
                    {date.getDate()}
                    {isToday && !selected && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1.5 h-1 w-1 rounded-full bg-[#087B24]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Selected Date Footer Status */}
            <div className="mt-6 flex min-h-[38px] items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[12.5px]">
              {selectedDate ? (
                <>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#087B24]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Selected: {selectedDateLabel}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#526173] transition-colors hover:text-[#0B2239]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                </>
              ) : (
                <span className="text-[#61717C]">
                  Tap an available date to begin scheduling.
                </span>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: TIME SLOTS + SUBMIT CARD */}
          <div
            className={`flex flex-col justify-between gap-6 transition-all duration-700 delay-200 ease-out ${
              isVisible
                ? "translate-y-0 opacity-100"
                : "translate-y-6 opacity-0"
            }`}
          >
            {/* Preferred Time Card */}
            <div className="rounded-[24px] border border-[#DFEAE6] bg-white p-6 shadow-[0_12px_36px_rgba(11,49,66,0.05)] transition-colors duration-300 hover:border-[#087B24]/30 sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#087B24]" />
                  <p className="text-[11px] font-bold uppercase tracking-[0.07em] text-[#14313B]">
                    {consultationContent.timeLabel}
                  </p>
                </div>

                {selectedTime && (
                  <span className="rounded-full bg-[#EAF7EF] px-2.5 py-0.5 text-[11px] font-bold text-[#087B24]">
                    {selectedTime} {timezone.split("/").pop()}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                {TIME_SLOTS.map((time) => {
                  const active = selectedTime === time;
                  return (
                    <button
                      key={time}
                      type="button"
                      onClick={() => handleTimeSelect(time)}
                      aria-pressed={active}
                      className={`h-10 cursor-pointer rounded-xl text-[13px] font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#005C5B] active:scale-95 sm:h-11 sm:text-[13.5px] ${
                        active
                          ? "border border-[#086A22] bg-[#086A22] text-white shadow-[0_6px_14px_rgba(8,106,34,0.28)]"
                          : "border border-[#DFEAE6] bg-white text-[#172C34] hover:-translate-y-0.5 hover:border-[#087B24]/40 hover:bg-[#EAF7EF] hover:text-[#087B24]"
                      }`}
                    >
                      {time}
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 flex items-center gap-1.5 text-[12px] leading-[1.45] text-[#526173]">
                <Globe className="h-3.5 w-3.5 shrink-0 text-[#005C5B]" />
                <span>
                  Times shown in{" "}
                  <strong className="font-semibold text-[#172C34]">
                    {timezone}
                  </strong>
                  . These are your preferences — we will confirm availability.
                </span>
              </p>
            </div>

            {/* Submit Consultation Request Card */}
            <div className="rounded-[24px] border border-[#DFEAE6] bg-gradient-to-br from-[#F7FBF9] via-white to-[#EAF7EF]/40 p-6 shadow-[0_12px_36px_rgba(11,49,66,0.05)] transition-colors duration-300 hover:border-[#087B24]/30 sm:p-7">
              <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.07em] text-[#14313B]">
                Submit your consultation request
              </p>

              {/* Dynamic Selection Summary Pill */}
              {(selectedDate || selectedTime) && (
                <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#DFEAE6] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0B2239]">
                  <span className="text-[#526173]">Preferred Slot:</span>
                  <span className="rounded-md bg-[#EAF7EF] px-2 py-0.5 text-[#087B24]">
                    {selectedDateLabel || "Choose date"}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="rounded-md bg-[#0B2239] px-2 py-0.5 text-white">
                    {selectedTime || "Choose time"}
                  </span>
                </div>
              )}

              <p className="mb-5 text-[14px] leading-[1.55] text-[#526173]">
                Select your preferred date and time above, then complete the
                enquiry form below. We will confirm availability and follow up
                with you.
              </p>

              {validationMsg && (
                <p
                  role="alert"
                  className="mb-3.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800"
                >
                  {validationMsg}
                </p>
              )}

              <a
                href="#enquiry"
                onClick={handleProceedToEnquiry}
                className="group inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#086A22] px-6 py-3 text-[14px] font-bold text-white shadow-[0_10px_22px_-6px_rgba(8,106,34,0.42)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#06531A] hover:shadow-[0_14px_26px_-6px_rgba(8,106,34,0.52)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#086A22] focus-visible:ring-offset-2 sm:w-auto"
              >
                <span>{consultationContent.buttonText}</span>
                <Mail
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={2}
                />
              </a>

              <p className="mt-4 max-w-[380px] text-[12px] leading-[1.45] text-[#526173]">
                {consultationContent.note}
              </p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}