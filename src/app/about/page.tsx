import type { Metadata } from 'next';
import { createPageMetadata } from '@/lib/page-metadata';
import { FoundersSection } from "@/components/about/FoundersSection";
import { OurStorySection } from "@/components/about/OurStorySection";
import { PrinciplesSection } from "@/components/about/PrinciplesSection";
import { CapabilitiesSection } from "@/components/about/CapabilitiesSection";
import { AboutProcessSection } from "@/components/about/AboutProcessSection";
import { DifferentiatorsSection } from "@/components/about/DifferentiatorsSection";
import { AboutCTA } from "@/components/about/AboutCTA";

export const metadata: Metadata = createPageMetadata({
  title: 'About Talkreach Media ',
  description:
    'Learn about Talkreach Media, a Lucknow-based digital marketing partner for doctors, with founders Raunit Verma and Astik Dwivedi leading strategy and production.',
  path: '/about',
});

export default function AboutPage() {
  return (
    <>
      

      <FoundersSection />

      <OurStorySection />

      <PrinciplesSection />

      <CapabilitiesSection />

      <AboutProcessSection />

      <DifferentiatorsSection />

      <AboutCTA />
    </>
  );
}