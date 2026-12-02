import { describe, it, expect } from 'vitest';
import { canBook } from '@/booking';

const DEFAULT_NOW = 540;
const DEFAULT_BOOKINGS = [{ start: 600, end: 660 }];

function makeBookings() {
  return DEFAULT_BOOKINGS.map((b) => ({ start: b.start, end: b.end }));
}

describe('canBook', () => {
  // T01 — AC4: touching after an existing booking is allowed
  it('T01 AC4: touching after is available', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 660, end: 720, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(true);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T02 — AC1: start must be strictly after now; start == now is rejected
  it('T02 AC1: starts at now is unavailable', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 540, end: 570, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(false);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T03 — AC1: zero-duration interval (start == end) is rejected
  it('T03 AC1: zero duration is unavailable', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 720, end: 720, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(false);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T04 — AC1: reversed interval (start > end) is rejected
  it('T04 AC1: reversed interval is unavailable', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 750, end: 720, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(false);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T05 — AC1: end past 1440 (day end) is rejected
  it('T05 AC1: past day end is unavailable', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 1380, end: 1441, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(false);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T06 — AC2: exactly 120 minutes is allowed
  it('T06 AC2: exactly 120 minutes is available', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 720, end: 840, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(true);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T07 — AC2: 121 minutes exceeds the max and is rejected
  it('T07 AC2: 121 minutes is unavailable', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 720, end: 841, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(false);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T08 — AC4: touching before an existing booking is allowed
  it('T08 AC4: touching before is available', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 570, end: 600, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(true);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T09 — AC4: partial overlap with an existing booking is rejected
  it('T09 AC4: partial overlap is unavailable', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 630, end: 690, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(false);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T10 — AC4: interval that contains an existing booking is rejected
  it('T10 AC4: contains booking is unavailable', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 570, end: 690, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(false);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T11 — AC4: interval inside an existing booking is rejected
  it('T11 AC4: inside booking is unavailable', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 615, end: 645, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(false);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T12 — AC4: identical interval to an existing booking is rejected
  it('T12 AC4: identical interval is unavailable', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 600, end: 660, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(false);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T13 — AC3: blocked room is always rejected
  it('T13 AC3: blocked room is unavailable', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 660, end: 720, now: DEFAULT_NOW, blocked: true, bookings });
    expect(result).toBe(false);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T14 — AC4: no existing bookings means no overlap, so available
  it('T14 AC4: empty bookings is available', () => {
    const bookings: { start: number; end: number }[] = [];
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 630, end: 690, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(true);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T15 — AC5: repeated checks with a shared array must not mutate booking data
  it('T15 AC5: repeated checks do not change booking data', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);

    const r1 = canBook({ start: 660, end: 720, now: DEFAULT_NOW, blocked: false, bookings });
    expect(r1).toBe(true);

    const r2 = canBook({ start: 630, end: 690, now: DEFAULT_NOW, blocked: false, bookings });
    expect(r2).toBe(false);

    const r3 = canBook({ start: 570, end: 600, now: DEFAULT_NOW, blocked: false, bookings });
    expect(r3).toBe(true);

    const r4 = canBook({ start: 600, end: 660, now: DEFAULT_NOW, blocked: false, bookings });
    expect(r4).toBe(false);

    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T16 — AC1: start exactly one minute after now is strictly after, so available
  it('T16 AC1: start one minute after now is available', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 541, end: 571, now: 540, blocked: false, bookings });
    expect(result).toBe(true);
    expect(JSON.stringify(bookings)).toBe(before);
  });

  // T17 — AC1: end exactly at 1440 (day boundary) is within the allowed range, so available
  it('T17 AC1: end exactly at 1440 is available', () => {
    const bookings = makeBookings();
    const before = JSON.stringify(bookings);
    const result = canBook({ start: 1380, end: 1440, now: DEFAULT_NOW, blocked: false, bookings });
    expect(result).toBe(true);
    expect(JSON.stringify(bookings)).toBe(before);
  });
});
