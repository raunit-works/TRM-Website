import { consultationConfig } from './consultation-config.ts';
import {
  createOwnerReviewLink,
  formatDuration,
  formatMeetingWindow,
  formatUtcInstant,
  formatZonedDateTime,
} from './email-format.ts';
import { escapeHtml, truncate } from './email-security.ts';
import type {
  PersistedConsultationNotificationFields,
  PersistedEnquiryNotificationFields,
  RenderedEmail,
} from './notification-events.ts';

export type EmailBrandConfig = {
  businessName: string;
  ownerEmail: string;
  phoneDisplay: string;
  location: string;
  navy: string;
  olive: string;
  accent: string;
};

export const defaultEmailBrandConfig: EmailBrandConfig = {
  businessName: consultationConfig.businessName,
  ownerEmail: consultationConfig.ownerEmail,
  phoneDisplay: '+91 7985820335',
  location: 'Rakabganj, Lucknow, Uttar Pradesh, India',
  navy: '#071D30',
  olive: '#4F5E1F',
  accent: '#DCE7B8',
};

export class TemplateValidationError extends Error {
  constructor(code: string) {
    super(`template_validation_failed:${code}`);
    this.name = 'TemplateValidationError';
  }
}

function shell(config: EmailBrandConfig, title: string, bodyHtml: string): string {
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)}</title>`,
    '</head>',
    '<body style="margin:0;padding:0;background:#F3F6EC;color:#071D30;font-family:Arial,Helvetica,sans-serif;">',
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#F3F6EC;padding:24px 12px;">',
    '<tr><td align="center">',
    '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:680px;background:#FFFFFF;border-radius:12px;overflow:hidden;">',
    `<tr><td style="background:${config.navy};padding:24px 28px;color:#FFFFFF;">`,
    `<div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${config.accent};font-weight:700;">${escapeHtml(config.businessName)}</div>`,
    `<div style="font-size:22px;font-weight:700;margin-top:6px;">${escapeHtml(title)}</div>`,
    '</td></tr>',
    `<tr><td style="padding:28px;">${bodyHtml}</td></tr>`,
    `<tr><td style="background:#F7F9F2;padding:20px 28px;border-top:1px solid #DDE5C8;font-size:13px;line-height:1.6;color:#263A46;">`,
    `<strong>${escapeHtml(config.businessName)}</strong><br>`,
    `Email: <a href="mailto:${escapeHtml(config.ownerEmail)}" style="color:${config.olive};">${escapeHtml(config.ownerEmail)}</a><br>`,
    `Phone / WhatsApp: <a href="tel:+917985820335" style="color:${config.olive};">${escapeHtml(config.phoneDisplay)}</a><br>`,
    `Location: ${escapeHtml(config.location)}<br>`,
    'Open 24 Hours',
    '</td></tr>',
    '</table>',
    '</td></tr>',
    '</table>',
    '</body>',
    '</html>',
  ].join('');
}

function infoRows(rows: ReadonlyArray<readonly [string, string | null | undefined]>): string {
  return rows
    .filter((row): row is readonly [string, string] => Boolean(row[1]))
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 12px;border-bottom:1px solid #E7EBDD;font-size:13px;font-weight:700;width:34%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:10px 12px;border-bottom:1px solid #E7EBDD;font-size:14px;line-height:1.5;vertical-align:top;overflow-wrap:anywhere;word-break:break-word;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join('');
}

function infoTable(rows: ReadonlyArray<readonly [string, string | null | undefined]>): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border:1px solid #E7EBDD;border-radius:8px;overflow:hidden;margin:18px 0;table-layout:fixed;">${infoRows(rows)}</table>`;
}

function statusPill(label: string, color: string): string {
  return `<div style="display:inline-block;padding:7px 12px;border-radius:999px;background:${color};font-size:12px;font-weight:700;letter-spacing:0.4px;">${escapeHtml(label)}</div>`;
}

