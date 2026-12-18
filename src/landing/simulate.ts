import { freshStock, simulate, type SimulationResult } from '../domain/simulate';
import { matchRecipes, mealsNowCalculator } from '../domain/recipes';
import { SCENARIOS, seedConsumptionLog, seedInventory, seedProfile, type Scenario, type ScenarioId } from '../data/scenarios';
import type { InputUnit } from '../data/types';

/** 시나리오별 살 양 규칙 (add-landing-simulator D2) */
export interface QuantityRule {
  unit: InputUnit;
  initial: number;
  step: number;
  min: number;
  max: number;
}

export const QUANTITY_RULES: Record<ScenarioId, QuantityRule> = {
  onion: { unit: 'kg', initial: 1, step: 0.5, min: 0.5, max: 5 },
  chicken: { unit: 'kg', initial: 2, step: 0.5, min: 0.5, max: 5 },
  egg: { unit: '개', initial: 30, step: 5, min: 5, max: 60 },
};

/** 시나리오 버튼 보조 설명 — 앱 시나리오 설명에는 가격 · 소포장 비교가 있어 쓰지 않는다 */
export const SCENARIO_HINT: Record<ScenarioId, string> = {
  onion: '냉장고에 없는 재료',
  chicken: '많이 사면 남을 수 있는 재료',
  egg: '이미 재고가 있는 재료',
};

export const MAX_RECIPES = 3;

/** 부동소수점 오차 없이 소수 첫째 자리로 맞춘다 */
const round1 = (n: number) => Math.round(n * 10) / 10;

export function clampQuantity(id: ScenarioId, quantity: number): number {
  const r = QUANTITY_RULES[id];
  return round1(Math.min(r.max, Math.max(r.min, quantity)));
}

export function stepQuantity(id: ScenarioId, quantity: number, direction: 1 | -1): number {
  return clampQuantity(id, quantity + direction * QUANTITY_RULES[id].step);
}

export function getScenarioById(id: ScenarioId): Scenario {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown scenario ${id}`);
  return s;
}

export type LandingOutcome =
  | {
      ok: true;
      scenario: Scenario;
      quantity: number;
      unit: InputUnit;
      result: SimulationResult;
      /** 바로 만들 수 있는 레시피 이름 (최대 MAX_RECIPES) */
      recipes: string[];
      /** 시연 냉장고의 기한 안 재고 표시 (없으면 null) */
      stockLabel: string | null;
    }
  | { ok: false; scenario: Scenario; quantity: number; unit: InputUnit };

/**
 * 시뮬레이션 — 앱 계산 엔진과 시연 데이터를 그대로 쓴다 (REQ-134).
 * 가격은 넘기지 않는다: 양을 바꾸면 처음 가격이 맞지 않아서다 (D2).
 */
export function runSimulation(id: ScenarioId, quantity: number, today: string): LandingOutcome {
  const scenario = getScenarioById(id);
  const rule = QUANTITY_RULES[id];
  const q = clampQuantity(id, quantity);

  const inventory = seedInventory(today);
  const profile = seedProfile(scenario.weeklyHomeMeals);
  const logs = seedConsumptionLog(today);

  const out = simulate(
    { ingredientId: scenario.draft.ingredientId, name: scenario.draft.name, quantity: q, unit: rule.unit },
    { inventory, profile, logs, today, mealsNow: mealsNowCalculator(inventory, profile, today) },
  );
  if (!out.ok) return { ok: false, scenario, quantity: q, unit: rule.unit };

  const ingredientId = scenario.draft.ingredientId;
  const recipes = matchRecipes(ingredientId, out.result.quantityBase, inventory, profile, today)
    .ready.slice(0, MAX_RECIPES).map((r) => r.name);
  const fresh = freshStock(inventory, ingredientId, today);
  const stockLabel = fresh > 0
    ? inventory.filter((l) => l.ingredientId === ingredientId && l.expiresAt >= today).map((l) => l.displayLabel).join(' · ')
    : null;

  return { ok: true, scenario, quantity: q, unit: rule.unit, result: out.result, recipes, stockLabel };
}
