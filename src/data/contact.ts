import { siteConfig } from '@/data/site';

export const contactHeroContent = {
  eyebrow: 'CONTACT US',
  heading: "Let's Build Your Digital Presence.",
  highlighted: 'Digital Presence',
  description:
    'Choose the support you need, share a short brief and optionally request a free consultation in your own timezone. One clear form, no scattered messages.',
  benefits: [
    { label: 'Doctor-Focused Approach' },
    { label: 'Strategy-Led Execution' },
    { label: 'Clear Next Steps' },
  ],
};

export const consultationContent = {
  heading: 'Free 30-minute consultation',
  description:
    'If scheduling is open, choose a real available slot. Times are shown in your timezone and stored in UTC.',
  dateLabel: 'Available date',
  timeLabel: 'Available time',
  buttonText: 'Request Consultation',
  disabledNote:
    'Consultation scheduling is not open yet. You can still send a general enquiry; the owner will confirm next steps manually. No slot is requested or confirmed here.',
  note:
    'This is a consultation request, not a confirmed meeting. No email, calendar event or Google Meet link is generated automatically.',
};

export const formContent = {
  heading: 'Send one clear enquiry',
  description:
    'A short four-step form for services, optional consultation, your details and a final review.',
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
      value: siteConfig.contact.phone,
      href: siteConfig.contact.phoneHref,
      configured: true,
    },
    {
      id: 'email',
      label: 'Email Us',
      icon: 'mail',
      value: siteConfig.contact.email,
      href: siteConfig.contact.emailHref,
      configured: true,
    },
    {
      id: 'whatsapp',
      label: 'Chat on WhatsApp',
      icon: 'message-circle',
      value: siteConfig.contact.whatsappNumber,
      href: siteConfig.contact.whatsappHref,
      configured: true,
    },
  ],
};

export const locationContent = {
  heading: 'Our Location',
  description:
    `Talkreach Media is based in ${siteConfig.contact.address}. Consultations are conducted online, and local support is available in ${siteConfig.contact.serviceArea}.`,
  address: siteConfig.contact.address,
  serviceArea: siteConfig.contact.serviceArea,
  hours: siteConfig.contact.hours,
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
        'Founders Raunit Verma and Astik Dwivedi lead strategy and production.',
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
  buttonHref: '/contact?requestType=consultation&source=contact_page#enquiry',
};
