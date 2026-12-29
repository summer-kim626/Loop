import { RECIPES } from '../data/recipes';
import { getIngredient, normalizeName } from '../data/ingredients';
import type { Ingredient, InventoryLot, Profile, Recipe } from '../data/types';
import { freshStock } from './simulate';

export const MAX_CANDIDATES = 30;
/** 분석 결과에서 구역마다 보여 줄 레시피 수. 앱과 랜딩이 함께 쓴다 (REQ-062 · REQ-133) */
export const MAX_RESULT_RECIPES = 4;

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

/** 레시피 1인분에 드는 재료의 양(기본 단위). 그 재료가 없으면 undefined (REQ-062) */
export function recipePortion(recipeId: string, ingredientId: string): number | undefined {
  return RECIPES.find((r) => r.id === recipeId)?.ingredients.find((i) => i.ingredientId === ingredientId)?.amountBase;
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

export interface RecipeListItem {
  recipe: Recipe;
  /** 1인분 재료가 모두 기한 안에 충분히 있다 */
  ready: boolean;
}

/** 레시피 화면의 전체 목록. 바로 만들 수 있는 것부터, 그 안에서는 저장된 순서 (REQ-159 · REQ-160) */
export function listRecipes(
  inventory: InventoryLot[], profile: Profile, today: string, recipes: Recipe[] = RECIPES,
): RecipeListItem[] {
  const items = recipes.filter((r) => !isBlocked(r, profile)).map((recipe) => ({
    recipe,
    ready: recipe.ingredients.every((ri) => freshStock(inventory, ri.ingredientId, today) + 1e-6 >= ri.amountBase),
  }));
  return [...items.filter((i) => i.ready), ...items.filter((i) => !i.ready)];
}

/** 필터에 놓을 재료 ID. 많이 쓰이는 순서, 같으면 저장된 레시피에 먼저 나온 순서 (REQ-162) */
export function filterIngredients(items: RecipeListItem[], recipes: Recipe[] = RECIPES): string[] {
  const shown = new Set(items.map((i) => i.recipe.id));
  const count = new Map<string, number>();
  for (const r of recipes) {
    if (!shown.has(r.id)) continue;
    for (const { ingredientId } of r.ingredients) count.set(ingredientId, (count.get(ingredientId) ?? 0) + 1);
  }
  return [...count].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}

/** 고른 재료로 거른다. 기본은 하나라도, matchAll이면 모두 들어간 레시피 (REQ-162) */
export function filterRecipes(items: RecipeListItem[], ingredientIds: string[], matchAll: boolean): RecipeListItem[] {
  if (ingredientIds.length === 0) return items;
  return items.filter(({ recipe }) => {
    const has = (id: string) => recipe.ingredients.some((ri) => ri.ingredientId === id);
    return matchAll ? ingredientIds.every(has) : ingredientIds.some(has);
  });
}

/**
 * 홈의 추천 레시피 (REQ-166). 가진 재료가 하나라도 든 레시피를 모자란 재료가 적은 순서로 돌려준다.
 * 바로 만들 수 있는 것은 따로 보여 주므로 뺀다. 맞는 것이 없으면 나머지 레시피를 저장된 순서로 대신한다.
 */
export function recommendRecipes(
  inventory: InventoryLot[], profile: Profile, today: string, recipes: Recipe[] = RECIPES,
): RecipeListItem[] {
  const rest = listRecipes(inventory, profile, today, recipes).filter((i) => !i.ready);
  const stockOf = (id: string) => freshStock(inventory, id, today);
  const missing = ({ recipe }: RecipeListItem) =>
    recipe.ingredients.filter((ri) => stockOf(ri.ingredientId) + 1e-6 < ri.amountBase).length;
  const owned = rest.filter(({ recipe }) => recipe.ingredients.some((ri) => stockOf(ri.ingredientId) > 0));
  return owned.length > 0 ? owned.sort((a, b) => missing(a) - missing(b)) : rest;
}
