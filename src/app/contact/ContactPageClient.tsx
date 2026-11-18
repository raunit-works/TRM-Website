"use client";

import { useState } from "react";
import { ContactHero } from "@/components/contact/ContactHero";
import { ConsultationBooking } from "@/components/contact/ConsultationBooking";
import { ContactForm } from "@/components/contact/ContactForm";
import { ContactMethods } from "@/components/contact/ContactMethods";
import { ContactLocation } from "@/components/contact/ContactLocation";
import { ContactTrustStrip } from "@/components/contact/ContactTrustStrip";
import { ContactCTA } from "@/components/contact/ContactCTA";

export function ContactPageClient() {
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  return (
    <>
      <ContactHero />

      <ConsultationBooking
        selectedDate={selectedDate}
        setSelectedDate={setSelectedDate}
        selectedTime={selectedTime}
        setSelectedTime={setSelectedTime}
      />

      <ContactForm
        preferredDate={selectedDate}
        preferredTime={selectedTime}
      />

      <ContactMethods />

      <ContactLocation />

      <ContactTrustStrip />

      <ContactCTA />
    </>
  );
}