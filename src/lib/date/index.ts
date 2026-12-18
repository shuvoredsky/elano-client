import { formatDistanceStrict, isValid, parseISO } from 'date-fns';
import { formatInTimeZone } from 'date-fns-tz';

export const DHAKA_TIMEZONE = 'Asia/Dhaka';

export type DateInput = Date | string | number | null | undefined;

function toValidDate(input: DateInput): Date | null {
  if (input === null || input === undefined) return null;
  const date =
    input instanceof Date
      ? input
      : typeof input === 'string'
        ? parseISO(input)
        : new Date(input);
  return isValid(date) ? date : null;
}

/**
 * Formats a date in Asia/Dhaka timezone (e.g. "18 Dec 2026").
 */
export function formatDate(input: DateInput, pattern = 'dd MMM yyyy'): string {
  const date = toValidDate(input);
  if (!date) return '';
  return formatInTimeZone(date, DHAKA_TIMEZONE, pattern);
}

/**
 * Formats a date and time in Asia/Dhaka timezone (e.g. "18 Dec 2026, 09:30 PM").
 */
export function formatDateTime(input: DateInput, pattern = 'dd MMM yyyy, hh:mm a'): string {
  const date = toValidDate(input);
  if (!date) return '';
  return formatInTimeZone(date, DHAKA_TIMEZONE, pattern);
}

/**
 * Formats a human-readable relative distance (e.g. "2 hours ago", "in 3 days").
 */
export function formatRelative(input: DateInput, baseDate: Date = new Date()): string {
  const date = toValidDate(input);
  if (!date || !isValid(baseDate)) return '';
  return formatDistanceStrict(date, baseDate, { addSuffix: true });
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
  if (!end || !isValid(now)) {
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
