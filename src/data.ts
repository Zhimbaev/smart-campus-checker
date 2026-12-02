import type { Room, Booking } from '@/types';

export const SAMPLE_ROOMS: Room[] = [
  { id: 'r1', name: 'Athena 101', building: 'Engineering Block', capacity: 40, blocked: false },
  { id: 'r2', name: 'Kepler 220', building: 'Science Wing', capacity: 25, blocked: false },
  { id: 'r3', name: 'Newton 305', building: 'Physics Hall', capacity: 60, blocked: true },
  { id: 'r4', name: 'Curie 112', building: 'Life Sciences', capacity: 30, blocked: false },
  { id: 'r5', name: 'Turing 410', building: 'Computer Center', capacity: 50, blocked: false },
];

export const SAMPLE_BOOKINGS: Booking[] = [
  { id: 'b1', roomId: 'r1', start: 540, end: 600, title: 'Intro to Circuits' },
  { id: 'b2', roomId: 'r1', start: 660, end: 720, title: 'Lab Session' },
  { id: 'b3', roomId: 'r2', start: 600, end: 660, title: 'Astronomy 201' },
  { id: 'b4', roomId: 'r4', start: 480, end: 540, title: 'Bio Seminar' },
  { id: 'b5', roomId: 'r5', start: 720, end: 780, title: 'Algorithms Lecture' },
];

export const MINUTES_PER_DAY = 1440;
export const MAX_BOOKING_MINUTES = 120;
