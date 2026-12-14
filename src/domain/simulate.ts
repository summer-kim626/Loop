import { diffDays } from '../lib/clock';
import { getIngredient } from '../data/ingredients';
import type { ConsumptionLog, Ingredient, InputUnit, InventoryLot, Profile } from '../data/types';
import { resolvePortion, type PortionBasis } from './portion';
import { buildReasons } from './reasons';
import { toBase } from './units';
import { decideVerdict, recommendQuantity, type Verdict } from './verdict';

export interface SimulationInput {
  ingredientId: string | null;
  name: string;
  quantity: number;
  unit: InputUnit;
  price?: number;
  compareSmallPack?: boolean;
  question?: string;
}

export interface SmallPack {
  label: string;
  quantityBase: number;
  price: number;
  mealsTotal: number;
  costPerMeal: number;
  recommended: boolean;
}

export interface SimulationResult {
  ingredientId: string;
  ingredientName: string;
  quantityBase: number;
  quantityLabel: string;
  calc: {
    meals_total: number;
    meals_now: number | null;
    meals_within_expiry: number;
    meals_in_stock: number;
    meals_eaten: number;
    leftover: number;
    expiry_days: number;
    cost_per_meal: number | null;
    small_pack: SmallPack | null;
  };
  verdict: Verdict;
  recommended: { quantityBase: number; label: string } | null;
  reasons: string[];
  confidence: 'low' | 'mid' | 'high';
  basis: PortionBasis & { averageWeightUnit: boolean };
}

export interface SimulationContext {
  inventory: InventoryLot[];
  profile: Profile;
  logs: ConsumptionLog[];
  today: string;
  /** 레시피 매칭이 채우는 meals_now 계산기 (add-recipe-matching) */
  mealsNow?: (ingredient: Ingredient, quantityBase: number, mealsTotal: number) => number;
}

export type SimulateOutcome =
  | { ok: true; result: SimulationResult }
  | { ok: false; error: 'unknown_ingredient' | 'unit_unsupported'; unitLabel?: string };

const EPS = 1e-6;
const floor = (x: number) => Math.floor(x + EPS);

export function expiryDaysOf(ingredient: Ingredient): number {
  const range = ingredient.shelfLifeDays[ingredient.defaultStorage]
    ?? Object.values(ingredient.shelfLifeDays)[0];
  return range ? range[0] : 7;
}

/** 기한이 지나지 않은 같은 재료 재고 합 (P-05) */
export function freshStock(inventory: InventoryLot[], ingredientId: string, today: string): number {
  return inventory
    .filter((l) => l.ingredientId === ingredientId && diffDays(today, l.expiresAt) >= 0)
    .reduce((s, l) => s + l.quantityBase, 0);
}

/** 계산 엔진 (REQ-010 ~ REQ-013, design D3) */
export function simulate(input: SimulationInput, ctx: SimulationContext): SimulateOutcome {
  const ingredient = getIngredient(input.ingredientId);
  if (!ingredient) return { ok: false, error: 'unknown_ingredient' };
  const conv = toBase(ingredient, input.quantity, input.unit);
  if (!conv.ok) return { ok: false, error: 'unit_unsupported', unitLabel: input.unit };

  const basis = resolvePortion(ingredient, ctx.profile, ctx.logs, ctx.today);
  const p = basis.portionBase;
  const expiryDays = expiryDaysOf(ingredient);
  const C = floor((basis.weeklyHomeMeals * basis.useRate * expiryDays) / 7);
  const S = floor(freshStock(ctx.inventory, ingredient.id, ctx.today) / p);
  const M = floor(conv.quantityBase / p);
  const E = Math.min(M, Math.max(C - S, 0));
  const leftover = Math.max(0, conv.quantityBase - E * p);
  const price = input.price !== undefined && input.price > 0 ? input.price : null;
  const costPerMeal = price !== null && E > 0 ? Math.round(price / E) : null;

  let smallPack: SmallPack | null = null;
  if (price !== null && input.compareSmallPack) {
    const options = ingredient.salesUnits
      .filter((u) => u.price !== undefined)
      .map((u) => {
        const c = toBase(ingredient, u.quantity, u.unit);
        if (!c.ok || c.quantityBase >= conv.quantityBase) return null;
        const m = floor(c.quantityBase / p);
        const e = Math.min(m, Math.max(C - S, 0));
        if (e <= 0) return null;
        return { label: u.label, quantityBase: c.quantityBase, price: u.price as number, mealsTotal: m,
          costPerMeal: Math.round((u.price as number) / e), allUsed: e === m };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.costPerMeal - b.costPerMeal);
    const best = options[0];
    if (best) {
      const recommended = best.allUsed && (costPerMeal === null || best.costPerMeal < costPerMeal);
      smallPack = { label: best.label, quantityBase: best.quantityBase, price: best.price, mealsTotal: best.mealsTotal,
        costPerMeal: best.costPerMeal, recommended };
    }
  }

  const verdict = decideVerdict(C, S, M);
  const recommended = verdict === 'reduce' ? recommendQuantity(ingredient, C, S, p) : null;
  const mealsNow = ctx.mealsNow ? Math.min(M, ctx.mealsNow(ingredient, conv.quantityBase, M)) : null;

  const reasons = buildReasons({
    verdict, mealsTotal: M, mealsWithinExpiry: C, mealsInStock: S, expiryDays, eaten: E,
    averageBased: basis.averageBased, smallPack, recommendedLabel: recommended?.label ?? null,
  });

  return {
    ok: true,
    result: {
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      quantityBase: conv.quantityBase,
      quantityLabel: conv.label,
      calc: {
        meals_total: M, meals_now: mealsNow, meals_within_expiry: C, meals_in_stock: S, meals_eaten: E,
        leftover, expiry_days: expiryDays, cost_per_meal: costPerMeal, small_pack: smallPack,
      },
      verdict,
      recommended,
      reasons,
      confidence: basis.averageBased ? 'mid' : 'high',
      basis: { ...basis, averageWeightUnit: conv.averageWeight },
    },
  };
}
