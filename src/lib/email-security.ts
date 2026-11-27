import { Buffer } from 'node:buffer';

export class EmailSecurityError extends Error {
  constructor(code: string) {
    super(`email_validation_failed:${code}`);
    this.name = 'EmailSecurityError';
  }
}

const SAFE_EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const SAFE_BOUNDARY_PATTERN = /^[A-Za-z0-9._-]{16,80}$/;

export function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  return `${value.slice(0, Math.max(0, maxLength - 1))}…`;
}

export function escapeHtml(value: string | null | undefined): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function assertSafeEmail(value: string, label: string): string {
  const email = value.trim();

  if (
    email.length === 0 ||
    email.length > 254 ||
    email !== value.trim() ||
    /[\r\n\u0000-\u001f\u007f]/.test(email) ||
    !SAFE_EMAIL_PATTERN.test(email)
  ) {
    throw new EmailSecurityError(`invalid_${label}`);
  }

  return email;
}

export function isSafeEmail(value: string): boolean {
  try {
    assertSafeEmail(value, 'email');
    return true;
  } catch {
    return false;
  }
}

export function assertSafeHeaderValue(
  value: string,
  label: string,
  maxLength = 200,
): string {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.length > maxLength ||
    /[\r\n\u0000-\u001f\u007f]/.test(value)
  ) {
    throw new EmailSecurityError(`invalid_${label}`);
  }

  return value.replace(/\s+/g, ' ').trim();
}

function encodeHeaderValue(value: string): string {
  return `=?UTF-8?B?${Buffer.from(value, 'utf8').toString('base64')}?=`;
}

export type MimeMessageInput = {
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  boundary?: string;
};

export type MimeMessage = {
  raw: string;
  boundary: string;
  byteLength: number;
};

export function buildMimeMessage(input: MimeMessageInput): MimeMessage {
  const from = assertSafeEmail(input.from, 'from');
  const to = assertSafeEmail(input.to, 'to');
  const subject = assertSafeHeaderValue(input.subject, 'subject');
  const boundary = input.boundary ?? `trm_${Buffer.from(`${Date.now()}_${Math.random()}`).toString('hex').slice(0, 40)}`;

  if (!SAFE_BOUNDARY_PATTERN.test(boundary)) {
    throw new EmailSecurityError('invalid_boundary');
  }

  if (!input.text.trim() || !input.html.trim()) {
    throw new EmailSecurityError('missing_body_alternative');
  }

  const lines = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${encodeHeaderValue(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    input.text.replace(/\r?\n/g, '\r\n'),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    '',
    input.html.replace(/\r?\n/g, '\r\n'),
    '',
    `--${boundary}--`,
    '',
  ];

  const message = lines.join('\r\n');
  const bytes = Buffer.from(message, 'utf8');

  return {
    raw: bytes.toString('base64url'),
    boundary,
    byteLength: bytes.length,
  };
}
