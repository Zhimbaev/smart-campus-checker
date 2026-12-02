import { MINUTES_PER_DAY, MAX_BOOKING_MINUTES } from '@/data';

export type BookingCode =
  | 'invalid-input'
  | 'out-of-day'
  | 'not-ordered'
  | 'in-past'
  | 'too-long'
  | 'blocked'
  | 'overlap';

export interface EvaluateParams {
  start: number;
  end: number;
  now: number;
  blocked: boolean;
  bookings: { start: number; end: number }[];
}

export interface EvaluateOk {
  ok: true;
}

export interface EvaluateErr {
  ok: false;
  code: BookingCode;
  conflictIndex?: number;
}

export type EvaluateResult = EvaluateOk | EvaluateErr;

export function evaluateBooking({ start, end, now, blocked, bookings }: EvaluateParams): EvaluateResult {
  if (isNaN(start) || isNaN(end)) return { ok: false, code: 'invalid-input' };
  if (start < 0 || end > MINUTES_PER_DAY) return { ok: false, code: 'out-of-day' };
  if (start >= end) return { ok: false, code: 'not-ordered' };
  if (start <= now) return { ok: false, code: 'in-past' };
  if (end - start > MAX_BOOKING_MINUTES) return { ok: false, code: 'too-long' };
  if (blocked) return { ok: false, code: 'blocked' };
  for (let i = 0; i < bookings.length; i++) {
    const b = bookings[i];
    if (start < b.end && b.start < end) return { ok: false, code: 'overlap', conflictIndex: i };
  }
  return { ok: true };
}

export interface CanBookParams {
  start: number;
  end: number;
  now: number;
  blocked: boolean;
  bookings: { start: number; end: number }[];
}

export function canBook(params: CanBookParams): boolean {
  return evaluateBooking(params).ok;
}
