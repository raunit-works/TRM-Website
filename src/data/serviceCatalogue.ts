export const SERVICE_IDS = [
  'personal-branding-strategy',
  'profile-management',
  'medical-content-scripting',
  'video-production-design',
  'social-media-management-analytics',
  'complete-digital-management',
] as const;

export type ServiceId = (typeof SERVICE_IDS)[number];

export type ServiceCatalogueItem = {
  id: ServiceId;
  label: string;
  combinedPackage: boolean;
};

export const serviceCatalogue = [
  {
    id: 'personal-branding-strategy',
    label: 'Personal Branding & Strategy',
    combinedPackage: false,
  },
  {
    id: 'profile-management',
    label: 'Profile Management',
    combinedPackage: false,
  },
  {
    id: 'medical-content-scripting',
    label: 'Medical Content & Scripting',
    combinedPackage: false,
  },
  {
    id: 'video-production-design',
    label: 'Video Production & Design',
    combinedPackage: false,
  },
  {
    id: 'social-media-management-analytics',
    label: 'Social Media Management & Analytics',
    combinedPackage: false,
  },
  {
    id: 'complete-digital-management',
    label: 'Complete Digital Management',
    combinedPackage: true,
  },
] as const satisfies readonly ServiceCatalogueItem[];

const SERVICE_ID_SET = new Set<string>(SERVICE_IDS);

export function isServiceId(value: string): value is ServiceId {
  return SERVICE_ID_SET.has(value);
}

export function getServiceLabel(id: ServiceId): string {
  return serviceCatalogue.find((item) => item.id === id)?.label ?? id;
}
