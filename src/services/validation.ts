import { INPUT_UNITS, type InputUnit } from '../data/types';
import type { PurchaseDraft } from './draft';
import type { SimulationInput } from '../domain/simulate';

export interface DraftErrors {
  name?: string;
  quantity?: string;
  unit?: string;
  price?: string;
}

export const MAX_PRICE = 1_000_000;

/** N-09 ① 입력 규칙 (REQ-030) — 빈 값은 오류 문구 없이 미완성으로만 본다 */
export function validateDraft(d: PurchaseDraft): { errors: DraftErrors; complete: boolean } {
  const errors: DraftErrors = {};
  const name = d.name.trim();
  if (name.length > 20) errors.name = '20자 이하로 넣어 주세요';
  if (d.quantity !== '') {
    const q = Number(d.quantity);
    if (!Number.isFinite(q) || q <= 0) errors.quantity = '0보다 큰 수를 넣어 주세요';
  }
  if (d.price !== '') {
    const p = Number(d.price);
    if (!Number.isInteger(p) || p < 0) errors.price = '0원 이상 정수로 넣어 주세요';
    else if (p > MAX_PRICE) errors.price = '1,000,000원 이하로 넣어 주세요';
  }
  if (d.unit !== null && !INPUT_UNITS.includes(d.unit as InputUnit)) errors.unit = '단위를 골라 주세요';
  const complete = name.length >= 1 && d.quantity !== '' && d.unit !== null && Object.keys(errors).length === 0;
  return { errors, complete };
}

export function draftToInput(d: PurchaseDraft, question?: string): SimulationInput {
  return {
    ingredientId: d.ingredientId,
    name: d.name.trim(),
    quantity: Number(d.quantity),
    unit: d.unit as InputUnit,
    price: d.price !== '' ? Number(d.price) : undefined,
    compareSmallPack: d.price !== '' && d.compareSmallPack,
    question,
  };
}
