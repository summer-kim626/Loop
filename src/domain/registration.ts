import { getIngredient } from '../data/ingredients';
import { STORAGE_LABEL, type InputUnit, type InventoryLot, type Storage } from '../data/types';
import { diffDays } from '../lib/clock';
import { autoExpiry, stockStorage } from './inventory';
import { toBase } from './units';

/** 담을 목록 항목. 보관 방법과 소비기한은 재료와 구매일로 계산한다 (simplify-inventory-registration design D4) */
export interface DraftItem {
  /** 목록 안 식별자 */
  key: string;
  ingredientId: string;
  /** 입력 단위 기준 수량. 직접 입력이 잘못되면 NaN */
  quantity: number;
  unit: InputUnit;
}

export interface RegisterDraft {
  purchasedAt: string;
  items: DraftItem[];
}

export const QUANTITY_ERROR_TEXT = '0보다 큰 수를 넣어 주세요';

/** 자주 사는 재료 8개 — Figma 9:173 순서, 칸 이름은 Figma 짧은 이름 (REQ-122 · design D2) */
export const FREQUENT: { ingredientId: string; label: string }[] = [
  { ingredientId: 'egg', label: '계란' },
  { ingredientId: 'green_onion', label: '대파' },
  { ingredientId: 'tofu', label: '두부' },
  { ingredientId: 'milk', label: '우유' },
  { ingredientId: 'pork', label: '돼지고기' },
  { ingredientId: 'enoki', label: '버섯' },
  { ingredientId: 'carrot', label: '당근' },
  { ingredientId: 'cabbage', label: '양배추' },
];

/** 단위별 스테퍼 한 단계 = 최소값 (design D4) */
export function stepOf(unit: InputUnit): number {
  if (unit === 'g' || unit === 'ml') return 100;
  if (unit === 'kg' || unit === 'L') return 0.5;
  return 1;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function emptyDraft(today: string): RegisterDraft {
  return { purchasedAt: today, items: [] };
}

/** 재고에 담을 때의 보관 방법과 자동 소비기한 (REQ-124 · REQ-129) */
export function autoStock(ingredientId: string, purchasedAt: string): { storage: Storage; expiresAt: string } | null {
  const ing = getIngredient(ingredientId);
  if (!ing) return null;
  const storage = stockStorage(ing);
  const expiresAt = autoExpiry(ingredientId, storage, purchasedAt);
  return expiresAt ? { storage, expiresAt } : null;
}

/** 새 항목: 첫 판매 단위 (REQ-123) */
export function newItem(ingredientId: string, key: string): DraftItem {
  const ing = getIngredient(ingredientId);
  if (!ing) throw new Error(`unknown ingredient: ${ingredientId}`);
  const first = ing.salesUnits[0];
  return { key, ingredientId, quantity: first.quantity, unit: first.unit };
}

/** 담기: 이미 있으면 수량 한 단계 증가, 없으면 맨 아래에 추가 (REQ-121 · REQ-122) */
export function addOrBump(draft: RegisterDraft, ingredientId: string, key: string): RegisterDraft {
  const existing = draft.items.find((i) => i.ingredientId === ingredientId);
  if (existing) return mapItem(draft, existing.key, (i) => stepQuantity(i, 1));
  return { ...draft, items: [...draft.items, newItem(ingredientId, key)] };
}

/** 스테퍼: 한 단계씩, 한 단계보다 작게는 못 줄임 (REQ-123 · design D4) */
export function stepQuantity(item: DraftItem, dir: 1 | -1): DraftItem {
  const step = stepOf(item.unit);
  const base = Number.isFinite(item.quantity) ? item.quantity : step;
  return { ...item, quantity: Math.max(step, round2(base + dir * step)) };
}

export function canDecrease(item: DraftItem): boolean {
  return Number.isFinite(item.quantity) && item.quantity > stepOf(item.unit);
}

function mapItem(draft: RegisterDraft, key: string, fn: (i: DraftItem) => DraftItem): RegisterDraft {
  return { ...draft, items: draft.items.map((i) => (i.key === key ? fn(i) : i)) };
}

export function updateItem(draft: RegisterDraft, key: string, fn: (i: DraftItem) => DraftItem): RegisterDraft {
  return mapItem(draft, key, fn);
}

/** 직접 입력 수량: 잘못된 값은 NaN으로 두어 오류로 표시한다 (REQ-123) */
export function setQuantity(draft: RegisterDraft, key: string, text: string): RegisterDraft {
  const n = text.trim() === '' ? Number.NaN : Number(text);
  return mapItem(draft, key, (i) => ({ ...i, quantity: Number.isFinite(n) ? round2(n) : Number.NaN }));
}

/** 구매일은 모든 항목에 같이 적용되고 기한도 따라 바뀐다 (REQ-125) */
export function setPurchasedAt(draft: RegisterDraft, purchasedAt: string): RegisterDraft {
  return { ...draft, purchasedAt };
}

export function removeItem(draft: RegisterDraft, key: string): RegisterDraft {
  return { ...draft, items: draft.items.filter((i) => i.key !== key) };
}

export function isValidItem(item: DraftItem): boolean {
  return Number.isFinite(item.quantity) && item.quantity > 0;
}

export function invalidCount(draft: RegisterDraft): number {
  return draft.items.filter((i) => !isValidItem(i)).length;
}

/** "냉장 기준 약 5일 · 12월 20일까지" — 기간은 구매일부터 센다 (REQ-124) */
export function expiryText(storage: Storage, expiresAt: string, purchasedAt: string): string {
  const [, m, d] = expiresAt.split('-').map(Number);
  const days = diffDays(purchasedAt, expiresAt);
  const span = days >= 14 ? `약 ${Math.round(days / 7)}주` : `약 ${days}일`;
  return `${STORAGE_LABEL[storage]} 기준 ${span} · ${m}월 ${d}일까지`;
}

export function quantityLabel(item: Pick<DraftItem, 'quantity' | 'unit'>): string {
  return `${round2(item.quantity)}${item.unit}`;
}

/**
 * 담을 목록 → 재고 구매 건. 항목마다 한 건, 기존 재고와 합치지 않는다 (REQ-126 · P-03 · P-06).
 * 잘못된 항목이 있으면 null.
 */
export function toLots(draft: RegisterDraft, newId: () => string): InventoryLot[] | null {
  if (draft.items.length === 0 || invalidCount(draft) > 0) return null;
  const lots: InventoryLot[] = [];
  for (const item of draft.items) {
    const ing = getIngredient(item.ingredientId);
    const auto = autoStock(item.ingredientId, draft.purchasedAt);
    if (!ing || !auto) return null;
    const c = toBase(ing, item.quantity, item.unit);
    if (!c.ok) return null;
    lots.push({
      id: newId(),
      ingredientId: item.ingredientId,
      quantityBase: c.quantityBase,
      displayLabel: quantityLabel(item),
      purchasedAt: draft.purchasedAt,
      ...auto,
      expiryUserSet: false,
    });
  }
  return lots;
}
