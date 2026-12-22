import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../test/render';
import { setNow } from '../lib/clock';
import { getInventory, getLogs, setInventory, setMember, setMode } from '../lib/storage';
import { STORAGE_ERROR_TEXT } from '../components/StorageErrorNotice';
import { lot } from '../test/fixtures';
import { loadRegisterDraft } from '../services/registerDraft';

/** 재고 등록 스펙 시나리오의 "오늘" */
const T = '2026-12-15';

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); setNow(Date.parse(`${T}T03:00:00Z`)); setMember({ joinedAt: T }); });
afterEach(() => { vi.useRealTimers(); setNow(null); vi.restoreAllMocks(); });

const nav = () => within(screen.getByRole('navigation', { name: '주 메뉴' }));
const list = () => within(screen.getByRole('list', { name: '담을 재료' }));
const cta = () => screen.getByRole('button', { name: /냉장고에 담기 \(/ });
const grid = () => within(screen.getByRole('group', { name: '자주 사는 재료' }));
const freq = (name: string) => grid().getByRole('button', { name });

describe('재고 등록 진입 (REQ-120 · tasks 4.2)', () => {
  it('냉장고 헤더 [+ 재료 담기] → 등록 화면, 냉장고 탭 강조', async () => {
    setInventory([lot('egg', 18, 5)]);
    const { user } = renderApp('/fridge');
    await user.click(screen.getByRole('button', { name: '+ 재료 담기' }));
    expect(screen.getByRole('heading', { name: '냉장고에 담을 재료를 확인해 주세요' })).toBeInTheDocument();
    expect(screen.getByText('소비기한은 자동으로 넣어요. 담은 뒤 재료를 눌러 고칠 수 있어요.')).toBeInTheDocument();
    expect(nav().getByRole('button', { name: /냉장고/ })).toHaveAttribute('aria-current', 'page');
  });

  it('빈 냉장고 → [재료 직접 담기]가 먼저, [사기 전 확인하러 가기]도 남는다', async () => {
    setMode('real');
    const { user } = renderApp('/fridge');
    const buttons = within(screen.getByRole('main')).getAllByRole('button').map((b) => b.textContent?.trim());
    expect(buttons.indexOf('재료 직접 담기')).toBeLessThan(buttons.indexOf('사기 전 확인하러 가기'));
    await user.click(screen.getByRole('button', { name: '재료 직접 담기' }));
    expect(screen.getByRole('heading', { name: '냉장고에 담을 재료를 확인해 주세요' })).toBeInTheDocument();
  });
});

describe('빈 목록 · 예시 채우기 (REQ-127)', () => {
  it('빈 목록 안내, 담기 버튼 비활성과 이유', () => {
    renderApp('/fridge/add');
    expect(screen.getByText('아직 담은 재료가 없어요. 위에서 검색하거나 자주 사는 재료를 눌러 담아 보세요.')).toBeInTheDocument();
    expect(cta()).toHaveTextContent('냉장고에 담기 (0개)');
    expect(cta()).toBeDisabled();
    expect(screen.getByText('담을 재료를 골라 주세요')).toBeInTheDocument();
  });

  it('시연 모드 [예시 채우기] → 양파 1망 · 감자 1봉', async () => {
    const { user } = renderApp('/fridge/add');
    await user.click(screen.getByRole('button', { name: '예시 채우기' }));
    expect(list().getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByRole('textbox', { name: '양파 수량' })).toHaveValue('1');
    expect(screen.getByText('냉장 기준 약 3주 · 1월 5일까지')).toBeInTheDocument();
    expect(screen.getByText('실온 기준 약 2주 · 12월 29일까지')).toBeInTheDocument();
    expect(cta()).toHaveTextContent('냉장고에 담기 (2개)');
  });

  it('내 냉장고 모드에는 [예시 채우기]가 없다', () => {
    setMode('real');
    renderApp('/fridge/add');
    expect(screen.queryByRole('button', { name: '예시 채우기' })).not.toBeInTheDocument();
  });
});

describe('검색 · 자주 사는 재료 (REQ-121 · REQ-122)', () => {
  it('검색 후보에서 고르면 목록에 담기고 검색창이 비워진다', async () => {
    const { user } = renderApp('/fridge/add');
    const box = screen.getByRole('combobox');
    await user.type(box, '두부');
    const options = screen.getAllByRole('option');
    expect(options.length).toBeLessThanOrEqual(5);
    await user.click(options.find((o) => o.textContent?.startsWith('두부'))!);
    expect(box).toHaveValue('');
    expect(list().getByText('두부')).toBeInTheDocument();
    expect(screen.getByText('냉장 기준 약 5일 · 12월 20일까지')).toBeInTheDocument();
    expect(screen.getByText('예상')).toBeInTheDocument();
  });

  it('사전에 없는 재료는 안내만 하고 담지 않는다', async () => {
    const { user } = renderApp('/fridge/add');
    await user.type(screen.getByRole('combobox'), '망고');
    expect(screen.getByText("'망고'은(는) 아직 등록할 수 없는 재료예요. 재료 이름을 다시 확인해 주세요.")).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: '담을 재료' })).not.toBeInTheDocument();
  });

  it('자주 사는 재료: 우유 → 1L · 선택 표시, 한 번 더 → 1.5L, 항목은 하나', async () => {
    const { user } = renderApp('/fridge/add');
    expect(grid().getAllByRole('button').map((b) => b.lastElementChild?.textContent))
      .toEqual(['계란', '대파', '두부', '우유', '돼지고기', '버섯', '당근', '양배추']);
    await user.click(freq('우유'));
    expect(freq('우유')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('textbox', { name: '우유 수량' })).toHaveValue('1');
    await user.click(freq('우유'));
    expect(screen.getByRole('textbox', { name: '우유 수량' })).toHaveValue('1.5');
    expect(list().getAllByRole('listitem')).toHaveLength(1);
  });
});

