export type ServiceTabId = "profile" | "reels" | "strategy" | "consultation";

export type ServiceTab = {
  id: ServiceTabId;
  title: string;
  summary: string;
  highlights: readonly string[];
  ctaLabel: string;
  ctaHref: string;
};

export const serviceTabs: readonly ServiceTab[] = [
  {
    id: "strategy",
    title: "Personal Branding & Strategy",
    summary:
      "Define how your expertise is presented online through clear positioning, messaging and practical content themes.",
    highlights: [
      "Review your specialty, audience and current digital presence.",
      "Create a positioning statement and messaging framework.",
      "Develop three to five content pillars for your practice.",
      "Recommend platforms based on your goals and available time.",
    ],
    ctaLabel: "Discuss Positioning",
    ctaHref: "/contact?service=personal-branding-strategy&source=services_page#enquiry",
  },
  {
    id: "profile",
    title: "Profile Management",
    summary:
      "Keep your professional profiles accurate, consistent and easy for patients and peers to understand, with social channels managed alongside them.",
    highlights: [
      "Organise profile bios, highlights and contact information.",
      "Keep specialty, services and practice details up to date.",
      "Coordinate approved posts and profile updates.",
      "Cover Social Media Management & Analytics with scheduling, engagement checks and basic reporting.",
    ],
    ctaLabel: "Discuss Profile Management",
    ctaHref: "/contact?service=profile-management&source=services_page#enquiry",
  },
  {
    id: "consultation",
    title: "Medical Content & Scripting",
    summary:
      "Prepare specialty-aware topics, scripts and captions for your clinical review before production or publication.",
    highlights: [
      "Develop topics from patient FAQs and specialty priorities.",
      "Draft clear scripts with careful, non-promissory language.",
      "Prepare captions and on-screen text for review.",
      "Highlight claims that need your confirmation.",
    ],
    ctaLabel: "Discuss Content Support",
    ctaHref: "/contact?service=medical-content-scripting&source=services_page#enquiry",
  },
  {
    id: "reels",
    title: "Video Production & Design",
    summary:
      "Turn approved expertise into platform-ready reels, videos and supporting visuals with a clear production workflow.",
    highlights: [
      "Plan shoots and coordinate recording around available time.",
      "Edit reels with readable captions, covers and branding.",
      "Design carousels and statics for educational content.",
      "Share drafts for clinical review and approval before publishing.",
    ],
    ctaLabel: "Discuss Video Production",
    ctaHref: "/contact?service=video-production-design&source=services_page#enquiry",
  },
] as const;
