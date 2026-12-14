import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { analyze, TIMEOUT_MS } from './analyze';
import { getFailStreak } from './failStreak';
import { getUsage, recordUsage, remainingToday } from './usage';
import { suggestCandidates } from './candidates';
import { recordDecision, getDecisions } from './decisions';
import { validateDraft } from './validation';
import { EMPTY_DRAFT } from './draft';
import { setDemo, setProfile } from '../lib/storage';
import { setNow } from '../lib/clock';
import { seedProfile } from '../data/scenarios';
import { inputFor, TODAY } from '../test/fixtures';

const NOON_KST = Date.parse(`${TODAY}T03:00:00Z`);

beforeEach(() => { vi.useFakeTimers(); setNow(NOON_KST); });
afterEach(() => { vi.useRealTimers(); setNow(null); });

async function run<T>(p: Promise<T>): Promise<T> {
  await vi.advanceTimersByTimeAsync(TIMEOUT_MS + 1000);
  return p;
}

describe('analyze (REQ-040, REQ-050 ~ REQ-053)', () => {
  it('정상: 4단계 진행 후 결과', async () => {
    const steps: number[] = [];
    const out = await run(analyze(inputFor('onion'), { onStep: (n) => steps.push(n) }));
    expect(steps).toEqual([1, 2, 3, 4]);
    expect(out.ok && out.result.verdict).toBe('buy');
  });
  it('취소하면 결과 없이 AbortError', async () => {
    const ctrl = new AbortController();
    const p = analyze(inputFor('onion'), { signal: ctrl.signal });
    const assertion = expect(p).rejects.toThrow('aborted');
    ctrl.abort();
    await vi.advanceTimersByTimeAsync(100);
    await assertion;
  });
  it('10초 초과 → 재요청 없이 timeout, 연속 실패 +1', async () => {
    let calls = 0;
    const out = await run(analyze(inputFor('onion'), { runner: () => { calls += 1; return new Promise(() => {}); } }));
    expect(out).toMatchObject({ ok: false, error: 'timeout' });
    expect(calls).toBe(1);
    expect(getFailStreak().count).toBe(1);
  });
  it('시연 타임아웃 · 서버 오류(평균 약 10끼) · 3회 연속 · 성공 시 0', async () => {
    setDemo({ failureEnabled: true, failureType: 'server' });
    const a = await run(analyze(inputFor('onion')));
    expect(a).toMatchObject({ ok: false, error: 'server', averageMeals: 10, failStreak: 1 });
    setDemo({ failureEnabled: true, failureType: 'timeout' });
    await run(analyze(inputFor('onion')));
    const c = await run(analyze(inputFor('onion')));
    expect(c).toMatchObject({ failStreak: 3 });
    setDemo({ failureEnabled: false, failureType: 'timeout' });
    await run(analyze(inputFor('onion')));
    expect(getFailStreak().count).toBe(0);
  });
  it('응답 해석 실패 두 번 → 템플릿 문장 · low', async () => {
    setDemo({ failureEnabled: true, failureType: 'parse' });
    const out = await run(analyze(inputFor('onion'), { countsTowardLimit: true }));
    expect(out.ok && out.lowConfidence).toBe(true);
    expect(out.ok && out.result.reasons).toEqual(['양파 1kg은 약 10끼 분량이에요']);
    expect(out.ok && out.result.confidence).toBe('low');
    expect(getUsage().count).toBe(0);
  });
  it('응답 해석 첫 실패만 → 재시도 성공 → 정상 결과', async () => {
    const out = await run(analyze(inputFor('onion'), { parseFailures: 1 }));
    expect(out.ok && out.lowConfidence).toBe(false);
    expect(out.ok && out.result.confidence).not.toBe('low');
  });
  it('재료 인식 실패: 양퍄 → 양파 후보, 연속 실패는 그대로', async () => {
    const out = await run(analyze({ ...inputFor('onion'), ingredientId: null, name: '양퍄' }));
    expect(out.ok).toBe(false);
    expect(!out.ok && out.candidates?.map((c) => c.name)).toContain('양파');
    expect(getFailStreak().count).toBe(0);
  });
  it('시연 재료 인식 실패 → 후보 3개', async () => {
    setDemo({ failureEnabled: true, failureType: 'unknown_ingredient' });
    const out = await run(analyze(inputFor('onion')));
    expect(!out.ok && out.candidates).toHaveLength(3);
  });
  it('계란 1단 → 단위 환산 불가', async () => {
    const out = await run(analyze({ ...inputFor('egg'), quantity: 1, unit: '단' }));
    expect(out).toMatchObject({ ok: false, error: 'unit_unsupported', unitLabel: '단' });
  });
  it('질문을 붙이면 답이 함께 온다', async () => {
    const out = await run(analyze({ ...inputFor('onion'), question: '냉동하면 얼마나 가요?' }));
    expect(out.ok && out.answer).toBe('냉동하면 약 60일까지 보관할 수 있어요');
  });
  it('주간 집밥 7회면 ② 결과가 buy', async () => {
    setProfile(seedProfile(7));
    const out = await run(analyze(inputFor('chicken')));
    expect(out.ok && out.result.verdict).toBe('buy');
  });
});

describe('usage limit (REQ-070)', () => {
  it('성공만 집계, 결과 화면 재분석은 미집계', async () => {
    await run(analyze(inputFor('onion'), { countsTowardLimit: true }));
    setDemo({ failureEnabled: true, failureType: 'timeout' });
    await run(analyze(inputFor('onion'), { countsTowardLimit: true }));
    setDemo({ failureEnabled: false, failureType: 'timeout' });
    await run(analyze({ ...inputFor('onion'), question: '냉동하면 얼마나 가요?' }, { countsTowardLimit: false }));
    expect(getUsage().count).toBe(1);
  });
  it('자정(KST)에 초기화', () => {
    recordUsage(); recordUsage(); recordUsage();
    expect(remainingToday()).toBe(0);
    setNow(Date.parse(`${TODAY}T15:00:00Z`)); // 다음 날 00:00 KST
    expect(remainingToday()).toBe(3);
  });
});

describe('candidates · decisions · validation', () => {
  it('비슷한 이름이 없으면 후보 없음', () => {
    expect(suggestCandidates('용과')).toEqual([]);
  });
  it('같은 결과의 결정은 덮어쓴다 (REQ-042)', () => {
    recordDecision('res-1', 'egg', 'skip', 'buy');
    recordDecision('res-1', 'egg', 'skip', 'reduce');
    expect(getDecisions()).toHaveLength(1);
    expect(getDecisions()[0].choice).toBe('reduce');
  });
  it('입력 규칙 경계값 (REQ-030)', () => {
    const v = (p: Partial<typeof EMPTY_DRAFT>) => validateDraft({ ...EMPTY_DRAFT, ...p });
    expect(v({ name: '양파' }).complete).toBe(false);
    expect(v({ name: '양파', quantity: '1', unit: 'kg' }).complete).toBe(true);
    expect(v({ name: 'a'.repeat(21), quantity: '1', unit: 'kg' }).errors.name).toBeDefined();
    expect(v({ quantity: '0' }).errors.quantity).toBe('0보다 큰 수를 넣어 주세요');
    expect(v({ price: '1000000' }).errors.price).toBeUndefined();
    expect(v({ price: '1000001' }).errors.price).toBe('1,000,000원 이하로 넣어 주세요');
  });
});
