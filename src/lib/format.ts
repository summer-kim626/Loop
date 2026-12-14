import type { BaseUnit } from '../data/types';

export function won(n: number): string {
  return `${n.toLocaleString('ko-KR')}원`;
}

export function baseUnitLabel(unit: BaseUnit): string {
  return unit === 'ea' ? '개' : unit;
}

/** 기본 단위 수량을 읽기 쉬운 표기로 (1000g → 1kg) */
export function formatBase(amount: number, unit: BaseUnit): string {
  const n = Math.round(amount);
  if (unit === 'g' && n >= 1000 && n % 100 === 0) return `${n / 1000}kg`;
  if (unit === 'ml' && n >= 1000 && n % 100 === 0) return `${n / 1000}L`;
  return `${n.toLocaleString('ko-KR')}${baseUnitLabel(unit)}`;
}
