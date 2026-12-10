import { useEffect, useRef, useState } from 'react';
import { Check, Pause, Play, RotateCcw, Trash2 } from 'lucide-react';
import { LIMITS, type PomodoroLog } from '../types';

interface PomodoroTimerProps {
  compact?: boolean;
  dateKey: string;
  logs: PomodoroLog[];
  onRecordSession: (label: string, focusMinutes: number) => Promise<void>;
  onDeleteSession: (id: string) => Promise<void>;
  onCopyToStudyLog: (log: PomodoroLog) => void;
}

type TimerMode = 'focus25' | 'focus15' | 'break5' | 'custom';

function playCompletionChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.45);
    });
  } catch {
    // Ignore audio context restriction
  }
}

export function PomodoroTimer({
  compact = false,
  dateKey,
  logs,
  onRecordSession,
  onDeleteSession,
  onCopyToStudyLog,
}: PomodoroTimerProps) {
  const [mode, setMode] = useState<TimerMode>('focus25');
  const [customMinutes, setCustomMinutes] = useState(25);
  const [label, setLabel] = useState('집중 타임');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [finishedBanner, setFinishedBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const endTimeRef = useRef<number | null>(null);
  const activeDurationMinutesRef = useRef<number>(25);

  function selectPreset(nextMode: TimerMode, mins: number) {
    setRunning(false);
    endTimeRef.current = null;
    setMode(nextMode);
    setFinishedBanner(null);
    const clamped = Math.max(LIMITS.POMO_MIN_MINUTES, Math.min(LIMITS.POMO_MAX_MINUTES, mins));
    activeDurationMinutesRef.current = clamped;
    setSecondsLeft(clamped * 60);
  }

  useEffect(() => {
    if (!running) return;
    endTimeRef.current = Date.now() + secondsLeft * 1000;

    const timer = window.setInterval(() => {
      if (!endTimeRef.current) return;
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(timer);
        setRunning(false);
        endTimeRef.current = null;
        playCompletionChime();
        if (mode !== 'break5') {
          const mins = activeDurationMinutesRef.current;
          setFinishedBanner(`${mins}분 집중 타이머가 끝났습니다.`);
          void onRecordSession(label.trim() || '집중 타이머', mins);
        } else {
          setFinishedBanner('휴식 시간이 끝났습니다. 다음 집중을 시작해 보세요.');
        }
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [running, mode, label, onRecordSession]);

  function handleReset() {
    setRunning(false);
    endTimeRef.current = null;
    setFinishedBanner(null);
    const mins =
      mode === 'focus25' ? 25 : mode === 'focus15' ? 15 : mode === 'break5' ? 5 : customMinutes;
    activeDurationMinutesRef.current = mins;
    setSecondsLeft(mins * 60);
  }

  async function handleSaveNow() {
    if (mode === 'break5') return;
    const totalSecs = activeDurationMinutesRef.current * 60;
    const elapsedMins = Math.max(1, Math.round((totalSecs - secondsLeft) / 60)) || activeDurationMinutesRef.current;
    setSaving(true);
    try {
      await onRecordSession(label.trim() || '집중 타이머', elapsedMins);
      setFinishedBanner(`${elapsedMins}분 뽀모도로 기록을 남겼습니다.`);
      handleReset();
    } finally {
      setSaving(false);
    }
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const totalForMode = activeDurationMinutesRef.current * 60;
  const progressPct = totalForMode > 0 ? Math.min(100, Math.round(((totalForMode - secondsLeft) / totalForMode) * 100)) : 0;

  const dayPomodoroLogs = logs.filter((item) => item.dateKey === dateKey);
  const totalPomodoroMinutes = dayPomodoroLogs.reduce((acc, cur) => acc + cur.focusMinutes, 0);

  return (
    <section className="bg-white border border-zinc-200 rounded-xl p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-zinc-900">뽀모도로 타이머</h2>
          <p className="mt-1 text-xs text-zinc-500">
            뽀모도로 타이머에서 기록한 시간은 공부 시간에 자동으로 합산되지 않습니다.
          </p>
        </div>
        <span className="text-xs font-mono-num text-zinc-600 whitespace-nowrap shrink-0">
          오늘 {dayPomodoroLogs.length}회 · {totalPomodoroMinutes}분
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5 p-1 bg-zinc-100 rounded-lg">
        <button
          type="button"
          onClick={() => selectPreset('focus25', 25)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'focus25' ? 'bg-white text-zinc-900 shadow-xs font-semibold' : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          25분 집중
        </button>
        <button
          type="button"
          onClick={() => selectPreset('focus15', 15)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'focus15' ? 'bg-white text-zinc-900 shadow-xs font-semibold' : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          15분 집중
        </button>
        <button
          type="button"
          onClick={() => selectPreset('break5', 5)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'break5' ? 'bg-white text-zinc-900 shadow-xs font-semibold' : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          5분 휴식
        </button>
        <button
          type="button"
          onClick={() => selectPreset('custom', customMinutes)}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
            mode === 'custom' ? 'bg-white text-zinc-900 shadow-xs font-semibold' : 'text-zinc-600 hover:text-zinc-900'
          }`}
        >
          직접 설정
        </button>
      </div>

      {mode === 'custom' && (
        <div className="mt-3 flex items-center gap-2">
          <label className="text-xs text-zinc-600 shrink-0">타이머 분:</label>
          <input
            type="number"
            min={LIMITS.POMO_MIN_MINUTES}
            max={LIMITS.POMO_MAX_MINUTES}
            value={customMinutes}
            onChange={(e) => {
              const val = Math.max(1, Math.min(180, Number(e.target.value) || 1));
              setCustomMinutes(val);
              if (!running) {
                activeDurationMinutesRef.current = val;
                setSecondsLeft(val * 60);
              }
            }}
            className="w-20 px-2.5 py-1.5 text-xs font-mono-num border border-zinc-300 rounded-md"
          />
          <span className="text-xs text-zinc-500">분</span>
        </div>
      )}

      <div className="mt-5 py-6 px-4 bg-[#F7F7F5] border border-zinc-200 rounded-xl text-center">
        <div className="text-5xl sm:text-6xl font-semibold font-mono-num tracking-tight text-zinc-900">
          {mm}:{ss}
        </div>
        <div className="mt-4 w-full h-1.5 bg-zinc-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              mode === 'break5' ? 'bg-amber-600' : 'bg-blue-800'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFinishedBanner(null);
              setRunning((prev) => !prev);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg transition-colors cursor-pointer min-h-[40px]"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? '일시정지' : '시작'}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer min-h-[40px]"
          >
            <RotateCcw className="w-4 h-4" />
            초기화
          </button>

          {mode !== 'break5' && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveNow}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-zinc-700 bg-white border border-zinc-200 hover:bg-zinc-100 disabled:opacity-50 rounded-lg transition-colors cursor-pointer min-h-[40px]"
            >
              <Check className="w-4 h-4" />
              완료 기록
            </button>
          )}
        </div>
      </div>

      {mode !== 'break5' && (
        <div className="mt-4">
          <input
            type="text"
            maxLength={LIMITS.POMODORO_LABEL_MAX}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="집중할 내용 (예: 수학 문제집)"
            className="w-full px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
          />
        </div>
      )}

      {finishedBanner && (
        <p className="mt-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2">
          {finishedBanner}
        </p>
      )}

      {!compact && (
        <div className="mt-6 pt-5 border-t border-zinc-100">
          <h3 className="text-sm font-semibold text-zinc-900">
            이 날의 뽀모도로 기록
          </h3>
          {dayPomodoroLogs.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">
              아직 완료한 뽀모도로 타이머 기록이 없습니다.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-100">
              {dayPomodoroLogs.map((item) => (
                <li
                  key={item.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-zinc-900 truncate">
                      {item.label}
                    </p>
                    <p className="text-xs text-zinc-500 font-mono-num">
                      {item.focusMinutes}분 집중 · 공부 시간 미합산
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCopyToStudyLog(item)}
                      className="px-2.5 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-50 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      공부 시간에 따로 기록
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteSession(item.id)}
                      aria-label="뽀모도로 기록 삭제"
                      className="p-1.5 text-zinc-400 hover:text-red-600 rounded-md cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
