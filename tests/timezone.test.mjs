import test from 'node:test';
import assert from 'node:assert/strict';
import {
  zonedIstToUtc,
  formatUtcInIst,
  formatUtcInTimeZone,
  isValidIstDateString,
  isValidTimeString,
  isValidIanaTimeZone,
  canonicalizeIanaTimeZone,
  detectClientTimeZone,
  resolveZonedLocalTime,
  validateSchedulingWindow,
  validateUtcSchedulingWindow,
  addDaysToZonedDate,
} from '../src/lib/timezone.ts';

test('IST local time converts to the correct UTC instant', () => {
  assert.equal(
    zonedIstToUtc('2026-11-25', '10:00')?.toISOString(),
    '2026-11-25T04:30:00.000Z',
  );
});

test('midnight IST converts to the previous UTC day', () => {
  assert.equal(
    zonedIstToUtc('2026-11-25', '00:30')?.toISOString(),
    '2026-11-24T19:00:00.000Z',
  );
});

test('month and year boundaries convert correctly', () => {
  assert.equal(
    zonedIstToUtc('2026-12-01', '00:30')?.toISOString(),
    '2026-11-30T19:00:00.000Z',
  );
  assert.equal(
    zonedIstToUtc('2027-01-01', '00:30')?.toISOString(),
    '2026-12-31T19:00:00.000Z',
  );
});

test('UTC to IST display round-trips correctly', () => {
  const utc = zonedIstToUtc('2026-11-25', '23:45');
  assert.deepEqual(formatUtcInIst(utc), {
    date: '2026-11-25',
    time: '23:45',
  });
});

test('invalid dates and times are rejected', () => {
  assert.equal(isValidIstDateString('2026-02-30'), false);
  assert.equal(isValidTimeString('24:00'), false);
  assert.equal(zonedIstToUtc('2026-02-30', '10:00'), null);
  assert.equal(zonedIstToUtc('2026-11-25', '24:00'), null);
});

test('IANA timezone identifiers are validated and canonicalised', () => {
  assert.equal(isValidIanaTimeZone('Asia/Kolkata'), true);
  assert.equal(isValidIanaTimeZone('Indian/Maldives'), true);
  assert.equal(isValidIanaTimeZone('Europe/Berlin'), true);
  assert.equal(isValidIanaTimeZone('Mars/Phobos'), false);
  assert.equal(canonicalizeIanaTimeZone('Asia/Kolkata'), 'Asia/Kolkata');
  assert.equal(canonicalizeIanaTimeZone('Asia/Calcutta'), 'Asia/Kolkata');
  assert.equal(canonicalizeIanaTimeZone('US/Eastern'), 'America/New_York');
  assert.equal(detectClientTimeZone('Not/AZone'), 'Asia/Kolkata');
  assert.equal(detectClientTimeZone('Europe/Berlin'), 'Europe/Berlin');
});

test('civil date arithmetic is stable in extreme positive UTC offsets', () => {
  assert.equal(
    addDaysToZonedDate('2026-12-31', 1, 'Pacific/Kiritimati'),
    '2027-01-01',
  );
  assert.equal(
    addDaysToZonedDate('2026-11-25', 2, 'Pacific/Auckland'),
    '2026-11-27',
  );
  assert.equal(addDaysToZonedDate('2026-02-28', 1, 'Asia/Kolkata'), '2026-03-01');
});

test('IST converts to Maldives local time', () => {
  const utc = zonedIstToUtc('2026-11-25', '10:00');
  assert.deepEqual(formatUtcInTimeZone(utc, 'Indian/Maldives'), {
    date: '2026-11-25',
    time: '09:30',
    timeZone: 'Indian/Maldives',
    offsetMinutes: 300,
  });
});

test('IST converts to Berlin summer and winter local times', () => {
  const summerUtc = zonedIstToUtc('2026-07-15', '10:00');
  const winterUtc = zonedIstToUtc('2026-01-15', '10:00');

  assert.equal(formatUtcInTimeZone(summerUtc, 'Europe/Berlin').time, '06:30');
  assert.equal(formatUtcInTimeZone(summerUtc, 'Europe/Berlin').offsetMinutes, 120);
  assert.equal(formatUtcInTimeZone(winterUtc, 'Europe/Berlin').time, '05:30');
  assert.equal(formatUtcInTimeZone(winterUtc, 'Europe/Berlin').offsetMinutes, 60);
});