describe('담을 목록 항목 (REQ-123 · REQ-124 · REQ-125)', () => {
  it('스테퍼: 최소값에서 − 비활성, + 두 번 − 한 번 = 2개', async () => {
    const { user } = renderApp('/fridge/add');
    await user.click(freq('두부'));
    expect(screen.getByRole('button', { name: '두부 수량 줄이기' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '두부 수량 늘리기' }));
    await user.click(screen.getByRole('button', { name: '두부 수량 늘리기' }));
    await user.click(screen.getByRole('button', { name: '두부 수량 줄이기' }));
    expect(screen.getByRole('textbox', { name: '두부 수량' })).toHaveValue('2');
  });

  it('수량 0 직접 입력 → 오류, 담기 비활성과 이유', async () => {
    const { user } = renderApp('/fridge/add');
    await user.click(freq('우유'));
    const q = screen.getByRole('textbox', { name: '우유 수량' });
    await user.clear(q);
    await user.type(q, '0');
    expect(screen.getByText('0보다 큰 수를 넣어 주세요')).toBeInTheDocument();
    expect(screen.getByText('확인이 필요한 재료가 1개 있어요')).toBeInTheDocument();
    expect(cta()).toBeDisabled();
  });

  it('[빼기] → 바로 빠지고 안내', async () => {
    const { user } = renderApp('/fridge/add');
    await user.click(freq('두부'));
    await user.click(freq('우유'));
    await user.click(screen.getByRole('button', { name: '두부 빼기' }));
    expect(list().queryByText('두부')).not.toBeInTheDocument();
    expect(screen.getByText('두부를 뺐어요')).toBeInTheDocument();
  });

  it('읽기 전용: 보관 방법 · 소비기한을 바꾸는 버튼 · 입력란 · 토글이 없다', async () => {
    const { user } = renderApp('/fridge/add');
    await user.click(freq('두부'));
    expect(list().getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['두부 빼기', '두부 수량 줄이기', '두부 수량 늘리기']);
    expect(list().getAllByRole('textbox')).toHaveLength(1);
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.queryByRole('button', { name: /보관 방법|소비기한/ })).toBeNull();
    expect(screen.queryByText(/^(자동|직접)$/)).toBeNull();
  });

  it('담은 뒤 상세에서 기한을 고치면 "예상"이 사라진다', async () => {
    setMode('real');
    const { user } = renderApp('/fridge/add');
    await user.click(freq('두부'));
    await user.click(cta());
    await user.click(within(screen.getByRole('main')).getByRole('button', { name: /두부/ }));
    expect(screen.getByText('예상')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '수정' }));
    fireEvent.change(screen.getByLabelText('소비기한'), { target: { value: '2026-12-18' } });
    await user.click(screen.getByRole('button', { name: '저장' }));
    expect(screen.queryByText('예상')).toBeNull();
    expect(getInventory()[0]).toMatchObject({ expiresAt: '2026-12-18', expiryUserSet: true });
  });

  it('구매일 어제로 → 두부 12월 19일', async () => {
    const { user } = renderApp('/fridge/add');
    await user.click(freq('두부'));
    await user.click(screen.getByRole('button', { name: /구매일 12월 15일/ }));
    const date = screen.getByLabelText('구매일', { selector: 'input' });
    expect(date).toHaveAttribute('max', T);
    fireEvent.change(date, { target: { value: '2026-12-14' } });
    await user.click(screen.getByRole('button', { name: '확인' }));
    expect(screen.getByText(/이번 장보기 · 12월 14일/)).toBeInTheDocument();
    expect(screen.getByText('냉장 기준 약 5일 · 12월 19일까지')).toBeInTheDocument();
  });
});

