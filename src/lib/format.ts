import type { BaseUnit } from '../data/types';

export function won(n: number): string {
  return `${n.toLocaleString('ko-KR')}원`;
}

export function baseUnitLabel(unit: BaseUnit): string {
  return unit === 'ea' ? '개' : unit;
}

/** 화면에 적는 자릿수로 반올림. 개수는 소수 첫째 자리, 무게 · 부피는 정수 */
export function roundBase(amount: number, unit: BaseUnit): number {
  return unit === 'ea' ? Math.round(amount * 10) / 10 : Math.round(amount);
}

/** 기본 단위 수량을 읽기 쉬운 표기로 (1000g → 1kg). 개수는 0.5개처럼 소수 첫째 자리까지 */
export function formatBase(amount: number, unit: BaseUnit): string {
  const n = roundBase(amount, unit);
  if (unit === 'g' && n >= 1000 && n % 100 === 0) return `${n / 1000}kg`;
  if (unit === 'ml' && n >= 1000 && n % 100 === 0) return `${n / 1000}L`;
  return `${n.toLocaleString('ko-KR')}${baseUnitLabel(unit)}`;
}
