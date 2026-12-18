import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatRelative, getCountdown } from './index';

describe('src/lib/date (Asia/Dhaka date utilities)', () => {
  it('converts UTC timestamps accurately into Asia/Dhaka (+06:00) date & time', () => {
    // 2026-12-18T19:30:00Z is 2026-12-19 01:30 AM in Asia/Dhaka
    expect(formatDate('2026-12-18T19:30:00.000Z')).toBe('19 Dec 2026');
    expect(formatDateTime('2026-12-18T19:30:00.000Z')).toBe('19 Dec 2026, 01:30 AM');
    expect(formatDate('invalid-date')).toBe('');
    expect(formatDate(null)).toBe('');
  });

  it('formats relative time cleanly', () => {
    const base = new Date('2026-12-18T12:00:00.000Z');
    expect(formatRelative('2026-12-18T10:00:00.000Z', base)).toBe('2 hours ago');
    expect(formatRelative('2026-12-20T12:00:00.000Z', base)).toBe('in 2 days');
    expect(formatRelative('bad', base)).toBe('');
  });

  it('computes countdown parts and handles expired/invalid dates safely', () => {
    const now = new Date('2026-12-18T10:00:00.000Z');
    // +1 day, 2 hours, 3 minutes, 4 seconds
    const future = new Date(now.getTime() + (86400 + 7200 + 180 + 4) * 1000);
    expect(getCountdown(future, now)).toEqual({
      days: 1,
      hours: 2,
      minutes: 3,
      seconds: 4,
      isExpired: false,
      totalMs: (86400 + 7200 + 180 + 4) * 1000,
    });

    // Expired & invalid
    expect(getCountdown(new Date(now.getTime() - 1000), now)).toEqual({
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isExpired: true,
      totalMs: 0,
    });
    expect(getCountdown('not-a-date', now).isExpired).toBe(true);
  });
});
