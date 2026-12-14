import { diffDays } from '../lib/clock';
import type { ConsumptionLog, Ingredient, Profile } from '../data/types';

export const HISTORY_MIN_DAYS = 28;

export interface PortionBasis {
  /** 한 끼 사용량 (기본 단위) */
  portionBase: number;
  /** 집밥 한 끼 중 이 재료를 쓰는 비율 (0~1) */
  useRate: number;
  weeklyHomeMeals: number;
  /** 소비 이력 4주 미만 → 1인 가구 평균 기준 (REQ-012) */
  averageBased: boolean;
  portionOverridden: boolean;
}

/** 한 끼 사용량: 수정값 → 이력(≥ 4주) → 평균 (REQ-012) */
export function resolvePortion(ingredient: Ingredient, profile: Profile, logs: ConsumptionLog[], today: string): PortionBasis {
  const mine = logs.filter((l) => l.ingredientId === ingredient.id && diffDays(l.date, today) >= 0);
  const earliest = mine.reduce<string | null>((min, l) => (min === null || l.date < min ? l.date : min), null);
  const spanDays = earliest ? diffDays(earliest, today) : 0;
  const historyBased = mine.length > 0 && spanDays >= HISTORY_MIN_DAYS;
  const weekly = Math.max(1, profile.weeklyHomeMeals);

  let portion = ingredient.avgPortionBase;
  let rate = ingredient.avgUseRate;
  if (historyBased) {
    portion = mine.reduce((s, l) => s + l.amountBase, 0) / mine.length;
    const usesPerWeek = mine.length / (spanDays / 7);
    rate = Math.min(1, usesPerWeek / weekly);
  }
  const override = profile.portionOverrides[ingredient.id];
  const portionOverridden = typeof override === 'number' && override > 0;
  if (portionOverridden) portion = override;

  return { portionBase: portion, useRate: rate, weeklyHomeMeals: weekly, averageBased: !historyBased, portionOverridden };
}
