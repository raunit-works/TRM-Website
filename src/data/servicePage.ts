import type { FaqItem } from '@/types';

export type ServiceDetail = {
  summary: string;
  includes: string[];
  whyItMatters: string;
  talkreachHandles: string[];
  deliverables: string[];
  systemFit: string;
  doctorInvolvement: string;
  clinicalReview: string;
};

export type ServicePillar = {
  id: string;
  number: string;
  title: string;
  description: string;
  icon: string;
  iconColor: 'green' | 'teal';
  scope: string[];
  detail: ServiceDetail;
};

export type ProcessStep = {
  id: string;
  step: string;
  title: string;
  description: string;
  icon: string;
  gate?: boolean;
};

export type TrustPrinciple = {
  id: string;
  title: string;
  description: string;
  icon: string;
};

export type PlatformItem = {
  id: string;
  name: string;
  icon: string;
  role: string;
  formats: string[];
  strategy: string;
};

export type ResponsibilityNote = {
  id: string;
  title: string;
  description: string;
};

export const servicePillars: readonly ServicePillar[] = [
  {
    id: 'personal-brand-positioning',
    number: '01',
    title: 'Personal Brand Positioning & Strategy',
    description:
      'A positioning-first foundation that defines how your expertise is understood, remembered and trusted online.',
    icon: 'Compass',
    iconColor: 'green',
    scope: [
      'Specialty & audience research',
      'Positioning statement',
      'Messaging framework',
      'Content pillars',
    ],
    detail: {
      summary:
        'Before a single post is designed, we define the professional idea your audience should remember. This pillar establishes how your specialty, experience and approach are framed across every channel.',
      includes: [
        'Specialty and audience research, including the questions patients and peers actually ask.',
        'A written positioning statement that clarifies your focus and differentiators.',
        'A messaging framework covering tone, recurring themes and credible proof points.',
        'Three to five content pillars mapped to your clinical strengths and service priorities.',
        'A platform recommendation based on where your audience is most likely to engage.',
      ],
      whyItMatters:
        'Doctors are often described online in generic terms. A clear position helps the right patients recognise your expertise quickly and prevents the drift that comes from posting without a plan.',
      talkreachHandles: [
        'Research and competitor review',
        'Positioning and messaging drafts',
        'Content pillar planning',
        'Strategy presentation and revision',
      ],
      deliverables: [
        'Positioning document',
        'Messaging and tone guide',
        'Content pillar map',
        'Platform recommendation',
      ],
      systemFit:
        'Every later decision — scripts, profile copy and campaign themes — references this positioning, so the whole system stays coherent.',
      doctorInvolvement:
        'A 45–60 minute discovery conversation and a review of the draft positioning before it is adopted.',
      clinicalReview:
        'You confirm that stated specialties, credentials and clinical claims are accurate before we proceed.',
    },
  },
  {
    id: 'profile-enquiry-path',
    number: '02',
    title: 'Profile & Enquiry-Path Architecture',
    description:
      'A structured profile and enquiry journey that turns professional attention into a clear, appropriate next step.',
    icon: 'LayoutTemplate',
    iconColor: 'teal',
    scope: [
      'Profile audit & optimisation',
      'Bio, headline & highlights',
      'Contact pathway setup',
      'Enquiry routing',
    ],
    detail: {
      summary:
        'A strong profile is more than a biography. We structure the information a prospective patient needs and make the path from discovery to enquiry simple, consistent and professional.',
      includes: [
        'A profile audit across the platforms we agree to manage.',
        'Bio, headline and highlight copy that reflect your positioning.',
        'Organised highlights and pinned content for first-time visitors.',
        'A clear enquiry pathway using the contact channels you already use.',
        'Consistency checks for location, hours, services and registration details.',
      ],
      whyItMatters:
        'Patients decide quickly whether to keep looking. A clear profile and an obvious next step reduce drop-off and help serious enquiries reach the right channel.',
      talkreachHandles: [
        'Profile copy and visual organisation',
        'Highlight and pinned-content planning',
        'Enquiry-path setup and checks',
        'Ongoing profile consistency reviews',
      ],
      deliverables: [
        'Optimised profile copy',
        'Highlight and pinned-content plan',
        'Enquiry-path map',
        'Profile setup checklist',
      ],
      systemFit:
        'Content earns attention; the profile and enquiry path convert that attention into a clear next action.',
      doctorInvolvement:
        'Confirm practice details, clinic hours, contact preferences and approve all public-facing copy.',
      clinicalReview:
        'Verify service descriptions, qualifications, locations and registration information before publication.',
    },
  },
  {
    id: 'content-research-scripting',
    number: '03',
    title: 'Specialty Content Research & Medical Scripting',
    description:
      'Responsible, specialty-aware scripting that translates complex medicine into clear patient education.',
    icon: 'BookOpenText',
    iconColor: 'green',
    scope: [
      'Topic research',
      'Evidence-aware scripting',
      'Patient FAQ mapping',
      'Clinical review notes',
    ],
    detail: {
      summary:
        'We translate complex medical topics into clear, responsible scripts. Research is specialty-aware and every script is written to be reviewed and approved by you before production.',
      includes: [
        'Topic research drawn from patient FAQs, specialty priorities and seasonal concerns.',
        'Evidence-aware script outlines with careful, non-promissory language.',
        'Plain-language explanations that keep the clinical meaning intact.',
        'On-screen text, caption and call-to-action drafting.',
        'A short clinical review note highlighting claims that need your confirmation.',
      ],
      whyItMatters:
        'Good scripting protects accuracy while making your expertise understandable. It also reduces the time you spend correcting drafts and re-recording content.',
      talkreachHandles: [
        'Research and topic selection',
        'Script drafting and structuring',
        'Caption and on-screen text writing',
        'Revision coordination',
      ],
      deliverables: [
        'Monthly script set',
        'Storyboard and shot notes',
        'Captions and on-screen text',
        'Clinical review checklist',
      ],
      systemFit:
        'Approved scripts feed directly into production and publishing, keeping the content calendar on schedule.',
      doctorInvolvement:
        'Review scripts, flag anything that needs clinical correction and provide specialty input where required.',
      clinicalReview:
        'Mandatory. No clinical script moves to production without the responsible doctor’s approval.',
    },
  },
  {
    id: 'video-production-design',
    number: '04',
    title: 'Video Production, Editing & Clinical Design',
    description:
      'Polished, platform-ready video and design that respects clinical accuracy and brand consistency.',
    icon: 'Clapperboard',
    iconColor: 'teal',
    scope: [
      'Shoot coordination',
      'Reel & short-form editing',
      'Captions & covers',
      'Carousel & static design',
    ],
    detail: {
      summary:
        'Production turns approved scripts into polished, platform-ready assets. We coordinate recording, edit for clarity and design visuals that respect clinical accuracy and brand consistency.',
      includes: [
        'Shoot planning and recording coordination around your clinic schedule.',
        'Reel and short-form editing with clean pacing and readable captions.',
        'Cover images, on-screen text and consistent brand templates.',
        'Carousel and static design for educational and announcement content.',
        'Accessibility considerations such as contrast, type size and caption clarity.',
      ],
      whyItMatters:
        'Production quality signals credibility. Clear editing and considered design help viewers stay with the content and understand the message without distraction.',
      talkreachHandles: [
        'Production coordination',
        'Editing and post-production',
        'Visual and template design',
        'Caption and cover creation',
      ],
      deliverables: [
        'Edited reels and short-form video',
        'Designed carousels and statics',
        'Captions and cover images',
        'Platform-ready export files',
      ],
      systemFit:
        'Approved scripts become a consistent stream of assets that are ready for scheduling and publishing.',
      doctorInvolvement:
        'Attend agreed recording sessions or supply footage, and review final cuts for clinical accuracy.',
      clinicalReview:
        'Final visual and verbal content is checked against the approved script before publication.',
    },
  },
  {
    id: 'social-management-analytics',
    number: '05',
    title: 'Social Media Management, Campaigns & Analytics',
    description:
      'Consistent publishing, coordinated campaigns and honest reporting that keeps your presence active and informed.',
    icon: 'BarChart3',
    iconColor: 'green',
    scope: [
      'Scheduling & publishing',
      'Campaign planning',
      'Community management',
      'Monthly analytics',
    ],
    detail: {
      summary:
        'Consistent publishing and thoughtful campaigns keep your presence active. We manage the schedule, coordinate approved campaigns and report on the metrics that are actually available.',
      includes: [
        'A monthly content calendar covering topics, formats and publication dates.',
        'Scheduling and publishing of approved content across agreed platforms.',
        'Basic community management within clear, professional boundaries.',
        'Campaign planning for practice priorities and educational series.',
        'Ongoing profile upkeep and a monthly analytics summary.',
      ],
      whyItMatters:
        'Consistency builds recognition. Structured reporting shows what is working and where to adjust, without overstating outcomes or promising patient growth.',
      talkreachHandles: [
        'Calendar management and scheduling',
        'Publishing and profile upkeep',
        'Community responses within agreed boundaries',
        'Monthly performance reporting',
      ],
      deliverables: [
        'Monthly content calendar',
        'Publishing log',
        'Campaign plan',
        'Monthly insights report',
      ],
      systemFit:
        'This pillar closes the loop: it distributes approved work and feeds learning back into strategy and scripting.',
      doctorInvolvement:
        'Approve the calendar and campaign messaging, and respond to clinical questions escalated by the team.',
      clinicalReview:
        'Campaign content follows the same approval gate; no clinical claims are published without sign-off.',
    },
  },
];