function actionButton(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;"><tr><td style="border-radius:6px;background:#4F5E1F;"><a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 18px;color:#FFFFFF;font-size:14px;font-weight:700;text-decoration:none;">${escapeHtml(label)}</a></td></tr></table>`;
}

function textFooter(config: EmailBrandConfig): string {
  return [
    '',
    '—',
    config.businessName,
    `${config.ownerEmail} | ${config.phoneDisplay} | ${config.location} | Open 24 Hours`,
  ].join('\n');
}

function serviceSummary(fields: PersistedEnquiryNotificationFields): string {
  return fields.serviceLabels.length > 0
    ? fields.serviceLabels.join(', ')
    : 'Not specified';
}

function optionalField(value: string | null | undefined): string | null {
  return value && value.trim().length > 0 ? value : null;
}

function requireReference(fields: PersistedEnquiryNotificationFields): string {
  if (!/^ENQ-[0-9A-F]{12}$/.test(fields.publicReference)) {
    throw new TemplateValidationError('invalid_public_reference');
  }
  return fields.publicReference;
}

export function renderOwnerGeneralEnquiryEmail(
  fields: PersistedEnquiryNotificationFields,
  config: EmailBrandConfig = defaultEmailBrandConfig,
): RenderedEmail {
  const reference = requireReference(fields);
  const bodyHtml = [
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">A new general enquiry was received through the unified contact form.</p>`,
    statusPill('General enquiry — received', '#E7EFCC'),
    infoTable([
      ['Public reference', reference],
      ['Request type', 'General enquiry'],
      ['Client name', fields.fullName],
      ['Professional role / specialty', fields.professionalRole],
      ['Email', fields.email],
      ['International phone', fields.phoneE164],
      ['Clinic / hospital', optionalField(fields.clinicName)],
      ['City', optionalField(fields.city)],
      ['Social profile', optionalField(fields.socialProfileUrl)],
      ['Selected services', serviceSummary(fields)],
      ['Requirements summary', truncate(fields.requirements, 1200)],
      ['Submitted at (UTC)', formatUtcInstant(fields.createdAtIso)],
      ['Current status', fields.status],
      ['Source', fields.source],
    ]),
    `<p style="font-size:14px;line-height:1.6;color:#263A46;">Owner review is required. No appointment has been created or confirmed.</p>`,
  ].join('');

  return {
    subject: `New general enquiry ${reference}`,
    html: shell(config, 'New enquiry received', bodyHtml),
    text: [
      'A new general enquiry was received through the unified contact form.',
      `Public reference: ${reference}`,
      'Request type: General enquiry',
      `Client name: ${fields.fullName}`,
      `Professional role / specialty: ${fields.professionalRole}`,
      `Email: ${fields.email}`,
      `International phone: ${fields.phoneE164}`,
      `Clinic / hospital: ${optionalField(fields.clinicName) ?? 'Not provided'}`,
      `City: ${optionalField(fields.city) ?? 'Not provided'}`,
      `Social profile: ${optionalField(fields.socialProfileUrl) ?? 'Not provided'}`,
      `Selected services: ${serviceSummary(fields)}`,
      `Requirements summary: ${truncate(fields.requirements, 1200)}`,
      `Submitted at: ${formatUtcInstant(fields.createdAtIso)}`,
      `Current status: ${fields.status}`,
      `Source: ${fields.source}`,
      'Owner review is required. No appointment has been created or confirmed.',
      textFooter(config),
    ].join('\n'),
  };
}

