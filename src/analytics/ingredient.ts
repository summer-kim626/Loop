import { findIngredientByName, getIngredient } from '../data/ingredients';
import type { BaseUnit, InputUnit } from '../data/types';
import { toBase } from '../domain/units';
import type { IngredientParams } from './events';

const CATEGORY: Record<string, IngredientParams['ingredient_category']> = {
  채소: 'vegetable', 육류: 'meat', '유제품·알': 'dairy_egg', 가공식품: 'processed', 반찬: 'side_dish', 수산물: 'seafood',
};

/** g · ml: 500 / 1,000, 개: 5 / 15 (REQ-149 용량 구간 기준) */
function rangeOf(base: number, unit: BaseUnit): IngredientParams['quantity_range'] {
  const [small, medium] = unit === 'ea' ? [5, 15] : [500, 1000];
  if (!(base > 0)) return 'unknown';
  return base <= small ? 'small' : base <= medium ? 'medium' : 'large';
}

const categoryOf = (id: string) => CATEGORY[getIngredient(id)?.category ?? ''] ?? 'unknown';

/** 기본 단위로 환산한 양에서 */
export function stockParams(ingredientId: string, quantityBase: number): IngredientParams {
  const ing = getIngredient(ingredientId);
  return { ingredient_category: categoryOf(ingredientId), quantity_range: ing ? rangeOf(quantityBase, ing.baseUnit) : 'unknown' };
}

/** 사용자가 입력한 재료와 양에서. 재료 이름은 결과에 넣지 않는다 */
export function inputParams(input: { ingredientId: string | null; name: string; quantity: number; unit: InputUnit }): IngredientParams {
  const ing = getIngredient(input.ingredientId) ?? findIngredientByName(input.name);
  if (!ing) return { ingredient_category: 'unknown', quantity_range: 'unknown' };
  const c = toBase(ing, input.quantity, input.unit);
  return { ingredient_category: categoryOf(ing.id), quantity_range: c.ok ? rangeOf(c.quantityBase, ing.baseUnit) : 'unknown' };
}

/** 한 번에 담은 재고 목록에서 (design D2) */
export function lotsParams(lots: { ingredientId: string; quantityBase: number }[]): IngredientParams & { item_count: number } {
  if (lots.length === 1) return { item_count: 1, ...stockParams(lots[0].ingredientId, lots[0].quantityBase) };
  const cats = new Set(lots.map((l) => categoryOf(l.ingredientId)));
  return { item_count: lots.length, ingredient_category: cats.size === 1 ? [...cats][0] : 'multiple', quantity_range: 'multiple' };
}
