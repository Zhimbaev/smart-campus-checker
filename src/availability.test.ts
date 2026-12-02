import { describe, it, expect } from 'vitest';
import { checkAvailability } from '@/lib/availability';
import { evaluateBooking } from '@/booking';
import type { Room, Booking } from '@/types';

const NOW = 540;

const roomFree: Room = {
  id: 'r1',
  name: 'Athena 101',
  building: 'Engineering Block',
  capacity: 40,
  blocked: false,
};

const roomBlocked: Room = {
  id: 'r3',
  name: 'Newton 305',
  building: 'Physics Hall',
  capacity: 60,
  blocked: true,
};

function makeBookings(): Booking[] {
  return [
    { id: 'b1', roomId: 'r1', start: 600, end: 660, title: 'Lab Session' },
    { id: 'b9', roomId: 'r2', start: 630, end: 690, title: 'Other room' },
  ];
}

describe('checkAvailability', () => {
  // AC1: start must be strictly after the current time; a start equal to now is rejected.
  it('R01 past time: start equals now is unavailable', () => {
    const bookings = makeBookings();
    const res = checkAvailability(roomFree, bookings, 540, 570, NOW);
    expect(res.status).toBe('unavailable');
    expect(res.reason).toBe(
      'Requested start time (09:00) must be strictly after the current time (09:00).',
    );
  });

  // AC1: start must be strictly before end; a reversed interval is rejected.
  it('R02 reversed interval: start after end is unavailable', () => {
    const bookings = makeBookings();
    const res = checkAvailability(roomFree, bookings, 750, 720, NOW);
    expect(res.status).toBe('unavailable');
    expect(res.reason).toBe('Start time (12:30) must be strictly before end time (12:00).');
  });

  // AC2: a duration of 121 minutes exceeds the 120-minute maximum and is rejected.
  it('R03 121 minutes: exceeds max duration and is unavailable', () => {
    const bookings = makeBookings();
    const res = checkAvailability(roomFree, bookings, 720, 841, NOW);
    expect(res.status).toBe('unavailable');
    expect(res.reason).toBe(
      'Booking exceeds maximum duration of 120 minutes. Your requested slot is 121 minutes long.',
    );
  });

  // AC3: a blocked room can never be booked, regardless of the requested slot.
  it('R04 blocked room: is always unavailable', () => {
    const bookings = makeBookings();
    const res = checkAvailability(roomBlocked, bookings, 660, 720, NOW);
    expect(res.status).toBe('unavailable');
    expect(res.reason).toBe(
      'Selected room "Newton 305" is currently blocked and cannot be booked.',
    );
  });

  // AC4: a slot that partially overlaps an existing booking of the same room is rejected.
  it('R05 overlap: partial overlap is unavailable', () => {
    const bookings = makeBookings();
    const res = checkAvailability(roomFree, bookings, 630, 690, NOW);
    expect(res.status).toBe('unavailable');
    expect(res.reason).toBe(
      'Requested slot (10:30–11:30) overlaps existing booking "Lab Session" (10:00–11:00). Touching endpoints are allowed, but this interval crosses into an occupied period.',
    );
  });

  // AC4: a slot that only touches an existing booking at its endpoint is allowed.
  it('R06 touching endpoint: touching at endpoint is available', () => {
    const bookings = makeBookings();
    const res = checkAvailability(roomFree, bookings, 660, 720, NOW);
    expect(res.status).toBe('available');
    expect(res.reason).toBe('');
  });

  // AC1: invalid (NaN) inputs are rejected with a clear message.
  it('R07 invalid input: NaN start is unavailable', () => {
    const bookings = makeBookings();
    const res = checkAvailability(roomFree, bookings, NaN, 720, NOW);
    expect(res.status).toBe('unavailable');
    expect(res.reason).toBe('Please enter valid start and end times in HH:MM format.');
  });

  // AC1: an interval that extends past the end of the day (1440) is rejected.
  it('R08 outside the day: end past 1440 is unavailable', () => {
    const bookings = makeBookings();
    const res = checkAvailability(roomFree, bookings, 1380, 1441, NOW);
    expect(res.status).toBe('unavailable');
    expect(res.reason).toBe(
      'Interval must fall within a single day (00:00–24:00). You entered 23:00–24:00.',
    );
  });

  // AC4: a booking belonging to a different room must not affect the selected room's availability.
  it('R09 other room booking is ignored: available', () => {
    const bookings: Booking[] = [
      { id: 'b9', roomId: 'r2', start: 630, end: 690, title: 'Other room' },
    ];
    const res = checkAvailability(roomFree, bookings, 630, 690, NOW);
    expect(res.status).toBe('available');
    expect(res.reason).toBe('');
  });

  // AC5/AC6: repeated checks must not mutate the bookings array or the room object.
  it('R10 unchanged fixtures: bookings and room are not mutated', () => {
    const bookings = makeBookings();
    const roomCopy = roomFree;
    const beforeBookings = JSON.stringify(bookings);
    const beforeRoom = JSON.stringify(roomCopy);

    // One available request and one unavailable request.
    checkAvailability(roomCopy, bookings, 660, 720, NOW);
    checkAvailability(roomCopy, bookings, 630, 690, NOW);

    expect(JSON.stringify(bookings)).toBe(beforeBookings);
    expect(JSON.stringify(roomCopy)).toBe(beforeRoom);
  });

  // AC4: when multiple bookings exist for the room, the reported overlap must be the booking that
  // actually overlaps the request, not merely the first booking. Here the request (630–690) does
  // not overlap the first booking (540–570) but does overlap the second booking (600–660), so the
  // reason must name "Lab Session" (index 1 in the room's filtered booking list).
  it('R11 reports the overlapping booking, not the first booking', () => {
    const bookings: Booking[] = [
      { id: 'b1', roomId: 'r1', start: 540, end: 570, title: 'Morning Seminar' },
      { id: 'b2', roomId: 'r1', start: 600, end: 660, title: 'Lab Session' },
    ];
    const res = checkAvailability(roomFree, bookings, 630, 690, NOW);
    expect(res.status).toBe('unavailable');
    expect(res.reason).toBe(
      'Requested slot (10:30–11:30) overlaps existing booking "Lab Session" (10:00–11:00). Touching endpoints are allowed, but this interval crosses into an occupied period.',
    );
  });
});

