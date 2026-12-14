import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../test/render';
import { setNow } from '../lib/clock';
import { KEYS, getDemo, getInventory, setDemo, setInventory } from '../lib/storage';
import { TIMEOUT_MS } from '../services/analyze';
import { saveDraft, EMPTY_DRAFT } from '../services/draft';
import { getScenario } from '../data/scenarios';
import { applyScenario } from '../services/scenario';
import { lot, TODAY } from '../test/fixtures';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); setNow(Date.parse(`${TODAY}T03:00:00Z`)); });
afterEach(() => { vi.useRealTimers(); setNow(null); });

const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(TIMEOUT_MS + 500); });
const fillScenario = (id: 'onion' | 'chicken' | 'egg') => applyScenario(id, { overwriteData: true });

describe('셸 (REQ-001, REQ-005)', () => {
  it('440px 중앙 정렬 레이아웃 규칙', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8')
      + readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect(css).toContain('--app-max: 440px');
    expect(css).toMatch(/\.app-frame \{[^}]*max-width: var\(--app-max\)/);
    expect(css).toMatch(/\.app \{[^}]*justify-content: center/);
  });
  it('사기 전 확인 탭 → 입력 화면, 탭 강조', async () => {
    const { user } = renderApp('/');
    await user.click(within(screen.getByRole('navigation', { name: '하단 메뉴' })).getByRole('button', { name: /사기 전 확인/ }));
    expect(screen.getByLabelText('재료')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /사기 전 확인/, current: 'page' })).toBeInTheDocument();
  });
  it('준비 중 탭은 이동하지 않고 안내', async () => {
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: /레시피/ }));
    expect(screen.getByText('준비 중이에요')).toBeInTheDocument();
    expect(screen.getByText('기한이 얼마 안 남았어요')).toBeInTheDocument();
  });
  it('하위 화면 헤더: 뒤로가기 · LOOP · 제목, 로그인 없음', () => {
    renderApp('/simulate');
    expect(screen.getByRole('button', { name: '뒤로가기' })).toBeInTheDocument();
    expect(screen.getByText('LOOP')).toBeInTheDocument();
    expect(screen.getByText('사기 전 확인', { selector: '.header-title' })).toBeInTheDocument();
    expect(screen.queryByText(/로그인/)).toBeNull();
  });
});

describe('시연 패널 (REQ-003, REQ-004)', () => {
  it('예시 데이터 채우기: 덮어쓰기 안내 후 ② 입력 · 재고가 채워짐', async () => {
    setInventory([lot('onion', 100, 2)]);
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: '시연' }));
    await user.click(screen.getByRole('button', { name: /② 닭다리살 2kg/ }));
    expect(screen.getByText(/지금 재고가 예시 데이터로 바뀌어요/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '예시로 채우기' }));
    expect(screen.getByLabelText('재료')).toHaveValue('닭다리살');
    expect(screen.getByRole('button', { name: '2kg · 15,900원' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByLabelText('수량')).toBeNull();
    expect(screen.getByRole('switch', { name: '소포장과 비교' })).toHaveAttribute('aria-checked', 'true');
    expect(getInventory().some((l) => l.id === 'seed-egg')).toBe(true);
  });
  it('오류 체험 토글 · 체험 중 표시 · 저장 유지 · 초기화', async () => {
    setInventory([lot('onion', 100, 2)]);
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: '시연' }));
    await user.click(screen.getByRole('radio', { name: '서버 오류' }));
    await user.click(screen.getByRole('switch', { name: /오류 Fallback 체험/ }));
    expect(screen.getByText('오류 체험 중: 서버 오류')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEYS.demo)!)).toEqual({ failureEnabled: true, failureType: 'server' });
    await user.click(screen.getByRole('button', { name: '처음 상태로 되돌리기' }));
    await user.click(screen.getByRole('button', { name: '되돌리기' }));
    expect(getDemo().failureEnabled).toBe(false);
    expect(getInventory().some((l) => l.id === 'seed-egg')).toBe(true);
  });
});

