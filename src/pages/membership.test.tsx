import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEMO_CLEAR_TEXT, JOIN_TEXT, KEEP_TEXT } from '../components/JoinNotice';
import { STORAGE_ERROR_TEXT } from '../components/StorageErrorNotice';
import { setNow } from '../lib/clock';
import { clearAll, getInventory, getLogs, getMode, setInventory, setLogs, setMember, setMode } from '../lib/storage';
import { TIMEOUT_MS } from '../services/analyze';
import { buildBackup } from '../services/backup';
import { getDecisions, recordDecision } from '../services/decisions';
import { EMPTY_DRAFT, loadDraft, saveDraft } from '../services/draft';
import { isMember, join, joinAndAdd } from '../services/membership';
import { loadRegisterDraft } from '../services/registerDraft';
import { session } from '../services/session';
import { lot, TODAY } from '../test/fixtures';
import { renderApp } from '../test/render';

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

describe('시연용 가입 상태 (REQ-139)', () => {
  it('처음은 미가입, 가입은 저장되고 처음 상태로 지워지며 백업에 없다', () => {
    expect(isMember()).toBe(false);
    expect(join()).toBe(true);
    expect(JSON.parse(localStorage.getItem('loop:v1:member')!)).toEqual({ joinedAt: TODAY });
    expect(JSON.stringify(buildBackup())).not.toMatch(/joinedAt|member/);
    clearAll();
    expect(isMember()).toBe(false);
  });
});

describe('가입하면서 추가 (REQ-140)', () => {
  it('시연 모드: 예시 데이터 · 이전 기록을 비우고 내 냉장고에 새 재고만', () => {
    recordDecision('old', 'egg', 'skip');
    expect(getInventory().length).toBeGreaterThan(0);
    expect(joinAndAdd([lot('onion', 1000, 21)])).toBe(true);
    expect(getMode()).toBe('real');
    expect(getInventory().map((l) => l.ingredientId)).toEqual(['onion']);
    expect(getLogs()).toEqual([]);
    expect(getDecisions()).toEqual([]);
  });
  it('이미 내 냉장고 모드: 기존 데이터를 유지하고 더한다', () => {
    setMode('real');
    setInventory([lot('egg', 10, 5)]);
    setLogs([{ ingredientId: 'egg', amountBase: 2, date: TODAY }]);
    recordDecision('old', 'egg', 'buy');
    expect(joinAndAdd([lot('onion', 1000, 21)])).toBe(true);
    expect(getInventory()).toHaveLength(2);
    expect(getLogs()).toHaveLength(1);
    expect(getDecisions()).toHaveLength(1);
  });
});

