import { evaluateBooking } from '@/booking';
import type { BookingCode } from '@/booking';
import { MAX_BOOKING_MINUTES, MINUTES_PER_DAY } from '@/data';
import { fmt, parseTimeToMinutes } from '@/lib/availability';

export type ContractStatus = 'available' | 'unavailable' | 'invalid';
export type ContractReasonCode = BookingCode | 'ok';

export interface ContractBooking {
  start: number; // minutes from 00:00
  end: number; // minutes from 00:00
}

export interface ContractResult {
  available: boolean;
  status: ContractStatus;
  reasonCode: ContractReasonCode;
  message: string;
}

export type ContractInputError = Extract<
  BookingCode,
  'invalid-input' | 'not-ordered' | 'too-long'
>;

// Part 1: validation. Malformed time or non-finite duration -> invalid-input;
// duration <= 0 -> not-ordered; duration above the shared maximum -> too-long.
export function validateContractInput(
  startTime: string,
  duration: number,
): ContractInputError | null {
  if (parseTimeToMinutes(startTime) === null) return 'invalid-input';
  if (!Number.isFinite(duration)) return 'invalid-input';
  if (duration <= 0) return 'not-ordered';
  if (duration > MAX_BOOKING_MINUTES) return 'too-long';
  return null;
}

// Part 2: availability. Reuses evaluateBooking (touching endpoints stay
// allowed there); the bookings array is only read, never mutated.
export function checkContractAvailability(
  startTime: string,
  duration: number,
  blocked: boolean,
  bookings: ContractBooking[],
  now: number,
): { ok: boolean; code: BookingCode | 'ok'; start: number; end: number } {
  const start = parseTimeToMinutes(startTime) as number;
  const end = start + duration;
  const result = evaluateBooking({ start, end, now, blocked, bookings });
  return { ok: result.ok, code: result.ok ? 'ok' : result.code, start, end };
}

// Part 3: message mapping. Fixed plain text per reason code.
export function mapContractMessage(
  code: ContractReasonCode,
  opts: { roomName: string; startTime: string; endTime: string; now: number; duration: number },
): string {
  const { roomName, startTime, endTime, now, duration } = opts;
  switch (code) {
    case 'ok':
      return `${roomName} is available from ${startTime} to ${endTime}. This is a check only; no booking was created.`;
    case 'invalid-input':
      return 'Please enter a valid start time in HH:MM format and a duration in whole minutes.';
    case 'not-ordered':
      return 'Duration must be greater than 0 minutes.';
    case 'too-long':
      return `Requested duration is ${duration} minutes, but the maximum is ${MAX_BOOKING_MINUTES} minutes. Please choose ${MAX_BOOKING_MINUTES} minutes or less.`;
    case 'out-of-day':
      return `The slot ${startTime} to ${endTime} must stay within a single day (00:00–24:00).`;
    case 'in-past':
      return `The start time ${startTime} must be after the current time (${fmt(now)}).`;
    case 'blocked':
      return `${roomName} is currently blocked and cannot be used.`;
    case 'overlap':
      return `The slot ${startTime} to ${endTime} overlaps an existing booking. Touching endpoints are allowed.`;
  }
}

export function runContractCheck(
  startTime: string,
  duration: number,
  blocked: boolean,
  bookings: ContractBooking[],
  now: number,
  roomName = 'Athena 101',
): ContractResult {
  const validationError = validateContractInput(startTime, duration);
  if (validationError !== null) {
    return {
      available: false,
      status: 'invalid',
      reasonCode: validationError,
      message: mapContractMessage(validationError, { roomName, startTime, endTime: '', now, duration }),
    };
  }

  const { ok, code, start, end } = checkContractAvailability(
    startTime,
    duration,
    blocked,
    bookings,
    now,
  );
  const status: ContractStatus =
    ok || (code !== 'overlap' && code !== 'blocked') ? (ok ? 'available' : 'invalid') : 'unavailable';
  const endTime = fmt(Math.min(end, MINUTES_PER_DAY));
  return {
    available: ok,
    status,
    reasonCode: code,
    message: mapContractMessage(code, { roomName, startTime, endTime, now, duration }),
  };
}
