import { useMemo, useRef, useState } from 'react';
import { Building2, Clock, CheckCircle2, XCircle, CalendarClock, Users, Ban, Sparkles } from 'lucide-react';
import { SAMPLE_ROOMS, SAMPLE_BOOKINGS } from '@/data';
import { checkAvailability, fmt, parseTimeToMinutes } from '@/lib/availability';
import { canBook, evaluateBooking } from '@/booking';
import { explainAvailability } from '@/lib/explain';
import ContractChecker from '@/components/ContractChecker';
import type { ExplainMode } from '@/lib/explain';
import type { Booking, Room } from '@/types';

interface ExplainUiState {
  text: string;
  source: 'adapter' | 'fallback';
}

function App() {
  const [rooms] = useState<Room[]>(SAMPLE_ROOMS);
  const [bookings] = useState<Booking[]>(SAMPLE_BOOKINGS);
  const [selectedRoomId, setSelectedRoomId] = useState<string>(rooms[0].id);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('11:00');
  const [currentTime, setCurrentTime] = useState(9 * 60); // 09:00 default
  const [currentTimeInput, setCurrentTimeInput] = useState('09:00');
  const [result, setResult] = useState<{ status: 'available' | 'unavailable'; reason: string; reasonCode?: string } | null>(null);
  const [explainResult, setExplainResult] = useState<ExplainUiState | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [explainMode, setExplainMode] = useState<ExplainMode>('normal');

  const explainRequestRef = useRef(0);

  const selectedRoom = useMemo(() => rooms.find((r) => r.id === selectedRoomId)!, [rooms, selectedRoomId]);

  const roomBookings = useMemo(
    () => bookings.filter((b) => b.roomId === selectedRoomId).sort((a, b) => a.start - b.start),
    [bookings, selectedRoomId],
  );

  const clearExplain = () => {
    setExplainResult(null);
    setExplaining(false);
    explainRequestRef.current += 1;
  };

  const handleExplain = async () => {
    if (!result) return;
    const requestId = ++explainRequestRef.current;
    setExplaining(true);
    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
    const timesValid = timePattern.test(startTime) && timePattern.test(endTime);
    const code = result.reasonCode;
    try {
      const res = await explainAvailability(
        {
          roomLabel: selectedRoom.name,
          startTime,
          endTime,
          isAvailable: result.status === 'available',
          reasonCode: !timesValid || !code || code === 'invalid-input' ? 'invalid-input' : code,
        },
        {
          // Missing/invalid times or an unknown code: skip the adapter and use
          // the deterministic fallback built from the existing message.
          mode: !timesValid || !code || code === 'invalid-input' ? 'error' : explainMode,
          reasonText: result.reason,
        },
      );
      if (explainRequestRef.current === requestId) {
        setExplainResult({ text: res.explanation, source: res.source });
      }
    } finally {
      if (explainRequestRef.current === requestId) setExplaining(false);
    }
  };

  const handleCheck = () => {
    clearExplain();
    const start = parseTimeToMinutes(startTime);
    const end = parseTimeToMinutes(endTime);
    if (start === null || end === null) {
      setResult({ status: 'unavailable', reason: 'Please enter valid start and end times in HH:MM format.' });
      return;
    }
    // One shared parameter object; canBook/checkAvailability remain the
    // authoritative decision path, evaluateBooking only supplies the code.
    const params = {
      start,
      end,
      now: currentTime,
      blocked: selectedRoom.blocked,
      bookings: roomBookings.map((b) => ({ start: b.start, end: b.end })),
    };
    const bookable = canBook(params);
    const evaluation = evaluateBooking(params);
    if (bookable) {
      setResult({ status: 'available', reason: '', reasonCode: evaluation.ok ? 'ok' : evaluation.code });
    } else {
      const res = checkAvailability(selectedRoom, bookings, start, end, currentTime);
      setResult({ ...res, reasonCode: evaluation.ok ? 'ok' : evaluation.code });
    }
  };

  const handleSetCurrentTime = () => {
    const t = parseTimeToMinutes(currentTimeInput);
    if (t === null) {
      clearExplain();
      setResult({ status: 'unavailable', reason: `Current time must be in HH:MM format. You entered "${currentTimeInput}".` });
      return;
    }
    setCurrentTime(t);
    setResult(null);
    clearExplain();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-600 flex items-center justify-center text-white shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">Smart Campus Room Availability</h1>
            <p className="text-xs sm:text-sm text-slate-500">Check whether a room is free for your desired time slot.</p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 grid gap-6 lg:grid-cols-5">
        {/* Left: Form */}
        <section className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
          <div>
            <label className="block text-sm font-semibold mb-1.5">Select Room</label>
            <div className="grid gap-2">
              {rooms.map((room) => {
                const active = room.id === selectedRoomId;
                return (
                  <button
                    key={room.id}
                    onClick={() => {
                      setSelectedRoomId(room.id);
                      setResult(null);
                      clearExplain();
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-colors ${
                      active
                        ? 'border-sky-600 bg-sky-50 ring-1 ring-sky-600'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{room.name}</p>
                      <p className="text-xs text-slate-500 truncate">{room.building}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Users className="w-3.5 h-3.5" /> {room.capacity}
                      </span>
                      {room.blocked && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                          <Ban className="w-3.5 h-3.5" /> Blocked
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold mb-1.5">Start Time</label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => { setStartTime(e.target.value); setResult(null); clearExplain(); }}
                  className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1.5">End Time</label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => { setEndTime(e.target.value); setResult(null); clearExplain(); }}
                  className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                />
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <label className="block text-sm font-semibold mb-1.5">Current Time (for validation)</label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <CalendarClock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="time"
                  value={currentTimeInput}
                  onChange={(e) => setCurrentTimeInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
                />
              </div>
              <button
                onClick={handleSetCurrentTime}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
              >
                Set
              </button>
            </div>
            <p className="text-xs text-slate-500 mt-1.5">Active current time: <span className="font-medium text-slate-700">{fmt(currentTime)}</span></p>
          </div>

          <button
            onClick={handleCheck}
            className="w-full rounded-xl bg-sky-600 text-white font-semibold py-3 text-sm hover:bg-sky-700 active:bg-sky-800 transition-colors shadow-sm"
          >
            Check Availability
          </button>
        </section>

        {/* Right: Result + schedule */}
        <section className="lg:col-span-3 space-y-6">
          {/* Decision card */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-3">Result</h2>
            {result === null ? (
              <div className="flex items-center gap-3 text-slate-400 py-6">
                <Clock className="w-6 h-6" />
                <p className="text-sm">Choose a room and time, then press "Check Availability".</p>
              </div>
            ) : result.status === 'available' ? (
              <div className="flex items-start gap-3 rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-emerald-900">Available</p>
                  <p className="text-sm text-emerald-700 mt-0.5">
                    {selectedRoom.name} is free from {startTime} to {endTime}. No existing bookings overlap.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-xl bg-rose-50 border border-rose-200 p-4">
                <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-rose-900">Unavailable</p>
                  <p className="text-sm text-rose-700 mt-0.5">{result.reason}</p>
                </div>
              </div>
            )}
          </div>

          {/* Generated explanation (MOCK adapter) */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">
                Generated explanation (MOCK adapter, not a booking confirmation)
              </h2>
              <div className="flex items-center gap-2 shrink-0">
                <label className="text-xs text-slate-500" htmlFor="explain-mode">Demo only</label>
                <select
                  id="explain-mode"
                  value={explainMode}
                  onChange={(e) => setExplainMode(e.target.value as ExplainMode)}
                  className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  <option value="normal">Normal</option>
                  <option value="error">Simulate error</option>
                  <option value="timeout">Simulate timeout</option>
                </select>
              </div>
            </div>
            {result === null ? (
              <p className="text-sm text-slate-400 py-2">Check availability first, then press "Explain availability".</p>
            ) : explainResult === null ? (
              <button
                onClick={handleExplain}
                disabled={explaining}
                className="inline-flex items-center gap-2 rounded-lg border border-sky-600 bg-white px-3.5 py-2 text-sm font-medium text-sky-700 hover:bg-sky-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-4 h-4" />
                {explaining ? 'Preparing…' : 'Explain availability'}
              </button>
            ) : (
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-sm text-slate-700">{explainResult.text}</p>
                  <span
                    className={`inline-block mt-2 text-xs font-medium px-2 py-0.5 rounded-full ${
                      explainResult.source === 'fallback'
                        ? 'text-amber-700 bg-amber-50'
                        : 'text-sky-700 bg-sky-50'
                    }`}
                  >
                    {explainResult.source === 'fallback' ? 'Fallback (rule-based)' : 'Mock adapter'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Existing bookings for selected room */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Existing Schedule</h2>
              <span className="text-sm font-medium text-slate-700">{selectedRoom.name}</span>
            </div>
            {roomBookings.length === 0 ? (
              <p className="text-sm text-slate-400 py-4">No existing bookings for this room.</p>
            ) : (
              <ul className="space-y-2">
                {roomBookings.map((b) => (
                  <li
                    key={b.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5"
                  >
                    <span className="text-sm font-medium text-slate-800 truncate">{b.title}</span>
                    <span className="text-xs font-medium text-slate-500 tabular-nums shrink-0 ml-3">
                      {fmt(b.start)} – {fmt(b.end)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Single-room contract checker (fixed demo now: 08:00) */}
          <ContractChecker />
        </section>
      </main>

      <footer className="max-w-5xl mx-auto px-4 sm:px-6 pb-8 text-center">
        <p className="text-xs text-slate-400">Fictional sample data for demonstration. No bookings are actually created or modified.</p>
      </footer>
    </div>
  );
}

export default App;
