import { getIngredient } from '../data/ingredients';
import type { InputUnit, InventoryLot, Storage } from '../data/types';
import { diffDays } from '../lib/clock';
import { autoExpiry } from './inventory';
import { toBase } from './units';

/** 담을 목록 항목 (inventory-registration design D5) */
export interface DraftItem {
  /** 목록 안 식별자 */
  key: string;
  ingredientId: string;
  /** 입력 단위 기준 수량. 직접 입력이 잘못되면 NaN */
  quantity: number;
  unit: InputUnit;
  storage: Storage;
  expiresAt: string | null;
  expiryMode: 'auto' | 'manual';
}

export interface RegisterDraft {
  purchasedAt: string;
  autoExpiry: boolean;
  items: DraftItem[];
}

export type ItemError = 'quantity' | 'expiry_missing' | 'no_guide' | 'expiry_before_purchase';

export const ITEM_ERROR_TEXT: Record<ItemError, string> = {
  quantity: '0보다 큰 수를 넣어 주세요',
  expiry_missing: '소비기한을 넣어 주세요',
  no_guide: '이 보관 방법은 평균 기한이 없어요. 직접 넣어 주세요',
  expiry_before_purchase: '구매일 이후 날짜를 골라 주세요',
};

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
  return { purchasedAt: today, autoExpiry: true, items: [] };
}

function autoFor(item: Pick<DraftItem, 'ingredientId' | 'storage'>, draft: Pick<RegisterDraft, 'purchasedAt' | 'autoExpiry'>): string | null {
  return draft.autoExpiry ? autoExpiry(item.ingredientId, item.storage, draft.purchasedAt) : null;
}

/** 새 항목: 첫 판매 단위 · 기본 보관 방법 · 자동 기한 (REQ-123 · REQ-124) */
export function newItem(ingredientId: string, draft: RegisterDraft, key: string): DraftItem {
  const ing = getIngredient(ingredientId);
  if (!ing) throw new Error(`unknown ingredient: ${ingredientId}`);
  const first = ing.salesUnits[0];
  const item: DraftItem = {
    key, ingredientId, quantity: first.quantity, unit: first.unit, storage: ing.defaultStorage, expiresAt: null, expiryMode: 'auto',
  };
  return { ...item, expiresAt: autoFor(item, draft) };
}

/** 담기: 이미 있으면 수량 한 단계 증가, 없으면 맨 아래에 추가 (REQ-121 · REQ-122) */
export function addOrBump(draft: RegisterDraft, ingredientId: string, key: string): RegisterDraft {
  const existing = draft.items.find((i) => i.ingredientId === ingredientId);
  if (existing) return mapItem(draft, existing.key, (i) => stepQuantity(i, 1));
  return { ...draft, items: [...draft.items, newItem(ingredientId, draft, key)] };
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

/** 자동 기한 항목만 다시 계산한다. 직접 넣은 기한은 유지 (REQ-124 · REQ-125) */
function recalc(draft: RegisterDraft): RegisterDraft {
  return { ...draft, items: draft.items.map((i) => (i.expiryMode === 'auto' ? { ...i, expiresAt: autoFor(i, draft) } : i)) };
}

export function updateItem(draft: RegisterDraft, key: string, fn: (i: DraftItem) => DraftItem): RegisterDraft {
  return mapItem(draft, key, fn);
}

/** 직접 입력 수량: 잘못된 값은 NaN으로 두어 오류로 표시한다 (REQ-123) */
export function setQuantity(draft: RegisterDraft, key: string, text: string): RegisterDraft {
  const n = text.trim() === '' ? Number.NaN : Number(text);
  return mapItem(draft, key, (i) => ({ ...i, quantity: Number.isFinite(n) ? round2(n) : Number.NaN }));
}

export function setStorage(draft: RegisterDraft, key: string, storage: Storage): RegisterDraft {
  return recalc(mapItem(draft, key, (i) => ({ ...i, storage })));
}

export function setPurchasedAt(draft: RegisterDraft, purchasedAt: string): RegisterDraft {
  return recalc({ ...draft, purchasedAt });
}

export function setAutoExpiry(draft: RegisterDraft, on: boolean): RegisterDraft {
  return recalc({ ...draft, autoExpiry: on });
}

export function setManualExpiry(draft: RegisterDraft, key: string, date: string): RegisterDraft {
  return mapItem(draft, key, (i) => ({ ...i, expiresAt: date || null, expiryMode: 'manual' }));
}

export function removeItem(draft: RegisterDraft, key: string): RegisterDraft {
  return { ...draft, items: draft.items.filter((i) => i.key !== key) };
}

export function itemError(item: DraftItem, draft: Pick<RegisterDraft, 'purchasedAt' | 'autoExpiry'>): ItemError | null {
  if (!(Number.isFinite(item.quantity) && item.quantity > 0)) return 'quantity';
  if (item.expiresAt === null) {
    const noGuide = item.expiryMode === 'auto' && draft.autoExpiry
      && autoExpiry(item.ingredientId, item.storage, draft.purchasedAt) === null;
    return noGuide ? 'no_guide' : 'expiry_missing';
  }
  if (item.expiresAt < draft.purchasedAt) return 'expiry_before_purchase';
  return null;
}

export function invalidCount(draft: RegisterDraft): number {
  return draft.items.filter((i) => itemError(i, draft) !== null).length;
}

/** "소비기한 12월 20일까지 · 약 5일" — 기간은 구매일부터 센다(Figma 9:173 표기) (REQ-124) */
export function expiryText(expiresAt: string, purchasedAt: string): string {
  const [, m, d] = expiresAt.split('-').map(Number);
  const days = diffDays(purchasedAt, expiresAt);
  const span = days >= 14 ? `약 ${Math.round(days / 7)}주` : `약 ${Math.max(0, days)}일`;
  return `소비기한 ${m}월 ${d}일까지 · ${span}`;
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
    if (!ing) return null;
    const c = toBase(ing, item.quantity, item.unit);
    if (!c.ok) return null;
    lots.push({
      id: newId(),
      ingredientId: item.ingredientId,
      quantityBase: c.quantityBase,
      displayLabel: quantityLabel(item),
      purchasedAt: draft.purchasedAt,
      storage: item.storage,
      expiresAt: item.expiresAt!,
      expiryUserSet: item.expiryMode === 'manual',
    });
  }
  return lots;
}
