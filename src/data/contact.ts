import type { ServiceItem } from '@/types';

export const contactHeroContent = {
  eyebrow: 'CONTACT US',
  heading: "Let's Build Your Digital Presence.",
  highlighted: 'Digital Presence',
  description:
    'From profile audits to content strategy and production, we help doctors build a credible, professional and consistent online presence.',
  benefits: [
    { label: 'Doctor-Focused Approach' },
    { label: 'Strategy-Led Execution' },
    { label: 'Clear Next Steps' },
  ],
};

export const consultationContent = {
  heading: 'Book Your Consultation',
  description:
    'Choose a preferred date and time for a consultation with our team.',
  dateLabel: 'Preferred Date',
  timeLabel: 'Preferred Time',
  buttonText: 'Request Consultation',
  note:
    'This is a consultation request. Our team will confirm availability and follow up with you.',
};

import type { ContactField } from "@/types/contact";

export const formContent = {
  heading: 'Send Us a Message',
  description:
    'Share a few details about your practice and we will get in touch to discuss the next steps.',
  fields: [
    { id: 'fullName', label: 'Full Name', type: 'text', required: true, placeholder: 'Dr. Sarah Patel' },
    { id: 'specialty', label: 'Medical Specialty', type: 'select', required: true, placeholder: 'Select your specialty' },
    { id: 'email', label: 'Email Address', type: 'email', required: true, placeholder: 'sarah@clinic.com' },
    { id: 'phone', label: 'Phone Number', type: 'tel', required: true, placeholder: '+91 98765 43210' },
    { id: 'service', label: 'Service Required', type: 'select', required: true, placeholder: 'Select a service' },
    { id: 'message', label: 'Your Requirement', type: 'textarea', required: true, placeholder: 'Tell us about your practice and goals...', maxLength: 1000 },
  ] as ContactField[],
  buttonText: 'Send Enquiry',
  privacyNote:
    'Please do not submit patient-identifiable or confidential medical information.',
};

export const contactMethodsContent = {
  heading: 'Contact Us',
  methods: [
    {
      id: 'call',
      label: 'Call Us',
      icon: 'phone',
      value: 'Phone number not configured',
      href: undefined,
      configured: false,
    },
    {
      id: 'email',
      label: 'Email Us',
      icon: 'mail',
      value: 'Email not configured',
      href: undefined,
      configured: false,
    },
    {
      id: 'whatsapp',
      label: 'Chat on WhatsApp',
      icon: 'message-circle',
      value: 'WhatsApp not configured',
      href: undefined,
      configured: false,
    },
  ],
};

export const locationContent = {
  heading: 'Our Location',
  description:
    'Talkreach Media serves doctors and clinic owners across India through virtual consultations and remote digital support.',
  address: 'Office address available on request',
  hasPhysicalOffice: false,
  getDirectionsHref: undefined,
};

export const trustIndicatorsContent = {
  heading: 'Why doctors trust Talkreach Media',
  items: [
    {
      id: 'confidential',
      label: 'Confidential & Professional',
      description:
        'Your practice information is handled with discretion and professional care.',
    },
    {
      id: 'flexible',
      label: 'Flexible Scheduling',
      description:
        'Consultation requests are reviewed and confirmed at a time that works for you.',
    },
    {
      id: 'doctor-focused',
      label: 'Doctor-Focused Team',
      description:
        'Founders Raunit Verma and Astik Dwivedi remain directly involved in every engagement.',
    },
    {
      id: 'strategy-first',
      label: 'Strategy-First Approach',
      description:
        'Every recommendation starts with your practice goals, not a generic template.',
    },
  ],
};

export const ctaContent = {
  heading: 'Ready to Build Your Digital Presence?',
  description:
    "Let's discuss your goals and create a practical plan together.",
  buttonText: 'Book a Consultation',
  buttonHref: '/contact#consultation',
};

export const serviceOptions: { label: string; value: string }[] = [
  { label: 'Profile Management', value: 'profile-management' },
  { label: 'Reels & Content Creation', value: 'reels-content' },
  { label: 'Content Strategy', value: 'content-strategy' },
  { label: 'Consultation & Training', value: 'consultation-training' },
  { label: 'Other', value: 'other' },
];

export const specialtyOptions: { label: string; value: string }[] = [
  { label: 'General Medicine', value: 'general-medicine' },
  { label: 'Cardiology', value: 'cardiology' },
  { label: 'Dermatology', value: 'dermatology' },
  { label: 'Orthopaedics', value: 'orthopaedics' },
  { label: 'Paediatrics', value: 'paediatrics' },
  { label: 'Gynaecology', value: 'gynaecology' },
  { label: 'Neurology', value: 'neurology' },
  { label: 'Ophthalmology', value: 'ophthalmology' },
  { label: 'Other', value: 'other' },
];