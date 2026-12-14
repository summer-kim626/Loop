import { won } from '../lib/format';
import type { Verdict } from './verdict';

export interface ReasonInput {
  verdict: Verdict;
  mealsTotal: number;
  mealsWithinExpiry: number;
  mealsInStock: number;
  expiryDays: number;
  eaten: number;
  averageBased: boolean;
  smallPack: { label: string; costPerMeal: number; recommended: boolean } | null;
  recommendedLabel: string | null;
}

export const FORBIDDEN_WORDS = ['사세요', '놓치지', '지금 바로', '서두르', '구매하세요', '꼭 사'];
export const MAX_REASON_LENGTH = 40;

/** 판정 이유 1 ~ 3개 템플릿 문장 (승인 Q5, REQ-011) */
export function buildReasons(r: ReasonInput): string[] {
  const out: string[] = [];
  if (r.mealsTotal === 0) {
    out.push('한 끼 분량보다 적은 양이에요');
  } else if (r.verdict === 'buy') {
    out.push(`${r.mealsTotal}끼 분량이고 ${r.expiryDays}일 안에 다 쓸 수 있어요`);
  } else if (r.verdict === 'reduce') {
    out.push(`${r.expiryDays}일 안에 ${r.mealsTotal}끼 중 ${r.eaten}끼만 쓸 수 있어요`);
    if (r.recommendedLabel) out.push(`${r.recommendedLabel}이면 기한 안에 다 쓸 수 있어요`);
  } else {
    out.push(`집에 있는 양이 ${r.mealsInStock}끼 분량이에요`);
    out.push(`${r.expiryDays}일 동안 쓸 양은 이미 충분해요`);
  }
  if (r.smallPack?.recommended && out.length < 3) {
    out.push(`${r.smallPack.label}은 한 끼당 ${won(r.smallPack.costPerMeal)}이에요`);
  }
  if (r.averageBased && out.length < 3) out.push('1인 가구 평균 사용량 기준이에요');
  return out.slice(0, 3);
}