describe('evaluateBooking', () => {
  // AC4: a slot that only touches an existing booking at its endpoint is allowed (ok: true).
  it('E01 returns ok:true for touching endpoint', () => {
    const result = evaluateBooking({
      start: 660,
      end: 720,
      now: NOW,
      blocked: false,
      bookings: [{ start: 600, end: 660 }],
    });
    expect(result).toEqual({ ok: true });
  });

  // AC4: the first overlapping booking is reported with its index in the bookings array.
  it('E02 returns code overlap with conflictIndex 1', () => {
    const result = evaluateBooking({
      start: 630,
      end: 690,
      now: NOW,
      blocked: false,
      bookings: [
        { start: 300, end: 360 },
        { start: 600, end: 660 },
      ],
    });
    expect(result).toEqual({ ok: false, code: 'overlap', conflictIndex: 1 });
  });

  // AC1–AC3: each rule produces its expected code.
  it('E03 returns the expected code for each rule', () => {
    // AC1: invalid (NaN) input.
    expect(
      evaluateBooking({ start: NaN, end: 720, now: NOW, blocked: false, bookings: [] }),
    ).toEqual({ ok: false, code: 'invalid-input' });

    // AC1: interval extends past the end of the day.
    expect(
      evaluateBooking({ start: 1380, end: 1441, now: NOW, blocked: false, bookings: [] }),
    ).toEqual({ ok: false, code: 'out-of-day' });

    // AC1: reversed interval (start after end).
    expect(
      evaluateBooking({ start: 750, end: 720, now: NOW, blocked: false, bookings: [] }),
    ).toEqual({ ok: false, code: 'not-ordered' });

    // AC1: start equal to now is not strictly after now.
    expect(
      evaluateBooking({ start: 540, end: 570, now: NOW, blocked: false, bookings: [] }),
    ).toEqual({ ok: false, code: 'in-past' });

    // AC2: duration of 121 minutes exceeds the 120-minute maximum.
    expect(
      evaluateBooking({ start: 720, end: 841, now: NOW, blocked: false, bookings: [] }),
    ).toEqual({ ok: false, code: 'too-long' });

    // AC3: a blocked room is always rejected.
    expect(
      evaluateBooking({ start: 660, end: 720, now: NOW, blocked: true, bookings: [] }),
    ).toEqual({ ok: false, code: 'blocked' });
  });
});
