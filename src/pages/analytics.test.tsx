import { StrictMode } from 'react';
import { act, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { DATA_TEXT, NOT_SAVED_TEXT, page } from '../analytics';
import { getConsent } from '../analytics/consent';
import { setNow } from '../lib/clock';
import { clearAll, getInventory, isMember, setDemo, setMember } from '../lib/storage';
import { TIMEOUT_MS } from '../services/analyze';
import { EMPTY_DRAFT, saveDraft } from '../services/draft';
import { deny, gtmScripts, grant, names, resetAnalytics, sent, sentOnly, stubObserver } from '../test/analytics';
import { TODAY } from '../test/fixtures';
import { login, renderApp, renderDetail } from '../test/render';

beforeEach(() => { resetAnalytics(); vi.useFakeTimers({ shouldAdvanceTime: true }); setNow(Date.parse(`${TODAY}T03:00:00Z`)); });
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); act(() => clearAll()); vi.useRealTimers(); setNow(null); resetAnalytics(); });

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const wait = (ms = TIMEOUT_MS + 500) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const draft = (patch = {}) => saveDraft({ ...EMPTY_DRAFT, name: '양파', ingredientId: 'onion', quantity: '1', unit: 'kg', ...patch });
const onion = { ingredient_category: 'vegetable', quantity_range: 'medium' };
async function toResult(patch = {}) {
  draft(patch);
  const app = renderApp('/simulate');
  await app.user.click(button('분석하기'));
  await wait();
  return app.user;
}
const paths = () => sent().filter((e) => e.event === 'page_view').map((e) => new URL(e.page_location as string).pathname);

describe('기본 수집과 설정 (REQ-146 · REQ-147)', () => {
  const openSwitch = async () => {
    const { user } = renderApp('/');
    await user.click(button('설정'));
    return { user, sw: screen.getByRole('switch', { name: '이용 기록 수집' }) };
  };
  it('묻지 않고 처음부터 보낸다', async () => {
    await toResult();
    expect(screen.queryByRole('button', { name: '동의' })).toBeNull();
    expect(names()).toEqual(['simulation_submit', 'simulation_complete']);
  });
  it('이전에 거부했으면 꺼져 있고 보내지 않는다', async () => {
    deny();
    const { sw } = await openSwitch();
    expect(sw).toHaveAttribute('aria-checked', 'false');
    expect(window.dataLayer).toBeUndefined();
  });
  it('기본값은 켜짐이고, 설정에서 끄고 켤 수 있다', async () => {
    const reload = vi.spyOn(page, 'reload').mockImplementation(() => {});
    const { user, sw } = await openSwitch();
    expect(screen.getByText(DATA_TEXT)).toBeInTheDocument();
    expect(screen.queryByText(/어디로도 보내지|동의하면/)).toBeNull();
    expect(sw).toHaveAttribute('aria-checked', 'true');
    const stock = getInventory();
    await user.click(sw);
    expect(getConsent()).toBe('denied');
    expect(sw).toHaveAttribute('aria-checked', 'false');
    expect(reload).toHaveBeenCalledTimes(1);
    expect(getInventory()).toEqual(stock);
    await user.click(sw);
    expect(sw).toHaveAttribute('aria-checked', 'true');
    expect(gtmScripts()).toBe(1);
    expect(reload).toHaveBeenCalledTimes(1);
  });
  it('끈 상태를 저장하지 못하면 알리고 새로고침하지 않는다', async () => {
    const reload = vi.spyOn(page, 'reload').mockImplementation(() => {});
    const { user, sw } = await openSwitch();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    await user.click(sw);
    expect(screen.getByText(NOT_SAVED_TEXT)).toBeInTheDocument();
    expect(sw).toHaveAttribute('aria-checked', 'false');
    expect(reload).not.toHaveBeenCalled();
  });
});

