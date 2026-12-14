import { diffDays } from '../lib/clock';
import type { InventoryLot } from '../data/types';

export const EXPIRING_WINDOW_DAYS = 7;
export const EXPIRING_MAX = 3;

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

/** 기한 임박 재료 최대 3개 — 기한 지남(오래된 순) → D-day 작은 순, 7일 이내 (REQ-021) */
export function expiringLots(inventory: InventoryLot[], today: string): { lot: InventoryLot; badge: ExpiryBadge }[] {
  return inventory
    .map((lot) => ({ lot, badge: expiryBadge(lot.expiresAt, today) }))
    .filter(({ badge }) => badge.dday <= EXPIRING_WINDOW_DAYS)
    .sort((a, b) => a.badge.dday - b.badge.dday)
    .slice(0, EXPIRING_MAX);
}
