import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KEEP_TEXT, LOGIN_ERROR_TEXT, LOGIN_TEXT } from '../components/LoginSheet';
import { STORAGE_ERROR_TEXT } from '../components/StorageErrorNotice';
import { setNow } from '../lib/clock';
import { KEYS, clearAll, getDemo, getInventory, getLogs, getMember, getProfile, isMember, setDemo, setInventory, setProfile } from '../lib/storage';
import { TIMEOUT_MS } from '../services/analyze';
import { buildBackup } from '../services/backup';
import { getDecisions, recordDecision } from '../services/decisions';
import { EMPTY_DRAFT, loadDraft, saveDraft } from '../services/draft';
import { DEMO_ACCOUNT, isFirstLogin, logout, migrateModes, signIn } from '../services/membership';
import { loadRegisterDraft } from '../services/registerDraft';
import { session } from '../services/session';
import { asMember, lot, TODAY } from '../test/fixtures';
import { login, renderApp } from '../test/render';

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); setNow(Date.parse(`${TODAY}T03:00:00Z`)); });
afterEach(() => { vi.restoreAllMocks(); act(() => clearAll()); vi.useRealTimers(); setNow(null); });

const button = (name: string) => screen.getByRole('button', { name });
const failStorage = () => vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
const openSheet = async () => {
  saveDraft({ ...EMPTY_DRAFT, name: '양파', ingredientId: 'onion', quantity: '1', unit: 'kg' });
  const { user } = renderApp('/simulate');
  await user.click(button('분석하기'));
  await act(async () => { await vi.advanceTimersByTimeAsync(TIMEOUT_MS + 500); });
  await user.click(button('샀어요'));
  return user;
};

const ids = () => getInventory().map((l) => l.id);
const own = (n = 3) => Array.from({ length: n }, (_, i) => ({ ...lot('onion', 100 + i, 5), id: `mine-${i}` }));

describe('시연용 로그인 상태 (REQ-139)', () => {
  it('처음은 로그아웃 상태, 로그인은 저장되고 처음 상태로 지워지며 백업에 없다', () => {
    expect(isMember()).toBe(false);
    expect(signIn()).toBe(true);
    expect(JSON.parse(localStorage.getItem(KEYS.member)!)).toEqual({ joinedAt: TODAY, seeded: true });
    expect(JSON.stringify(buildBackup())).not.toMatch(/joinedAt|member|seeded/);
    clearAll();
    expect(isMember()).toBe(false);
  });
});

describe('demo 계정의 데이터 (REQ-140 · REQ-167 · REQ-168)', () => {
  it('처음 로그인하면서 추가: 예시 재고 8건에 더한다', () => {
    expect(getInventory()).toEqual([]);
    expect(signIn({ lots: [lot('onion', 1000, 21)] })).toBe(true);
    expect(getInventory()).toHaveLength(9);
    expect(getLogs()).toHaveLength(32);
  });
  it('모두 지운 뒤 다시 로그인해도 예시를 다시 넣지 않는다', () => {
    signIn();
    setInventory([]);
    logout();
    signIn();
    migrateModes();
    expect(getInventory()).toEqual([]);
  });
  it('로그인 전 기록과 고친 한 끼 양을 계정으로 옮기고, 로그아웃하면 다시 비어 있다', () => {
    recordDecision('guest', 'egg', 'skip');
    setProfile({ ...getProfile(), portionOverrides: { onion: 77 } });
    signIn();
    recordDecision('member', 'onion', 'buy');
    expect(getDecisions().map((d) => d.resultId)).toEqual(['guest', 'member']);
    expect(getProfile().portionOverrides).toEqual({ onion: 77 });
    logout();
    expect([getInventory(), getLogs(), getDecisions()]).toEqual([[], [], []]);
    expect(getProfile().portionOverrides).toEqual({});
    signIn();
    expect(getDecisions()).toHaveLength(2);
    expect(getProfile().portionOverrides).toEqual({ onion: 77 });
  });
});

