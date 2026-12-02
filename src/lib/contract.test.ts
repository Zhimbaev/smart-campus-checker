import { describe, it, expect } from 'vitest';
import { runContractCheck } from '@/lib/contract';

const NOW = 480; // fixed demo "now": 08:00
const ROOM = 'Athena 101';
const BOOKINGS = [
  { start: 540, end: 600 }, // 09:00–10:00
  { start: 660, end: 720 }, // 11:00–12:00
];

describe('runContractCheck (T1-T8, now = 08:00)', () => {
  it('T1 12:00/60 Open -> status available', () => {
    const res = runContractCheck('12:00', 60, false, BOOKINGS, NOW, ROOM);
    expect(res.status).toBe('available');
    expect(res.available).toBe(true);
    expect(res.reasonCode).toBe('ok');
    expect(res.message.length).toBeGreaterThan(0);
  });

  it('T2 09:30/60 Open -> status unavailable (overlap)', () => {
    const res = runContractCheck('09:30', 60, false, BOOKINGS, NOW, ROOM);
    expect(res.status).toBe('unavailable');
    expect(res.available).toBe(false);
    expect(res.reasonCode).toBe('overlap');
    expect(res.message).toContain('overlaps an existing booking');
  });

  it('T3 12:00/60 Blocked -> status unavailable', () => {
    const res = runContractCheck('12:00', 60, true, BOOKINGS, NOW, ROOM);
    expect(res.status).toBe('unavailable');
    expect(res.available).toBe(false);
    expect(res.reasonCode).toBe('blocked');
  });

  it('T4 12:00/0 -> status invalid (not-ordered)', () => {
    const res = runContractCheck('12:00', 0, false, BOOKINGS, NOW, ROOM);
    expect(res.status).toBe('invalid');
    expect(res.available).toBe(false);
    expect(res.reasonCode).toBe('not-ordered');
    expect(res.message).toContain('greater than 0');
  });

  it('T5 12:00/121 -> status invalid (too-long)', () => {
    const res = runContractCheck('12:00', 121, false, BOOKINGS, NOW, ROOM);
    expect(res.status).toBe('invalid');
    expect(res.available).toBe(false);
    expect(res.reasonCode).toBe('too-long');
    expect(res.message).toContain('120');
  });

  it('T6 07:30/60 -> status invalid (in-past, rule stays in evaluateBooking)', () => {
    const res = runContractCheck('07:30', 60, false, BOOKINGS, NOW, ROOM);
    expect(res.status).toBe('invalid');
    expect(res.available).toBe(false);
    expect(res.reasonCode).toBe('in-past');
    expect(res.message).toContain('08:00');
  });

  it('T7 10:00/60 -> status available (touching endpoints allowed)', () => {
    const res = runContractCheck('10:00', 60, false, BOOKINGS, NOW, ROOM);
    expect(res.status).toBe('available');
    expect(res.available).toBe(true);
    expect(res.reasonCode).toBe('ok');
  });

  it('T8 bookings array is deep-equal before and after all checks', () => {
    const before = JSON.stringify(BOOKINGS);
    const inputs: Array<[string, number, boolean]> = [
      ['12:00', 60, false],
      ['09:30', 60, false],
      ['12:00', 60, true],
      ['12:00', 0, false],
      ['12:00', 121, false],
      ['07:30', 60, false],
      ['10:00', 60, false],
      ['25:00', 60, false],
      ['12:00', Number.NaN, false],
    ];
    for (const [start, duration, blocked] of inputs) {
      runContractCheck(start, duration, blocked, BOOKINGS, NOW, ROOM);
    }
    expect(JSON.stringify(BOOKINGS)).toBe(before);
    expect(BOOKINGS).toEqual([
      { start: 540, end: 600 },
      { start: 660, end: 720 },
    ]);
  });
});

describe('Regression: duration limit feedback (Issue #2)', () => {
  it('121 minutes: invalid / too-long, message names the requested value and the maximum', () => {
    const res = runContractCheck('12:00', 121, false, BOOKINGS, NOW, ROOM);
    expect(res.status).toBe('invalid');
    expect(res.available).toBe(false);
    expect(res.reasonCode).toBe('too-long');
    expect(res.message).toContain('121');
    expect(res.message).toContain('120');
  });

  it('120 minutes is the boundary: available at 12:00 (12:00-14:00)', () => {
    const res = runContractCheck('12:00', 120, false, BOOKINGS, NOW, ROOM);
    expect(res.status).toBe('available');
    expect(res.reasonCode).toBe('ok');
  });

  it('0 minutes: invalid / not-ordered', () => {
    const res = runContractCheck('12:00', 0, false, BOOKINGS, NOW, ROOM);
    expect(res.status).toBe('invalid');
    expect(res.reasonCode).toBe('not-ordered');
  });
});