describe('서비스 이벤트 (REQ-148)', () => {
  beforeEach(grant);

  it('계산하고 로그인하며 추가: 순서대로 한 번씩', async () => {
    const user = await toResult();
    await user.click(button('샀어요'));
    await user.click(button('로그인하고 추가하기'));
    await login(user);
    expect(sentOnly()).toEqual([
      { event: 'simulation_submit', submit_source: 'cta', ...onion },
      { event: 'simulation_complete', result_type: 'initial', ...onion },
      { event: 'decision_start', choice: 'buy', ...onion },
      { event: 'decision_complete', choice: 'buy', ...onion },
      { event: 'inventory_add', add_source: 'result', item_count: 1, ...onion },
      { event: 'sign_up', method: 'demo', sign_up_source: 'result' },
    ]);
    expect(JSON.stringify(window.dataLayer)).not.toMatch(/양파|onion|1000|1kg/);
    expect(paths()).toEqual(['/simulate', '/simulate/analyzing', '/simulate/result', '/fridge']);
  });

  it('로그인 상태는 sign_up이 없고, 고친 양으로 구간을 정한다', async () => {
    setMember({ joinedAt: TODAY, seeded: true });
    const user = await toResult();
    await user.click(button('샀어요'));
    await user.clear(screen.getByLabelText('양 (g)'));
    await user.type(screen.getByLabelText('양 (g)'), '300');
    await user.click(button('추가하기'));
    expect(sentOnly().slice(-2)).toEqual([
      { event: 'decision_complete', choice: 'buy', ...onion },
      { event: 'inventory_add', add_source: 'result', item_count: 1, ingredient_category: 'vegetable', quantity_range: 'small' },
    ]);
  });

  it('추가 안 함은 결정만, 닫기와 취소는 종류를 나눈다', async () => {
    const user = await toResult();
    await user.click(button('안 살게요'));
    await user.click(button('취소'));
    await user.click(button('안 살게요'));
    await user.keyboard('{Escape}');
    await user.click(button('샀어요'));
    await user.click(button('닫기'));
    expect(sentOnly().filter((e) => e.event === 'decision_cancel')).toEqual([
      { event: 'decision_cancel', choice: 'skip', cancel_type: 'cancel_button' },
      { event: 'decision_cancel', choice: 'skip', cancel_type: 'close' },
      { event: 'decision_cancel', choice: 'buy', cancel_type: 'close' },
    ]);
    expect(names()).not.toContain('decision_complete');
    await user.click(button('샀어요'));
    await user.click(button('추가 안 할게요'));
    expect(names().slice(-2)).toEqual(['decision_start', 'decision_complete']);
  });

  it('안 사기로 결정', async () => {
    const user = await toResult();
    await user.click(button('안 살게요'));
    await user.click(button('네, 안 살게요'));
    expect(names().slice(-2)).toEqual(['decision_start', 'decision_complete']);
    expect(sentOnly().at(-1)).toMatchObject({ choice: 'skip' });
  });

  it('저장 실패: 로그아웃 상태는 셋 다, 로그인 상태는 추가만 보내지 않는다', async () => {
    const fail = () => {
      const set = Storage.prototype.setItem;
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
        if (/member|inventory/.test(k)) throw new Error('quota');
        set.call(this, k, v);
      });
    };
    const user = await toResult();
    fail();
    await user.click(button('샀어요'));
    await user.click(button('로그인하고 추가하기'));
    await login(user);
    expect(names().at(-1)).toBe('decision_start');
    vi.restoreAllMocks();
    act(() => { setMember({ joinedAt: TODAY, seeded: true }); });
    fail();
    await user.click(button('추가하기'));
    expect(names().slice(-2)).toEqual(['decision_start', 'decision_complete']);
  });

  it('다시 계산: 기준 수정과 질문 칩', async () => {
    const user = await toResult();
    await user.click(button('수정'));
    await user.click(button('저장하고 다시 계산'));
    expect(sentOnly().slice(2)).toEqual([
      { event: 'simulation_recalculate', recalc_type: 'basis_edit', ...onion },
      { event: 'simulation_complete', result_type: 'recalculated', ...onion },
    ]);
    await user.click(button('냉동하면 얼마나 가요?'));
    await wait();
    expect(sentOnly().slice(4)).toEqual([
      { event: 'simulation_recalculate', recalc_type: 'question_chip', ...onion },
      { event: 'simulation_complete', result_type: 'recalculated', ...onion },
    ]);
  });

  it('입력 화면: 노출 · 입력 시작 1회 · 질문 칩 제출', async () => {
    stubObserver();
    const { user } = renderApp('/simulate');
    await wait(1100);
    await user.type(screen.getByRole('combobox', { name: '재료' }), '양파');
    await user.click(button('1망 · 3,980원'));
    await user.click(button('냉동하면 얼마나 가요?'));
    expect(sentOnly()).toEqual([
      { event: 'simulator_view', view_location: 'app' },
      { event: 'form_start', form_id: 'purchase_form' },
      { event: 'simulation_submit', submit_source: 'question_chip', ...onion },
    ]);
  });

  it('사전에 없는 재료와 재시도: 이름을 보내지 않는다', async () => {
    setDemo({ failureEnabled: true, failureType: 'timeout' });
    const user = await toResult({ name: '두리안', ingredientId: null, quantity: '2', unit: '개' });
    await user.click(button('다시 시도'));
    const unknown = { ingredient_category: 'unknown', quantity_range: 'unknown' };
    expect(sentOnly()).toEqual([
      { event: 'simulation_submit', submit_source: 'cta', ...unknown },
      { event: 'simulation_submit', submit_source: 'retry', ...unknown },
    ]);
    expect(JSON.stringify(window.dataLayer)).not.toContain('두리안');
  });

  it('StrictMode에서도 결과와 화면은 한 번씩', async () => {
    draft();
    render(<StrictMode><MemoryRouter initialEntries={['/simulate']}><AppRoutes /></MemoryRouter></StrictMode>);
    act(() => { button('분석하기').click(); });
    await wait();
    expect(names()).toEqual(['simulation_submit', 'simulation_complete']);
    expect(paths()).toEqual(['/simulate', '/simulate/analyzing', '/simulate/result']);
  });
});

