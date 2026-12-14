import { addDays } from '../lib/clock';
import type { ConsumptionLog, InputUnit, InventoryLot, Profile } from './types';

export type ScenarioId = 'onion' | 'chicken' | 'egg';

export interface ScenarioDraft {
  name: string;
  ingredientId: string;
  quantity: string;
  unit: InputUnit;
  price: string;
  compareSmallPack: boolean;
}

export interface Scenario {
  id: ScenarioId;
  label: string;
  description: string;
  expectedVerdict: 'buy' | 'reduce' | 'skip';
  draft: ScenarioDraft;
  weeklyHomeMeals: number;
}

/** N-05 §3 정상 시나리오 1 ~ 3 */
export const SCENARIOS: Scenario[] = [
  {
    id: 'onion', label: '① 양파 1kg', description: '재고에 양파가 없고 기한 안에 다 쓸 수 있어요',
    expectedVerdict: 'buy', weeklyHomeMeals: 5,
    draft: { name: '양파', ingredientId: 'onion', quantity: '1', unit: 'kg', price: '', compareSmallPack: false },
  },
  {
    id: 'chicken', label: '② 닭다리살 2kg', description: '가격 · 소포장 비교 · 주 4회 집밥',
    expectedVerdict: 'reduce', weeklyHomeMeals: 4,
    draft: { name: '닭다리살', ingredientId: 'chicken_thigh', quantity: '2', unit: 'kg', price: '15900', compareSmallPack: true },
  },
  {
    id: 'egg', label: '③ 계란 30구', description: '냉장고에 계란 18개가 이미 있어요',
    expectedVerdict: 'skip', weeklyHomeMeals: 7,
    draft: { name: '계란', ingredientId: 'egg', quantity: '30', unit: '개', price: '8980', compareSmallPack: false },
  },
];

export function getScenario(id: ScenarioId): Scenario {
  const s = SCENARIOS.find((x) => x.id === id);
  if (!s) throw new Error(`unknown scenario ${id}`);
  return s;
}

function lot(id: string, ingredientId: string, quantityBase: number, displayLabel: string, today: string,
  expiresInDays: number, storage: InventoryLot['storage'] = 'fridge'): InventoryLot {
  return {
    id, ingredientId, quantityBase, displayLabel, storage,
    purchasedAt: addDays(today, -3), expiresAt: addDays(today, expiresInDays), expiryUserSet: false,
  };
}

/** 기본 재고 — 날짜는 앱 실행일 기준으로 만든다 */
export function seedInventory(today: string): InventoryLot[] {
  return [
    lot('seed-egg', 'egg', 18, '18개', today, 5),
    lot('seed-tofu', 'tofu', 1, '1모', today, 1),
    lot('seed-milk', 'milk', 1000, '1L', today, 2),
    lot('seed-pork', 'pork', 400, '400g', today, 3),
    lot('seed-green-onion', 'green_onion', 300, '1단', today, 4),
    lot('seed-potato', 'potato', 3, '3개', today, 6, 'room'),
    lot('seed-spinach', 'spinach', 200, '200g', today, -1),
    lot('seed-kimchi', 'kimchi', 1000, '1kg', today, 30),
  ];
}

/** 양파 소비 이력 8주 (주 4회 · 회당 100g) */
export function seedConsumptionLog(today: string): ConsumptionLog[] {
  const logs: ConsumptionLog[] = [];
  for (let i = 0; i < 32; i += 1) {
    logs.push({ ingredientId: 'onion', amountBase: 100, date: addDays(today, -56 + Math.floor(i * 1.75)) });
  }
  return logs;
}

export function seedProfile(weeklyHomeMeals = 5): Profile {
  return { weeklyHomeMeals, allergies: [], dislikes: [], portionOverrides: {} };
}
