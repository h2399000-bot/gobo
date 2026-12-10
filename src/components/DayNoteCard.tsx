import { useEffect, useState, type FormEvent } from 'react';
import { Award, Heart, Sparkles, Star } from 'lucide-react';
import { LIMITS, type DayNote, type Mood, type Stamp } from '../types';

interface DayNoteCardProps {
  dateKey: string;
  parentName: string;
  childName: string;
  note: DayNote | null;
  onSave: (payload: {
    childMood: Mood;
    childReflection: string;
    parentPraise: string;
    stamp: Stamp;
  }) => Promise<void>;
}

const MOODS: { id: Mood; label: string }[] = [
  { id: 'great', label: '아주 좋음' },
  { id: 'good', label: '좋음' },
  { id: 'okay', label: '보통' },
  { id: 'tired', label: '피곤함' },
];

const STAMPS: { id: Stamp; label: string }[] = [
  { id: 'none', label: '도장 없음' },
  { id: 'star', label: '참 잘했어요' },
  { id: 'heart', label: '최고예요' },
  { id: 'clap', label: '응원해요' },
  { id: 'trophy', label: '목표 달성' },
];

export function DayNoteCard({
  dateKey,
  parentName,
  childName,
  note,
  onSave,
}: DayNoteCardProps) {
  const [childMood, setChildMood] = useState<Mood>(note?.childMood ?? 'good');
  const [childReflection, setChildReflection] = useState(note?.childReflection ?? '');
  const [parentPraise, setParentPraise] = useState(note?.parentPraise ?? '');
  const [stamp, setStamp] = useState<Stamp>(note?.stamp ?? 'none');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setChildMood(note?.childMood ?? 'good');
    setChildReflection(note?.childReflection ?? '');
    setParentPraise(note?.parentPraise ?? '');
    setStamp(note?.stamp ?? 'none');
    setSavedNotice(false);
  }, [dateKey, note]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSave({
        childMood,
        childReflection,
        parentPraise,
        stamp,
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2200);
    } finally {
      setSaving(false);
    }
  }

  function renderStampIcon(s: Stamp) {
    if (s === 'star') return <Star className="w-4 h-4 text-amber-600" />;
    if (s === 'heart') return <Heart className="w-4 h-4 text-rose-600" />;
    if (s === 'clap') return <Sparkles className="w-4 h-4 text-blue-700" />;
    if (s === 'trophy') return <Award className="w-4 h-4 text-emerald-700" />;
    return null;
  }

  return (
    <section className="bg-white border border-zinc-200 rounded-xl p-6">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100">
        <h2 className="text-lg font-bold text-zinc-900">하루 한 줄 &amp; 칭찬 도장</h2>
        {stamp !== 'none' && (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-800">
            {renderStampIcon(stamp)}
            {STAMPS.find((s) => s.id === stamp)?.label}
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-5">
        <div>
          <label className="block text-xs font-medium text-zinc-500 mb-2">
            {childName}의 오늘 기분
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {MOODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setChildMood(m.id)}
                className={`py-2 px-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  childMood === m.id
                    ? 'border-blue-800 bg-blue-50 text-blue-900 font-semibold'
                    : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-zinc-800 mb-1.5">
            {childName}의 오늘 한 줄
          </label>
          <textarea
            rows={2}
            maxLength={LIMITS.NOTE_MAX}
            value={childReflection}
            onChange={(e) => setChildReflection(e.target.value)}
            placeholder="오늘 공부는 어땠나요? 잘한 점이나 기억에 남는 내용을 적어 보세요."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800 resize-none"
          />
        </div>

        <div className="pt-4 border-t border-zinc-100">
          <label className="block text-sm font-medium text-zinc-800 mb-1.5">
            {parentName}의 격려 한마디
          </label>
          <textarea
            rows={2}
            maxLength={LIMITS.NOTE_MAX}
            value={parentPraise}
            onChange={(e) => setParentPraise(e.target.value)}
            placeholder="아이에게 전하고 싶은 칭찬이나 응원을 남겨 주세요."
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-800/20 focus:border-blue-800 resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-500 mb-2">
            오늘의 칭찬 도장
          </label>
          <div className="flex flex-wrap gap-1.5">
            {STAMPS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStamp(s.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  stamp === s.id
                    ? 'border-blue-800 bg-blue-50 text-blue-900 font-semibold'
                    : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                }`}
              >
                {renderStampIcon(s.id)}
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-xs text-emerald-700 font-medium">
            {savedNotice ? '저장되었습니다.' : ''}
          </span>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-800 hover:bg-blue-900 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {saving ? '저장 중...' : '하루 기록 저장'}
          </button>
        </div>
      </form>
    </section>
  );
}
