"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, Check, Clock3, Info } from "lucide-react";
import { TimezoneSelect } from "@/components/contact/TimezoneSelect.tsx";
import { consultationContent } from "@/data/contact.ts";
import type { AvailabilitySlot } from "@/lib/availability.ts";
import type { ContactAvailabilityView } from "@/types/contact.ts";

const EMPTY_SLOTS: readonly AvailabilitySlot[] = [];

function readableDay(date: string): string {
  const parsed = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("en-US", {
    weekday: "short",
    timeZone: "UTC",
  });
}

export function ConsultationBooking({
  availability,
  selectedSlotUtcISO,
  clientTimezone,
  detectedClientTimezone,
  onTimezoneChange,
  onSelectSlot,
}: {
  availability: ContactAvailabilityView | null;
  selectedSlotUtcISO: string | null;
  clientTimezone: string;
  detectedClientTimezone: string;
  onTimezoneChange: (timezone: string) => void;
  onSelectSlot: (slot: AvailabilitySlot | null) => void;
}) {
  const [activeDate, setActiveDate] = useState<string | null>(null);
  const available = availability?.status === "available" ? availability : null;
  const slots = available?.slots ?? EMPTY_SLOTS;

  const grouped = useMemo(() => {
    const map = new Map<string, AvailabilitySlot[]>();
    for (const slot of slots) {
      const list = map.get(slot.clientDate) ?? [];
      list.push(slot);
      map.set(slot.clientDate, list);
    }
    return map;
  }, [slots]);

  const dates = useMemo(() => [...grouped.keys()].sort(), [grouped]);
  const selectedDate = activeDate && grouped.has(activeDate) ? activeDate : dates[0] ?? null;
  const visibleSlots = selectedDate ? grouped.get(selectedDate) ?? [] : [];
  const selected =
    slots.find((slot) => slot.startUtcISO === selectedSlotUtcISO) ?? null;

  return (
    <div id="consultation" className="rounded-[22px] border border-[#006D77]/15 bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#006D77]/10 text-[#006D77]">
          <CalendarClock className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-[17px] font-extrabold tracking-[-0.01em] text-[#071D30]">
            {consultationContent.heading}
          </h3>
          <p className="mt-1 text-[13px] leading-[1.6] text-[#071D30]/65">
            {consultationContent.description}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <TimezoneSelect
          value={clientTimezone}
          detectedTimezone={detectedClientTimezone}
          onChange={onTimezoneChange}
        />
      </div>

      {available && slots.length > 0 ? (
        <div className="mt-5 space-y-5">
          <fieldset>
            <legend className="mb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-[#071D30]/65">
              Select a date
            </legend>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
              {dates.map((date) => {
                const active = date === selectedDate;
                return (
                  <button
                    key={date}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveDate(date)}
                    className={`min-w-[86px] shrink-0 rounded-xl border px-3 py-2.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/30 ${
                      active
                        ? "border-[#006D77] bg-[#006D77] text-white"
                        : "border-[#071D30]/12 bg-white text-[#071D30] hover:border-[#006D77]/50"
                    }`}
                  >
                    <span className="block text-[11px] font-bold uppercase tracking-[0.08em] opacity-75">
                      {readableDay(date)}
                    </span>
                    <span className="mt-0.5 block text-[14px] font-extrabold">{date.slice(5)}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {selectedDate ? (
            <fieldset>
              <legend className="mb-2 text-[12px] font-bold uppercase tracking-[0.12em] text-[#071D30]/65">
                {consultationContent.timeLabel} · {selectedDate}
              </legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {visibleSlots.map((slot) => {
                  const active = slot.startUtcISO === selectedSlotUtcISO;
                  return (
                    <button
                      key={slot.slotId}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSelectSlot(active ? null : slot)}
                      className={`flex min-h-[54px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/30 ${
                        active
                          ? "border-brand-olive bg-brand-olive/10 text-[#071D30]"
                          : "border-[#071D30]/12 bg-white text-[#071D30] hover:border-[#006D77]/50"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <Clock3 className="h-4 w-4 text-[#006D77]" aria-hidden="true" />
                        <span className="text-[13px] font-bold">
                          {slot.clientStartTime}–{slot.clientEndTime}
                        </span>
                      </span>
                      {active ? <Check className="h-4 w-4 text-brand-olive" aria-hidden="true" /> : null}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-[12px] text-[#071D30]/55">
                Shown in {clientTimezone}. Owner time: {slots[0]?.ownerStartTime} ({available.ownerTimezone}).
              </p>
            </fieldset>
          ) : null}

          {selected ? (
            <div className="rounded-xl border border-brand-olive/30 bg-brand-olive/5 px-4 py-3" role="status">
              <p className="text-[13px] font-bold text-[#071D30]">Selected consultation</p>
              <p className="mt-1 text-[13px] leading-[1.6] text-[#071D30]/70">
                {selected.clientDate}, {selected.clientStartTime}–{selected.clientEndTime} {selected.clientTimezone}. Owner time:{" "}
                {selected.ownerDate}, {selected.ownerStartTime} {selected.ownerTimezone}.
              </p>
              <button
                type="button"
                onClick={() => onSelectSlot(null)}
                className="mt-2 text-[12px] font-bold text-[#006D77] underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006D77]/30"
              >
                Clear selection
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-[#071D30]/10 bg-[#F7F9F5] px-4 py-4" role="status">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#006D77]" aria-hidden="true" />
            <p className="text-[13px] leading-[1.65] text-[#071D30]/70">
              {availability?.status === "available"
                ? "No consultation slots are open in the current window. You can still send an enquiry."
                : consultationContent.disabledNote}
            </p>
          </div>
        </div>
      )}

      <p className="mt-4 text-[12px] leading-[1.6] text-[#071D30]/55">{consultationContent.note}</p>
    </div>
  );
}
