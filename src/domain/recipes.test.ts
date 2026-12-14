import { describe, expect, it } from 'vitest';
import { matchRecipes, mealsNowFrom } from './recipes';
import { INGREDIENTS } from '../data/ingredients';
import { RECIPES } from '../data/recipes';
import { lot, profile, TODAY } from '../test/fixtures';
import type { Recipe } from '../data/types';

describe('recipe matching (REQ-060)', () => {
  it('재고에 달걀 · 대파 → 양파 달걀볶음 바로 가능', () => {
    const r = matchRecipes('onion', 1000, [lot('egg', 6, 5), lot('green_onion', 300, 5)], profile(), TODAY);
    expect(r.ready.map((x) => x.name)).toContain('양파 달걀볶음');
  });
  it('감자 없음 → 양파 감자조림은 재료 필요, 감자 2개', () => {
    const r = matchRecipes('onion', 1000, [], profile(), TODAY);
    const m = r.needsMore.find((x) => x.name === '양파 감자조림')!;
    expect(m.missing).toEqual([{ ingredientId: 'potato', name: '감자', amountBase: 2 }]);
  });
  it('레시피 없음 → 두 목록 모두 비어 있음', () => {
    const r = matchRecipes('cucumber', 3, [], profile(), TODAY);
    expect(r).toEqual({ ready: [], needsMore: [] });
  });
  it('meals_now: 3끼 + 3끼 = 6, 총 끼니 상한', () => {
    const fake = (servings: number) => ({ recipeId: 'x', name: 'x', minutes: 1, servings, missing: [] });
    expect(mealsNowFrom({ ready: [fake(3), fake(3)], needsMore: [] }, 10)).toBe(6);
    expect(mealsNowFrom({ ready: [fake(15)], needsMore: [] }, 10)).toBe(10);
  });
  it('후보는 최대 30개', () => {
    const many: Recipe[] = Array.from({ length: 40 }, (_, i) => ({ id: `r${i}`, name: `r${i}`, minutes: 1,
      ingredients: [{ ingredientId: 'onion', amountBase: 100 }] }));
    const r = matchRecipes('onion', 1000, [], profile(), TODAY, many);
    expect(r.ready.length + r.needsMore.length).toBe(30);
  });
});

describe('먹으면 안 되는 레시피 제외 (REQ-061, SCRUM-38)', () => {
  it('알레르기 새우 → 새우 레시피 없음', () => {
    const r = matchRecipes('egg', 30, [lot('shrimp', 300, 30), lot('green_onion', 300, 5)], profile({ allergies: ['shrimp'] }), TODAY);
    expect([...r.ready, ...r.needsMore].some((x) => x.name.includes('새우'))).toBe(false);
  });
  it('기한 지난 달걀 → 양파 달걀볶음은 바로 가능이 아니고 달걀이 모자람', () => {
    const r = matchRecipes('onion', 1000, [lot('egg', 18, -1), lot('green_onion', 300, 5)], profile(), TODAY);
    expect(r.ready.map((x) => x.name)).not.toContain('양파 달걀볶음');
    expect(r.needsMore.find((x) => x.name === '양파 달걀볶음')!.missing.map((m) => m.ingredientId)).toContain('egg');
  });
  it('조합 데이터 전체에서 금지 레시피 노출 0건', () => {
    const combos = [
      { allergies: ['shrimp', 'egg'], dislikes: ['onion', 'cabbage'] },
      { allergies: ['pork'], dislikes: ['milk'] },
      { allergies: ['tofu', 'beef'], dislikes: ['green_onion', '감자'] },
    ];
    const inventory = [lot('egg', 18, -2), lot('spinach', 200, -1), lot('milk', 1000, -3), lot('green_onion', 300, 4),
      lot('potato', 3, 6), lot('pork', 400, 3), lot('tofu', 1, 1)];
    const expired = new Set(['egg', 'spinach', 'milk']);
    let violations = 0;
    for (const c of combos) {
      const banned = new Set([...c.allergies, ...c.dislikes, ...(c.dislikes.includes('감자') ? ['potato'] : [])]);
      for (const ing of INGREDIENTS) {
        const r = matchRecipes(ing.id, 1000, inventory, profile(c), TODAY);
        for (const m of [...r.ready, ...r.needsMore]) {
          const recipe = RECIPES.find((x) => x.id === m.recipeId)!;
          if (recipe.ingredients.some((ri) => banned.has(ri.ingredientId))) violations += 1;
        }
        for (const m of r.ready) {
          const recipe = RECIPES.find((x) => x.id === m.recipeId)!;
          if (recipe.ingredients.some((ri) => ri.ingredientId !== ing.id && expired.has(ri.ingredientId))) violations += 1;
        }
      }
    }
    expect(violations).toBe(0);
  });
});
