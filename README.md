# Smart Campus Room Availability Checker

A small React + TypeScript + Vite + Tailwind web app that checks whether a fictional campus room is available for a requested start time and duration. It uses fictional data only: no real personal data, login, payment or database.

## Rules (acceptance criteria)
- AC1: start time is in the future.
- AC2: duration is greater than 0 and at most 120 minutes.
- AC3: overlapping bookings are unavailable (touching endpoints are allowed).
- AC4: a blocked room is unavailable.
- AC5: the result is clear and existing bookings are never changed.
- AC6: invalid input shows an understandable message.

## Setup
Requires Node.js 18+ (tested with Node 22) and npm.

    npm install

## Run
    npm run dev

## Test
    npm test

Expected baseline: 71 tests, 70 passed, 1 known failing test
(`src/lib/explain.test.ts` A-02 out-of-day, a known defect of the optional
explanation feature that is not reachable from the page).

## Other checks
    npm run typecheck
    npm run build

## Project notes
- Booking rules: `src/booking.ts` (`evaluateBooking`); contract wrapper: `src/lib/contract.ts`.
- Fictional data: `src/data.ts`.
- `AGENTS.md` describes the rules for AI agents (human approval before changes, no secrets, no deployments).