export const processSteps: readonly ProcessStep[] = [
  {
    id: 'research-understanding',
    step: '01',
    title: 'Research & Understanding',
    description:
      'We study your specialty, audience and current digital footprint before proposing any direction.',
    icon: 'Search',
  },
  {
    id: 'strategy-development',
    step: '02',
    title: 'Strategy Development',
    description:
      'A positioning-first plan aligns messaging, platforms and posting cadence with your professional goals.',
    icon: 'Layers',
  },
  {
    id: 'monthly-planning',
    step: '03',
    title: 'Monthly Planning',
    description:
      'A shared content calendar outlines topics, formats and publication dates for the month ahead.',
    icon: 'Calendar',
  },
  {
    id: 'content-creation',
    step: '04',
    title: 'Content Creation',
    description:
      'Scripts, designs, captions and assets are produced in-house by the Talkreach creative team.',
    icon: 'Film',
  },
  {
    id: 'review-approval',
    step: '05',
    title: 'Review & Approval',
    description:
      'The responsible doctor reviews and approves all clinical content before anything is published.',
    icon: 'ShieldCheck',
    gate: true,
  },
  {
    id: 'publishing-management',
    step: '06',
    title: 'Publishing & Management',
    description:
      'Approved content is scheduled and published, with ongoing profile maintenance and community support.',
    icon: 'Send',
  },
  {
    id: 'performance-review',
    step: '07',
    title: 'Performance Review',
    description:
      'Monthly insights are shared based on actual available metrics; no guaranteed outcomes are promised.',
    icon: 'BarChart3',
  },
];