test('IST converts to New York summer and winter local times', () => {
  const summerUtc = zonedIstToUtc('2026-07-15', '10:00');
  const winterUtc = zonedIstToUtc('2026-01-15', '10:00');
  const summer = formatUtcInTimeZone(summerUtc, 'America/New_York');
  const winter = formatUtcInTimeZone(winterUtc, 'America/New_York');

  assert.equal(summer.date, '2026-07-15');
  assert.equal(summer.time, '00:30');
  assert.equal(summer.offsetMinutes, -240);
  assert.equal(winter.date, '2026-01-14');
  assert.equal(winter.time, '23:30');
  assert.equal(winter.offsetMinutes, -300);
});

test('IST converts to Los Angeles with previous-day handling', () => {
  const summer = formatUtcInTimeZone(
    zonedIstToUtc('2026-07-15', '10:00'),
    'America/Los_Angeles',
  );
  const winter = formatUtcInTimeZone(
    zonedIstToUtc('2026-01-15', '10:00'),
    'America/Los_Angeles',
  );

  assert.deepEqual(
    { date: summer.date, time: summer.time, offset: summer.offsetMinutes },
    { date: '2026-07-14', time: '21:30', offset: -420 },
  );
  assert.deepEqual(
    { date: winter.date, time: winter.time, offset: winter.offsetMinutes },
    { date: '2026-01-14', time: '20:30', offset: -480 },
  );
});

test('conversions handle previous-day and next-day client calendars', () => {
  const previousDay = formatUtcInTimeZone(
    zonedIstToUtc('2026-11-25', '01:00'),
    'Europe/Berlin',
  );
  assert.equal(previousDay.date, '2026-11-24');
  assert.equal(previousDay.time, '20:30');

  const nextDay = formatUtcInTimeZone(
    zonedIstToUtc('2026-11-25', '23:30'),
    'Pacific/Auckland',
  );
  assert.equal(nextDay.date, '2026-11-26');
  assert.equal(nextDay.time, '07:00');
});

test('Berlin spring-forward gap is nonexistent and fall-back hour is ambiguous', () => {
  const spring = resolveZonedLocalTime('2026-03-29', '02:30', 'Europe/Berlin');
  assert.equal(spring.status, 'nonexistent');

  const autumn = resolveZonedLocalTime('2026-10-25', '02:30', 'Europe/Berlin');
  assert.equal(autumn.status, 'ambiguous');
  if (autumn.status === 'ambiguous') {
    assert.deepEqual(
      autumn.utcs.map((value) => value.toISOString()),
      ['2026-10-25T00:30:00.000Z', '2026-10-25T01:30:00.000Z'],
    );
  }
});

test('New York daylight-saving gaps and ambiguities are detected', () => {
  assert.equal(
    resolveZonedLocalTime('2026-03-08', '02:30', 'America/New_York').status,
    'nonexistent',
  );

  const ambiguous = resolveZonedLocalTime(
    '2026-11-01',
    '01:30',
    'America/New_York',
  );
  assert.equal(ambiguous.status, 'ambiguous');
  if (ambiguous.status === 'ambiguous') {
    assert.deepEqual(
      ambiguous.utcs.map((value) => value.toISOString()),
      ['2026-11-01T05:30:00.000Z', '2026-11-01T06:30:00.000Z'],
    );
  }
});

test('local scheduling rejects nonexistent and ambiguous times', () => {
  const now = new Date('2026-03-01T00:00:00Z');

  assert.equal(
    validateSchedulingWindow({
      date: '2026-03-29',
      time: '02:30',
      timeZone: 'Europe/Berlin',
      now,
    }).error,
    'nonexistent_local_time',
  );

  assert.equal(
    validateSchedulingWindow({
      date: '2026-10-25',
      time: '02:30',
      timeZone: 'Europe/Berlin',
      now,
    }).error,
    'ambiguous_local_time',
  );
});

test('UTC scheduling window enforces lead time and horizon', () => {
  const now = new Date('2026-11-25T00:00:00Z');

  assert.equal(
    validateUtcSchedulingWindow({
      startUtc: '2026-11-27T04:30:00Z',
      now,
    }).valid,
    true,
  );

  assert.equal(
    validateUtcSchedulingWindow({
      startUtc: '2026-11-25T23:30:00Z',
      now,
    }).error,
    'lead_time',
  );

  assert.equal(
    validateUtcSchedulingWindow({
      startUtc: '2026-12-26T04:30:00Z',
      now,
    }).error,
    'outside_horizon',
  );
});
