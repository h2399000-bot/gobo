import { formatMinutes, formatShortDate, getLast7DateKeys } from '../lib/date';
import { SUBJECTS, type StudyLog, type Subject } from '../types';

interface WeeklyChartProps {
  anchorDateKey: string;
  dailyGoalMinutes: number;
  studyLogs: StudyLog[];
  onSelectDate: (dateKey: string) => void;
}

export function WeeklyChart({
  anchorDateKey,
  dailyGoalMinutes,
  studyLogs,
  onSelectDate,
}: WeeklyChartProps) {
  const days = getLast7DateKeys(anchorDateKey);
  const dailyTotals = days.map((dk) => {
    const mins = studyLogs
      .filter((log) => log.dateKey === dk)
      .reduce((sum, log) => sum + log.minutes, 0);
    return { dateKey: dk, minutes: mins };
  });

  const weekTotalMinutes = dailyTotals.reduce((acc, d) => acc + d.minutes, 0);
  const activeDaysCount = dailyTotals.filter((d) => d.minutes > 0).length;
  const goalMetDaysCount = dailyTotals.filter((d) => d.minutes >= dailyGoalMinutes).length;
  const maxY = Math.max(
    dailyGoalMinutes * 1.2,
    ...dailyTotals.map((d) => d.minutes),
    60,
  );

  // Subject breakdown across the 7 days
  const weekSet = new Set(days);
  const weekLogs = studyLogs.filter((l) => weekSet.has(l.dateKey));
  const subjectStats = SUBJECTS.map((subj: Subject) => {
    const items = weekLogs.filter((l) => l.subject === subj);
    const mins = items.reduce((s, l) => s + l.minutes, 0);
    return {
      subject: subj,
      minutes: mins,
      count: items.length,
      pct: weekTotalMinutes > 0 ? Math.round((mins / weekTotalMinutes) * 100) : 0,
    };
  })
    .filter((s) => s.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);

  const goalLineBottomPct = Math.min(95, Math.round((dailyGoalMinutes / maxY) * 100));

  return (
    <div className="space-y-6">
      <section className="bg-white border border-zinc-200 rounded-xl p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-zinc-100">
          <div>
            <h2 className="text-lg font-bold text-zinc-900">최근 7일 공부 시간 흐름</h2>
            <p className="mt-1 text-xs text-zinc-500">
              날짜 막대를 누르면 해당 날짜 공책으로 이동합니다. (직접 기록한 공부 시간 기준)
            </p>
          </div>
          <div className="flex items-center gap-6 text-right">
            <div>
              <p className="text-xs text-zinc-500">주간 누적</p>
              <p className="text-lg font-bold font-mono-num text-zinc-900">
                {formatMinutes(weekTotalMinutes)}
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">목표 달성일</p>
              <p className="text-lg font-bold font-mono-num text-blue-800">
                {goalMetDaysCount} / 7일
              </p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">공부한 날</p>
              <p className="text-lg font-bold font-mono-num text-zinc-900">
                {activeDaysCount}일
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 relative h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6 pb-2">
          <div
            className="absolute left-0 right-0 border-t border-dashed border-amber-500/80 pointer-events-none flex justify-end"
            style={{ bottom: `calc(${goalLineBottomPct}% * 0.78 + 28px)` }}
          >
            <span className="-mt-5 text-[11px] font-mono-num text-amber-700 bg-white px-1">
              목표 {dailyGoalMinutes}분
            </span>
          </div>

          {dailyTotals.map((day) => {
            const heightPct = Math.max(2, Math.round((day.minutes / maxY) * 100));
            const isSelected = day.dateKey === anchorDateKey;
            const reachedGoal = day.minutes >= dailyGoalMinutes;

            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => onSelectDate(day.dateKey)}
                className="flex-1 h-full flex flex-col items-center justify-end group cursor-pointer"
              >
                <span className="text-xs font-mono-num text-zinc-600 mb-1.5">
                  {day.minutes > 0 ? `${day.minutes}m` : '-'}
                </span>
                <div className="w-full max-w-[44px] h-[78%] flex items-end justify-center">
                  <div
                    className={`w-full rounded-t-md transition-colors ${
                      reachedGoal
                        ? 'bg-emerald-600 group-hover:bg-emerald-700'
                        : isSelected
                          ? 'bg-blue-800 group-hover:bg-blue-900'
                          : day.minutes > 0
                            ? 'bg-zinc-300 group-hover:bg-zinc-400'
                            : 'bg-zinc-100'
                    }`}
                    style={{ height: `${day.minutes > 0 ? heightPct : 4}%` }}
                  />
                </div>
                <span
                  className={`mt-2 text-xs font-mono-num whitespace-nowrap ${
                    isSelected ? 'font-bold text-blue-800' : 'text-zinc-500'
                  }`}
                >
                  {formatShortDate(day.dateKey)}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-white border border-zinc-200 rounded-xl p-6">
        <h3 className="text-base font-bold text-zinc-900">과목별 공부 시간 (최근 7일)</h3>
        {subjectStats.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">
            최근 7일간 기록된 공부 시간이 없습니다. 오늘 공책에서 공부 시간을 기록해 보세요.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-zinc-200 text-xs text-zinc-500">
                  <th className="py-2.5 font-medium">과목</th>
                  <th className="py-2.5 font-medium text-right">기록 횟수</th>
                  <th className="py-2.5 font-medium text-right">총 시간</th>
                  <th className="py-2.5 font-medium text-right">비중</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {subjectStats.map((row) => (
                  <tr key={row.subject} className="hover:bg-zinc-50/70">
                    <td className="py-3 font-medium text-zinc-900">{row.subject}</td>
                    <td className="py-3 text-right font-mono-num text-zinc-600">{row.count}회</td>
                    <td className="py-3 text-right font-mono-num font-medium text-zinc-900">
                      {formatMinutes(row.minutes)}
                    </td>
                    <td className="py-3 text-right font-mono-num text-zinc-600">{row.pct}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
