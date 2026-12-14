import { today } from '../lib/clock';
import { getDemo, getInventory, getLogs, getProfile } from '../lib/storage';
import { getIngredient, findExactIngredient } from '../data/ingredients';
import { mealsNowCalculator } from '../domain/recipes';
import { simulate, type SimulationInput, type SimulationResult } from '../domain/simulate';
import { answerQuestion } from '../domain/answers';
import { suggestCandidates, type Candidate } from './candidates';
import { recordSystemFailure, resetFailStreak } from './failStreak';
import { recordUsage } from './usage';

export const STEP_LABELS = ['보관 기한 확인', '내 한 끼 사용량 계산', '냉장고 재료와 레시피 맞추는 중', '소비 계획 만들기'] as const;
export const STEP_MS = 600;
export const TIMEOUT_MS = 10_000;
export const DEMO_FAILURE_MS = 1_500;

export type AnalyzeError = 'timeout' | 'unknown_ingredient' | 'server' | 'unit_unsupported';

export type AnalyzeOutcome =
  | { ok: true; result: SimulationResult; answer?: string; lowConfidence: boolean }
  | { ok: false; error: AnalyzeError; candidates?: Candidate[]; averageMeals?: number | null;
      failStreak?: number; unitLabel?: string };

export interface AnalyzeOptions {
  signal?: AbortSignal;
  onStep?: (doneCount: number) => void;
  /** 입력 화면에서 새로 시작한 분석이면 하루 사용 횟수에 센다 (REQ-070) */
  countsTowardLimit?: boolean;
  /** 테스트용: 계산 직전에 끼워 넣는 작업 (타임아웃 검증) */
  runner?: () => Promise<unknown>;
  /** 테스트용: 응답 해석을 앞에서부터 n번 실패시킨다 */
  parseFailures?: number;
}

class AbortError extends Error {
  constructor() { super('aborted'); this.name = 'AbortError'; }
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(new AbortError()); return; }
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); reject(new AbortError()); }, { once: true });
  });
}

export function isAbortError(e: unknown): boolean {
  return e instanceof Error && e.name === 'AbortError';
}

function context() {
  const inventory = getInventory();
  const profile = getProfile();
  const t = today();
  return { inventory, profile, logs: getLogs(), today: t, mealsNow: mealsNowCalculator(inventory, profile, t) };
}

/** 응답 형식 검증 — 실패하면 parse 오류로 본다 (N-09 E-02) */
export function parseResponse(raw: unknown): SimulationResult | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as SimulationResult;
  if (!['buy', 'reduce', 'skip'].includes(r.verdict) || !Array.isArray(r.reasons) || typeof r.calc !== 'object') return null;
  if (r.reasons.length < 1 || r.reasons.length > 3) return null;
  return r;
}

/** E-02 두 번 실패: 계산값 + 템플릿 문장만, confidence low */
export function templateOnly(r: SimulationResult): SimulationResult {
  const unitText = r.quantityLabel;
  return {
    ...r,
    reasons: [`${r.ingredientName} ${unitText}은 약 ${r.calc.meals_total}끼 분량이에요`],
    confidence: 'low',
  };
}

function averageMeals(input: SimulationInput): number | null {
  const ing = getIngredient(input.ingredientId);
  if (!ing) return null;
  const out = simulate(input, { ...context(), profile: { ...getProfile(), portionOverrides: {} }, logs: [] });
  return out.ok ? out.result.calc.meals_total : null;
}

/**
 * 분석 요청 (simulation-result design D1, simulation-fallback design D1)
 * 브라우저 안에서 계산하고, 단계 진행 · 시연 오류 주입 · 타임아웃 · 재시도를 흉내 낸다.
 */
export async function analyze(rawInput: SimulationInput, opts: AnalyzeOptions = {}): Promise<AnalyzeOutcome> {
  const { signal, onStep } = opts;
  const input: SimulationInput = {
    ...rawInput,
    ingredientId: rawInput.ingredientId ?? findExactIngredient(rawInput.name)?.id ?? null,
  };
  const demo = getDemo();
  const injected = demo.failureEnabled ? demo.failureType : null;

  const work = async (): Promise<AnalyzeOutcome> => {
    if (injected === 'timeout') {
      await sleep(DEMO_FAILURE_MS, signal);
      return { ok: false, error: 'timeout' };
    }
    if (injected === 'server') {
      await sleep(DEMO_FAILURE_MS, signal);
      return { ok: false, error: 'server' };
    }
    if (injected === 'unknown_ingredient') {
      await sleep(DEMO_FAILURE_MS, signal);
      return { ok: false, error: 'unknown_ingredient', candidates: suggestCandidates(input.name, input.ingredientId) };
    }

    for (let i = 0; i < STEP_LABELS.length; i += 1) {
      await sleep(STEP_MS, signal);
      onStep?.(i + 1);
    }
    if (opts.runner) await opts.runner();

    const out = simulate(input, context());
    if (!out.ok) {
      if (out.error === 'unknown_ingredient') {
        return { ok: false, error: 'unknown_ingredient', candidates: suggestCandidates(input.name) };
      }
      return { ok: false, error: 'unit_unsupported', unitLabel: out.unitLabel };
    }

    // E-02: 응답 해석 → 실패 시 1회 재요청 → 그래도 실패하면 템플릿
    const failures = opts.parseFailures ?? (injected === 'parse' ? 2 : 0);
    const attempt = (n: number): SimulationResult | null => (n < failures ? null : parseResponse(out.result));
    let parsed = attempt(0);
    if (!parsed) parsed = attempt(1);
    const lowConfidence = parsed === null;
    const result = parsed ?? templateOnly(out.result);
    return { ok: true, result, lowConfidence, answer: input.question ? answerQuestion(input.question, result) : undefined };
  };

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<AnalyzeOutcome>((resolve) => {
    timer = setTimeout(() => resolve({ ok: false, error: 'timeout' }), TIMEOUT_MS);
  });

  let outcome: AnalyzeOutcome;
  try {
    outcome = await Promise.race([work(), timeout]);
  } finally {
    clearTimeout(timer);
  }
  if (signal?.aborted) throw new AbortError();

  if (outcome.ok) {
    resetFailStreak();
    if (opts.countsTowardLimit && !outcome.lowConfidence) recordUsage();
  } else if (outcome.error === 'timeout' || outcome.error === 'server') {
    const streak = recordSystemFailure();
    outcome = { ...outcome, failStreak: streak.count, averageMeals: outcome.error === 'server' ? averageMeals(input) : undefined };
  }
  return outcome;
}