export function renderOwnerConsultationRequestEmail(
  fields: PersistedEnquiryNotificationFields,
  consultation: PersistedConsultationNotificationFields,
  config: EmailBrandConfig = defaultEmailBrandConfig,
): RenderedEmail {
  const reference = requireReference(fields);
  if (fields.enquiryType !== 'consultation') {
    throw new TemplateValidationError('not_a_consultation');
  }

  const clientWindow = formatMeetingWindow(
    consultation.requestedStartUtcISO,
    consultation.requestedEndUtcISO,
    consultation.clientTimezone,
  );
  const ownerWindow = formatMeetingWindow(
    consultation.requestedStartUtcISO,
    consultation.requestedEndUtcISO,
    consultation.ownerTimezone,
  );
  const reviewLink = createOwnerReviewLink(consultation.consultationReference);
  const bodyHtml = [
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">A new consultation request is awaiting owner review.</p>`,
    statusPill('Consultation request — pending approval', '#F1E2C7'),
    infoTable([
      ['Public reference', reference],
      ['Consultation reference', consultation.consultationReference],
      ['Request type', 'Consultation request'],
      ['Client name', fields.fullName],
      ['Professional role / specialty', fields.professionalRole],
      ['Email', fields.email],
      ['International phone', fields.phoneE164],
      ['Clinic / hospital', optionalField(fields.clinicName)],
      ['City', optionalField(fields.city)],
      ['Social profile', optionalField(fields.socialProfileUrl)],
      ['Selected services', serviceSummary(fields)],
      ['Requirements summary', truncate(fields.requirements, 1200)],
      ['Preferred client-local time', clientWindow],
      ['Client timezone', consultation.clientTimezone],
      ['Exact client offset', formatZonedDateTime(consultation.requestedStartUtcISO, consultation.clientTimezone)],
      ['Equivalent IST time', ownerWindow],
      ['Meeting duration', formatDuration(consultation.durationMinutes)],
      ['Buffer', formatDuration(consultation.bufferMinutes)],
      ['Current status', consultation.businessStatus],
      ['Intended platform', 'Google Meet (link not generated)'],
      ['Submitted at (UTC)', formatUtcInstant(fields.createdAtIso)],
      ['Detected client timezone', optionalField(consultation.detectedClientTimezone)],
    ]),
    `<p style="font-size:14px;line-height:1.6;color:#263A46;">This request is not confirmed. Do not treat it as a booked appointment. No Calendar event or Meet link exists yet.</p>`,
    actionButton('Review consultation request', reviewLink),
    `<p style="font-size:12px;line-height:1.5;color:#5A6B74;">This private owner page requires verified owner authentication and multi-factor authentication. Email previews or scanners cannot change the request status.</p>`,
  ].join('');

  return {
    subject: `Consultation request ${reference} — awaiting review`,
    html: shell(config, 'Consultation request received', bodyHtml),
    text: [
      'A new consultation request is awaiting owner review.',
      `Public reference: ${reference}`,
      `Consultation reference: ${consultation.consultationReference}`,
      'Request type: Consultation request',
      `Client name: ${fields.fullName}`,
      `Professional role / specialty: ${fields.professionalRole}`,
      `Email: ${fields.email}`,
      `International phone: ${fields.phoneE164}`,
      `Clinic / hospital: ${optionalField(fields.clinicName) ?? 'Not provided'}`,
      `City: ${optionalField(fields.city) ?? 'Not provided'}`,
      `Social profile: ${optionalField(fields.socialProfileUrl) ?? 'Not provided'}`,
      `Selected services: ${serviceSummary(fields)}`,
      `Requirements summary: ${truncate(fields.requirements, 1200)}`,
      `Preferred client-local time: ${clientWindow}`,
      `Client timezone: ${consultation.clientTimezone}`,
      `Exact client offset: ${formatZonedDateTime(consultation.requestedStartUtcISO, consultation.clientTimezone)}`,
      `Equivalent IST time: ${ownerWindow}`,
      `Meeting duration: ${formatDuration(consultation.durationMinutes)}`,
      `Buffer: ${formatDuration(consultation.bufferMinutes)}`,
      `Current status: ${consultation.businessStatus}`,
      'Intended platform: Google Meet (link not generated)',
      `Submitted at: ${formatUtcInstant(fields.createdAtIso)}`,
      `Detected client timezone: ${optionalField(consultation.detectedClientTimezone) ?? 'Not available'}`,
      'This request is not confirmed. Do not treat it as a booked appointment. No Calendar event or Meet link exists yet.',
       `Private owner review: ${reviewLink}`,
       'The review page requires verified owner authentication and multi-factor authentication. Email previews or scanners cannot change the request status.',
      textFooter(config),
    ].join('\n'),
  };
}

