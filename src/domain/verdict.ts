import type { Ingredient } from '../data/types';
import { toBase } from './units';

export type Verdict = 'buy' | 'reduce' | 'skip';

export const VERDICT_LABEL: Record<Verdict, string> = {
  buy: '그대로 사기',
  reduce: '줄여서 사기',
  skip: '이번엔 사지 않기',
};

/**
 * 판정 (승인 Q4, design D3)
 * C: 기한 안 소비 가능 끼니, S: 재고 끼니, M: 구매분 끼니
 */
export function decideVerdict(C: number, S: number, M: number): Verdict {
  if (S > 0 && S >= C) return 'skip';
  if (S + M > C) return 'reduce';
  return 'buy';
}

/** 기한 안에 다 쓸 수 있는 권장 구매량 = (C − S) × p 이하의 가장 큰 판매 단위 */
export function recommendQuantity(ingredient: Ingredient, C: number, S: number, portion: number):
  { quantityBase: number; label: string } | null {
  const limit = Math.max(0, C - S) * portion;
  if (limit <= 0) return null;
  const candidates = ingredient.salesUnits
    .map((u) => {
      const conv = toBase(ingredient, u.quantity, u.unit);
      return conv.ok ? { quantityBase: conv.quantityBase, label: u.label } : null;
    })
    .filter((x): x is { quantityBase: number; label: string } => x !== null && x.quantityBase <= limit)
    .sort((a, b) => b.quantityBase - a.quantityBase);
  if (candidates.length > 0) return candidates[0];
  const rounded = Math.floor(limit);
  return { quantityBase: rounded, label: `${rounded}${ingredient.baseUnit === 'ea' ? '개' : ingredient.baseUnit}` };
}