describe('홈 (REQ-020 ~ REQ-022)', () => {
  it('임박 3개 · 배지 글자, 재료 수 지표', () => {
    setInventory([lot('potato', 3, 5), lot('tofu', 1, 1), lot('milk', 1000, 2), lot('onion', 1000, 10)]);
    renderApp('/');
    const items = screen.getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual([expect.stringContaining('D-1'), expect.stringContaining('D-2'), expect.stringContaining('D-5')]);
    expect(screen.getByText('냉장고 재료').previousSibling).toHaveTextContent('4');
  });
  it('여유 있음 빈 상태', () => {
    setInventory([lot('onion', 1000, 10)]);
    renderApp('/');
    expect(screen.getByText('이번 주는 여유 있어요')).toBeInTheDocument();
  });
  it('진입 카드 → 입력 화면, 지표 → 준비 중', async () => {
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: /아낀 금액/ }));
    expect(screen.getByText('준비 중이에요')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /사려는 재료와 양/ }));
    expect(screen.getByLabelText('재료')).toBeInTheDocument();
  });
});

describe('입력 (REQ-030 ~ REQ-033)', () => {
  it('빈 상태 → 예시 채우기 → 안내 사라짐', async () => {
    const { user } = renderApp('/simulate');
    expect(screen.getByText(/기한 안에 다 쓸 수 있는지 알려 드려요/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '예시 채우기' }));
    await user.click(screen.getByRole('button', { name: /① 양파 1kg/ }));
    expect(screen.getByLabelText('재료')).toHaveValue('양파');
    expect(screen.queryByText(/기한 안에 다 쓸 수 있는지 알려 드려요/)).toBeNull();
  });
  it('입력 없이 분석하기 → 안내, 이동 없음', async () => {
    const { user } = renderApp('/simulate');
    const btn = screen.getByRole('button', { name: '분석하기' });
    expect(btn).toHaveAttribute('aria-disabled', 'true');
    await user.click(btn);
    expect(screen.getByRole('alert')).toHaveTextContent('재료와 양을 먼저 넣어 주세요');
  });
  it('자동완성 햇양 → 양파, 분류 · 보관, 판매 단위 칩', async () => {
    const { user } = renderApp('/simulate');
    await user.type(screen.getByLabelText('재료'), '햇양');
    await user.click(screen.getByRole('option', { name: /양파/ }));
    expect(screen.getByText('채소 · 냉장 보관')).toBeInTheDocument();
    expect(screen.queryByLabelText('수량')).toBeNull();
    await user.click(screen.getByRole('button', { name: /^1망/ }));
    expect(screen.getByRole('button', { name: /^1망/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByLabelText('수량')).toBeNull();
    await user.click(screen.getByRole('button', { name: '직접 입력' }));
    expect(screen.getByRole('button', { name: '직접 입력' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('수량')).toHaveValue('1');
    expect(screen.getByLabelText('단위')).toHaveValue('망');
    await user.clear(screen.getByLabelText('수량'));
    await user.type(screen.getByLabelText('수량'), '2');
    expect(screen.getByRole('button', { name: /^1망/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: '직접 입력' })).toHaveAttribute('aria-pressed', 'true');
  });
  it('사전에 없는 이름도 분석 가능, 범위 밖 값 안내', async () => {
    const { user } = renderApp('/simulate');
    await user.type(screen.getByLabelText('재료'), '용과');
    await user.type(screen.getByLabelText('수량'), '0');
    await user.selectOptions(screen.getByLabelText('단위'), '개');
    expect(screen.getByText('0보다 큰 수를 넣어 주세요')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('수량'));
    await user.type(screen.getByLabelText('수량'), '1');
    expect(screen.getByRole('button', { name: '분석하기' })).toHaveAttribute('aria-disabled', 'false');
  });
  it('가격 입력 → 100g당 795원 · 소포장 비교 켬, 가격 없으면 비활성', async () => {
    fillScenario('chicken');
    saveDraft({ ...EMPTY_DRAFT, ...getScenario('chicken').draft, price: '', compareSmallPack: false });
    const { user } = renderApp('/simulate');
    expect(screen.getByRole('switch', { name: '소포장과 비교' })).toBeDisabled();
    await user.type(screen.getByLabelText(/가격/), '15900');
    expect(screen.getByText('100g당 795원')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: '소포장과 비교' })).toHaveAttribute('aria-checked', 'true');
  });
  it('냉장고 보유 재료 안내', () => {
    fillScenario('egg');
    renderApp('/simulate');
    expect(screen.getByRole('note')).toHaveTextContent('냉장고에 계란 18개 있어요 (D-5)');
  });
  it('하루 분석 횟수 제한 없음: 남은 횟수 표시 · 한도 시트 없음', () => {
    renderApp('/simulate');
    expect(screen.queryByText(/남은 분석/)).toBeNull();
  });

});

describe('분석 → 결과 (REQ-040 ~ REQ-046, REQ-062)', () => {
  it('취소하면 입력 화면에 값이 그대로', async () => {
    fillScenario('chicken');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    expect(screen.getByRole('list', { name: '분석 단계' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '취소' }));
    expect(screen.getByLabelText('재료')).toHaveValue('닭다리살');
    expect(screen.getByLabelText(/가격/)).toHaveValue('15900');
  });
  it('② 결과: 판정 · 추정 고지 · 평균 기준 · 소포장 추천 · 레시피 · 결정 기록', async () => {
    fillScenario('chicken');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText('줄여서 사기')).toBeInTheDocument();
    expect(screen.getByText('끼니 수와 소비기한은 추정값이에요')).toBeInTheDocument();
    expect(screen.getByText('1인 가구 평균 기준')).toBeInTheDocument();
    expect(screen.getAllByText('1,988원', { selector: 'b' }).length).toBeGreaterThan(0);
    expect(screen.getByText('1,833원', { selector: 'b' }).parentElement).toHaveTextContent('추천');
    expect(screen.getByText('바로 만들 수 있어요')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /장바구니|구매하기/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /그대로 살게요|줄여서 살게요/ })).toBeNull();
    const skip = screen.getByRole('button', { name: '이번엔 안 살게요' });
    await user.click(skip);
    expect(JSON.parse(localStorage.getItem(KEYS.decisions)!)).toMatchObject([{ choice: 'skip', systemVerdict: 'reduce' }]);
    expect(skip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('안 사기로 기록했어요. 다시 누르면 지워져요')).toBeInTheDocument();
    await user.click(skip);
    expect(JSON.parse(localStorage.getItem(KEYS.decisions)!)).toHaveLength(0);
    expect(skip).toHaveAttribute('aria-pressed', 'false');
  });
  it('② 양 줄여서 보기 → 담기 확인 = 줄여서 사기로 기록 (REQ-042 · D11)', async () => {
    fillScenario('chicken');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '양 줄여서 보기' }));
    await user.click(screen.getByRole('button', { name: '샀어요, 냉장고에 담기' }));
    await user.click(screen.getByRole('button', { name: '확인' }));
    expect(JSON.parse(localStorage.getItem(KEYS.decisions)!)).toMatchObject([{ ingredientId: 'chicken_thigh', choice: 'reduce' }]);
  });
  it('근거 수정: 주 7회 → 그대로 사기, 0회는 저장 불가', async () => {
    fillScenario('chicken');
    localStorage.setItem(KEYS.profile, JSON.stringify({ weeklyHomeMeals: 4, allergies: [], dislikes: [], portionOverrides: {} }));
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '수정' }));
    const weekly = screen.getByLabelText('주간 집밥 횟수 (회)');
    await user.clear(weekly);
    await user.type(weekly, '0');
    expect(screen.getByText('1 ~ 21회로 넣어 주세요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '저장하고 다시 계산' })).toBeDisabled();
    await user.clear(weekly);
    await user.type(weekly, '7');
    await user.click(screen.getByRole('button', { name: '저장하고 다시 계산' }));
    expect(screen.getByText('그대로 사기')).toBeInTheDocument();
  });
  it('양 줄여서 보기 → 1kg 기준', async () => {
    fillScenario('chicken');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '양 줄여서 보기' }));
    expect(screen.getByText('권장량 1kg 기준으로 다시 계산했어요')).toBeInTheDocument();
    expect(screen.getAllByText(/닭다리살 1000g/).length).toBeGreaterThan(0);
  });
  it('질문 칩 → 분석 중 → 결과 위 질문과 답', async () => {
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '냉동하면 얼마나 가요?' }));
    expect(screen.getByRole('list', { name: '분석 단계' })).toBeInTheDocument();
    await flush();
    expect(screen.getByLabelText('질문과 답')).toHaveTextContent('냉동하면 약 60일까지 보관할 수 있어요');
  });
  it('샀어요, 냉장고에 담기 → 재고 추가 · 홈 이동 / 닫기는 변화 없음', async () => {
    fillScenario('onion');
    const before = getInventory().length;
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '샀어요, 냉장고에 담기' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '닫기' }));
    expect(getInventory().length).toBe(before);
    await user.click(screen.getByRole('button', { name: '이번엔 안 살게요' }));
    await user.click(screen.getByRole('button', { name: '샀어요, 냉장고에 담기' }));
    await user.click(screen.getByRole('button', { name: '확인' }));
    expect(JSON.parse(localStorage.getItem(KEYS.decisions)!)).toMatchObject([{ choice: 'buy' }]);
    expect(JSON.parse(localStorage.getItem(KEYS.decisions)!)).toHaveLength(1);
    const added = getInventory().find((l) => l.ingredientId === 'onion')!;
    expect(added.quantityBase).toBe(1000);
    expect(added.expiresAt).toBe('2027-01-04');
    expect(screen.getByText('기한이 얼마 안 남았어요')).toBeInTheDocument();
    expect(localStorage.getItem(KEYS.draft)).toBeNull();
  });
});