describe('냉장고에 담기 · 나가기 · 저장 실패 (REQ-126 · REQ-127)', () => {
  it('담기 → 구매 건 추가 · 냉장고 화면 · 안내, 소비 기록은 그대로', async () => {
    setMode('real');
    setInventory([{ ...lot('egg', 10, 2), id: 'old-egg' }]);
    const logsBefore = getLogs();
    const { user } = renderApp('/fridge/add');
    await user.click(freq('계란'));
    await user.click(freq('우유'));
    await user.click(cta());
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
    expect(screen.getByText('2개를 냉장고에 담았어요')).toBeInTheDocument();
    const inv = getInventory();
    expect(inv).toHaveLength(3);
    expect(inv.filter((l) => l.ingredientId === 'egg').map((l) => l.quantityBase)).toEqual([10, 30]);
    expect(inv.find((l) => l.ingredientId === 'milk')).toMatchObject({ quantityBase: 1000, displayLabel: '1L', purchasedAt: T, expiryUserSet: false });
    expect(getLogs()).toEqual(logsBefore);
    expect(loadRegisterDraft(T).items).toEqual([]);
  });

  it('작성 중 목록은 다른 화면에 다녀와도 남는다', async () => {
    const { user, unmount } = renderApp('/fridge/add');
    await user.click(freq('두부'));
    unmount();
    renderApp('/fridge/add');
    expect(list().getByText('두부')).toBeInTheDocument();
  });

  it('뒤로 가기: 담은 재료가 있으면 확인 시트, [계속 담기] 유지 · [나가기] 비우고 냉장고로', async () => {
    const { user } = renderApp('/fridge/add');
    await user.click(freq('두부'));
    await user.click(screen.getByRole('button', { name: '뒤로가기' }));
    expect(screen.getByRole('dialog', { name: '담지 않고 나갈까요?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '계속 담기' }));
    expect(list().getByText('두부')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '뒤로가기' }));
    await user.click(screen.getByRole('button', { name: '나가기' }));
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
    expect(loadRegisterDraft(T).items).toEqual([]);
  });

  it('빈 목록에서 뒤로 가기는 바로 냉장고로', async () => {
    const { user } = renderApp('/fridge/add');
    await user.click(screen.getByRole('button', { name: '뒤로가기' }));
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
  });

  it('저장 실패 → 화면 유지 · 목록 유지 · 저장 실패 안내, 재고는 그대로', async () => {
    setMode('real');
    const { user } = renderApp('/fridge/add');
    await user.click(freq('두부'));
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    await user.click(cta());
    expect(await screen.findByText(STORAGE_ERROR_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '냉장고에 담을 재료를 확인해 주세요' })).toBeInTheDocument();
    expect(list().getByText('두부')).toBeInTheDocument();
    expect(getInventory()).toEqual([]);
  });
});

describe('실사용 흐름 (tasks 5.2)', () => {
  it('내 냉장고 빈 상태 → 계란 30개 담기 → 사기 전 확인에 보유 안내', async () => {
    setMode('real');
    const { user } = renderApp('/fridge');
    await user.click(screen.getByRole('button', { name: '재료 직접 담기' }));
    await user.click(freq('계란'));
    await user.click(cta());
    expect(screen.getByText('재료 1종')).toBeInTheDocument();
    await user.click(nav().getByRole('button', { name: /사기 전 확인/ }));
    await user.type(screen.getByLabelText('재료'), '계란');
    expect(screen.getByRole('note')).toHaveTextContent(/냉장고에 계란 30개 있어요/);
  });
});
