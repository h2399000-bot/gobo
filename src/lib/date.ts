const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + deltaDays);
  return toDateKey(d);
}

export function getLast7DateKeys(anchorDateKey: string): string[] {
  const keys: string[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    keys.push(shiftDateKey(anchorDateKey, -i));
  }
  return keys;
}

export function formatKoreanDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const weekday = WEEKDAYS[d.getDay()];
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${weekday})`;
}

export function formatShortDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const weekday = WEEKDAYS[d.getDay()];
  return `${d.getMonth() + 1}/${d.getDate()}(${weekday})`;
}

export function formatMinutes(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (hours === 0) return `${rem}분`;
  if (rem === 0) return `${hours}시간`;
  return `${hours}시간 ${rem}분`;
}
