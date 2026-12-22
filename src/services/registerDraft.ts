import { getIngredient } from '../data/ingredients';
import { emptyDraft, setPurchasedAt, type DraftItem, type RegisterDraft } from '../domain/registration';
import { KEYS, read, remove, write } from '../lib/storage';

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

function isItem(v: unknown): v is DraftItem {
  return isObj(v) && typeof v.key === 'string' && typeof v.ingredientId === 'string'
    && (typeof v.quantity === 'number' || v.quantity === null) && typeof v.unit === 'string';
}

function isRegisterDraft(v: unknown): v is RegisterDraft {
  return isObj(v) && isDate(v.purchasedAt) && Array.isArray(v.items) && v.items.every(isItem);
}

/**
 * 작성 중 목록 읽기. 이전 버전이 저장한 보관 방법 · 소비기한 · 자동 토글은 버리고 새 규칙으로 계산한다.
 * 저장된 구매일이 오늘보다 미래면(시계 변경) 오늘로 맞춘다 (REQ-127 · design D4)
 */
export function loadRegisterDraft(today: string): RegisterDraft {
  const d = read(KEYS.registerDraft, isRegisterDraft, () => emptyDraft(today));
  const items = d.items.filter((i) => getIngredient(i.ingredientId)).map(({ key, ingredientId, quantity, unit }) => ({
    key, ingredientId, unit,
    // JSON은 NaN을 null로 저장하므로 잘못된 수량을 NaN으로 되돌린다
    quantity: typeof quantity === 'number' ? quantity : Number.NaN,
  }));
  const draft: RegisterDraft = { purchasedAt: d.purchasedAt, items };
  return draft.purchasedAt > today ? setPurchasedAt(draft, today) : draft;
}

export function saveRegisterDraft(d: RegisterDraft): void {
  write(KEYS.registerDraft, d, false);
}

export function clearRegisterDraft(): void {
  remove(KEYS.registerDraft);
}