export const trustPrinciples: readonly TrustPrinciple[] = [
  {
    id: 'strategy-first',
    title: 'Strategy Before Content',
    description:
      'Positioning and messaging are defined first, so every post serves your professional brand.',
    icon: 'Target',
  },
  {
    id: 'doctor-clinical-review',
    title: 'Mandatory Doctor Clinical Review',
    description:
      'We script and design; you verify. Clinical content is published only with the responsible doctor’s approval.',
    icon: 'ShieldCheck',
  },
  {
    id: 'clear-approval-workflows',
    title: 'Clear Approval Workflows',
    description:
      'An organised, repeatable process keeps you in control without adding to your clinical workload.',
    icon: 'FileCheck',
  },
  {
    id: 'consistent-brand-communication',
    title: 'Consistent Brand Communication',
    description:
      'Voice, tone and visuals stay aligned with your practice across every channel we manage.',
    icon: 'MessageCircle',
  },
  {
    id: 'responsible-information-handling',
    title: 'Responsible Handling of Information',
    description:
      'We are mindful of HIPAA / NMC awareness and professional boundaries in all content and data handling.',
    icon: 'Lock',
  },
  {
    id: 'data-driven-reporting',
    title: 'Data-Driven Reporting',
    description:
      'Insights are based on actual available metrics. We do not guarantee patient growth, appointments or revenue.',
    icon: 'BarChart3',
  },
];

export const platforms: readonly PlatformItem[] = [
  {
    id: 'instagram',
    name: 'Instagram',
    icon: 'Camera',
    role:
      'Your primary discovery and trust-building channel, where short educational content helps patients understand your approach before they enquire.',
    formats: ['Educational Reels', 'Carousels', 'Stories', 'Profile highlights'],
    strategy:
      'Lead with clear, patient-friendly education, keep a recognisable visual system and guide interested viewers toward your profile enquiry path.',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    icon: 'Briefcase',
    role:
      'A professional channel for peers, referring doctors and career-defining work, presented with a more formal tone than consumer platforms.',
    formats: ['Professional posts', 'Specialty insights', 'Career updates', 'Article summaries'],
    strategy:
      'Focus on professional credibility, thoughtful commentary and clear specialty positioning rather than consumer-style promotion.',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    icon: 'PlayCircle',
    role:
      'A long-form home for structured patient education, where depth and search visibility matter more than quick trends.',
    formats: ['Long-form videos', 'Playlists', 'Shorts', 'Structured topic series'],
    strategy:
      'Organise content into clear series, write search-aware titles and descriptions, and keep every video clinically reviewed.',
  },
  {
    id: 'facebook-enquiry',
    name: 'Facebook & Enquiry Channels',
    icon: 'MessagesSquare',
    role:
      'A local and community-facing presence, plus the enquiry pathways that connect interested patients to your clinic team.',
    formats: ['Page posts', 'Local updates', 'Event notices', 'WhatsApp / contact links'],
    strategy:
      'Keep page information accurate, route enquiries to the agreed channel and respond within clear professional boundaries.',
  },
];

