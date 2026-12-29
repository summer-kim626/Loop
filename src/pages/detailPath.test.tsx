import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { DETAIL_PATH, lotIdOf, replaceOldDetailUrl } from '../lib/detailPath';
import { clearAll, setInventory } from '../lib/storage';
import { signIn } from '../services/membership';
import { grant, resetAnalytics, sent } from '../test/analytics';

// 실제 주소와 방문 기록을 보려고 MemoryRouter 대신 BrowserRouter를 쓴다
const open = (path?: string) => {
  if (path) window.history.replaceState(null, '', path);
  return render(<BrowserRouter><AppRoutes /></BrowserRouter>);
};
const user = userEvent.setup();
const card = (name: RegExp) => within(screen.getByRole('main')).getAllByRole('button', { name })[0];
const move = async (step: 'back' | 'forward') => {
  await act(async () => {
    const done = new Promise((r) => window.addEventListener('popstate', r, { once: true }));
    window.history[step]();
    await done;
  });
};
const url = () => window.location.pathname + window.location.search + window.location.hash;

beforeEach(() => { resetAnalytics(); signIn(); });
afterEach(() => { act(() => clearAll()); resetAnalytics(); window.history.replaceState(null, '', '/'); });

describe('재고 상세 주소 (REQ-171)', () => {
  it.each(['/', '/fridge'])('%s의 카드에서 열면 주소에 재고가 없고, 새로고침해도 그대로', async (path) => {
    const first = open(path);
    await user.click(card(/시금치/));
    expect(screen.getByRole('heading', { name: '시금치' })).toBeInTheDocument();
    expect(url()).toBe(DETAIL_PATH);
    first.unmount();
    open();
    expect(screen.getByRole('heading', { name: '시금치' })).toBeInTheDocument();
  });

  it('뒤로 · 앞으로 가기에서 각각 보던 재고', async () => {
    open('/fridge');
    await user.click(card(/계란/));
    await user.click(screen.getByRole('button', { name: '뒤로가기' }));
    await user.click(card(/시금치/));
    await move('back');
    await move('back');
    expect(screen.getByRole('heading', { name: '계란' })).toBeInTheDocument();
    await move('forward');
    await move('forward');
    expect(screen.getByRole('heading', { name: '시금치' })).toBeInTheDocument();
  });

  it.each([DETAIL_PATH, '/fridge/seed-egg'])('%s만으로 열면 냉장고 목록, 기록을 늘리지 않는다', (path) => {
    const before = window.history.length;
    open(path);
    expect(screen.getByRole('list', { name: '재고 목록' })).toBeInTheDocument();
    expect(url()).toBe('/fridge');
    expect(window.history.length).toBe(before);
  });

  it('재고 등록 주소는 그대로', () => {
    open('/fridge/add');
    expect(screen.getByRole('heading', { name: '냉장고에 담을 재료를 확인해 주세요' })).toBeInTheDocument();
  });

  it('보던 재고가 삭제된 뒤 새로고침 → 안내 (REQ-092)', async () => {
    const first = open('/fridge');
    await user.click(card(/시금치/));
    first.unmount();
    setInventory([]);
    open();
    expect(screen.getByText('재료를 찾을 수 없어요')).toBeInTheDocument();
    expect(document.body.textContent).not.toContain('주소가 잘못');
  });

  it('상태의 형식이 틀리면 모르는 재고', () => {
    expect(lotIdOf({ lotId: 'x' })).toBe('x');
    for (const s of [null, undefined, 'x', {}, { lotId: 1 }]) expect(lotIdOf(s)).toBeNull();
  });
});

describe('예전 주소와 수집 (REQ-150)', () => {
  it.each([
    ['/fridge/seed-egg', '/fridge'],
    ['/fridge/seed-egg/', '/fridge'],
    ['/fridge/seed-egg?utm_source=naver', '/fridge?utm_source=naver'],
    ['/fridge/address', '/fridge'],
    ['/fridge', '/fridge'],
    ['/fridge/add', '/fridge/add'],
    ['/fridge/detail', '/fridge/detail'],
    ['/recipes?utm_source=naver', '/recipes?utm_source=naver'],
  ])('%s → %s', (from, to) => {
    window.history.replaceState(null, '', from);
    replaceOldDetailUrl();
    expect(url()).toBe(to);
  });

  it('상세를 열면 page_view 한 번, 재고 ID 없음', async () => {
    grant();
    open('/fridge');
    await user.click(card(/시금치/));
    const paths = sent().filter((e) => e.event === 'page_view').map((e) => new URL(e.page_location as string).pathname);
    expect(paths).toEqual(['/fridge', DETAIL_PATH]);
    expect(JSON.stringify(window.dataLayer)).not.toContain('spinach');
  });

  // main이 그린 앱은 정리할 수 없어 마지막에 둔다
  it('앱 시작: 수집 도구를 불러올 때 이미 바뀐 주소다', async () => {
    document.body.innerHTML = '<div id="root"></div>';
    grant();
    window.history.replaceState(null, '', '/fridge/seed-egg?utm_source=naver');
    const seen: string[] = [];
    const append = document.head.append.bind(document.head);
    const spy = vi.spyOn(document.head, 'append').mockImplementation((...n) => { seen.push(url()); append(...n); });
    await act(async () => { await import('../main'); });
    spy.mockRestore();
    expect(seen).toEqual(['/fridge?utm_source=naver']);
    const first = sent().find((e) => e.event === 'page_view');
    expect(first?.page_location).toBe(`${window.location.origin}/fridge?utm_source=naver`);
    expect(JSON.stringify(window.dataLayer)).not.toContain('seed-egg');
  });
});
