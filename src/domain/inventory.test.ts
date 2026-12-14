import { describe, expect, it } from 'vitest';
import {
  autoExpiry, filterCounts, remainingRatio, freshKinds, freshnessLabel, isValidEdit, lotMeals, matchesFilter, removeLot, sortedLots, updateLot,
} from './inventory';
import { addDays } from '../lib/clock';
import { seedConsumptionLog, seedInventory } from '../data/scenarios';
import { simulate } from './simulate';
import { ctxFor, inputFor, lot, profile, TODAY } from '../test/fixtures';

describe('냉장고 목록 정렬 · 필터 (REQ-090)', () => {
  const inv = [lot('kimchi', 1000, 30), lot('egg', 18, 5), lot('spinach', 200, -1), lot('tofu', 1, 1)];

  it('기한 지남 → D-day 작은 순, 7일 넘어도 포함', () => {
    const rows = sortedLots(inv, TODAY);
    expect(rows.map((r) => r.lot.ingredientId)).toEqual(['spinach', 'tofu', 'egg', 'kimchi']);
    expect(rows.map((r) => r.badge.text)).toEqual(['기한 지남', 'D-1', 'D-5', 'D-30']);
    expect(freshKinds(inv, TODAY)).toBe(3);
  });

  it('같은 재료 구매 건 2개는 두 줄', () => {
    const rows = sortedLots([lot('egg', 30, 9), lot('egg', 10, 2)], TODAY);
    expect(rows.map((r) => r.lot.quantityBase)).toEqual([10, 30]);
  });

  it.each([
    [-1, 'expired', true], [-1, 'urgent', false], [0, 'urgent', true], [1, 'urgent', true],
    [3, 'urgent', true], [4, 'urgent', false], [30, 'all', true], [-1, 'all', true], [0, 'expired', false],
  ] as const)('D%i · %s → %s', (d, f, ok) => {
    expect(matchesFilter(d, f)).toBe(ok);
  });

  it('필터별 건수', () => {
    expect(filterCounts(sortedLots(inv, TODAY))).toEqual({ all: 4, urgent: 1, expired: 1 });
  });
});

describe('상세 신선도 · 남은 끼니 (REQ-092)', () => {
  it.each([[-1, '기한 지남'], [0, '곧 먹어야 해요'], [3, '곧 먹어야 해요'], [4, '여유 있어요']])('D%i → %s', (d, label) => {
    expect(freshnessLabel(d)).toBe(label);
  });
  it('양 ÷ 1끼, 내림, 최소 1', () => {
    expect(lotMeals(lot('egg', 18, 5), profile(), [], TODAY)).toBe(9);
    expect(lotMeals(lot('egg', 1, 5), profile(), [], TODAY)).toBe(1);
  });
});

describe('재고 수정 · 삭제 (REQ-093 · REQ-094)', () => {
  const onion = { ...lot('onion', 1000, 20), displayLabel: '1kg' };

  it('양 600 저장 → 표시 600g, 다른 재고는 그대로', () => {
    const other = lot('egg', 18, 5);
    const next = updateLot([onion, other], onion.id,
      { quantityBase: 600, storage: 'fridge', expiresAt: onion.expiresAt, expiryEdited: false });
    expect(next[0]).toMatchObject({ quantityBase: 600, displayLabel: '600g', expiryUserSet: false });
    expect(next[1]).toBe(other);
  });

  it('기한을 직접 바꾸면 사용자 기한으로 기록, 한 번 정한 기한은 유지', () => {
    const edited = updateLot([onion], onion.id,
      { quantityBase: 1000, storage: 'fridge', expiresAt: addDays(TODAY, 3), expiryEdited: true })[0];
    expect(edited.expiryUserSet).toBe(true);
    const again = updateLot([edited], onion.id,
      { quantityBase: 500, storage: 'freezer', expiresAt: edited.expiresAt, expiryEdited: false })[0];
    expect(again.expiryUserSet).toBe(true);
  });

  it('보관 방법별 평균 기한 (가이드 짧은 값), 가이드 없으면 null (P-04)', () => {
    expect(autoExpiry('pork', 'freezer', TODAY)).toBe(addDays(TODAY, 90));
    expect(autoExpiry('pork', 'fridge', TODAY)).toBe(addDays(TODAY, 3));
    expect(autoExpiry('tofu', 'freezer', TODAY)).toBeNull();
  });

  it('검증: 양 > 0, 기한 ≥ 구매일', () => {
    expect(isValidEdit({ quantityBase: 1, expiresAt: TODAY }, TODAY)).toBe(true);
    expect(isValidEdit({ quantityBase: 0, expiresAt: TODAY }, TODAY)).toBe(false);
    expect(isValidEdit({ quantityBase: Number.NaN, expiresAt: TODAY }, TODAY)).toBe(false);
    expect(isValidEdit({ quantityBase: 1, expiresAt: addDays(TODAY, -1) }, TODAY)).toBe(false);
    expect(isValidEdit({ quantityBase: 1, expiresAt: '' }, TODAY)).toBe(false);
  });

  it('삭제는 그 구매 건만 지우고 소비 이력은 건드리지 않는다', () => {
    const logs = seedConsumptionLog(TODAY);
    const before = logs.length;
    const a = lot('egg', 10, 2); const b = lot('egg', 30, 9);
    expect(removeLot([a, b], a.id)).toEqual([b]);
    expect(logs.length).toBe(before);
  });
});

describe('수정 · 삭제한 재고가 사기 전 확인 판정에 반영 (REQ-093 · REQ-094 · N-05 Must 3)', () => {
  it('계란 30구: 재고 계란 18개면 skip, 삭제하면 skip 아님, 2개로 줄이면 skip 아님', () => {
    const seed = seedInventory(TODAY);
    const verdict = (inventory: typeof seed) => {
      const out = simulate(inputFor('egg'), ctxFor('egg', { inventory }));
      if (!out.ok) throw new Error('simulate failed');
      return out.result.verdict;
    };
    expect(verdict(seed)).toBe('skip');
    expect(verdict(removeLot(seed, 'seed-egg'))).not.toBe('skip');
    const two = updateLot(seed, 'seed-egg', { quantityBase: 2, storage: 'fridge', expiresAt: addDays(TODAY, 5), expiryEdited: false });
    expect(verdict(two)).not.toBe('skip');
  });
});

describe('남은 기한 막대 비율 (REQ-090 · design D11)', () => {
  it('6일 전 구매 · 4일 남음 → 0.4, 기한 지남 → 0, 구매일 = 기한 → 1', () => {
    expect(remainingRatio({ purchasedAt: addDays(TODAY, -6), expiresAt: addDays(TODAY, 4) }, TODAY)).toBeCloseTo(0.4);
    expect(remainingRatio({ purchasedAt: addDays(TODAY, -6), expiresAt: addDays(TODAY, -1) }, TODAY)).toBe(0);
    expect(remainingRatio({ purchasedAt: TODAY, expiresAt: TODAY }, TODAY)).toBe(1);
    expect(remainingRatio({ purchasedAt: addDays(TODAY, 2), expiresAt: addDays(TODAY, 5) }, TODAY)).toBe(1);
  });
});