export const talkreachResponsibilities: readonly string[] = [
  'Research and audience understanding',
  'Strategy and positioning development',
  'Content planning and calendars',
  'Scriptwriting and caption drafting',
  'Design and visual production',
  'Video editing and post-production',
  'Production coordination',
  'Publishing and scheduling',
  'Agreed profile management',
  'Performance reporting',
];

export const doctorResponsibilities: readonly string[] = [
  'Clinical accuracy verification',
  'Final clinical content approval',
  'Professional and clinical judgement',
  'Medical and specialty-related input',
  'Clinical decisions and guidance',
  'Patient care responsibilities',
];

export const responsibilityNotes: readonly ResponsibilityNote[] = [
  {
    id: 'approval-workflow',
    title: 'Approval workflow',
    description:
      'Drafts move through a shared review step before scheduling. The responsible doctor signs off on clinical content; the Talkreach team handles production and publishing logistics.',
  },
  {
    id: 'revisions',
    title: 'Revision arrangements',
    description:
      'Reasonable revisions are included within each agreed content cycle. Clinical corrections are prioritised, and larger scope changes are discussed before additional work begins.',
  },
  {
    id: 'data-paid-media',
    title: 'Data handling & paid media',
    description:
      'We handle agreed account information responsibly and avoid unnecessary clinical detail in content. Any paid advertising spend is agreed in advance and billed separately from management fees.',
  },
];

export const serviceFaqs: readonly FaqItem[] = [
  {
    id: 'services-offered',
    question: 'What services does Talkreach Media provide?',
    answer:
      'Talkreach Media supports doctors across five connected areas: personal brand positioning and strategy, profile and enquiry-path architecture, specialty content research and medical scripting, video production and clinical design, and social media management, campaigns and analytics.',
  },
  {
    id: 'only-instagram',
    question: 'Is Talkreach’s service only for Instagram?',
    answer:
      'No. Instagram is often a strong discovery channel, but we adapt the platform mix to your specialty, audience and goals. We also support LinkedIn, YouTube, Facebook and agreed enquiry channels.',
  },
  {
    id: 'doctor-video-footage',
    question: 'Does the doctor need to provide video footage?',
    answer:
      'Not necessarily. We can work with existing footage or help plan and script content. Where video of the doctor is needed, we coordinate recording around your schedule and always seek your approval before publishing.',
  },
  {
    id: 'approval-process',
    question: 'How does the content approval process work?',
    answer:
      'Every clinical script and asset passes through a Review & Approval gate. The Talkreach team researches, scripts and designs, and the responsible doctor reviews and approves before anything is published. You retain final oversight of your clinical messaging.',
  },
  {
    id: 'digital-presence-management-included',
    question: 'What is included in social media management?',
    answer:
      'Scheduling and publishing of approved content, basic community management, profile maintenance, campaign coordination for agreed priorities, and a monthly insights summary based on available metrics.',
  },
  {
    id: 'monthly-reports',
    question: 'Does Talkreach provide monthly performance reports?',
    answer:
      'Yes. Monthly insights are shared based on actual available metrics. These reports inform ongoing strategy; they do not guarantee patient growth, appointments, followers, ranking or revenue.',
  },
  {
    id: 'monthly-content-planning',
    question: 'How does the monthly content planning process work?',
    answer:
      'Talkreach prepares a monthly content calendar outlining topics, formats and publication dates. Planning meetings and an approval workflow keep you aligned before anything goes live.',
  },
  {
    id: 'paid-advertising',
    question: 'Is paid advertising included?',
    answer:
      'Organic content and management are the core of our work. Paid campaigns can be planned where they make sense, but advertising spend is agreed in advance and billed separately from management fees.',
  },
];
