import { KEYS, read, remove, write } from '../lib/storage';
import type { InputUnit } from '../data/types';

/** 입력 화면 폼 상태 (purchase-input design D1) */
export interface PurchaseDraft {
  name: string;
  ingredientId: string | null;
  quantity: string;
  unit: InputUnit | null;
  price: string;
  compareSmallPack: boolean;
  smallPackTouched: boolean;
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
