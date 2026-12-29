import type { Recipe } from './types';

/** 레시피 (mock) — 재료량은 1인분 기준 기본 단위 */
export const RECIPES: Recipe[] = [
  { id: 'r-onion-egg', name: '양파 달걀볶음', minutes: 10, ingredients: [
    { ingredientId: 'onion', amountBase: 100 }, { ingredientId: 'egg', amountBase: 2 }, { ingredientId: 'green_onion', amountBase: 30 }] },
  { id: 'r-onion-potato', name: '양파 감자조림', minutes: 25, ingredients: [
    { ingredientId: 'onion', amountBase: 100 }, { ingredientId: 'potato', amountBase: 2 }] },
  { id: 'r-jeyuk', name: '제육볶음', minutes: 20, ingredients: [
    { ingredientId: 'pork', amountBase: 200 }, { ingredientId: 'onion', amountBase: 100 }, { ingredientId: 'green_onion', amountBase: 30 }] },
  { id: 'r-onion-curry', name: '양파 카레', minutes: 30, ingredients: [
    { ingredientId: 'onion', amountBase: 100 }, { ingredientId: 'potato', amountBase: 1 }, { ingredientId: 'carrot', amountBase: 50 }] },
  { id: 'r-onion-soup', name: '양파 수프', minutes: 35, ingredients: [
    { ingredientId: 'onion', amountBase: 150 }, { ingredientId: 'milk', amountBase: 200 }, { ingredientId: 'cheese', amountBase: 1 }] },
  { id: 'r-chicken-onion', name: '닭다리살 양파덮밥', minutes: 20, ingredients: [
    { ingredientId: 'chicken_thigh', amountBase: 166 }, { ingredientId: 'onion', amountBase: 100 }, { ingredientId: 'egg', amountBase: 1 }] },
  { id: 'r-chicken-grill', name: '닭다리살 대파구이', minutes: 20, ingredients: [
    { ingredientId: 'chicken_thigh', amountBase: 166 }, { ingredientId: 'green_onion', amountBase: 30 }] },
  { id: 'r-dakbokkeum', name: '닭볶음탕', minutes: 40, ingredients: [
    { ingredientId: 'chicken_thigh', amountBase: 166 }, { ingredientId: 'potato', amountBase: 1 }, { ingredientId: 'carrot', amountBase: 50 }] },
  { id: 'r-chicken-cabbage', name: '닭갈비 양배추볶음', minutes: 25, ingredients: [
    { ingredientId: 'chicken_thigh', amountBase: 166 }, { ingredientId: 'cabbage', amountBase: 150 }] },
  { id: 'r-egg-roll', name: '계란말이', minutes: 10, ingredients: [
    { ingredientId: 'egg', amountBase: 2 }, { ingredientId: 'green_onion', amountBase: 20 }] },
  { id: 'r-egg-tofu', name: '두부 계란부침', minutes: 15, ingredients: [
    { ingredientId: 'tofu', amountBase: 0.5 }, { ingredientId: 'egg', amountBase: 1 }] },
  { id: 'r-egg-spinach', name: '시금치 계란볶음', minutes: 10, ingredients: [
    { ingredientId: 'spinach', amountBase: 70 }, { ingredientId: 'egg', amountBase: 2 }] },
  { id: 'r-shrimp-egg', name: '새우 계란볶음밥', minutes: 15, ingredients: [
    { ingredientId: 'shrimp', amountBase: 100 }, { ingredientId: 'egg', amountBase: 1 }, { ingredientId: 'green_onion', amountBase: 20 }] },
  { id: 'r-kimchi-stew', name: '김치찌개', minutes: 25, ingredients: [
    { ingredientId: 'kimchi', amountBase: 150 }, { ingredientId: 'pork', amountBase: 100 }, { ingredientId: 'tofu', amountBase: 0.5 }] },
  { id: 'r-zucchini-stew', name: '애호박 된장찌개', minutes: 20, ingredients: [
    { ingredientId: 'zucchini', amountBase: 0.5 }, { ingredientId: 'tofu', amountBase: 0.5 }, { ingredientId: 'onion', amountBase: 50 }] },
  { id: 'r-bulgogi', name: '소불고기', minutes: 25, ingredients: [
    { ingredientId: 'beef', amountBase: 150 }, { ingredientId: 'onion', amountBase: 50 }, { ingredientId: 'garlic', amountBase: 10 }] },
  { id: 'r-tuna-kimchi-rice', name: '참치 김치볶음밥', minutes: 15, ingredients: [
    { ingredientId: 'tuna', amountBase: 1 }, { ingredientId: 'kimchi', amountBase: 80 }, { ingredientId: 'egg', amountBase: 1 }] },
  { id: 'r-tuna-cucumber-rice', name: '참치 오이비빔밥', minutes: 10, ingredients: [
    { ingredientId: 'tuna', amountBase: 1 }, { ingredientId: 'cucumber', amountBase: 0.5 }, { ingredientId: 'egg', amountBase: 1 }] },
  { id: 'r-sprout-soup', name: '콩나물국', minutes: 15, ingredients: [
    { ingredientId: 'bean_sprouts', amountBase: 100 }, { ingredientId: 'green_onion', amountBase: 20 }, { ingredientId: 'garlic', amountBase: 5 }] },
  { id: 'r-sprout-pork', name: '콩나물 제육볶음', minutes: 25, ingredients: [
    { ingredientId: 'bean_sprouts', amountBase: 100 }, { ingredientId: 'pork', amountBase: 200 }, { ingredientId: 'onion', amountBase: 50 }] },
  { id: 'r-enoki-egg', name: '팽이버섯 계란전', minutes: 15, ingredients: [
    { ingredientId: 'enoki', amountBase: 75 }, { ingredientId: 'egg', amountBase: 1 }] },
  { id: 'r-enoki-bacon', name: '팽이버섯 베이컨말이', minutes: 15, ingredients: [
    { ingredientId: 'enoki', amountBase: 75 }, { ingredientId: 'bacon', amountBase: 50 }] },
  { id: 'r-beef-enoki', name: '소고기 버섯볶음', minutes: 15, ingredients: [
    { ingredientId: 'beef', amountBase: 150 }, { ingredientId: 'enoki', amountBase: 75 }, { ingredientId: 'onion', amountBase: 50 }] },
  { id: 'r-bacon-cabbage', name: '베이컨 양배추볶음', minutes: 15, ingredients: [
    { ingredientId: 'bacon', amountBase: 50 }, { ingredientId: 'cabbage', amountBase: 150 }] },
  { id: 'r-bacon-potato', name: '베이컨 감자볶음', minutes: 20, ingredients: [
    { ingredientId: 'bacon', amountBase: 50 }, { ingredientId: 'potato', amountBase: 1 }, { ingredientId: 'onion', amountBase: 50 }] },
  { id: 'r-cucumber-salad', name: '오이무침', minutes: 10, ingredients: [
    { ingredientId: 'cucumber', amountBase: 0.5 }, { ingredientId: 'onion', amountBase: 50 }, { ingredientId: 'garlic', amountBase: 5 }] },
  { id: 'r-shrimp-zucchini', name: '새우 애호박볶음', minutes: 15, ingredients: [
    { ingredientId: 'shrimp', amountBase: 100 }, { ingredientId: 'zucchini', amountBase: 0.5 }, { ingredientId: 'garlic', amountBase: 5 }] },
  { id: 'r-spinach-soup', name: '시금치 된장국', minutes: 15, ingredients: [
    { ingredientId: 'spinach', amountBase: 70 }, { ingredientId: 'tofu', amountBase: 0.5 }, { ingredientId: 'green_onion', amountBase: 20 }] },
  { id: 'r-steamed-egg', name: '계란찜', minutes: 15, ingredients: [
    { ingredientId: 'egg', amountBase: 2 }, { ingredientId: 'green_onion', amountBase: 10 }] },
  { id: 'r-potato-cheese', name: '감자 치즈구이', minutes: 20, ingredients: [
    { ingredientId: 'potato', amountBase: 2 }, { ingredientId: 'cheese', amountBase: 1 }] },
];
