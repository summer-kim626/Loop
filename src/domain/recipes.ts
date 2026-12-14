import { RECIPES } from '../data/recipes';
import { getIngredient, normalizeName } from '../data/ingredients';
import type { Ingredient, InventoryLot, Profile, Recipe } from '../data/types';
import { freshStock } from './simulate';

export const MAX_CANDIDATES = 30;

export interface RecipeMatch {
  recipeId: string;
  name: string;
  minutes: number;
  /** 바로 만들 수 있을 때 만들 수 있는 끼니 수 */
  servings: number;
  missing: { ingredientId: string; name: string; amountBase: number }[];
}

export interface RecipeMatchResult {
  ready: RecipeMatch[];
  needsMore: RecipeMatch[];
}

function isBlocked(recipe: Recipe, profile: Profile): boolean {
  const blocked = new Set([...profile.allergies, ...profile.dislikes].map(normalizeName));
  return recipe.ingredients.some((ri) => {
    const ing = getIngredient(ri.ingredientId);
    return blocked.has(normalizeName(ri.ingredientId)) || (ing !== undefined && blocked.has(normalizeName(ing.name)));
  });
}

/** 레시피 분류 · 제외 (REQ-060, REQ-061, design D1) */
export function matchRecipes(
  ingredientId: string, purchaseBase: number, inventory: InventoryLot[], profile: Profile, today: string,
  recipes: Recipe[] = RECIPES,
): RecipeMatchResult {
  const candidates = recipes
    .filter((r) => r.ingredients.some((ri) => ri.ingredientId === ingredientId))
    .slice(0, MAX_CANDIDATES)
    .filter((r) => !isBlocked(r, profile));

  const ready: RecipeMatch[] = [];
  const needsMore: RecipeMatch[] = [];
  for (const r of candidates) {
    const missing: RecipeMatch['missing'] = [];
    let servings = Number.POSITIVE_INFINITY;
    for (const ri of r.ingredients) {
      if (ri.ingredientId === ingredientId) {
        servings = Math.min(servings, Math.floor(purchaseBase / ri.amountBase + 1e-6));
        continue;
      }
      const have = freshStock(inventory, ri.ingredientId, today);
      if (have + 1e-6 < ri.amountBase) {
        missing.push({ ingredientId: ri.ingredientId, name: getIngredient(ri.ingredientId)?.name ?? ri.ingredientId,
          amountBase: Math.round((ri.amountBase - have) * 100) / 100 });
      } else {
        servings = Math.min(servings, Math.floor(have / ri.amountBase + 1e-6));
      }
    }
    const match: RecipeMatch = { recipeId: r.id, name: r.name, minutes: r.minutes, servings: missing.length ? 0 : servings, missing };
    if (missing.length === 0) ready.push(match);
    else needsMore.push(match);
  }
  return { ready, needsMore };
}

/** 지금 재료로 가능한 끼니 수 (REQ-060) */
export function mealsNowFrom(match: RecipeMatchResult, mealsTotal: number): number {
  const sum = match.ready.reduce((s, r) => s + (Number.isFinite(r.servings) ? r.servings : mealsTotal), 0);
  return Math.min(mealsTotal, sum);
}

/** simulate()에 넘기는 meals_now 계산기 */
export function mealsNowCalculator(inventory: InventoryLot[], profile: Profile, today: string) {
  return (ingredient: Ingredient, quantityBase: number, mealsTotal: number) =>
    mealsNowFrom(matchRecipes(ingredient.id, quantityBase, inventory, profile, today), mealsTotal);
}
