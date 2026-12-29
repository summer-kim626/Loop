import { INPUT_UNITS, type BaseUnit, type Ingredient, type InputUnit } from '../data/types';

export type ConvertResult =
  | { ok: true; quantityBase: number; label: string; averageWeight: boolean }
  | { ok: false; error: 'unit_unsupported'; label: string };

const AVERAGE_UNITS: InputUnit[] = ['봉', '망', '단'];

/** 입력 단위 → 재료 기본 단위 (REQ-013, P-03) */
export function toBase(ingredient: Ingredient, quantity: number, unit: InputUnit): ConvertResult {
  const label = `${quantity}${unit}`;
  const base = ingredient.baseUnit;
  let factor: number | undefined;
  let averageWeight = false;

  if (base === 'g' && unit === 'g') factor = 1;
  else if (base === 'g' && unit === 'kg') factor = 1000;
  else if (base === 'ml' && unit === 'ml') factor = 1;
  else if (base === 'ml' && unit === 'L') factor = 1000;
  else if (base === 'ea' && unit === '개') factor = 1;
  else {
    factor = ingredient.unitToBase[unit];
    averageWeight = factor !== undefined && (AVERAGE_UNITS.includes(unit) || unit === '개');
  }

  if (factor === undefined) return { ok: false, error: 'unit_unsupported', label };
  return { ok: true, quantityBase: quantity * factor, label, averageWeight };
}

const BASE_INPUT_UNIT: Record<BaseUnit, InputUnit> = { g: 'g', ml: 'ml', ea: '개' };

/** 재료를 고르면 자동으로 넣는 단위 (REQ-153) */
export function defaultUnit(ingredient: Ingredient): InputUnit {
  return BASE_INPUT_UNIT[ingredient.baseUnit];
}

/** 이 재료로 계산할 수 있는 입력 단위 (REQ-153) */
export function supportedUnits(ingredient: Ingredient): InputUnit[] {
  return INPUT_UNITS.filter((u) => toBase(ingredient, 1, u).ok);
}
