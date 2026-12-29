import { describe, expect, it } from 'vitest';
import { filterIngredients, filterRecipes, listRecipes, matchRecipes, mealsNowFrom, recommendRecipes } from './recipes';
import { INGREDIENTS } from '../data/ingredients';
import { RECIPES } from '../data/recipes';
import { lot, profile, TODAY } from '../test/fixtures';
import type { Recipe } from '../data/types';

describe('저장된 레시피 (REQ-172)', () => {
  it('30개이고 이름과 ID가 겹치지 않는다', () => {
    expect(RECIPES).toHaveLength(30);
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(30);
    expect(new Set(RECIPES.map((r) => r.name)).size).toBe(30);
  });
  it('사전에 있는 재료만 0보다 큰 양으로 쓰고, 모든 재료가 한 번 이상 쓰인다', () => {
    const used = RECIPES.flatMap((r) => r.ingredients);
    expect(used.every((ri) => ri.amountBase > 0)).toBe(true);
    expect(RECIPES.every((r) => new Set(r.ingredients.map((ri) => ri.ingredientId)).size === r.ingredients.length)).toBe(true);
    expect([...new Set(used.map((ri) => ri.ingredientId))].sort()).toEqual(INGREDIENTS.map((i) => i.id).sort());
  });
  it('레시피가 없던 참치캔도 찾는다', () => {
    const r = matchRecipes('tuna', 1, [], profile(), TODAY);
    expect(r.needsMore.map((x) => x.name)).toEqual(['참치 김치볶음밥', '참치 오이비빔밥']);
  });
  it('계란 2개와 대파 10g이면 계란찜만 바로 가능', () => {
    const items = listRecipes([lot('egg', 2, 5), lot('green_onion', 10, 5)], profile(), TODAY);
    expect(items[0].recipe.name).toBe('계란찜');
    expect(items.filter((i) => i.ready)).toHaveLength(1);
  });
});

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
    const r = matchRecipes('cucumber', 3, [], profile({ allergies: ['오이'] }), TODAY);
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

describe('레시피 목록 (REQ-159 · REQ-160)', () => {
  const isReady = (items: ReturnType<typeof listRecipes>, name: string) => items.find((i) => i.recipe.name === name)?.ready;
  it('딱 맞는 양이면 바로 가능하고 앞에 온다. 나머지는 저장된 순서', () => {
    const items = listRecipes([lot('egg', 2, 5), lot('green_onion', 20, 5)], profile(), TODAY);
    const ready = ['계란말이', '계란찜'];
    expect(items.filter((i) => i.ready).map((i) => i.recipe.name)).toEqual(ready);
    expect(items.slice(0, 2).map((i) => i.recipe.name)).toEqual(ready);
    expect(items.slice(2).map((i) => i.recipe.id)).toEqual(RECIPES.filter((r) => !ready.includes(r.name)).map((r) => r.id));
  });
  it('양이 모자라거나 기한이 지난 재료가 있으면 바로 가능이 아니다', () => {
    expect(isReady(listRecipes([lot('egg', 1, 5), lot('green_onion', 300, 5)], profile(), TODAY), '계란말이')).toBe(false);
    expect(isReady(listRecipes([lot('egg', 10, 5), lot('spinach', 200, -1)], profile(), TODAY), '시금치 계란볶음')).toBe(false);
  });
  it('알레르기 · 기피 재료가 든 레시피는 뺀다', () => {
    const items = listRecipes([], profile({ allergies: ['새우'], dislikes: ['두부'] }), TODAY);
    expect(items.some((i) => i.recipe.ingredients.some((ri) => ['shrimp', 'tofu'].includes(ri.ingredientId)))).toBe(false);
    expect(items.length).toBeLessThan(RECIPES.length);
  });
  it('바로 가능 판단이 결과 화면의 분류와 같다', () => {
    const inv = [lot('egg', 6, 5), lot('green_onion', 300, 5), lot('onion', 1000, 9), lot('tofu', 1, 2), lot('potato', 1, 3)];
    const ready = listRecipes(inv, profile(), TODAY).filter((i) => i.ready).map((i) => i.recipe.id);
    const onion = matchRecipes('onion', 1000, inv, profile(), TODAY);
    const hasOnion = (id: string) => RECIPES.find((r) => r.id === id)!.ingredients.some((ri) => ri.ingredientId === 'onion');
    expect(ready.filter(hasOnion)).toEqual(onion.ready.map((r) => r.recipeId));
  });
});

describe('레시피 재료 필터 (REQ-162)', () => {
  const all = listRecipes([], profile(), TODAY);
  const pick = (ids: string[], matchAll: boolean) => filterRecipes(all, ids, matchAll).map((i) => i.recipe.name);
  it('쓰이는 재료만 많이 쓰이는 순서로, 제외된 레시피의 재료는 뺀다', () => {
    expect(filterIngredients(all)).toHaveLength(22);
    expect(filterIngredients(all).slice(0, 4)).toEqual(['onion', 'egg', 'green_onion', 'potato']);
    expect(filterIngredients(listRecipes([], profile({ allergies: ['새우'] }), TODAY))).not.toContain('shrimp');
  });
  it('기본은 하나라도, 체크하면 모두 들어간 레시피. 고르지 않으면 전체', () => {
    expect(pick([], true)).toHaveLength(RECIPES.length);
    expect(pick(['kimchi', 'spinach'], false)).toEqual(['시금치 계란볶음', '김치찌개', '참치 김치볶음밥', '시금치 된장국']);
    expect(pick(['kimchi', 'spinach'], true)).toEqual([]);
    expect(pick(['egg', 'green_onion'], true)).toEqual(['양파 달걀볶음', '계란말이', '새우 계란볶음밥', '계란찜']);
  });
});

describe('홈 추천 레시피 (REQ-166)', () => {
  const names = (...args: Parameters<typeof recommendRecipes>) => recommendRecipes(...args).map((i) => i.recipe.name);
  it('가진 재료가 든 레시피만, 모자란 재료가 적은 순서', () => {
    expect(names([lot('potato', 3, 5)], profile(), TODAY)).toEqual(['양파 감자조림', '감자 치즈구이', '양파 카레', '닭볶음탕', '베이컨 감자볶음']);
  });
  it('양이 모자라도 가진 재료로 보고, 바로 가능한 레시피는 뺀다', () => {
    const list = names([lot('egg', 2, 5), lot('green_onion', 20, 5)], profile(), TODAY);
    expect(list).not.toContain('계란말이');
    expect(list[0]).toBe('두부 계란부침');
    expect(names([lot('kimchi', 1, 5)], profile(), TODAY)).toEqual(['김치찌개', '참치 김치볶음밥']);
  });
  it('가진 재료가 든 레시피가 없으면 저장된 순서로 대신한다. 기한 지난 재료는 세지 않는다', () => {
    const saved = RECIPES.map((r) => r.name);
    expect(names([], profile(), TODAY)).toEqual(saved);
    expect(names([lot('spinach', 200, -1)], profile(), TODAY)).toEqual(saved);
  });
  it('알레르기 재료가 든 레시피는 대신 보여 줄 때도 뺀다', () => {
    const p = profile({ allergies: ['새우'] });
    expect(names([lot('egg', 1, 5)], p, TODAY)).not.toContain('새우 계란볶음밥');
    expect(names([], p, TODAY)).not.toContain('새우 계란볶음밥');
  });
});
