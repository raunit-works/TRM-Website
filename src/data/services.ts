import type { ServiceItem } from '@/types';

export const services: ServiceItem[] = [
  {
    id: 'personal-branding-strategy',
    title: 'Personal Branding & Strategy',
    description:
      'Positioning and messaging that clarify your expertise, audience and professional focus across key channels.',
    icon: 'profile',
    href: '/services',
  },
  {
    id: 'profile-management',
    title: 'Profile Management',
    description:
      'Structured support for doctor profiles, presentation, Social Media Management & Analytics, and consistent digital positioning across key channels.',
    icon: 'profile',
    href: '/services',
  },
  {
    id: 'medical-content-scripting',
    title: 'Medical Content & Scripting',
    description:
      'Specialty-aware topics, scripts and captions written for doctor review before production and publication.',
    icon: 'strategy',
    href: '/services',
  },
  {
    id: 'video-production-design',
    title: 'Video Production & Design',
    description:
      'Short-form video, reels and visual design that make medical expertise clearer and easier to follow.',
    icon: 'reels',
    href: '#reels',
  },
];
