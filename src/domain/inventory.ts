import { getIngredient } from '../data/ingredients';
import type { ConsumptionLog, Ingredient, InventoryLot, Profile, Storage } from '../data/types';
import { addDays, diffDays } from '../lib/clock';
import { baseUnitLabel, formatBase } from '../lib/format';
import { expiryBadge, type ExpiryBadge } from './expiry';
import { resolvePortion } from './portion';

/** 기한 임박 = D-day ~ D-3 (fridge-inventory design D4) */
export const URGENT_MAX_DAYS = 3;

export type InventoryFilter = 'all' | 'urgent' | 'expired';

export interface LotRow {
  lot: InventoryLot;
  badge: ExpiryBadge;
}

/** 전체 재고를 기한 지남(오래된 순) → D-day 작은 순으로 (REQ-090) */
export function sortedLots(inventory: InventoryLot[], today: string): LotRow[] {
  return inventory
    .map((lot) => ({ lot, badge: expiryBadge(lot.expiresAt, today) }))
    .sort((a, b) => a.badge.dday - b.badge.dday);
}

export function matchesFilter(dday: number, filter: InventoryFilter): boolean {
  if (filter === 'expired') return dday < 0;
  if (filter === 'urgent') return dday >= 0 && dday <= URGENT_MAX_DAYS;
  return true;
}

export function filterCounts(rows: LotRow[]): Record<InventoryFilter, number> {
  return {
    all: rows.length,
    urgent: rows.filter((r) => matchesFilter(r.badge.dday, 'urgent')).length,
    expired: rows.filter((r) => matchesFilter(r.badge.dday, 'expired')).length,
  };
}

/** 기한이 지나지 않은 재료 종류 수 — 홈 "냉장고 재료" 지표와 같은 계산 */
export function freshKinds(inventory: InventoryLot[], today: string): number {
  return new Set(inventory.filter((l) => diffDays(today, l.expiresAt) >= 0).map((l) => l.ingredientId)).size;
}

/** 상세 신선도 글자 (REQ-092 · design D4) */
export function freshnessLabel(dday: number): string {
  if (dday < 0) return '기한 지남';
  if (dday <= URGENT_MAX_DAYS) return '곧 먹어야 해요';
  return '여유 있어요';
}

/** 남은 양 끼니: ⌊양 ÷ 1끼 사용량⌋, 최소 1 (홈 · 상세 공통, design D7) */
export function lotMeals(lot: InventoryLot, profile: Profile, logs: ConsumptionLog[], today: string): number {
  const ing = getIngredient(lot.ingredientId);
  if (!ing) return 1;
  const portion = resolvePortion(ing, profile, logs, today).portionBase;
  return Math.max(1, Math.floor(lot.quantityBase / portion + 1e-6));
}

/** 재고에 담을 때 · 결과에 보여 줄 때의 보관 가정: 기본 보관 방법, 기본이 냉동이면 냉장 (REQ-129) */
export function stockStorage(ingredient: Ingredient): Storage {
  return ingredient.defaultStorage === 'freezer' ? 'fridge' : ingredient.defaultStorage;
}

/** 보관 방법의 평균 기한(가이드 짧은 값)으로 계산한 소비기한. 가이드가 없으면 null (P-04) */
export function autoExpiry(ingredientId: string, storage: Storage, purchasedAt: string): string | null {
  const range = getIngredient(ingredientId)?.shelfLifeDays[storage];
  return range ? addDays(purchasedAt, range[0]) : null;
}

export interface LotEdit {
  quantityBase: number;
  storage: Storage;
  expiresAt: string;
  /** 사용자가 소비기한 입력란을 직접 바꿨는지 */
  expiryEdited: boolean;
}

/** 수정 입력 검증: 양 > 0, 기한은 날짜 형식이고 구매일 이상 (REQ-093) */
export function isValidEdit(edit: Pick<LotEdit, 'quantityBase' | 'expiresAt'>, purchasedAt: string): boolean {
  return Number.isFinite(edit.quantityBase) && edit.quantityBase > 0
    && /^\d{4}-\d{2}-\d{2}$/.test(edit.expiresAt) && edit.expiresAt >= purchasedAt;
}

/** 재고 한 건 수정 (REQ-093 · design D5) */
export function updateLot(inventory: InventoryLot[], lotId: string, edit: LotEdit): InventoryLot[] {
  return inventory.map((lot) => {
    if (lot.id !== lotId) return lot;
    const unit = getIngredient(lot.ingredientId)?.baseUnit ?? 'g';
    return {
      ...lot,
      quantityBase: edit.quantityBase,
      displayLabel: Number.isInteger(edit.quantityBase)
        ? formatBase(edit.quantityBase, unit)
        : `${Math.round(edit.quantityBase * 100) / 100}${baseUnitLabel(unit)}`,
      storage: edit.storage,
      expiresAt: edit.expiresAt,
      expiryUserSet: lot.expiryUserSet || edit.expiryEdited,
    };
  });
}

/** 재고 한 건 삭제 — 소비 이력에는 남기지 않는다 (REQ-094 · design D6) */
export function removeLot(inventory: InventoryLot[], lotId: string): InventoryLot[] {
  return inventory.filter((lot) => lot.id !== lotId);
}

/** 남은 기한 비율: (기한 − 오늘) ÷ (기한 − 구매일), 0 ~ 1 (REQ-090 · design D11) */
export function remainingRatio(lot: Pick<InventoryLot, 'purchasedAt' | 'expiresAt'>, today: string): number {
  const left = diffDays(today, lot.expiresAt);
  if (left < 0) return 0;
  const total = diffDays(lot.purchasedAt, lot.expiresAt);
  if (total <= 0) return 1;
  return Math.min(1, left / total);
}
