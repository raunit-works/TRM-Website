import type { ProcessItem } from '@/types';

export const processSteps: ProcessItem[] = [
  {
    id: 'discover',
    step: '01',
    title: 'Discovery & Profile Audit',
    description: 'Review the current profile, specialty and communication gaps to identify the clearest next steps.',
    icon: 'discover',
  },
  {
    id: 'plan',
    step: '02',
    title: 'Strategy & Positioning',
    description: 'Build a clear content and brand structure aligned to the doctor’s goals and audience needs.',
    icon: 'plan',
  },
  {
    id: 'create',
    step: '03',
    title: 'Content & Production',
    description: 'Shape scripts, visuals and reels with practical doctor-review checkpoints built in.',
    icon: 'create',
  },
  {
    id: 'publish',
    step: '04',
    title: 'Review & Publishing',
    description: 'Share drafts for clinical approval, then publish agreed content with a consistent rhythm.',
    icon: 'publish',
  },
  {
    id: 'measure',
    step: '05',
    title: 'Performance & Improvement',
    description: 'Use available performance signals to refine the approach and strengthen the digital presence over time.',
    icon: 'measure',
  },
];
