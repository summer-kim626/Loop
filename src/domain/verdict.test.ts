import { describe, expect, it } from 'vitest';
import { decideVerdict, recommendQuantity } from './verdict';
import { getIngredient } from '../data/ingredients';

describe('decideVerdict 분기 (REQ-011)', () => {
  it.each([
    [10, 0, 10, 'buy'], [10, 0, 0, 'buy'], [8, 0, 12, 'reduce'], [7, 3, 6, 'reduce'],
    [7, 7, 6, 'skip'], [7, 9, 6, 'skip'], [0, 0, 5, 'reduce'],
  ] as const)('C=%i S=%i M=%i → %s', (C, S, M, v) => {
    expect(decideVerdict(C, S, M)).toBe(v);
  });
});

describe('recommendQuantity (REQ-046)', () => {
  const chicken = getIngredient('chicken_thigh')!;
  const egg = getIngredient('egg')!;
  it('C−S ≤ 0 → 없음', () => {
    expect(recommendQuantity(chicken, 5, 5, 250)).toBeNull();
  });
  it('가장 큰 판매 단위 ≤ 한도', () => {
    expect(recommendQuantity(chicken, 8, 0, 166)).toMatchObject({ quantityBase: 1000, label: '1kg' });
  });
  it('맞는 판매 단위가 없으면 기본 단위로 내림', () => {
    expect(recommendQuantity(chicken, 1, 0, 166.4)).toEqual({ quantityBase: 166, label: '166g' });
    expect(recommendQuantity(egg, 1, 0, 2)).toEqual({ quantityBase: 2, label: '2개' });
  });
});

describe('recommendQuantity 환산 불가 판매 단위', () => {
  it('환산 안 되는 판매 단위는 후보에서 빠짐', () => {
    const egg = getIngredient('egg')!;
    const fake = { ...egg, salesUnits: [{ quantity: 1, unit: '단' as const, label: '1단' }] };
    expect(recommendQuantity(fake, 3, 0, 2)).toEqual({ quantityBase: 6, label: '6개' });
  });
});
