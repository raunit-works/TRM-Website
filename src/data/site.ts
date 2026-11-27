import type { NavItem } from '@/types';

export const siteConfig = {
  brand: {
    name: 'Talkreach Media',
    legalName: 'TALK REACH MEDIA',
    tagline: 'Digital Growth. Built on Trust.',
    description:
      'Talkreach Media helps doctors build a credible, consistent digital presence through profile management, content strategy and professional video production.',
  },
  navigation: [
    { label: 'Home', href: '#top' },
    { label: 'Services', href: '/services' },
    { label: 'Our Process', href: '/process' },
    { label: 'About', href: '/about' },
    { label: 'Contact', href: '/contact' },
  ] satisfies NavItem[],
  contact: {
    phone: '+91 79858 20335',
    phoneDigits: '917985820335',
    phoneHref: 'tel:+917985820335',
    email: 'talkreachmedia@gmail.com',
    emailHref: 'mailto:talkreachmedia@gmail.com',
    whatsappNumber: '+91 79858 20335',
    whatsappDigits: '917985820335',
    whatsappHref: 'https://wa.me/917985820335',
    instagram: 'https://www.instagram.com/talkreachmedia/',
    facebook: '',
    youtube: '',
    linkedin: '',
    address: 'Rakabganj, Lucknow, Uttar Pradesh, India',
    serviceArea: 'Rakabganj, Lucknow',
    hours: 'Open 24 Hours',
  },
  legalPages: {
    privacy: '/privacy',
    terms: '/terms',
  },
  cta: {
    label: 'Request a Free Profile Review',
    reviewHref: '/contact?source=homepage#enquiry',
    whatsappHref: 'https://wa.me/917985820335',
  },
};
