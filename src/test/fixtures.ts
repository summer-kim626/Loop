import { addDays } from '../lib/clock';
import { setMember } from '../lib/storage';
import { seedConsumptionLog, seedInventory, seedProfile, getScenario, type ScenarioId } from '../data/scenarios';
import type { InventoryLot, Profile } from '../data/types';
import type { SimulationContext, SimulationInput } from '../domain/simulate';
import { mealsNowCalculator } from '../domain/recipes';

export const TODAY = '2026-12-14';

export function ctxFor(id: ScenarioId, patch: Partial<SimulationContext> = {}): SimulationContext {
  const s = getScenario(id);
  const inventory = patch.inventory ?? seedInventory(TODAY);
  const profile = patch.profile ?? seedProfile(s.weeklyHomeMeals);
  return { inventory, profile, logs: seedConsumptionLog(TODAY), today: TODAY,
    mealsNow: mealsNowCalculator(inventory, profile, TODAY), ...patch };
}

export function inputFor(id: ScenarioId): SimulationInput {
  const d = getScenario(id).draft;
  return { ingredientId: d.ingredientId, name: d.name, quantity: Number(d.quantity), unit: d.unit,
    price: d.price ? Number(d.price) : undefined, compareSmallPack: d.compareSmallPack };
}

export function lot(ingredientId: string, quantityBase: number, expiresInDays: number): InventoryLot {
  return { id: `t-${ingredientId}-${expiresInDays}-${quantityBase}`, ingredientId, quantityBase, displayLabel: `${quantityBase}`,
    purchasedAt: addDays(TODAY, -2), expiresAt: addDays(TODAY, expiresInDays), storage: 'fridge', expiryUserSet: false };
}

export function profile(patch: Partial<Profile> = {}): Profile {
  return { ...seedProfile(5), ...patch };
}

/** 예시를 이미 넣은 뒤 비운 것과 같은, 재고 없는 로그인 상태 */
export const asMember = () => setMember({ joinedAt: TODAY, seeded: true });