export function renderClientGeneralAcknowledgementEmail(
  fields: PersistedEnquiryNotificationFields,
  config: EmailBrandConfig = defaultEmailBrandConfig,
): RenderedEmail {
  const reference = requireReference(fields);
  const firstName = fields.fullName.trim().split(/\s+/u)[0] || 'there';
  const bodyHtml = [
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">Hello ${escapeHtml(firstName)},</p>`,
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">We received your general enquiry. This acknowledgement confirms that your request was recorded.</p>`,
    statusPill('Received — awaiting review', '#E7EFCC'),
    infoTable([
      ['Enquiry reference', reference],
      ['Selected services', serviceSummary(fields)],
      ['Request summary', truncate(fields.requirements, 800)],
      ['Submitted at (UTC)', formatUtcInstant(fields.createdAtIso)],
    ]),
    `<p style="font-size:14px;line-height:1.6;color:#263A46;">No appointment has been booked. We will review the details and follow up through the contact information you provided.</p>`,
  ].join('');

  return {
    subject: `Enquiry received ${reference}`,
    html: shell(config, 'Enquiry received', bodyHtml),
    text: [
      `Hello ${firstName},`,
      '',
      'We received your general enquiry. This acknowledgement confirms that your request was recorded.',
      `Enquiry reference: ${reference}`,
      `Selected services: ${serviceSummary(fields)}`,
      `Request summary: ${truncate(fields.requirements, 800)}`,
      `Submitted at: ${formatUtcInstant(fields.createdAtIso)}`,
      'No appointment has been booked. We will review the details and follow up through the contact information you provided.',
      textFooter(config),
    ].join('\n'),
  };
}

export function renderClientConsultationAcknowledgementEmail(
  fields: PersistedEnquiryNotificationFields,
  consultation: PersistedConsultationNotificationFields,
  config: EmailBrandConfig = defaultEmailBrandConfig,
): RenderedEmail {
  const reference = requireReference(fields);
  const firstName = fields.fullName.trim().split(/\s+/u)[0] || 'there';
  const clientWindow = formatMeetingWindow(
    consultation.requestedStartUtcISO,
    consultation.requestedEndUtcISO,
    consultation.clientTimezone,
  );
  const bodyHtml = [
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">Hello ${escapeHtml(firstName)},</p>`,
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">We received your consultation request. It is awaiting owner confirmation.</p>`,
    statusPill('Awaiting confirmation — not booked', '#F1E2C7'),
    infoTable([
      ['Enquiry reference', reference],
      ['Selected services', serviceSummary(fields)],
      ['Preferred local time', clientWindow],
      ['Your timezone', consultation.clientTimezone],
      ['Duration', formatDuration(consultation.durationMinutes)],
      ['Request summary', truncate(fields.requirements, 800)],
      ['Submitted at (UTC)', formatUtcInstant(fields.createdAtIso)],
    ]),
    `<p style="font-size:14px;line-height:1.6;color:#263A46;">Your requested time is not confirmed. A consultation is booked only after owner approval and a separate confirmation email with a valid Google Meet link.</p>`,
  ].join('');

  return {
    subject: `Consultation request received ${reference} — awaiting confirmation`,
    html: shell(config, 'Consultation request received', bodyHtml),
    text: [
      `Hello ${firstName},`,
      '',
      'We received your consultation request. It is awaiting owner confirmation.',
      `Enquiry reference: ${reference}`,
      `Selected services: ${serviceSummary(fields)}`,
      `Preferred local time: ${clientWindow}`,
      `Your timezone: ${consultation.clientTimezone}`,
      `Duration: ${formatDuration(consultation.durationMinutes)}`,
      `Request summary: ${truncate(fields.requirements, 800)}`,
      `Submitted at: ${formatUtcInstant(fields.createdAtIso)}`,
      'Your requested time is not confirmed and not booked. A consultation is booked only after owner approval and a separate confirmation email with a valid Google Meet link.',
      textFooter(config),
    ].join('\n'),
  };
}