describe('이전 기기 (REQ-169)', () => {
  const old = (mode: string, member: object | null, lots = own()) => {
    localStorage.setItem(KEYS.mode, JSON.stringify(mode));
    localStorage.setItem(KEYS.inventory, JSON.stringify(lots));
    localStorage.setItem(KEYS.consumptionLog, JSON.stringify([{ ingredientId: 'egg', amountBase: 2, date: TODAY }]));
    if (member) localStorage.setItem(KEYS.member, JSON.stringify(member));
  };
  it('로그인 상태: 열면 바로 한 번만 합치고, 이력은 그대로, 오류 체험은 끈다', () => {
    old('real', { joinedAt: TODAY });
    setDemo({ failureEnabled: true, failureType: 'server' });
    migrateModes();
    migrateModes();
    expect(getInventory()).toHaveLength(11);
    expect(ids().slice(0, 3)).toEqual(['mine-0', 'mine-1', 'mine-2']);
    expect(getLogs()).toHaveLength(1);
    expect(getDemo().failureEnabled).toBe(false);
    expect(localStorage.getItem(KEYS.mode)).toBeNull();
  });
  it.each([
    ['로그아웃한 기기', 'real', { joinedAt: null, loggedOut: true }],
    ['로그인한 적 없는 내 냉장고 모드', 'real', null],
    ['시연 모드로 돌아간 뒤 로그아웃한 기기', 'demo', { joinedAt: null, loggedOut: true }],
  ])('%s: 로그인 전에는 비어 있고 로그인하면 합친다', (_, mode, member) => {
    old(mode, member);
    migrateModes();
    expect(getInventory()).toEqual([]);
    signIn();
    expect(getInventory()).toHaveLength(11);
    expect(getLogs()).toHaveLength(1);
  });
  it('시연 모드만 쓴 기기: 예시로 새로 시작한다', () => {
    old('demo', null);
    migrateModes();
    signIn();
    expect(getInventory()).toHaveLength(8);
    expect(ids()).not.toContain('mine-0');
  });
  it('이미 있는 예시 재고는 다시 더하지 않는다', () => {
    old('real', { joinedAt: TODAY }, [...own(1), { ...lot('egg', 6, 5), id: 'seed-egg' }]);
    migrateModes();
    expect(getInventory()).toHaveLength(9);
    expect(getInventory().find((l) => l.id === 'seed-egg')!.quantityBase).toBe(6);
  });
  it('저장 실패: 직접 넣은 재고를 잃지 않고 다음 로그인에서 합친다', () => {
    old('real', null);
    migrateModes();
    const spy = failStorage();
    expect(signIn()).toBe(false);
    spy.mockRestore();
    expect(isMember()).toBe(false);
    expect(JSON.parse(localStorage.getItem(KEYS.inventory)!)).toHaveLength(3);
    signIn();
    expect(getInventory()).toHaveLength(11);
  });
  it('재고 저장만 실패해도 로그아웃 상태로 남고 재고를 잃지 않는다', () => {
    old('real', null);
    migrateModes();
    const real = Storage.prototype.setItem;
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
      if (k === KEYS.inventory) throw new Error('quota');
      real.call(this, k, v);
    });
    expect(signIn()).toBe(false);
    spy.mockRestore();
    expect(getMember()).toMatchObject({ joinedAt: null, own: true });
    signIn();
    expect(getInventory()).toHaveLength(11);
  });
});