describe('오류 Fallback (REQ-050 ~ REQ-053)', () => {
  it('타임아웃 → 오류 화면 → 입력 내용 수정 시 입력 유지', async () => {
    setDemo({ failureEnabled: true, failureType: 'timeout' });
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByRole('heading', { name: '분석을 끝내지 못했어요' })).toBeInTheDocument();
    expect(screen.getByText(/분석이 오래 걸리고 있어요/)).toBeInTheDocument();
    expect(screen.getByText(/오류 코드 SIM-504/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '입력한 내용' })).toHaveTextContent('양파');
    expect(screen.getByRole('region', { name: '입력한 내용' })).toHaveTextContent('1kg');
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '입력 내용 수정' }));
    expect(screen.getByLabelText('재료')).toHaveValue('양파');
  });
  it('응답 해석 실패 → 결과 화면 + 간단한 결과 안내', async () => {
    setDemo({ failureEnabled: true, failureType: 'parse' });
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText(/간단한 결과만 보여 드려요/)).toBeInTheDocument();
    expect(screen.getByText('양파 1kg은 약 10끼 분량이에요')).toBeInTheDocument();
  });
  it('재료 인식 실패 → 후보 클릭 → 결과', async () => {
    saveDraft({ ...EMPTY_DRAFT, name: '양퍄', quantity: '1', unit: 'kg' });
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText('재료 이름을 다시 확인해 주세요')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '양파' }));
    await flush();
    expect(screen.getByText('그대로 사기')).toBeInTheDocument();
  });
  it('서버 오류 → 평균 약 10끼, 3회 연속이면 알림 제안', async () => {
    setDemo({ failureEnabled: true, failureType: 'server' });
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText('약 10끼')).toBeInTheDocument();
    expect(screen.getByText(/잠시 후 다시 시도해 주세요/)).toBeInTheDocument();
    expect(screen.getByText(/오류 코드 SIM-500/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '결과 알림 받기' })).toBeNull();
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    await flush();
    expect(screen.getByRole('button', { name: '결과 알림 받기' })).toBeInTheDocument();
  });
  it('계란 1단 → 입력 화면 단위 안내', async () => {
    saveDraft({ ...EMPTY_DRAFT, name: '계란', ingredientId: 'egg', quantity: '1', unit: '단' });
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText("이 재료는 '단' 단위를 계산할 수 없어요")).toBeInTheDocument();
    expect(screen.getByLabelText('수량')).toHaveValue('1');
  });
});

