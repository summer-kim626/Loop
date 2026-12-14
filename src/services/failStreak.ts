import { now } from '../lib/clock';
import { KEYS, read, write } from '../lib/storage';

export interface FailStreak {
  count: number;
  lastFailedAt: string | null;
}

export const SUGGEST_ALERT_AT = 3;

const isStreak = (v: unknown): v is FailStreak =>
  typeof v === 'object' && v !== null && typeof (v as FailStreak).count === 'number';

export function getFailStreak(): FailStreak {
  return read(KEYS.failStreak, isStreak, () => ({ count: 0, lastFailedAt: null }));
}

/** 시스템 실패(타임아웃 · 서버 오류)만 센다 (simulation-fallback design D1) */
export function recordSystemFailure(): FailStreak {
  const next = { count: getFailStreak().count + 1, lastFailedAt: new Date(now()).toISOString() };
  write(KEYS.failStreak, next);
  return next;
}

export function resetFailStreak(): void {
  write(KEYS.failStreak, { count: 0, lastFailedAt: null });
}