describe('결과 화면의 냉장고 추가 질문 (REQ-046 · REQ-042)', () => {
  it('로그아웃 상태: 관리 안내 → 로그인하고 추가하기 → 예시에 더하고 기록 · 홈', async () => {
    recordDecision('old', 'egg', 'skip');
    const user = await openSheet();
    const sheet = within(screen.getByRole('dialog', { name: '냉장고에 추가할까요?' }));
    expect(sheet.getByText(KEEP_TEXT)).toBeInTheDocument();
    expect(sheet.queryByText(/demo 계정/)).toBeNull();
    await user.click(button('로그인하고 추가하기'));
    await login(user);
    expect(isMember()).toBe(true);
    expect(getInventory()).toHaveLength(9);
    expect(getInventory().at(-1)).toMatchObject({ ingredientId: 'onion', quantityBase: 1000 });
    expect(getDecisions().map((d) => d.choice)).toEqual(['skip', 'buy']);
    expect(screen.getByText('로그인하고 냉장고에 추가했어요')).toBeInTheDocument();
    const first = within(screen.getByRole('list', { name: '재고 목록' })).getAllByRole('listitem')[0];
    expect(first).toHaveTextContent(/^양파 New/);
    expect(session.shown).toBeNull();
  });
  it('추가 안 할게요: 양이 0이어도 샀어요만 기록, 재고 · 로그인은 그대로', async () => {
    const before = getInventory();
    const user = await openSheet();
    await user.clear(screen.getByLabelText('양 (g)'));
    await user.type(screen.getByLabelText('양 (g)'), '0');
    expect(button('로그인하고 추가하기')).toBeDisabled();
    await user.click(button('추가 안 할게요'));
    expect(getDecisions()).toMatchObject([{ ingredientId: 'onion', choice: 'buy' }]);
    expect(getInventory()).toEqual(before);
    expect(isMember()).toBe(false);
    expect(loadDraft()).toEqual(EMPTY_DRAFT);
    expect(screen.queryByText(/기록했어요/)).toBeNull();
    expect(screen.getByRole('heading', { name: '오늘 장 보러 가세요?' })).toBeInTheDocument();
    expect(session.shown).toBeNull();
  });
  it('Esc로 닫으면 아무것도 바뀌지 않는다', async () => {
    const before = getInventory();
    const user = await openSheet();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(button('샀어요')).toBeInTheDocument();
    expect(getDecisions()).toEqual([]);
    expect(getInventory()).toEqual(before);
    expect(isMember()).toBe(false);
  });
  it('로그인 상태: 로그인 안내 없이 추가한다', async () => {
    asMember();
    const before = getInventory().length;
    const user = await openSheet();
    await user.click(button('추가하기'));
    expect(getInventory()).toHaveLength(before + 1);
  });
  it('로그인 저장 실패: 시트 유지, 재고 · 기록 그대로', async () => {
    const before = getInventory();
    const user = await openSheet();
    await user.click(button('로그인하고 추가하기'));
    const spy = failStorage();
    await login(user);
    spy.mockRestore();
    expect(screen.getByText(STORAGE_ERROR_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(isMember()).toBe(false);
    expect(getInventory()).toEqual(before);
    expect(getDecisions()).toEqual([]);
  });
});

describe('재고 등록의 로그인 요청 (REQ-141)', () => {
  const pickTwo = async () => {
    const { user } = renderApp('/fridge/add');
    const grid = within(screen.getByRole('group', { name: '자주 사는 재료' }));
    await user.click(grid.getByRole('button', { name: '두부' }));
    await user.click(grid.getByRole('button', { name: '우유' }));
    await user.click(button('냉장고에 담기 (2개)'));
    return user;
  };
  it('로그인하고 담기 → 예시 재고에 두 건을 더한다', async () => {
    const user = await pickTwo();
    expect(screen.getByRole('dialog', { name: '로그인하고 냉장고에 담을까요?' })).toBeInTheDocument();
    await user.click(button('로그인하고 담기'));
    await login(user);
    expect(getInventory()).toHaveLength(10);
    expect(getInventory().slice(-2).map((l) => l.ingredientId)).toEqual(['tofu', 'milk']);
    expect(screen.getByText('2개를 냉장고에 담았어요')).toBeInTheDocument();
    expect(loadRegisterDraft(TODAY).items).toEqual([]);
  });
  it('취소 · 저장 실패 → 목록과 재고 그대로', async () => {
    const before = getInventory();
    const user = await pickTwo();
    await user.click(button('취소'));
    expect(loadRegisterDraft(TODAY).items).toHaveLength(2);
    await user.click(button('냉장고에 담기 (2개)'));
    await user.click(button('로그인하고 담기'));
    const spy = failStorage();
    await login(user);
    spy.mockRestore();
    expect(screen.getByText(STORAGE_ERROR_TEXT)).toBeInTheDocument();
    expect(loadRegisterDraft(TODAY).items).toHaveLength(2);
    expect(getInventory()).toEqual(before);
    expect(isMember()).toBe(false);
  });
});

describe('설정 패널의 로그인 (REQ-103)', () => {
  it('로그아웃 상태의 백업 불러오기', async () => {
    const backup = { ...buildBackup(), data: { ...buildBackup().data, inventory: [lot('egg', 10, 5)] } };
    const { user } = renderApp('/');
    await user.click(button('설정'));
    await user.upload(screen.getByLabelText('백업 파일 선택'), new File([JSON.stringify(backup)], 'b.json', { type: 'application/json' }));
    await user.click(await screen.findByRole('button', { name: '로그인하고 파일 내용으로 바꾸기' }));
    await login(user);
    expect(isMember()).toBe(true);
    expect(getInventory()).toHaveLength(1);
  });
});

describe('로그인 폼 (REQ-155)', () => {
  const stored = () => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + JSON.stringify(window.dataLayer ?? []);
  const openLogin = async () => {
    const user = await openSheet();
    await user.click(button('로그인하고 추가하기'));
    return user;
  };
  it('시연 계정과 주의 문구를 보여 주고 비밀번호를 가린다', async () => {
    await openLogin();
    const sheet = screen.getByRole('dialog', { name: '로그인' });
    expect(sheet).toHaveTextContent(`ID ${DEMO_ACCOUNT.id} · 비밀번호 ${DEMO_ACCOUNT.password}`);
    expect(sheet).toHaveTextContent(LOGIN_TEXT);
    expect(screen.getByLabelText('ID')).toHaveFocus();
    expect(screen.getByLabelText('비밀번호')).toHaveAttribute('type', 'password');
  });
  it('빈칸: 입력란마다 안내', async () => {
    const user = await openLogin();
    await user.click(button('로그인'));
    expect(screen.getByLabelText('ID')).toHaveAccessibleDescription('ID를 넣어 주세요');
    expect(screen.getByLabelText('비밀번호')).toHaveAccessibleDescription('비밀번호를 넣어 주세요');
    expect(isMember()).toBe(false);
  });
  it('맞지 않는 값: 안내, ID는 남고 비밀번호만 비우며 입력값을 남기지 않는다', async () => {
    const user = await openLogin();
    await login(user, 'my-real-id', 'my-real-secret');
    expect(screen.getByRole('alert')).toHaveTextContent(LOGIN_ERROR_TEXT);
    expect(screen.getByLabelText('ID')).toHaveValue('my-real-id');
    expect(screen.getByLabelText('비밀번호')).toHaveValue('');
    expect(isMember()).toBe(false);
    expect(stored()).not.toMatch(/my-real/);
  });
  it('Enter로 로그인하고, 비밀번호를 남기지 않는다', async () => {
    const user = await openLogin();
    await user.type(screen.getByLabelText('ID'), DEMO_ACCOUNT.id);
    await user.type(screen.getByLabelText('비밀번호'), `${DEMO_ACCOUNT.password}{Enter}`);
    expect(isMember()).toBe(true);
    expect(getInventory()).toHaveLength(9);
    expect(stored()).not.toContain(DEMO_ACCOUNT.password);
  });
  it.each(['취소', 'Esc'])('%s: 바꾼 양이 남은 추가 시트로 돌아간다', async (how) => {
    const before = getInventory();
    const user = await openSheet();
    await user.clear(screen.getByLabelText('양 (g)'));
    await user.type(screen.getByLabelText('양 (g)'), '800');
    await user.click(button('로그인하고 추가하기'));
    if (how === 'Esc') await user.keyboard('{Escape}');
    else await user.click(button('취소'));
    expect(screen.getByRole('dialog', { name: '냉장고에 추가할까요?' })).toBeInTheDocument();
    expect(screen.getByLabelText('양 (g)')).toHaveValue('800');
    expect(getInventory()).toEqual(before);
    expect(getDecisions()).toEqual([]);
  });
});

describe('로그아웃 (REQ-156)', () => {
  it('재고를 비워 보이고, 다시 로그인해 추가하면 이전 재고에 더해진다', async () => {
    asMember();
    setInventory([lot('egg', 10, 5)]);
    const { user, unmount } = renderApp('/my');
    await user.click(button('로그아웃'));
    expect(screen.getByText('로그아웃했어요. 다시 로그인하면 내 냉장고가 돌아와요')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '오늘 장 보러 가세요?' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(isMember()).toBe(false);
    expect(getInventory()).toEqual([]);
    expect(session.shown).toBeNull();
    unmount();
    const again = await openSheet();
    await again.click(button('로그인하고 추가하기'));
    await login(again);
    expect(getInventory()).toHaveLength(2);
  });
  it('설정 패널에는 없다', async () => {
    asMember();
    const { user } = renderApp('/');
    await user.click(button('설정'));
    expect(screen.getByRole('dialog', { name: '설정' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '로그아웃' })).toBeNull();
  });
  it('처음 로그인은 한 번뿐이고, 처음 상태로 되돌리면 다시 처음이다', () => {
    expect(isFirstLogin()).toBe(true);
    signIn();
    logout();
    expect(isFirstLogin()).toBe(false);
    clearAll();
    expect(isFirstLogin()).toBe(true);
  });
});

it('랜딩: 계산만 가입 없이 된다고 알린다 (REQ-132)', () => {
  const html = readFileSync(resolve(process.cwd(), 'landing.html'), 'utf8');
  expect(html).not.toMatch(/가입 없이 바로 쓸 수|로그인이나 계정이 필요 없/);
  // 히어로 안내와 검색 결과 설명(REQ-175)에 한 번씩
  expect(html.match(/가입 없이 바로 계산할 수 있어요/g)).toHaveLength(1);
  expect(html.match(/가입 없이 바로 계산해 보세요/g)).toHaveLength(1);
  expect(html).toContain('계산은 가입 없이 할 수 있어요.');
});
