import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { LIMITS, SUBJECTS, type Role, type Subject } from '../types';

interface StudyLogModalProps {
  isOpen: boolean;
  dateKey: string;
  defaultRole: Role;
  initialSubject?: Subject;
  initialMinutes?: number;
  initialMemo?: string;
  onClose: () => void;
  onSubmit: (payload: {
    subject: Subject;
    minutes: number;
    memo: string;
    dateKey: string;
  }) => Promise<void>;
}

export function StudyLogModal({
  isOpen,
  dateKey,
  initialSubject = '수학',
  initialMinutes = 30,
  initialMemo = '',
  onClose,
  onSubmit,
}: StudyLogModalProps) {
  const [subject, setSubject] = useState<Subject>(initialSubject);
  const [minutes, setMinutes] = useState<number>(initialMinutes);
  const [memo, setMemo] = useState<string>(initialMemo);
  const [selectedDate, setSelectedDate] = useState<string>(dateKey);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        subject,
        minutes,
        memo,
        dateKey: selectedDate,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-950/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-log-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-zinc-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100">
          <h2 id="study-log-modal-title" className="text-lg font-bold text-zinc-900">
            공부 시간 기록하기
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-2 text-zinc-500 hover:text-zinc-900 rounded-lg hover:bg-zinc-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-800 mb-2">과목</label>
            <div className="grid grid-cols-4 gap-1.5">
              {SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubject(subj)}
                  className={`py-2 px-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    subject === subj
                      ? 'border-blue-800 bg-blue-50 text-blue-900 font-semibold'
                      : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-800 mb-2">
              공부 시간 (분)
            </label>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {[15, 25, 30, 45, 60].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setMinutes(preset)}
                  className={`px-3 py-1.5 text-xs font-mono-num font-medium rounded-lg border cursor-pointer ${
                    minutes === preset
                      ? 'border-blue-800 bg-blue-50 text-blue-900'
                      : 'border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  {preset}분
                </button>
              ))}
            </div>
            <input
              type="number"
              required
              min={LIMITS.LOG_MIN_MINUTES}
              max={LIMITS.LOG_MAX_MINUTES}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-800 mb-1.5">날짜</label>
            <input
              type="date"
              required
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-mono-num bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-800 mb-1.5">
              공부 내용 메모 (선택)
            </label>
            <input
              type="text"
              maxLength={LIMITS.MEMO_MAX}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="예: 분수의 나눗셈 12쪽까지 풀기"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-zinc-700 bg-zinc-100 hover:bg-zinc-200 rounded-lg cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? '저장 중...' : '기록 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