export type ConfirmedConsultationEmailInput = {
  enquiry: PersistedEnquiryNotificationFields;
  consultation: PersistedConsultationNotificationFields;
  confirmedStartUtcISO: string;
  confirmedEndUtcISO: string;
  approvedAt: string;
  approvedByOwnerId: string;
  googleCalendarEventId: string;
  googleMeetUrl: string;
  calendarStatus: 'synced';
  meetStatus: 'generated';
};

function isValidMeetUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'meet.google.com' &&
      url.pathname.length > 1
    );
  } catch {
    return false;
  }
}

export function assertConfirmedConsultationPrerequisites(
  input: ConfirmedConsultationEmailInput,
): void {
  const start = new Date(input.confirmedStartUtcISO);
  const end = new Date(input.confirmedEndUtcISO);
  const approved = new Date(input.approvedAt);

  if (
    !Number.isFinite(start.getTime()) ||
    !Number.isFinite(end.getTime()) ||
    !Number.isFinite(approved.getTime()) ||
    end.getTime() <= start.getTime()
  ) {
    throw new TemplateValidationError('invalid_confirmed_window');
  }

  if (
    input.consultation.businessStatus !== 'confirmed' ||
    input.calendarStatus !== 'synced' ||
    input.meetStatus !== 'generated' ||
    !input.approvedByOwnerId.trim() ||
    !input.googleCalendarEventId.trim() ||
    !isValidMeetUrl(input.googleMeetUrl)
  ) {
    throw new TemplateValidationError('confirmation_prerequisites_missing');
  }
}

export function renderFutureConfirmedConsultationEmail(
  input: ConfirmedConsultationEmailInput,
  config: EmailBrandConfig = defaultEmailBrandConfig,
): RenderedEmail {
  assertConfirmedConsultationPrerequisites(input);
  const reference = requireReference(input.enquiry);
  const firstName = input.enquiry.fullName.trim().split(/\s+/u)[0] || 'there';
  const meetingWindow = formatMeetingWindow(
    input.confirmedStartUtcISO,
    input.confirmedEndUtcISO,
    input.consultation.clientTimezone,
  );
  const bodyHtml = [
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">Hello ${escapeHtml(firstName)},</p>`,
    `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">Your free initial consultation is confirmed.</p>`,
    statusPill('Confirmed', '#DCE7B8'),
    infoTable([
      ['Enquiry reference', reference],
      ['Confirmed local time', meetingWindow],
      ['Timezone', input.consultation.clientTimezone],
      ['Duration', formatDuration(input.consultation.durationMinutes)],
      ['Agenda', 'Initial consultation'],
      ['Meeting platform', 'Google Meet'],
    ]),
    actionButton('Join Google Meet', input.googleMeetUrl),
    `<p style="font-size:14px;line-height:1.6;color:#263A46;">Please keep this email for your records. Contact us if you need to discuss the appointment.</p>`,
  ].join('');

  return {
    subject: `Consultation confirmed ${reference}`,
    html: shell(config, 'Consultation confirmed', bodyHtml),
    text: [
      `Hello ${firstName},`,
      '',
      'Your free initial consultation is confirmed.',
      `Enquiry reference: ${reference}`,
      `Confirmed local time: ${meetingWindow}`,
      `Timezone: ${input.consultation.clientTimezone}`,
      `Duration: ${formatDuration(input.consultation.durationMinutes)}`,
      'Agenda: Initial consultation',
      'Meeting platform: Google Meet',
      `Google Meet: ${input.googleMeetUrl}`,
      'Please keep this email for your records. Contact us if you need to discuss the appointment.',
      textFooter(config),
    ].join('\n'),
  };
}

