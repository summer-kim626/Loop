import { describe, expect, it } from 'vitest';
import { getIngredient } from '../data/ingredients';
import { toBase } from './units';
import { resolvePortion } from './portion';
import { simulate, type SimulationResult } from './simulate';
import { FORBIDDEN_WORDS, MAX_REASON_LENGTH } from './reasons';
import { ctxFor, inputFor, lot, profile, TODAY } from '../test/fixtures';
import { addDays } from '../lib/clock';

const onion = getIngredient('onion')!;
const egg = getIngredient('egg')!;

function run(id: Parameters<typeof inputFor>[0], ctxPatch = {}, inputPatch = {}): SimulationResult {
  const out = simulate({ ...inputFor(id), ...inputPatch }, ctxFor(id, ctxPatch));
  if (!out.ok) throw new Error(out.error);
  return out.result;
}

describe('units (REQ-013)', () => {
  it('kg → g, 표기 보관', () => {
    expect(toBase(onion, 1, 'kg')).toEqual({ ok: true, quantityBase: 1000, label: '1kg', averageWeight: false });
  });
  it('L → ml', () => {
    const r = toBase(getIngredient('milk')!, 1.5, 'L');
    expect(r.ok && r.quantityBase).toBe(1500);
  });
  it('망은 평균 무게 기준', () => {
    expect(toBase(onion, 1, '망')).toEqual({ ok: true, quantityBase: 1000, label: '1망', averageWeight: true });
  });
  it('환산값이 없는 단위', () => {
    expect(toBase(egg, 1, '단')).toEqual({ ok: false, error: 'unit_unsupported', label: '1단' });
    expect(toBase(egg, 1, 'kg').ok).toBe(false);
  });
});

describe('portion (REQ-012)', () => {
  it('이력 2주 → 평균 기준', () => {
    const logs = [{ ingredientId: 'onion', amountBase: 120, date: addDays(TODAY, -14) }];
    const b = resolvePortion(onion, profile(), logs, TODAY);
    expect(b.averageBased).toBe(true);
    expect(b.portionBase).toBe(100);
  });
  it('이력 8주 → 이력 기준', () => {
    const b = resolvePortion(onion, profile(), ctxFor('onion').logs, TODAY);
    expect(b.averageBased).toBe(false);
    expect(b.portionBase).toBe(100);
    expect(b.useRate).toBeCloseTo(0.8);
  });
  it('사용자가 고친 값 우선: 150g → 6끼', () => {
    const r = run('onion', { profile: profile({ portionOverrides: { onion: 150 } }) });
    expect(r.calc.meals_total).toBe(6);
  });
});

describe('calc (REQ-010)', () => {
  it('양파 1kg = 10끼 · 21일 · 남는 양 0', () => {
    const r = run('onion');
    expect(r.calc.meals_total).toBe(10);
    expect(r.calc.expiry_days).toBe(21);
    expect(r.calc.leftover).toBe(0);
  });
  it('구매량 < 한 끼 → 0끼, 음수 없음', () => {
    const r = run('onion', {}, { quantity: 50, unit: 'g' });
    expect(r.calc.meals_total).toBe(0);
    Object.values(r.calc).forEach((v) => { if (typeof v === 'number') expect(v).toBeGreaterThanOrEqual(0); });
  });
  it('닭다리살 2kg 한 끼당 1,988원, 500g 소포장 추천', () => {
    const r = run('chicken');
    expect(r.calc.cost_per_meal).toBe(1988);
    expect(r.calc.small_pack).toMatchObject({ label: '500g', costPerMeal: 1833, recommended: true });
  });
  it('가격 없음 → 한 끼당 가격 · 소포장 비어 있음', () => {
    const r = run('chicken', {}, { price: undefined });
    expect(r.calc.cost_per_meal).toBeNull();
    expect(r.calc.small_pack).toBeNull();
  });
});

describe('verdict (REQ-011)', () => {
  it('시나리오 ① ② ③ → buy · reduce · skip', () => {
    expect(run('onion').verdict).toBe('buy');
    const chicken = run('chicken');
    expect(chicken.verdict).toBe('reduce');
    expect(chicken.recommended).toEqual({ quantityBase: 1000, label: '1kg' });
    expect(run('egg').verdict).toBe('skip');
  });
  it('기한 지난 재고는 보유로 보지 않음', () => {
    const r = run('egg', { inventory: [lot('egg', 18, -1)] });
    expect(r.verdict).not.toBe('skip');
  });
  it('confidence: 평균 기준 mid, 이력 기준 high', () => {
    expect(run('chicken').confidence).toBe('mid');
    expect(run('onion').confidence).toBe('high');
  });
  it('주간 집밥 7회로 고치면 ②는 buy', () => {
    expect(run('chicken', { profile: profile({ weeklyHomeMeals: 7 }) }).verdict).toBe('buy');
  });
});

describe('reasons (REQ-011)', () => {
  const numbersIn = (s: string) => (s.replace(/,/g, '').replace('1인 가구', '').match(/\d+(\.\d+)?/g) ?? []).map(Number);
  it.each(['onion', 'chicken', 'egg'] as const)('%s: 1~3개 · 40자 이내 · 숫자는 계산값 · 금지어 없음', (id) => {
    const r = run(id);
    expect(r.reasons.length).toBeGreaterThanOrEqual(1);
    expect(r.reasons.length).toBeLessThanOrEqual(3);
    const allowed = new Set<number>([
      ...Object.values(r.calc).filter((v): v is number => typeof v === 'number'),
      ...(r.calc.small_pack ? [r.calc.small_pack.costPerMeal, ...numbersIn(r.calc.small_pack.label)] : []),
      ...(r.recommended ? numbersIn(r.recommended.label) : []),
    ]);
    for (const s of r.reasons) {
      expect(s.length).toBeLessThanOrEqual(MAX_REASON_LENGTH);
      numbersIn(s).forEach((n) => expect(allowed.has(n)).toBe(true));
      FORBIDDEN_WORDS.forEach((w) => expect(s).not.toContain(w));
    }
  });
});

describe('레시피는 판정에 영향 없음 (REQ-062)', () => {
  it.each(['onion', 'chicken', 'egg'] as const)('%s: mealsNow 유무와 관계없이 판정 · 이유 동일', (id) => {
    const withRecipes = run(id);
    const without = run(id, { mealsNow: undefined });
    expect(without.calc.meals_now).toBeNull();
    expect(withRecipes.verdict).toBe(without.verdict);
    expect(withRecipes.reasons).toEqual(without.reasons);
  });
});
