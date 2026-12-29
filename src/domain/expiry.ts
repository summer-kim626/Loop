import { diffDays } from '../lib/clock';

export type BadgeTone = 'danger' | 'warning' | 'muted';

export interface ExpiryBadge {
  dday: number;
  text: string;
  tone: BadgeTone;
}

/** D-day 배지 (home-dashboard design D3) */
export function expiryBadge(expiresAt: string, today: string): ExpiryBadge {
  const dday = diffDays(today, expiresAt);
  if (dday < 0) return { dday, text: '기한 지남', tone: 'danger' };
  if (dday === 0) return { dday, text: 'D-day', tone: 'danger' };
  if (dday === 1) return { dday, text: 'D-1', tone: 'danger' };
  if (dday <= 3) return { dday, text: `D-${dday}`, tone: 'warning' };
  return { dday, text: `D-${dday}`, tone: 'muted' };
}
