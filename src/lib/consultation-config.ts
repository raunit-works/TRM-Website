import type { BookingConfiguration } from '../types/consultation.ts';

export const consultationConfig: BookingConfiguration = {
  businessName: 'Talkreach Media',
  ownerEmail: 'talkreachmedia@gmail.com',
  ownerTimezone: 'Asia/Kolkata',
  clientTimezoneFallback: 'Asia/Kolkata',
  durationMinutes: 30,
  bufferMinutes: 5,
  slotIntervalMinutes: 30,
  minLeadMinutes: 1440,
  bookingHorizonDays: 30,
  meetingPlatform: 'google_meet',
  calendarId: 'primary',
  bookingEnabled: false,
  enquirySubmissionEnabled: false,
  workingDays: [],
  appointmentStartLocal: null,
  appointmentEndLocal: null,
  holidays: [],
  blockedDates: [],
  dateOverrides: [],
  suggestedWindow: {
    startLocal: '09:00',
    endLocal: '22:00',
    active: false,
  },
};
