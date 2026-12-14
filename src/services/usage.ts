import { today } from '../lib/clock';
import { KEYS, read, write } from '../lib/storage';

export const DAILY_LIMIT = 3;

export interface DailyUsage {
  date: string;
  count: number;
}

const isUsage = (v: unknown): v is DailyUsage =>
  typeof v === 'object' && v !== null && typeof (v as DailyUsage).date === 'string' && typeof (v as DailyUsage).count === 'number';

/** 날짜가 바뀌었으면 0회로 본다 — 자정(KST) 초기화 (REQ-070) */
export function getUsage(): DailyUsage {
  const t = today();
  const u = read(KEYS.usage, isUsage, () => ({ date: t, count: 0 }));
  return u.date === t ? u : { date: t, count: 0 };
}

export function remainingToday(): number {
  return Math.max(0, DAILY_LIMIT - getUsage().count);
}

export function recordUsage(): void {
  const u = getUsage();
  write(KEYS.usage, { date: u.date, count: u.count + 1 });
}
