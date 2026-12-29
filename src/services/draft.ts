import { KEYS, read, remove, write } from '../lib/storage';
import type { Ingredient, InputUnit } from '../data/types';
import { defaultUnit, supportedUnits } from '../domain/units';

/** 입력 화면 폼 상태 (purchase-input design D1) */
export interface PurchaseDraft {
  name: string;
  ingredientId: string | null;
  quantity: string;
  unit: InputUnit | null;
  price: string;
  compareSmallPack: boolean;
  smallPackTouched: boolean;
  /** 화면 판단에 쓰지 않는다. 이전 초안과 형식을 맞추려고 남긴다 (improve-ingredient-autocomplete design D4) */
  selectedChip: string | null;
}

export const EMPTY_DRAFT: PurchaseDraft = {
  name: '', ingredientId: null, quantity: '', unit: null, price: '',
  compareSmallPack: false, smallPackTouched: false, selectedChip: null,
};

function isDraft(v: unknown): v is PurchaseDraft {
  return typeof v === 'object' && v !== null && typeof (v as PurchaseDraft).name === 'string'
    && typeof (v as PurchaseDraft).quantity === 'string' && typeof (v as PurchaseDraft).price === 'string';
}

export function loadDraft(): PurchaseDraft {
  return { ...EMPTY_DRAFT, ...read(KEYS.draft, isDraft, () => ({ ...EMPTY_DRAFT })) };
}

export function saveDraft(d: PurchaseDraft): void {
  write(KEYS.draft, d, false);
}

export function clearDraft(): void {
  remove(KEYS.draft);
}

export function isDraftEmpty(d: PurchaseDraft): boolean {
  return !d.name.trim() && !d.quantity && !d.unit && !d.price;
}

/** 이름 입력 · 재료 선택에 맞춰 단위와 수량을 정한다 (REQ-153) */
export function withIngredient(d: PurchaseDraft, name: string, ingredient: Ingredient | undefined): PurchaseDraft {
  const next = { ...d, name, ingredientId: ingredient?.id ?? null };
  if (next.ingredientId === d.ingredientId) return next;
  if (!ingredient) return d.quantity === '' ? { ...next, unit: null } : next;
  const unit = defaultUnit(ingredient);
  if (d.quantity === '' || d.unit === null) return { ...next, unit };
  // 500g이 500개가 되지 않게, 계산할 수 없는 단위면 수량을 비운다
  return supportedUnits(ingredient).includes(d.unit) ? next : { ...next, unit, quantity: '' };
}
