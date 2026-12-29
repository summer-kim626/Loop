import { describe, expect, it } from 'vitest';
import { simulate } from '../domain/simulate';
import { matchRecipes, mealsNowCalculator } from '../domain/recipes';
import { SCENARIOS, seedConsumptionLog, seedInventory, seedProfile } from '../data/scenarios';
import { QUANTITY_RULES, clampQuantity, runSimulation, stepQuantity } from './simulate';

const TODAY = '2026-12-18';

describe('landing simulate (REQ-133 · REQ-134)', () => {
  it.each([['onion', 10], ['chicken', 12], ['egg', 15]] as const)('%s: 처음 양은 %i끼', (id, meals) => {
    const o = runSimulation(id, QUANTITY_RULES[id].initial, TODAY);
    expect(o.ok && o.result.calc.meals_total).toBe(meals);
  });

  it.each(SCENARIOS)('$label: 앱 엔진을 직접 부른 결과와 끼니 계산이 같다', (s) => {
    const o = runSimulation(s.id, QUANTITY_RULES[s.id].initial, TODAY);
    const inventory = seedInventory(TODAY);
    const profile = seedProfile(s.weeklyHomeMeals);
    const direct = simulate(
      { ingredientId: s.draft.ingredientId, name: s.draft.name, quantity: Number(s.draft.quantity), unit: s.draft.unit },
      { inventory, profile, logs: seedConsumptionLog(TODAY), today: TODAY, mealsNow: mealsNowCalculator(inventory, profile, TODAY) },
    );
    expect(o.ok && direct.ok).toBe(true);
    if (o.ok && direct.ok) {
      expect(o.result.calc).toEqual({ ...direct.result.calc, cost_per_meal: null, small_pack: null });
      expect(o.result.storage).toBe(direct.result.storage);
    }
  });

  it('가격을 넘기지 않아 한 끼당 가격이 없다', () => {
    const o = runSimulation('chicken', 2, TODAY);
    expect(o.ok && o.result.calc.cost_per_meal).toBeNull();
  });

  it('계란은 시연 냉장고의 재고 18개를 보여 주고, 양파는 재고가 없다', () => {
    const egg = runSimulation('egg', 30, TODAY);
    const onion = runSimulation('onion', 1, TODAY);
    expect(egg.ok && egg.stockLabel).toBe('18개');
    expect(onion.ok && onion.stockLabel).toBeNull();
  });

  it('레시피는 앱과 같은 분류다 (REQ-134)', () => {
    for (const s of SCENARIOS) {
      const o = runSimulation(s.id, QUANTITY_RULES[s.id].initial, TODAY);
      expect(o.ok && o.recipes).toEqual(matchRecipes(s.draft.ingredientId, o.ok ? o.result.quantityBase : 0,
        seedInventory(TODAY), seedProfile(s.weeklyHomeMeals), TODAY));
    }
  });

  it('양을 키우면 끼니가 늘어난다 (양파 5kg = 50끼)', () => {
    const o = runSimulation('onion', 5, TODAY);
    expect(o.ok && o.result.calc.meals_total).toBe(50);
  });

  it('범위 밖 양은 범위 안으로 맞춘다', () => {
    expect(clampQuantity('onion', 0)).toBe(0.5);
    expect(clampQuantity('onion', 99)).toBe(5);
    expect(clampQuantity('egg', 1)).toBe(5);
    expect(clampQuantity('egg', 100)).toBe(60);
  });

  it('스텝은 부동소수점 오차 없이 경계에서 멈춘다', () => {
    let q = QUANTITY_RULES.onion.initial;
    for (let i = 0; i < 20; i += 1) q = stepQuantity('onion', q, 1);
    expect(q).toBe(5);
    for (let i = 0; i < 20; i += 1) q = stepQuantity('onion', q, -1);
    expect(q).toBe(0.5);
    expect(stepQuantity('egg', 30, 1)).toBe(35);
  });

  it('범위 안 모든 양에서 계산이 성공한다', () => {
    for (const s of SCENARIOS) {
      const r = QUANTITY_RULES[s.id];
      for (let q = r.min; q <= r.max; q = Math.round((q + r.step) * 10) / 10) {
        expect(runSimulation(s.id, q, TODAY).ok).toBe(true);
      }
    }
  });
});