describe('결과 화면의 냉장고 추가 질문 (REQ-046 · REQ-042)', () => {
  it('미가입자: 안내 3개 → 가입하고 추가하기 → 산 재료만 · 기록 1건 · 홈', async () => {
    recordDecision('old', 'egg', 'skip');
    const user = await openSheet();
    const sheet = within(screen.getByRole('dialog', { name: '냉장고에 추가할까요?' }));
    for (const t of [KEEP_TEXT, DEMO_CLEAR_TEXT, JOIN_TEXT]) expect(sheet.getByText(t)).toBeInTheDocument();
    await user.click(button('가입하고 추가하기'));
    expect(isMember()).toBe(true);
    expect(getMode()).toBe('real');
    expect(getInventory()).toMatchObject([{ ingredientId: 'onion', quantityBase: 1000 }]);
    expect(getDecisions()).toMatchObject([{ ingredientId: 'onion', choice: 'buy' }]);
    expect(screen.getByText('가입하고 냉장고에 추가했어요')).toBeInTheDocument();
    expect(session.shown).toBeNull();
  });
  it('추가 안 할게요: 양이 0이어도 샀어요만 기록, 재고 · 모드 · 가입은 그대로', async () => {
    const before = getInventory();
    const user = await openSheet();
    await user.clear(screen.getByLabelText('양 (g)'));
    await user.type(screen.getByLabelText('양 (g)'), '0');
    expect(button('가입하고 추가하기')).toBeDisabled();
    await user.click(button('추가 안 할게요'));
    expect(getDecisions()).toMatchObject([{ ingredientId: 'onion', choice: 'buy' }]);
    expect(getInventory()).toEqual(before);
    expect(getMode()).toBe('demo');
    expect(isMember()).toBe(false);
    expect(loadDraft()).toEqual(EMPTY_DRAFT);
    expect(screen.getByText('산 것으로 기록했어요')).toBeInTheDocument();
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
  it('시연 모드의 가입자: 가입 안내 없이 추가하고 모드 유지', async () => {
    setMember({ joinedAt: TODAY });
    const before = getInventory().length;
    const user = await openSheet();
    expect(screen.queryByText(JOIN_TEXT)).toBeNull();
    expect(screen.queryByText(DEMO_CLEAR_TEXT)).toBeNull();
    await user.click(button('추가하기'));
    expect(getInventory()).toHaveLength(before + 1);
    expect(getMode()).toBe('demo');
  });
  it('이미 내 냉장고 모드인 미가입자: 예시 재고 안내가 없다', async () => {
    setMode('real');
    await openSheet();
    expect(screen.getByText(JOIN_TEXT)).toBeInTheDocument();
    expect(screen.queryByText(DEMO_CLEAR_TEXT)).toBeNull();
  });
  it('가입 저장 실패: 시트 유지, 재고 · 모드 · 기록 그대로', async () => {
    const before = getInventory();
    const user = await openSheet();
    const spy = failStorage();
    await user.click(button('가입하고 추가하기'));
    spy.mockRestore();
    expect(screen.getByText(STORAGE_ERROR_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(isMember()).toBe(false);
    expect(getInventory()).toEqual(before);
    expect(getMode()).toBe('demo');
    expect(getDecisions()).toEqual([]);
  });
});

describe('재고 등록의 가입 요청 (REQ-141)', () => {
  const pickTwo = async () => {
    const { user } = renderApp('/fridge/add');
    const grid = within(screen.getByRole('group', { name: '자주 사는 재료' }));
    await user.click(grid.getByRole('button', { name: '두부' }));
    await user.click(grid.getByRole('button', { name: '우유' }));
    await user.click(button('냉장고에 담기 (2개)'));
    return user;
  };
  it('가입하고 담기 → 내 냉장고에 두 건만', async () => {
    const user = await pickTwo();
    expect(screen.getByRole('dialog', { name: '가입하고 냉장고에 담을까요?' })).toBeInTheDocument();
    await user.click(button('가입하고 담기'));
    expect(getInventory().map((l) => l.ingredientId)).toEqual(['tofu', 'milk']);
    expect(getMode()).toBe('real');
    expect(screen.getByText('2개를 냉장고에 담았어요')).toBeInTheDocument();
    expect(loadRegisterDraft(TODAY).items).toEqual([]);
  });
  it('취소 · 저장 실패 → 목록과 재고 그대로', async () => {
    const before = getInventory();
    const user = await pickTwo();
    await user.click(button('취소'));
    expect(loadRegisterDraft(TODAY).items).toHaveLength(2);
    await user.click(button('냉장고에 담기 (2개)'));
    const spy = failStorage();
    await user.click(button('가입하고 담기'));
    spy.mockRestore();
    expect(screen.getByText(STORAGE_ERROR_TEXT)).toBeInTheDocument();
    expect(loadRegisterDraft(TODAY).items).toHaveLength(2);
    expect(getInventory()).toEqual(before);
    expect(isMember()).toBe(false);
  });
});

describe('설정 패널의 가입 (REQ-100 · REQ-103)', () => {
  it('미가입자의 모드 전환', async () => {
    const { user } = renderApp('/');
    await user.click(button('시연'));
    await user.click(button('내 냉장고로 쓰기'));
    expect(screen.getByText(JOIN_TEXT)).toBeInTheDocument();
    expect(button('가입하고 지금 데이터 그대로 쓰기')).toBeInTheDocument();
    await user.click(button('가입하고 빈 냉장고로 시작'));
    expect(isMember()).toBe(true);
    expect(getMode()).toBe('real');
    expect(getInventory()).toEqual([]);
  });
  it('미가입자의 백업 불러오기', async () => {
    const backup = { ...buildBackup(), data: { ...buildBackup().data, inventory: [lot('egg', 10, 5)] } };
    const { user } = renderApp('/');
    await user.click(button('시연'));
    await user.upload(screen.getByLabelText('백업 파일 선택'), new File([JSON.stringify(backup)], 'b.json', { type: 'application/json' }));
    await user.click(await screen.findByRole('button', { name: '가입하고 파일 내용으로 바꾸기' }));
    expect(isMember()).toBe(true);
    expect(getMode()).toBe('real');
    expect(getInventory()).toHaveLength(1);
  });
});

it('랜딩: 계산만 가입 없이 된다고 알린다 (REQ-132)', () => {
  const html = readFileSync(resolve(process.cwd(), 'landing.html'), 'utf8');
  expect(html).not.toMatch(/가입 없이 바로 쓸 수|로그인이나 계정이 필요 없/);
  expect(html.match(/가입 없이 바로 계산할 수 있어요/g)).toHaveLength(2);
  expect(html).toContain('계산은 가입 없이 할 수 있어요.');
});
