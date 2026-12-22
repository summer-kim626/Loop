import { getIngredient } from '../data/ingredients';
import { won } from '../lib/format';
import type { SimulationResult } from './simulate';

export const QUESTIONS = {
  freeze: '냉동하면 얼마나 가요?',
  smallPack: '소포장이 나을까요?',
} as const;

export type QuestionText = (typeof QUESTIONS)[keyof typeof QUESTIONS];

/** 질문 칩 답변 템플릿 (simulation-result design D6) — 숫자는 계산값만 */
export function answerQuestion(question: string, r: SimulationResult): string {
  const c = r.calc;
  if (question === QUESTIONS.freeze) {
    const range = getIngredient(r.ingredientId)?.shelfLifeDays.freezer;
    return range ? `냉동하면 약 ${range[0]}일까지 보관할 수 있어요` : '이 재료는 냉동 보관 정보가 없어요';
  }
  if (question === QUESTIONS.smallPack) {
    const sp = c.small_pack;
    if (!sp || c.cost_per_meal === null) return '가격을 넣으면 소포장과 비교할 수 있어요';
    if (c.cost_per_meal === sp.costPerMeal) return `${sp.label}도 한 끼당 가격이 같아요`;
    const diff = Math.abs(c.cost_per_meal - sp.costPerMeal);
    return `${sp.label}이 한 끼당 ${won(diff)} ${sp.costPerMeal < c.cost_per_meal ? '싸요' : '비싸요'}`;
  }
  return '이 질문에는 아직 답할 수 없어요';
}
