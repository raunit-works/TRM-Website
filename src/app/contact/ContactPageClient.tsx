"use client";

import React from "react";
import { ContactCTA } from "@/components/contact/ContactCTA";
import { ContactForm } from "@/components/contact/ContactForm";
import { ContactHero } from "@/components/contact/ContactHero";
import { ContactLocation } from "@/components/contact/ContactLocation";
import { ContactMethods } from "@/components/contact/ContactMethods";
import { ContactTrustStrip } from "@/components/contact/ContactTrustStrip";
import type { EnquirySource } from "@/types/consultation.ts";
import type { ServiceId } from "@/data/serviceCatalogue.ts";
import type { ContactAvailabilityView, PublicContactService } from "@/types/contact.ts";

export function ContactPageClient({
  services,
  catalogueStatus,
  availability,
  initialServiceId,
  initialRequestType,
  source,
  submissionEnabled,
}: {
  services: readonly PublicContactService[];
  catalogueStatus: "live" | "unavailable";
  availability: ContactAvailabilityView;
  initialServiceId?: ServiceId;
  initialRequestType: "general" | "consultation";
  source: EnquirySource;
  submissionEnabled: boolean;
}) {
  return (
    <>
      <ContactHero />
      <ContactForm
        services={services}
        catalogueStatus={catalogueStatus}
        availability={availability}
        initialServiceId={initialServiceId}
        initialRequestType={initialRequestType}
        source={source}
        submissionEnabled={submissionEnabled}
      />
      <ContactMethods />
      <ContactLocation />
      <ContactTrustStrip />
      <ContactCTA />
    </>
  );
}
