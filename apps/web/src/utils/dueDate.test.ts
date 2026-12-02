import { afterEach, describe, expect, it, vi } from 'vitest';
import { fromDateTimeInput, isOverdue, parseDueDate, toDateTimeInput } from './dueDate';

describe('parseDueDate', () => {
  it('understands the Postgres timestamp format', () => {
    const date = parseDueDate('2026-12-05 14:30:00+00');

    expect(date.toISOString()).toBe('2026-12-05T14:30:00.000Z');
  });

  it('keeps the timezone offset', () => {
    const date = parseDueDate('2026-12-05 14:30:00+02');

    expect(date.toISOString()).toBe('2026-12-05T12:30:00.000Z');
  });
});

describe('datetime-local conversion', () => {
  it('survives a round trip through the input', () => {
    const iso = '2026-12-05T14:30:00.000Z';

    expect(fromDateTimeInput(toDateTimeInput(iso))).toBe(iso);
  });

  it('turns an empty value into null and back', () => {
    expect(fromDateTimeInput('')).toBeNull();
    expect(toDateTimeInput(null)).toBe('');
  });
});

describe('isOverdue', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('compares the due date with the current time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-05T12:00:00Z'));

    expect(isOverdue('2026-12-05 11:59:00+00')).toBe(true);
    expect(isOverdue('2026-12-05 12:01:00+00')).toBe(false);
  });
});
