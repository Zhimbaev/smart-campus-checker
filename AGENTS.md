# AGENTS.md

## Project
Smart Campus room availability checker. A student selects one room from fictional sample data (5 rooms and 5 bookings in src/data.ts), enters a start time, an end time and a "current time", and the page shows Available or Unavailable. It only checks availability; it never creates or saves bookings.

## Structure
- src/booking.ts: evaluateBooking(), a pure rule function returning a reason code, and canBook(), a boolean wrapper around it
- src/lib/availability.ts: checkAvailability() (reason text), parseTimeToMinutes(), fmt()
- src/App.tsx: UI (room selector, time inputs, result card, schedule list)
- src/data.ts, src/types.ts: fictional fixtures and types
- src/booking.test.ts: 17 Vitest regression tests (T01-T17)
- src/availability.test.ts: 14 Vitest tests for checkAvailability()/evaluateBooking() reason strings and codes

## Constraints
Preserve AC1-AC6:
- AC1: reject start >= end and past requests (start must be strictly after the current time)
- AC2: reject durations longer than 120 minutes
- AC3: reject a blocked room
- AC4: reject overlaps; allow bookings touching only at endpoints
- AC5-AC6: do not mutate booking data; keep clear desktop/mobile feedback
No backend, login, database, analytics or booking creation. Keep the existing UI and sample data unchanged.
No secrets: never commit or hardcode API keys, tokens, or credentials. No external deployments: do not publish, host, or deploy this app anywhere. Human approval gate: propose a patch and wait for explicit approval before applying changes.

## Engineering rules
Prefer pure functions and minimal changes; use at most 2 justified patterns (zero if none is needed).
Do not mutate booking fixtures; keep responsive UI feedback.
Do not weaken or delete existing tests or assertions.

## Verification
Run `npm test` (vitest run) before and after every change, and before proposing any change as accepted. Add focused regression tests.
Report changed files, rationale and test evidence.