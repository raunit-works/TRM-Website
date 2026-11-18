import type { ComponentType } from "react";

import { siteConfig } from "@/data/site";
import { InstagramIcon, LinkedInIcon, YouTubeIcon } from "./BrandIcons";

type BrandIcon = ComponentType<{ className?: string }>;

export type HeaderSocialLink = {
  name: string;
  href: string;
  Icon: BrandIcon;
};

export const headerPhone = siteConfig.contact.phone.trim();
export const headerEmail = siteConfig.contact.email.trim();

export const headerPhoneHref = headerPhone
  ? `tel:${headerPhone.replace(/[^\d+]/g, "")}`
  : "";
export const headerEmailHref = headerEmail ? `mailto:${headerEmail}` : "";

const socialCandidates: HeaderSocialLink[] = [
  {
    name: "Instagram",
    href: siteConfig.contact.instagram.trim(),
    Icon: InstagramIcon,
  },
  {
    name: "YouTube",
    href: siteConfig.contact.youtube.trim(),
    Icon: YouTubeIcon,
  },
  {
    name: "LinkedIn",
    href: siteConfig.contact.linkedin.trim(),
    Icon: LinkedInIcon,
  },
];

export const headerSocialLinks = socialCandidates.filter(
  (link) => link.href.length > 0,
);