export type FutureLifecycleKind =
  | 'declined'
  | 'reschedule_proposed'
  | 'cancelled';

export type FutureLifecycleEmailInput = {
  kind: FutureLifecycleKind;
  enquiry: PersistedEnquiryNotificationFields;
  consultation: PersistedConsultationNotificationFields;
  note?: string | null;
  proposedStartUtcISO?: string | null;
  proposedEndUtcISO?: string | null;
};

const LIFECYCLE_COPY: Record<
  FutureLifecycleKind,
  { title: string; status: string; intro: string; subject: string }
> = {
  declined: {
    title: 'Consultation update',
    status: 'Declined',
    intro: 'Your consultation request was not approved.',
    subject: 'Consultation update',
  },
  reschedule_proposed: {
    title: 'Reschedule proposal',
    status: 'Awaiting your response',
    intro: 'We proposed an alternative consultation time for your review.',
    subject: 'Reschedule proposal',
  },
  cancelled: {
    title: 'Consultation cancelled',
    status: 'Cancelled',
    intro: 'Your consultation has been cancelled.',
    subject: 'Consultation cancelled',
  },
};

export function renderFutureConsultationLifecycleEmail(
  input: FutureLifecycleEmailInput,
  config: EmailBrandConfig = defaultEmailBrandConfig,
): RenderedEmail {
  const reference = requireReference(input.enquiry);
  const copy = LIFECYCLE_COPY[input.kind];
  const firstName = input.enquiry.fullName.trim().split(/\s+/u)[0] || 'there';
  const proposedWindow =
    input.proposedStartUtcISO && input.proposedEndUtcISO
      ? formatMeetingWindow(
          input.proposedStartUtcISO,
          input.proposedEndUtcISO,
          input.consultation.clientTimezone,
        )
      : null;

  if (input.kind === 'reschedule_proposed' && !proposedWindow) {
    throw new TemplateValidationError('missing_proposed_window');
  }

  const rows: Array<readonly [string, string | null]> = [
    ['Enquiry reference', reference],
    ['Requested local time', formatMeetingWindow(
      input.consultation.requestedStartUtcISO,
      input.consultation.requestedEndUtcISO,
      input.consultation.clientTimezone,
    )],
    ['Proposed local time', proposedWindow],
    ['Note', optionalField(input.note ?? null)],
  ];

  return {
    subject: `${copy.subject} ${reference}`,
    html: shell(
      config,
      copy.title,
      [
        `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">Hello ${escapeHtml(firstName)},</p>`,
        `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;">${escapeHtml(copy.intro)}</p>`,
        statusPill(copy.status, '#ECE9DF'),
        infoTable(rows),
        `<p style="font-size:14px;line-height:1.6;color:#263A46;">No payment, refund or cancellation penalty is stated in this notice. Contact us through the details below if you need assistance.</p>`,
      ].join(''),
    ),
    text: [
      `Hello ${firstName},`,
      '',
      copy.intro,
      `Enquiry reference: ${reference}`,
      `Requested local time: ${formatMeetingWindow(
        input.consultation.requestedStartUtcISO,
        input.consultation.requestedEndUtcISO,
        input.consultation.clientTimezone,
      )}`,
      `Proposed local time: ${proposedWindow ?? 'Not applicable'}`,
      `Note: ${optionalField(input.note ?? null) ?? 'Not provided'}`,
      'No payment, refund or cancellation penalty is stated in this notice. Contact us through the details below if you need assistance.',
      textFooter(config),
    ].join('\n'),
  };
}
