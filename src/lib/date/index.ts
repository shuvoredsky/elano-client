export const DHAKA_TIMEZONE = 'Asia/Dhaka';

export type DateInput = Date | string | number | null | undefined;

const DATE_FMT = new Intl.DateTimeFormat('en-GB', {
  timeZone: DHAKA_TIMEZONE,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const TIME_FMT = new Intl.DateTimeFormat('en-US', {
  timeZone: DHAKA_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
});

const RTF = new Intl.RelativeTimeFormat('en', { numeric: 'always' });

function toValidDate(input: DateInput): Date | null {
  if (input === null || input === undefined) return null;
  const date = input instanceof Date ? input : new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Formats a date in Asia/Dhaka timezone (e.g. "19 Dec 2026").
 * Uses native Intl.DateTimeFormat (zero date-fns bundle overhead).
 */
export function formatDate(input: DateInput): string {
  const date = toValidDate(input);
  if (!date) return '';
  return DATE_FMT.format(date);
}

/**
 * Formats a date and time in Asia/Dhaka timezone (e.g. "19 Dec 2026, 01:30 AM").
 */
export function formatDateTime(input: DateInput): string {
  const date = toValidDate(input);
  if (!date) return '';
  return `${DATE_FMT.format(date)}, ${TIME_FMT.format(date)}`;
}

/**
 * Formats a human-readable relative distance (e.g. "2 hours ago", "in 2 days").
 */
export function formatRelative(input: DateInput, baseDate: Date = new Date()): string {
  const date = toValidDate(input);
  if (!date || Number.isNaN(baseDate.getTime())) return '';

  const diffSec = Math.round((date.getTime() - baseDate.getTime()) / 1000);
  const abs = Math.abs(diffSec);

  if (abs < 60) return RTF.format(diffSec, 'second');
  if (abs < 3600) return RTF.format(Math.round(diffSec / 60), 'minute');
  if (abs < 86400) return RTF.format(Math.round(diffSec / 3600), 'hour');
  if (abs < 2592000) return RTF.format(Math.round(diffSec / 86400), 'day');
  if (abs < 31536000) return RTF.format(Math.round(diffSec / 2592000), 'month');
  return RTF.format(Math.round(diffSec / 31536000), 'year');
}

export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
  totalMs: number;
}

/**
 * Computes remaining days/hours/minutes/seconds until `endsAt` for flash sale timers.
 * Always returns non-negative integers and `isExpired: true` once expired or invalid.
 */
export function getCountdown(endsAt: DateInput, now: Date = new Date()): CountdownParts {
  const end = toValidDate(endsAt);
  if (!end || Number.isNaN(now.getTime())) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true, totalMs: 0 };
  }

  const diffMs = end.getTime() - now.getTime();
  if (diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true, totalMs: 0 };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isExpired: false, totalMs: diffMs };
}
