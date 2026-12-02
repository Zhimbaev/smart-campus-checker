import { useState } from 'react';
import { Clock, Ban, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { SAMPLE_BOOKINGS } from '@/data';
import { runContractCheck } from '@/lib/contract';
import type { ContractResult } from '@/lib/contract';

const CONTRACT_NOW = 480; // fixed demo "now": 08:00, so results are reproducible
const CONTRACT_ROOM = 'Athena 101';
const CONTRACT_BOOKINGS = SAMPLE_BOOKINGS.filter((b) => b.roomId === 'r1').map((b) => ({
  start: b.start,
  end: b.end,
}));

const STATUS_LABEL: Record<ContractResult['status'], string> = {
  available: 'Available',
  unavailable: 'Unavailable',
  invalid: 'Invalid input',
};

const STATUS_STYLE: Record<ContractResult['status'], string> = {
  available: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  unavailable: 'bg-rose-50 border-rose-200 text-rose-900',
  invalid: 'bg-amber-50 border-amber-200 text-amber-900',
};

function ContractChecker() {
  const [startTime, setStartTime] = useState('12:00');
  const [duration, setDuration] = useState('60');
  const [blocked, setBlocked] = useState(false);
  const [result, setResult] = useState<ContractResult | null>(null);

  const handleCheck = () => {
    setResult(
      runContractCheck(startTime, Number(duration), blocked, CONTRACT_BOOKINGS, CONTRACT_NOW, CONTRACT_ROOM),
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mb-1">
        Single-room checker
      </h2>
      <p className="text-xs text-slate-500 mb-4">
        {CONTRACT_ROOM} · Demo current time: 08:00 (fixed so results are reproducible)
      </p>

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="contract-start" className="block text-sm font-semibold mb-1.5">
            Start Time
          </label>
          <div className="relative">
            <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="contract-start"
              type="text"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              placeholder="HH:MM"
              className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
          </div>
        </div>
        <div>
          <label htmlFor="contract-duration" className="block text-sm font-semibold mb-1.5">
            Duration (minutes)
          </label>
          <input
            id="contract-duration"
            type="number"
            min={0}
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
          />
        </div>
        <div>
          <label htmlFor="contract-status" className="block text-sm font-semibold mb-1.5">
            Room Status
          </label>
          <div className="relative">
            <Ban className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="contract-status"
              value={blocked ? 'blocked' : 'open'}
              onChange={(e) => setBlocked(e.target.value === 'blocked')}
              className="w-full appearance-none rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            >
              <option value="open">Open</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>
        </div>
      </div>

      <button
        onClick={handleCheck}
        className="mt-4 w-full sm:w-auto rounded-xl bg-sky-600 text-white font-semibold px-5 py-2.5 text-sm hover:bg-sky-700 active:bg-sky-800 transition-colors shadow-sm"
      >
        Check Slot
      </button>

      {result !== null && (
        <div className={`mt-4 rounded-xl border p-4 ${STATUS_STYLE[result.status]}`}>
          <div className="flex items-start gap-3">
            {result.status === 'available' ? (
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
            ) : result.status === 'unavailable' ? (
              <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
            )}
            <div className="min-w-0">
              <p className="font-semibold">
                {STATUS_LABEL[result.status]}
                <span className="ml-2 text-xs font-medium text-slate-500 align-middle">
                  {result.reasonCode}
                </span>
              </p>
              <p className="text-sm mt-0.5">{result.message}</p>
            </div>
          </div>
        </div>
      )}

      <p className="text-xs text-slate-500 mt-4">
        Existing bookings for {CONTRACT_ROOM}: 09:00–10:00 and 11:00–12:00. Fictional data; nothing is saved or modified.
      </p>
    </div>
  );
}

export default ContractChecker;
