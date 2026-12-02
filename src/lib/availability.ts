import type { Room, Booking } from '@/types';
import { MINUTES_PER_DAY, MAX_BOOKING_MINUTES } from '@/data';
import { evaluateBooking } from '@/booking';

export type CheckResult =
  | { status: 'available'; reason: string }
  | { status: 'unavailable'; reason: string };

export function checkAvailability(
  room: Room,
  bookings: Booking[],
  start: number,
  end: number,
  currentTime: number,
): CheckResult {
  const roomBookings = bookings.filter((b) => b.roomId === room.id);
  const result = evaluateBooking({
    start,
    end,
    now: currentTime,
    blocked: room.blocked,
    bookings: roomBookings.map((b) => ({ start: b.start, end: b.end })),
  });

  if (result.ok) return { status: 'available', reason: '' };

  switch (result.code) {
    case 'invalid-input':
      return {
        status: 'unavailable',
        reason: 'Please enter valid start and end times in HH:MM format.',
      };
    case 'out-of-day':
      return {
        status: 'unavailable',
        reason: `Interval must fall within a single day (00:00–24:00). You entered ${fmt(Math.max(0, start))}–${fmt(Math.min(MINUTES_PER_DAY, end))}.`,
      };
    case 'not-ordered':
      return {
        status: 'unavailable',
        reason: `Start time (${fmt(start)}) must be strictly before end time (${fmt(end)}).`,
      };
    case 'in-past':
      return {
        status: 'unavailable',
        reason: `Requested start time (${fmt(start)}) must be strictly after the current time (${fmt(currentTime)}).`,
      };
    case 'too-long': {
      const duration = end - start;
      return {
        status: 'unavailable',
        reason: `Booking exceeds maximum duration of ${MAX_BOOKING_MINUTES} minutes. Your requested slot is ${duration} minutes long.`,
      };
    }
    case 'blocked':
      return {
        status: 'unavailable',
        reason: `Selected room "${room.name}" is currently blocked and cannot be booked.`,
      };
    case 'overlap': {
      const b = roomBookings[result.conflictIndex ?? 0];
      return {
        status: 'unavailable',
        reason: `Requested slot (${fmt(start)}–${fmt(end)}) overlaps existing booking "${b.title}" (${fmt(b.start)}–${fmt(b.end)}). Touching endpoints are allowed, but this interval crosses into an occupied period.`,
      };
    }
  }
}

export function fmt(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseTimeToMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = parseInt(match[1], 10);
  const m = parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}
