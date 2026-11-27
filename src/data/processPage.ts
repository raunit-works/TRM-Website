import type { ProcessItem } from "@/types";

export const processHeroContent = {
  eyebrow: 'OUR PROCESS',
  heading: 'A Clear, Collaborative Process Built for Doctors.',
  highlighted: 'Built for Doctors.',
  description:
    'From understanding your goals to creating a consistent, professional digital presence, every step is designed around your practice and your patients.',
  trustIndicators: [
    { label: 'Professional & Systematic' },
    { label: 'Collaborative & Transparent' },
  ],
};

export const processSteps: ProcessItem[] = [
  {
    id: 'discover',
    step: '01',
    title: 'Discovery & Profile Audit',
    description:
      'A focused discussion to understand your specialty, practice and current digital presence.',
    icon: 'discover',
  },
  {
    id: 'plan',
    step: '02',
    title: 'Strategy & Positioning',
    description:
      'Review your current presence and create a clear, tailored plan for messaging and content.',
    icon: 'plan',
  },
  {
    id: 'create',
    step: '03',
    title: 'Content & Production',
    description:
      'Plan, script and produce platform-ready content, including reels, posts and videos.',
    icon: 'create',
  },
  {
    id: 'publish',
    step: '04',
    title: 'Clinical Review & Publishing',
    description:
      'Share drafts for doctor approval, then coordinate publishing and profile improvements.',
    icon: 'publish',
  },
  {
    id: 'measure',
    step: '05',
    title: 'Performance & Improvement',
    description:
      'Track relevant performance signals, share insights and refine the approach over time.',
    icon: 'measure',
  },
];

export const consultationOverviewContent = {
  heading: 'What to Expect in the Initial Consultation',
  description:
    'A focused conversation about your practice, your goals and your digital priorities.',
  expectations: [
    'Understand your practice and specialty',
    'Review your current digital presence',
    'Discuss goals and content priorities',
    'Identify practical next steps',
  ],
  deliverables: {
    heading: 'Key Deliverables',
    items: [
      'Optimised professional profile recommendations',
      'Doctor-approved reels and video content (where included in scope)',
      'Structured content strategy and calendar',
      'Platform management and performance reporting (where included in scope)',
    ],
    scopeNote:
      'Not every client receives every service. Deliverables depend on the agreed service package.',
  },
};

export const timelineContent = {
  heading: 'Typical Timeline',
  description:
    'An illustrative project timeline. Actual scheduling depends on scope, approvals and production requirements.',
  milestones: [
    { week: 'Week 1', label: 'Consultation & Audit' },
    { week: 'Week 2', label: 'Strategy & Planning' },
    { week: 'Weeks 3–4', label: 'Content Creation & Production' },
    { week: 'Weeks 5–6', label: 'Review, Publishing & Improvement' },
  ],
  disclaimer:
    'These are example planning intervals, not a promised delivery deadline.',
};

export const differenceContent = {
  eyebrow: 'THE TALKREACH MEDIA DIFFERENCE',
  heading: 'A Process Designed Around Your Practice.',
  highlighted: 'Your Practice.',
  benefits: [
    {
      id: 'doctor-centric',
      label: 'Doctor-Centric',
      description:
        'Respectful of your time, workflow and professional priorities.',
    },
    {
      id: 'quality-review',
      label: 'Careful Review',
      description:
        'Professional, responsible and platform-appropriate healthcare communication.',
    },
    {
      id: 'long-term',
      label: 'Long-Term Development',
      description:
        'A consistent strategy informed by performance review and continuous improvement.',
    },
  ],
};

export const ctaContent = {
  heading: "Let's Build Your Digital Presence, The Right Way.",
  description:
    'Start with a conversation about your practice, goals and priorities.',
  buttonText: 'Request a Free Profile Review',
  buttonHref: '/contact#enquiry',
}