describe('보강 (REQ-030, REQ-032, REQ-041, REQ-044)', () => {
  it('입력 화면 질문 칩: 필수값 없으면 비활성, 누르면 질문을 붙여 분석', async () => {
    const { user, unmount } = renderApp('/simulate');
    expect(screen.getByRole('button', { name: '냉동하면 얼마나 가요?' })).toHaveAttribute('aria-disabled', 'true');
    unmount();
    fillScenario('onion');
    const r = renderApp('/simulate');
    await r.user.click(screen.getByRole('button', { name: '냉동하면 얼마나 가요?' }));
    await flush();
    expect(screen.getByLabelText('질문과 답')).toHaveTextContent('냉동하면 약 60일까지 보관할 수 있어요');
    void user;
  });
  it('재고 없음 → 냉장고 보유 안내 숨김', () => {
    setInventory([]);
    saveDraft({ ...EMPTY_DRAFT, name: '계란', ingredientId: 'egg', quantity: '30', unit: '개' });
    renderApp('/simulate');
    expect(screen.queryByRole('note')).toBeNull();
  });
  it('입력 초안은 화면을 다시 열어도 유지', async () => {
    const first = renderApp('/simulate');
    await first.user.type(screen.getByLabelText('재료'), '양파');
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    first.unmount();
    renderApp('/simulate');
    expect(screen.getByLabelText('재료')).toHaveValue('양파');
  });
  it.each([['onion', '그대로 사기'], ['egg', '이번엔 사지 않기']] as const)('시나리오 %s 결과 → %s, 가격 없으면 소포장 비교 숨김', async (id, label) => {
    fillScenario(id);
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText(label, { selector: '.badge' })).toBeInTheDocument();
    expect(screen.getByText('끼니 수와 소비기한은 추정값이에요')).toBeInTheDocument();
    expect(screen.queryByText('한 끼당 가격 비교')).toBeNull();
  });
});

