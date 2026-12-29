import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_CLEAR_TEXT } from '../components/LoginNotice';
import { STORAGE_ERROR_TEXT } from '../components/StorageErrorNotice';
import { addDays, setNow } from '../lib/clock';
import { clearAll, getInventory, getLogs, getMode, setInventory, setMember, setMode } from '../lib/storage';
import { getDecisions, recordDecision, setDecisions } from '../services/decisions';
import { EMPTY_DRAFT, loadDraft, saveDraft } from '../services/draft';
import { isMember } from '../services/membership';
import { loadRegisterDraft } from '../services/registerDraft';
import { lot, TODAY } from '../test/fixtures';
import { login, renderApp } from '../test/render';

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); setNow(Date.parse(`${TODAY}T03:00:00Z`)); window.dataLayer = []; });
afterEach(() => { vi.restoreAllMocks(); act(() => clearAll()); vi.useRealTimers(); setNow(null); });

const nav = () => within(screen.getByRole('navigation', { name: '주 메뉴' }));
const myTab = () => nav().getByRole('button', { name: '마이' });
const loginSheet = () => screen.queryByRole('dialog', { name: '로그인' });
const metric = (label: string) => screen.getByText(label).parentElement!;
const isMyPage = () => screen.queryByRole('heading', { name: '마이페이지' }) !== null;
const events = (name: string) => (window.dataLayer as { event?: string }[]).filter((e) => e.event === name);

describe('마이페이지 (REQ-157)', () => {
  it('ID, 기한 안 지난 재료 수, 누적 횟수를 보여 주고 아낀 금액은 없다', async () => {
    setMember({ joinedAt: TODAY });
    setInventory([lot('onion', 100, 3), lot('onion', 200, 5), lot('egg', 10, 5), lot('milk', 500, -1)]);
    const rec = (id: string, ago: number) => ({ id, resultId: id, date: addDays(TODAY, -ago), ingredientId: 'egg', choice: 'buy' as const });
    setDecisions([rec('a', 20), rec('b', 8), rec('c', 0)]);
    const { user } = renderApp('/');
    await user.click(myTab());
    expect(isMyPage()).toBe(true);
    expect(myTab()).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('demo')).toBeInTheDocument();
    expect(metric('냉장고 재료')).toHaveTextContent(/^2냉장고/);
    expect(metric('사기 전 확인 (누적)')).toHaveTextContent(/^3회/);
    expect(metric('사기 전 확인 (누적)').tagName).toBe('DIV');
    expect(screen.queryByText(/아낀 금액/)).toBeNull();
    await user.click(screen.getByRole('button', { name: /냉장고 재료/ }));
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
  });
  it('기록이 없으면 0과 0회', () => {
    setMember({ joinedAt: TODAY });
    setMode('real');
    setInventory([]);
    renderApp('/my');
    expect(metric('냉장고 재료')).toHaveTextContent(/^0냉장고/);
    expect(metric('사기 전 확인 (누적)')).toHaveTextContent(/^0회/);
  });
});

describe('로그아웃 상태의 마이 메뉴 (REQ-158)', () => {
  it('시연 모드: 안내 후 예시 데이터를 비우고 마이페이지로, sign_up은 my_page로 한 번', async () => {
    recordDecision('old', 'egg', 'buy');
    const { user } = renderApp('/');
    await user.click(myTab());
    expect(isMyPage()).toBe(false);
    expect(loginSheet()).toHaveTextContent(DEMO_CLEAR_TEXT);
    await login(user);
    expect(loginSheet()).toBeNull();
    expect(isMyPage()).toBe(true);
    expect(getMode()).toBe('real');
    expect([getInventory(), getLogs(), getDecisions()]).toEqual([[], [], []]);
    expect(events('sign_up')).toMatchObject([{ method: 'demo', sign_up_source: 'my_page' }]);
    expect(events('page_view').at(-1)).toMatchObject({ page_location: expect.stringMatching(/\/my$/) });
  });
  it('내 냉장고 모드: 지운다는 안내 없이 데이터를 유지한다', async () => {
    setMode('real');
    setInventory([lot('egg', 10, 5)]);
    recordDecision('old', 'egg', 'buy');
    const { user } = renderApp('/fridge');
    await user.click(myTab());
    expect(loginSheet()).not.toHaveTextContent(DEMO_CLEAR_TEXT);
    await login(user);
    expect(isMyPage()).toBe(true);
    expect(getInventory()).toHaveLength(1);
    expect(getDecisions()).toHaveLength(1);
  });
  const pickTwo = async () => {
    const { user, unmount } = renderApp('/fridge/add');
    const grid = within(screen.getByRole('group', { name: '자주 사는 재료' }));
    await user.click(grid.getByRole('button', { name: '두부' }));
    await user.click(grid.getByRole('button', { name: '우유' }));
    await user.click(myTab());
    return { user, unmount };
  };
  it('취소: 보던 화면과 고른 재료가 그대로다', async () => {
    const before = getInventory();
    const { user } = await pickTwo();
    await user.click(within(loginSheet()!).getByRole('button', { name: '취소' }));
    expect(screen.getByRole('button', { name: '냉장고에 담기 (2개)' })).toBeInTheDocument();
    expect(isMember()).toBe(false);
    expect(getMode()).toBe('demo');
    expect(getInventory()).toEqual(before);
  });
  it('로그인해도 작성 중인 등록 목록과 사기 전 확인 입력은 남는다', async () => {
    const draft = { ...EMPTY_DRAFT, name: '양파', ingredientId: 'onion', quantity: '1', unit: 'kg' as const };
    saveDraft(draft);
    const { user, unmount } = await pickTwo();
    await login(user);
    expect(isMyPage()).toBe(true);
    expect(loadRegisterDraft(TODAY).items.map((i) => i.ingredientId)).toEqual(['tofu', 'milk']);
    expect(loadDraft()).toEqual(draft);
    unmount();
    renderApp('/fridge/add');
    expect(screen.getByRole('button', { name: '냉장고에 담기 (2개)' })).toBeInTheDocument();
  });
  it('/my를 직접 열면 홈 위에 팝업, 취소하면 홈에 남고 다시 열리지 않는다', async () => {
    const { user } = renderApp('/my');
    expect(screen.getByRole('heading', { name: '오늘 장 보러 가세요?' })).toBeInTheDocument();
    await user.click(within(loginSheet()!).getByRole('button', { name: '취소' }));
    expect(loginSheet()).toBeNull();
    expect(screen.getByRole('heading', { name: '오늘 장 보러 가세요?' })).toBeInTheDocument();
  });
  it('로그인 저장 실패: 아무것도 바꾸지 않고 안내한다', async () => {
    const before = getInventory();
    const { user } = renderApp('/');
    await user.click(myTab());
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    await login(user);
    spy.mockRestore();
    expect(screen.getByText(STORAGE_ERROR_TEXT)).toBeInTheDocument();
    expect(isMyPage()).toBe(false);
    expect(isMember()).toBe(false);
    expect(getMode()).toBe('demo');
    expect(getInventory()).toEqual(before);
  });
});
