import { describe, expect, it } from 'vitest';
import { getIngredient, INGREDIENTS, SHELF_LIFE_SOURCES } from '../data/ingredients';
import { toBase } from './units';
import { resolvePortion } from './portion';
import { simulate, type SimulationResult } from './simulate';
import { stockStorage } from './inventory';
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
  });
  it('사용자가 고친 값 우선: 150g → 6끼', () => {
    const r = run('onion', { profile: profile({ portionOverrides: { onion: 150 } }) });
    expect(r.calc.meals_total).toBe(6);
  });
});

describe('calc (REQ-010)', () => {
  it('양파 1kg = 10끼 · 21일 · 집에 있는 끼니 0', () => {
    const r = run('onion');
    expect(r.calc.meals_total).toBe(10);
    expect(r.calc.expiry_days).toBe(21);
    expect(r.calc.meals_in_stock).toBe(0);
  });
  it('구매량 < 한 끼 → 0끼, 음수 없음', () => {
    const r = run('onion', {}, { quantity: 50, unit: 'g' });
    expect(r.calc.meals_total).toBe(0);
    Object.values(r.calc).forEach((v) => { if (typeof v === 'number') expect(v).toBeGreaterThanOrEqual(0); });
  });
  it('시나리오 ① ② ③ = 10끼 · 12끼 · 15끼(집에 9끼)', () => {
    expect(run('onion').calc.meals_total).toBe(10);
    expect(run('chicken').calc.meals_total).toBe(12);
    expect(run('egg').calc).toMatchObject({ meals_total: 15, meals_in_stock: 9 });
  });
  it('기한 지난 재고는 집에 있는 끼니에서 제외', () => {
    expect(run('egg', { inventory: [lot('egg', 18, -1)] }).calc.meals_in_stock).toBe(0);
  });
  it.each([4, 7])('시금치 1단은 주 %i회 집밥이어도 4끼 · 3일', (weeklyHomeMeals) => {
    const r = run('onion', { profile: profile({ weeklyHomeMeals }) }, { ingredientId: 'spinach', name: '시금치', quantity: 1, unit: '단' });
    expect(r.calc).toMatchObject({ meals_total: 4, expiry_days: 3 });
  });
  it('22종 모두 어떤 판매 단위로 사도 0끼가 아니다', () => {
    expect(INGREDIENTS).toHaveLength(22);
    for (const i of INGREDIENTS) for (const u of i.salesUnits) {
      const r = run('onion', {}, { ingredientId: i.id, name: i.name, quantity: u.quantity, unit: u.unit });
      expect(r.calc.meals_total, `${i.name} ${u.label}`).toBeGreaterThan(0);
    }
  });
  it('한 끼당 가격 = 가격 ÷ 총 끼니: 2kg 1,325원 · 500g 1,833원', () => {
    const r = run('chicken');
    expect(r.calc.cost_per_meal).toBe(1325);
    expect(r.calc.small_pack).toMatchObject({ label: '500g', costPerMeal: 1833 });
  });
  it('가격 없음 → 한 끼당 가격 · 소포장 비어 있음', () => {
    const r = run('chicken', {}, { price: undefined });
    expect(r.calc.cost_per_meal).toBeNull();
    expect(r.calc.small_pack).toBeNull();
  });
});

describe('confidence (REQ-012)', () => {
  it('평균 기준 mid, 이력 기준 high', () => {
    expect(run('chicken').confidence).toBe('mid');
    expect(run('onion').confidence).toBe('high');
  });
});

describe('소비기한 사전과 보관 가정 (REQ-128 · REQ-129 · REQ-135)', () => {
  it('모든 보관 방법의 기한에 출처 또는 미검증 표시가 있다', () => {
    for (const i of INGREDIENTS) {
      expect(Object.keys(i.shelfLifeSource).sort(), i.name).toEqual(Object.keys(i.shelfLifeDays).sort());
      for (const s of Object.values(i.shelfLifeSource)) {
        if (s !== 'unverified') expect(SHELF_LIFE_SOURCES[s.sourceId].url).toMatch(/^https:/);
      }
    }
    expect(getIngredient('milk')!.shelfLifeSource.fridge).toBe('unverified');
  });
  it('자료보다 길던 값은 줄였다', () => {
    const fridge = (id: string) => getIngredient(id)!.shelfLifeDays.fridge;
    expect(fridge('chicken_thigh')).toEqual([1, 2]);
    expect(fridge('beef')).toEqual([1, 2]);
    expect([fridge('bacon'), fridge('garlic'), fridge('cheese'), fridge('cabbage')]).toEqual([[7, 7], [3, 14], [21, 28], [7, 14]]);
    expect([fridge('zucchini'), fridge('enoki'), fridge('cucumber'), fridge('potato')]).toEqual([[4, 5], [3, 7], [4, 6], [7, 14]]);
  });
  it('감자 → 실온, 새우 → 냉장, 모든 재료가 가정한 보관 방법의 기한을 가진다', () => {
    expect(stockStorage(getIngredient('potato')!)).toBe('room');
    expect(stockStorage(getIngredient('shrimp')!)).toBe('fridge');
    for (const i of INGREDIENTS) expect(i.shelfLifeDays[stockStorage(i)], i.name).toBeDefined();
  });
  it('냉장 2일 이하인 재료만 냉동 안내: 닭다리살 · 소고기 · 새우', () => {
    const ids = INGREDIENTS.filter((i) => {
      const u = i.salesUnits[0];
      return run('onion', {}, { ingredientId: i.id, name: i.name, quantity: u.quantity, unit: u.unit }).freezeDays !== null;
    }).map((i) => i.id);
    expect(ids).toEqual(['chicken_thigh', 'beef', 'shrimp']);
    expect(run('chicken')).toMatchObject({ storage: 'fridge', freezeDays: 90, calc: { expiry_days: 1 } });
    expect(run('onion', {}, { ingredientId: 'shrimp', name: '새우', quantity: 1, unit: '봉' }).calc.expiry_days).toBe(1);
  });
});

describe('레시피는 총 끼니 수에 영향 없음 (REQ-062)', () => {
  it.each(['onion', 'chicken', 'egg'] as const)('%s: mealsNow 유무와 관계없이 총 끼니 동일', (id) => {
    const without = run(id, { mealsNow: undefined });
    expect(without.calc.meals_now).toBeNull();
    expect(run(id).calc.meals_total).toBe(without.calc.meals_total);
  });
});