describe('Figma 반영 (D-01 · D-02 · D-04 · D-05 · D-07 · D-10 · D-11 · D-12)', () => {
  it('홈: 인사 문구 · 알림 아이콘 준비 중', async () => {
    const { user } = renderApp('/');
    expect(screen.getByRole('heading', { name: '오늘 장 보러 가세요?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '알림' }));
    expect(screen.getByText('준비 중이에요')).toBeInTheDocument();
  });
  it('홈: 진입 카드 입력란 → 입력 화면 재료 입력란 포커스', async () => {
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: /사려는 재료와 양/ }));
    expect(screen.getByLabelText('재료')).toHaveFocus();
    expect(screen.getByRole('heading', { name: '무엇을 살지 고민 중인가요?' })).toBeInTheDocument();
  });
  it('홈: 임박 재료 보조 줄 남은 양 n끼 · 추천 레시피, 냉장고 전체 보기 준비 중', async () => {
    const { user } = renderApp('/');
    const items = screen.getAllByRole('listitem');
    expect(items.some((li) => /남은 양 \d+끼/.test(li.textContent ?? ''))).toBe(true);
    expect(items.some((li) => /에 쓰기 좋아요/.test(li.textContent ?? ''))).toBe(true);
    const spinach = items.find((li) => li.textContent?.includes('시금치'))!;
    expect(spinach).toHaveTextContent('기한 지남');
    expect(spinach.textContent).not.toMatch(/쓰기 좋아요/);
    await user.click(screen.getByRole('button', { name: '냉장고 전체 보기' }));
    expect(screen.getByText('준비 중이에요')).toBeInTheDocument();
  });
  it('입력: 사전 밖 재료는 수량 · 단위 입력란이 바로 보임', async () => {
    const { user } = renderApp('/simulate');
    await user.type(screen.getByLabelText('재료'), '용과');
    expect(screen.getByLabelText('수량')).toBeInTheDocument();
  });
  it('입력: 소포장 설명에 비교할 더 작은 단위', () => {
    fillScenario('chicken');
    renderApp('/simulate');
    expect(screen.getByText('닭다리살 500g · 5,500원과 한 끼당 가격을 비교해요')).toBeInTheDocument();
  });
  it('분석 중: 뒤로가기 없음, 첫 단계 뒤 중간 결과', async () => {
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    expect(screen.queryByRole('button', { name: '뒤로가기' })).toBeNull();
    expect(screen.getByText('보통 5초 안에 끝나요')).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(screen.getByText(/냉장 보관 시 평균/)).toBeInTheDocument();
    await flush();
  });
  it('결과: 큰 끼니 숫자 · 냉장고 진행 막대 · 기록 안내 · 레시피 구역 끼니 수', async () => {
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText('10끼', { selector: '.meals-hero b' })).toBeInTheDocument();
    const meter = screen.getByRole('meter', { name: '지금 냉장고 재료로 가능한 끼니' });
    expect(meter).toHaveAttribute('aria-valuemax', '10');
    expect(screen.getByText('냉장고에 담으면 산 것으로 기록돼요')).toBeInTheDocument();
    const now = Number(meter.getAttribute('aria-valuenow'));
    expect(screen.getByText('바로 만들 수 있어요').parentElement).toHaveTextContent(`${now}끼`);
    if (now < 10) {
      const rest = screen.getByText(`나머지 ${10 - now}끼는 이렇게`).parentElement!;
      for (const el of rest.querySelectorAll('.recipe-servings')) expect(Number(el.textContent!.replace('끼', ''))).toBeLessThanOrEqual(10 - now);
    }
  });
  it('결과 위계(D10): 끼니 블록 칸 수 = 총 끼니 · 채운 칸 = 지금 재료, 결정 구역은 답 패널 밖, 근거 행에 지금 재료 지표 없음', async () => {
    fillScenario('chicken');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    const meter = screen.getByRole('meter', { name: '지금 냉장고 재료로 가능한 끼니' });
    const total = Number(meter.getAttribute('aria-valuemax'));
    const now = Number(meter.getAttribute('aria-valuenow'));
    expect(meter.querySelectorAll('span')).toHaveLength(total);
    expect(meter.querySelectorAll('span.on')).toHaveLength(now);
    const answer = screen.getByRole('heading', { level: 1 }).closest('section')!;
    expect(answer).toHaveClass('answer-reduce');
    expect(answer).not.toContainElement(screen.getByRole('region', { name: '내 결정' }));
    expect(screen.queryByText('지금 재료로 바로')).toBeNull();
    expect(screen.getByText('한 끼당 가격 비교').closest('section')).toContainElement(screen.getByRole('heading', { name: '이렇게 계산했어요' }));
  });
});

describe('모바일 키보드 (add-purchase-input 3.1)', () => {
  it('키보드가 열리면 [분석하기] 바가 키보드 위로 올라감', async () => {
    const vv = Object.assign(new EventTarget(), { height: 812, offsetTop: 0 });
    Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 812, configurable: true });
    renderApp('/simulate');
    const bar = screen.getByRole('button', { name: '분석하기' }).parentElement!;
    expect(bar.style.bottom).toBe('');
    await act(async () => { vv.height = 476; vv.dispatchEvent(new Event('resize')); });
    expect(bar.style.bottom).toBe('336px');
    await act(async () => { vv.height = 812; vv.dispatchEvent(new Event('resize')); });
    expect(bar.style.bottom).toBe('');
    Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
  });
});
