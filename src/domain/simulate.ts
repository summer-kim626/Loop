import { diffDays } from '../lib/clock';
import { getIngredient } from '../data/ingredients';
import type { ConsumptionLog, Ingredient, InputUnit, InventoryLot, Profile, Storage } from '../data/types';
import { resolvePortion, type PortionBasis } from './portion';
import { stockStorage } from './inventory';
import { toBase } from './units';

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
}

export interface SimulationResult {
  ingredientId: string;
  ingredientName: string;
  quantityBase: number;
  quantityLabel: string;
  calc: {
    meals_total: number;
    meals_now: number | null;
    /** 기한이 지나지 않은 같은 재료 재고로 먹을 수 있는 끼니 (REQ-136) */
    meals_in_stock: number;
    /** 위 재고의 양(기본 단위) */
    stock_base: number;
    expiry_days: number;
    cost_per_meal: number | null;
    small_pack: SmallPack | null;
  };
  /** 소비기한을 계산한 보관 방법 (REQ-129) */
  storage: Storage;
  /** 냉장 기한이 짧은 재료의 냉동 보관 일수. 안내할 필요가 없으면 null (REQ-135) */
  freezeDays: number | null;
  /** 응답 해석이 두 번 실패했을 때만 보여 주는 템플릿 문장 (REQ-051) */
  summary?: string;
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
  const range = ingredient.shelfLifeDays[stockStorage(ingredient)]
    ?? Object.values(ingredient.shelfLifeDays)[0];
  return range ? range[0] : 7;
}

/** 냉장 기한이 이 일수 이하면 나눠서 냉동하라고 안내한다 (REQ-135) */
export const SHORT_FRIDGE_DAYS = 2;

function freezeDaysOf(ingredient: Ingredient): number | null {
  const { fridge, freezer } = ingredient.shelfLifeDays;
  return stockStorage(ingredient) === 'fridge' && fridge && freezer && fridge[0] <= SHORT_FRIDGE_DAYS ? freezer[0] : null;
}

/** 기한이 지나지 않은 같은 재료 재고 합 (P-05) */
export function freshStock(inventory: InventoryLot[], ingredientId: string, today: string): number {
  return inventory
    .filter((l) => l.ingredientId === ingredientId && diffDays(today, l.expiresAt) >= 0)
    .reduce((s, l) => s + l.quantityBase, 0);
}

/** 계산 엔진 (REQ-010 · REQ-012 · REQ-013, remove-purchase-verdict design D1) */
export function simulate(input: SimulationInput, ctx: SimulationContext): SimulateOutcome {
  const ingredient = getIngredient(input.ingredientId);
  if (!ingredient) return { ok: false, error: 'unknown_ingredient' };
  const conv = toBase(ingredient, input.quantity, input.unit);
  if (!conv.ok) return { ok: false, error: 'unit_unsupported', unitLabel: input.unit };

  const basis = resolvePortion(ingredient, ctx.profile, ctx.logs, ctx.today);
  const p = basis.portionBase;
  const expiryDays = expiryDaysOf(ingredient);
  const stock = freshStock(ctx.inventory, ingredient.id, ctx.today);
  const S = floor(stock / p);
  const M = floor(conv.quantityBase / p);
  const price = input.price !== undefined && input.price > 0 ? input.price : null;
  const costPerMeal = price !== null && M > 0 ? Math.round(price / M) : null;

  let smallPack: SmallPack | null = null;
  if (price !== null && input.compareSmallPack) {
    const options = ingredient.salesUnits
      .filter((u) => u.price !== undefined)
      .map((u) => {
        const c = toBase(ingredient, u.quantity, u.unit);
        if (!c.ok || c.quantityBase >= conv.quantityBase) return null;
        const m = floor(c.quantityBase / p);
        if (m <= 0) return null;
        return { label: u.label, quantityBase: c.quantityBase, price: u.price as number, mealsTotal: m,
          costPerMeal: Math.round((u.price as number) / m) };
      })
      .filter((x): x is SmallPack => x !== null)
      .sort((a, b) => a.costPerMeal - b.costPerMeal);
    smallPack = options[0] ?? null;
  }

  const mealsNow = ctx.mealsNow ? Math.min(M, ctx.mealsNow(ingredient, conv.quantityBase, M)) : null;

  return {
    ok: true,
    result: {
      ingredientId: ingredient.id,
      ingredientName: ingredient.name,
      quantityBase: conv.quantityBase,
      quantityLabel: conv.label,
      calc: {
        meals_total: M, meals_now: mealsNow, meals_in_stock: S, stock_base: stock,
        expiry_days: expiryDays, cost_per_meal: costPerMeal, small_pack: smallPack,
      },
      storage: stockStorage(ingredient),
      freezeDays: freezeDaysOf(ingredient),
      confidence: basis.averageBased ? 'mid' : 'high',
      basis: { ...basis, averageWeightUnit: conv.averageWeight },
    },
  };
}
