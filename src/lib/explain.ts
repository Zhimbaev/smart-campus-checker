export type ExplainReasonCode =
  | 'ok'
  | 'invalid-input'
  | 'out-of-day'
  | 'not-ordered'
  | 'in-past'
  | 'too-long'
  | 'blocked'
  | 'overlap';

export interface ExplainInput {
  roomLabel: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  isAvailable: boolean;
  reasonCode: ExplainReasonCode;
}

export interface ExplainOutput {
  explanation: string;
}

export type ExplainMode = 'normal' | 'error' | 'timeout';

export interface ExplainOptions {
  mode?: ExplainMode;
  reasonText?: string;
  timeoutMs?: number;
}

export interface ExplainSuccess {
  explanation: string;
  source: 'adapter' | 'fallback';
}

const REASON_CODES: readonly ExplainReasonCode[] = [
  'ok',
  'invalid-input',
  'out-of-day',
  'not-ordered',
  'in-past',
  'too-long',
  'blocked',
  'overlap',
];

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// Returns an error message, or null when the input is valid.
export function validateExplainInput(input: unknown): ExplainInput | null {
  if (input === null || typeof input !== 'object') return null;
  const { roomLabel, startTime, endTime, isAvailable, reasonCode } = input as Record<
    string,
    unknown
  >;

  if (typeof roomLabel !== 'string') return null;
  const label = roomLabel.trim();
  if (label.length === 0 || label.length > 40) return null;

  if (typeof startTime !== 'string' || !TIME_PATTERN.test(startTime)) return null;
  if (typeof endTime !== 'string' || !TIME_PATTERN.test(endTime)) return null;

  if (typeof isAvailable !== 'boolean') return null;
  if (typeof reasonCode !== 'string' || !REASON_CODES.includes(reasonCode as ExplainReasonCode))
    return null;
  const validCode = reasonCode as ExplainReasonCode;
  if (isAvailable !== (validCode === 'ok')) return null;

  return { roomLabel: label, startTime, endTime, isAvailable, reasonCode: validCode };
}

// Clearly labeled MOCK adapter. Deterministic templates built from the
// structured input only; it never decides availability and never claims a
// booking was confirmed or created.
export async function mockExplainAdapter(input: ExplainInput): Promise<ExplainOutput> {
  const { roomLabel, startTime, endTime, reasonCode } = input;
  let explanation: string;
  switch (reasonCode) {
    case 'ok':
      explanation = `${roomLabel} is free from ${startTime} to ${endTime}. This is an availability check only, no reservation is made.`;
      break;
    case 'invalid-input':
      explanation = `The times for ${roomLabel} could not be read, so ${startTime} to ${endTime} cannot be checked. Please enter both times in HH:MM format.`;
      break;
    case 'out-of-day':
      explanation = `The slot ${startTime} to ${endTime} for ${roomLabel} does not fit within a single day. Times must stay between 00:00 and 24:00.`;
      break;
    case 'not-ordered':
      explanation = `For ${roomLabel}, the slot ${startTime} to ${endTime} is not ordered correctly. The start time must be strictly before the end time.`;
      break;
    case 'in-past':
      explanation = `The requested slot ${startTime} to ${endTime} for ${roomLabel} is not available because it starts at or before the current time.`;
      break;
    case 'too-long':
      explanation = `The slot ${startTime} to ${endTime} for ${roomLabel} cannot be used because it exceeds the maximum duration of 120 minutes.`;
      break;
    case 'blocked':
      explanation = `${roomLabel} is not available for ${startTime} to ${endTime} because the room is currently blocked. Blocked rooms cannot be used.`;
      break;
    case 'overlap':
      explanation = `The slot ${startTime} to ${endTime} for ${roomLabel} is not available because it overlaps an existing booking. Touching endpoints are allowed, but this interval crosses into an occupied period.`;
      break;
  }
  return { explanation };
}

// Returns an error message, or null when the output is valid.
export function validateExplainOutput(output: unknown, input: ExplainInput): string | null {
  if (output === null || typeof output !== 'object') return 'Output must be an object.';
  const { explanation } = output as { explanation?: unknown };
  if (typeof explanation !== 'string') return 'Explanation must be a string.';
  if (explanation.trim().length === 0) return 'Explanation must not be empty.';
  if (explanation.length > 240) return 'Explanation must be at most 240 characters.';

  const sentences = explanation.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  if (sentences.length > 2) return 'Explanation must be at most two sentences.';

  const lower = explanation.toLowerCase();
  if (lower.includes('confirmed') || lower.includes('booked')) {
    return 'Explanation must not contain the words "confirmed" or "booked".';
  }

  const times = explanation.match(/\d{1,2}:\d{2}/g) ?? [];
  for (const t of times) {
    if (t !== input.startTime && t !== input.endTime) {
      return `Explanation contains a time (${t}) that is not one of the input times.`;
    }
  }

  if (input.isAvailable) {
    if (/\b(unavailable|not free|not available|cannot)\b/i.test(explanation)) {
      return 'Explanation contradicts an available result.';
    }
  } else {
    if (!/\b(not|unavailable|cannot)\b/i.test(explanation)) {
      return 'Explanation for an unavailable result must contain a negation.';
    }
    if (/\b(is|are) (free|available)\b/i.test(explanation)) {
      return 'Explanation must not call an unavailable slot free or available.';
    }
  }
  return null;
}

// Deterministic fallback built only from the structured input and the reason
// text already produced by checkAvailability — never from a model. Trusted
// deterministic text, so it is not passed through validateExplainOutput.
export function buildFallbackExplanation(input: ExplainInput, reasonText?: string): string {
  if (input.isAvailable) {
    return `${input.roomLabel} is available from ${input.startTime} to ${input.endTime} according to the booking rules. This is a rule-based status, not a booking.`;
  }
  const trimmed = reasonText?.trim();
  return trimmed && trimmed.length > 0
    ? trimmed
    : `${input.roomLabel} is not available for ${input.startTime} to ${input.endTime}.`;
}

export async function explainAvailability(
  input: unknown,
  options: ExplainOptions = {},
): Promise<ExplainSuccess> {
  const timeoutMs = options.timeoutMs ?? 3000;
  const mode: ExplainMode = options.mode ?? 'normal';

  const validated = validateExplainInput(input);
  if (validated === null) {
    return {
      explanation:
        'Explanation unavailable: the input was not valid (check the room label, times and status).',
      source: 'fallback',
    };
  }

  const fallback = (): ExplainSuccess => ({
    explanation: buildFallbackExplanation(validated, options.reasonText),
    source: 'fallback',
  });

  if (mode === 'error') return fallback();

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<ExplainSuccess>((resolve) => {
    timer = setTimeout(() => resolve(fallback()), timeoutMs);
  });

  try {
    const adapterPromise = (async () => {
      if (mode === 'timeout') {
        await new Promise<never>(() => {}); // never resolves; the timeout wins
      }
      const output = await mockExplainAdapter(validated);
      const err = validateExplainOutput(output, validated);
      if (err !== null) return fallback();
      return { explanation: output.explanation, source: 'adapter' as const };
    })();
    return await Promise.race([adapterPromise, timeoutPromise]);
  } catch {
    return fallback();
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}
