"use client";

import React, { useMemo } from "react";
import { Globe2 } from "lucide-react";
import { canonicalizeIanaTimeZone } from "@/lib/timezone.ts";

const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Melbourne",
  "Australia/Sydney",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "Pacific/Auckland",
] as const;

export function TimezoneSelect({
  value,
  detectedTimezone,
  onChange,
  disabled = false,
}: {
  value: string;
  detectedTimezone: string;
  onChange: (timezone: string) => void;
  disabled?: boolean;
}) {
  const zones = useMemo(() => {
    const supportedValuesOf = (
      Intl as unknown as { supportedValuesOf?: (key: string) => string[] }
    ).supportedValuesOf;
    const supported =
      typeof supportedValuesOf === "function" ? supportedValuesOf("timeZone") : [];
    const candidates = [...COMMON_TIMEZONES, detectedTimezone, value, ...supported];
    const seen = new Set<string>();
    const result: string[] = [];

    for (const candidate of candidates) {
      const canonical = canonicalizeIanaTimeZone(candidate);
      if (!canonical || seen.has(canonical)) continue;
      seen.add(canonical);
      result.push(canonical);
    }
    return result;
  }, [detectedTimezone, value]);

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor="client-timezone"
        className="text-[12px] font-bold uppercase tracking-[0.12em] text-[#071D30]/65"
      >
        Your timezone
      </label>
      <div className="relative">
        <Globe2
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#006D77]"
        />
        <select
          id="client-timezone"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="min-h-[46px] w-full appearance-none rounded-xl border border-[#071D30]/15 bg-white pl-9 pr-3 text-[14px] font-semibold text-[#071D30] outline-none transition-colors focus:border-[#006D77] focus:ring-2 focus:ring-[#006D77]/20 disabled:cursor-not-allowed disabled:bg-[#F3F5F1]"
        >
          {zones.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </div>
      <p className="text-[12px] leading-[1.5] text-[#071D30]/60" role="status">
        Detected: {detectedTimezone}. Times update automatically; UTC remains the source of truth.
      </p>
    </div>
  );
}
