import { ProcessHero } from "@/components/process/ProcessHero";
import { ProcessSteps } from "@/components/process/ProcessSteps";
import { ConsultationOverview } from "@/components/process/ConsultationOverview";
import { ProcessTimeline } from "@/components/process/ProcessTimeline";
import { ProcessDifference } from "@/components/process/ProcessDifference";
import { ProcessCTA } from "@/components/process/ProcessCTA";

export const metadata = {
  title: "Our Process | Talkreach Media",
  description:
    "Learn about Talkreach Media's clear, collaborative 5-step process for building a professional digital presence for doctors and clinic owners.",
};

export default function ProcessPage() {
  return (
    <>
      <ProcessHero />

      <ProcessSteps />

      <ConsultationOverview />

      <ProcessTimeline />

      <ProcessDifference />

      <ProcessCTA />
    </>
  );
}