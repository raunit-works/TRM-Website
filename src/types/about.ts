import type { FounderItem } from '@/types';

export type TrustPoint = {
  label: string;
  checked?: boolean;
};

export type AboutHeroContent = {
  eyebrow: string;
  heading: string;
  description: string;
  trustPoints: TrustPoint[];
};

export type AboutFounder = FounderItem;

export type StorySection = {
  title: string;
  text: string;
};

export type MissionSection = {
  title: string;
  text: string;
};

export type WhyWeExistSection = {
  title: string;
  text: string;
};

export type CorePrinciple = {
  id: string;
  title: string;
  description: string;
};

export type Capability = {
  title: string;
  description: string;
};

export type Differentiator = {
  title: string;
  text: string;
};

export type CTAContent = {
  background: string;
  heading: string;
  description: string;
  buttonText: string;
  buttonHref: string;
}