describe('냉장고와 로그인 (REQ-148 · REQ-150)', () => {
  beforeEach(grant);
  it('직접 담기: 두 재료를 한 번에, 로그아웃 상태는 로그인까지', async () => {
    const { user } = renderApp('/fridge/add');
    for (const n of ['양파', '돼지고기 앞다리살']) {
      await user.type(screen.getByRole('combobox'), n);
      await user.click(screen.getAllByRole('option')[0]);
    }
    await user.click(button(/냉장고에 담기 \(/));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '로그인하고 담기' }));
    await login(user);
    expect(sentOnly()).toEqual([
      { event: 'inventory_add', add_source: 'register', item_count: 2, ingredient_category: 'multiple', quantity_range: 'multiple' },
      { event: 'sign_up', method: 'demo', sign_up_source: 'register' },
    ]);
  });
  it.each(['/', '/fridge'])('%s의 빈 화면에서 로그인 (REQ-170)', async (path) => {
    const { user } = renderApp(path);
    await user.click(button('로그인하고 내 냉장고 보기'));
    await login(user);
    expect(sentOnly()).toEqual([{ event: 'sign_up', method: 'demo', sign_up_source: 'empty_fridge' }]);
  });
  it('발표용 도구에서 로그인', async () => {
    const { user } = renderApp('/');
    await user.click(button('설정'));
    await user.click(button(/② 닭다리살 2kg/));
    await user.click(button('로그인하고 예시로 채우기'));
    await login(user);
    expect(sentOnly()).toEqual([{ event: 'sign_up', method: 'demo', sign_up_source: 'demo_tool' }]);
  });
  it('로그아웃했다가 다시 로그인하면 sign_up을 보내지 않는다 (REQ-139)', async () => {
    setMember({ joinedAt: null, loggedOut: true });
    const { user } = renderApp('/');
    await user.click(button('로그인하고 내 냉장고 보기'));
    await login(user);
    expect(isMember()).toBe(true);
    expect(sentOnly()).toEqual([]);
  });
  it('시연 재고 상세의 주소에 재고 ID가 없다', () => {
    renderDetail('seed-egg');
    expect(paths()).toEqual(['/fridge/detail']);
    expect(JSON.stringify(window.dataLayer)).not.toContain('seed-egg');
  });
});
