import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setNow } from '../lib/clock';
import { clearAll, setInventory, setMember } from '../lib/storage';
import { asMember, lot, TODAY } from '../test/fixtures';
import { login, renderApp } from '../test/render';

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); setNow(Date.parse(`${TODAY}T03:00:00Z`)); asMember(); });
afterEach(() => { act(() => clearAll()); vi.useRealTimers(); setNow(null); });

const region = (name: string) => within(screen.getByRole('region', { name }));
const names = (name: string) => region(name).getAllByRole('listitem').map((li) => li.querySelector('b')!.textContent);
const RECIPES_TITLE = '지금 만들 수 있는 레시피';

describe('홈의 냉장고 재고 (REQ-163)', () => {
  it('사기 전 확인 카드 다음에, 기한이 지난 것부터 가까운 순서로 보인다', () => {
    setInventory([lot('onion', 1000, 10), lot('tofu', 1, 1), lot('spinach', 200, -1)]);
    renderApp('/');
    expect(names('냉장고 재고')).toEqual(['시금치', '두부', '양파']);
    const badges = region('냉장고 재고').getAllByRole('listitem').map((li) => li.querySelector('.badge')!.textContent);
    expect(badges).toEqual(['기한 지남', 'D-1', 'D-10']);
    const order = screen.getAllByRole('heading').map((h) => h.textContent);
    expect(order).toEqual(['오늘 장 보러 가세요?', '이거 사면, 상하기 전에다 먹을 수 있을까?', '냉장고 재고', RECIPES_TITLE, '추천 레시피']);
    expect(screen.queryByText(/이번 주 요약|아낀 금액|기한이 얼마 안 남았어요/)).toBeNull();
  });
  it('최대 8개, 좁은 화면은 4 · 6개까지만 보이게 숨긴다', () => {
    setInventory(Array.from({ length: 10 }, (_, i) => lot('onion', 100 + i, i)));
    renderApp('/');
    expect(names('냉장고 재고')).toHaveLength(8);
    const css = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect(css).toMatch(/max-width: 767\.98px\) \{\s*\.home-lots > li:nth-child\(n \+ 5\), \.home-recommend > li:nth-child\(n \+ 3\) \{ display: none; \}/);
    expect(css).toMatch(/min-width: 768px\) and \(max-width: 1023\.98px\) \{\s*\.home-lots > li:nth-child\(n \+ 7\), \.home-recipes > li:nth-child\(n \+ 4\), \.home-recommend > li:nth-child\(n \+ 4\) \{ display: none; \}/);
  });
});

describe('홈의 만들 수 있는 레시피 (REQ-164)', () => {
  it('바로 가능한 레시피만 보이고, 누르면 개발 중 안내', async () => {
    setInventory([lot('egg', 2, 5), lot('green_onion', 20, 5), lot('kimchi', 500, 9), lot('pork', 100, 3), lot('tofu', 0.5, 3)]);
    const { user } = renderApp('/');
    expect(names(RECIPES_TITLE)).toEqual(['계란말이', '두부 계란부침', '김치찌개', '계란찜']);
    await user.click(region(RECIPES_TITLE).getByRole('button', { name: /김치찌개/ }));
    expect(screen.getByText('상세 화면 개발 중')).toBeInTheDocument();
  });
  it('다섯 개 이상이면 앞의 4개만, 전체 보기는 레시피 화면으로', async () => {
    setInventory([lot('egg', 20, 5), lot('green_onion', 300, 5), lot('onion', 1000, 9), lot('potato', 5, 9), lot('pork', 400, 3), lot('tofu', 2, 3)]);
    const { user } = renderApp('/');
    expect(names(RECIPES_TITLE)).toHaveLength(4);
    await user.click(screen.getByRole('button', { name: '레시피 전체 보기' }));
    expect(screen.getByRole('heading', { name: '레시피' })).toBeInTheDocument();
  });
  it('바로 만들 수 있는 레시피가 없으면 안내한다', () => {
    setInventory([lot('milk', 1000, 5)]);
    renderApp('/');
    expect(screen.getByText('지금 재고로 바로 만들 수 있는 레시피가 없어요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '레시피 전체 보기' })).toBeInTheDocument();
  });
});

it('추천 레시피: 바로 가능한 것과 겹치지 않게 최대 4개, 누르면 개발 중 안내 (REQ-166)', async () => {
  setInventory([lot('egg', 20, 5), lot('green_onion', 300, 5)]);
  const { user } = renderApp('/');
  expect(names(RECIPES_TITLE)).toEqual(['계란말이', '계란찜']);
  expect(screen.queryByRole('button', { name: '로그인하고 내 냉장고 보기' })).toBeNull();
  expect(names('추천 레시피')).toEqual(['양파 달걀볶음', '닭다리살 대파구이', '두부 계란부침', '시금치 계란볶음']);
  await user.click(region('추천 레시피').getByRole('button', { name: /두부 계란부침/ }));
  expect(screen.getByText('상세 화면 개발 중')).toBeInTheDocument();
});

it('빈 냉장고: 안내 카드와 추천 레시피, [재료 담기] → 재고 등록 (REQ-165 · REQ-166)', async () => {
  const { user } = renderApp('/');
  expect(screen.getByText('냉장고에 재료를 담으면 만들 수 있는 레시피를 알려 드려요')).toBeInTheDocument();
  expect(screen.queryByRole('region', { name: '냉장고 재고' })).toBeNull();
  expect(screen.queryByRole('region', { name: RECIPES_TITLE })).toBeNull();
  expect(screen.queryByRole('button', { name: '로그인하고 내 냉장고 보기' })).toBeNull();
  expect(names('추천 레시피')).toEqual(['양파 달걀볶음', '양파 감자조림', '제육볶음', '양파 카레']);
  await user.click(screen.getByRole('button', { name: '재료 담기' }));
  expect(screen.getByText('재고 등록', { selector: '.header-title' })).toBeInTheDocument();
});

it('로그인 전: 재고 없이 로그인 버튼, 로그인하면 홈에 예시 재고와 레시피 (REQ-168 · REQ-170)', async () => {
  setMember({ joinedAt: null });
  const { user } = renderApp('/');
  expect(screen.queryByRole('button', { name: '재료 담기' })).toBeNull();
  await user.click(screen.getByRole('button', { name: '로그인하고 내 냉장고 보기' }));
  await login(user);
  expect(document.querySelector('.locked')).toBeNull();
  expect(names('냉장고 재고')).toHaveLength(8);
  expect(screen.getByRole('region', { name: RECIPES_TITLE })).toBeInTheDocument();
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('로그인 전 홈: 냉장고 재고 자리에 읽히지 않는 스켈레톤 4개와 로그인 안내, 취소하면 그대로 (REQ-170)', async () => {
  setMember({ joinedAt: null });
  const { user } = renderApp('/');
  const locked = region('냉장고 재고');
  expect(locked.getByRole('heading', { name: '냉장고 재고' })).toBeInTheDocument();
  expect(locked.getByText('냉장고에 재료를 담으면 만들 수 있는 레시피를 알려 드려요')).toBeInTheDocument();
  expect(locked.queryAllByRole('listitem')).toHaveLength(0);
  const cards = document.querySelectorAll('[aria-hidden="true"] .locked-card');
  expect(cards).toHaveLength(4);
  cards.forEach((c) => { expect(c.textContent).toBe(''); expect(c.querySelector('button, a, [tabindex]')).toBeNull(); });
  expect(locked.getAllByRole('button').map((b) => b.textContent)).toEqual(['로그인하고 내 냉장고 보기']);
  expect(screen.queryByRole('region', { name: RECIPES_TITLE })).toBeNull();
  await user.click(cards[0]!);
  expect(screen.queryByRole('dialog')).toBeNull();
  await user.click(locked.getByRole('button'));
  await user.click(screen.getByRole('button', { name: '취소' }));
  expect(document.querySelectorAll('.locked-card')).toHaveLength(4);
});

it('로그인 전 냉장고: [재료 직접 담기] 없이 로그인 버튼, 로그인하면 예시 재고 (REQ-170)', async () => {
  setMember({ joinedAt: null });
  const { user } = renderApp('/fridge');
  expect(screen.queryByRole('button', { name: '재료 직접 담기' })).toBeNull();
  expect(screen.getByRole('button', { name: '사기 전 확인하러 가기' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '로그인하고 내 냉장고 보기' }));
  await login(user);
  expect(within(screen.getByRole('list', { name: '재고 목록' })).getAllByRole('listitem')).toHaveLength(8);
});

it('로그인 전 [+ 재료 담기]: 로그인 팝업, 취소하면 그대로, 로그인하면 재고 등록으로 (REQ-170)', async () => {
  setMember({ joinedAt: null });
  const { user } = renderApp('/fridge');
  await user.click(screen.getByRole('button', { name: '+ 재료 담기' }));
  await user.click(screen.getByRole('button', { name: '취소' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: '+ 재료 담기' }));
  await login(user);
  expect(screen.getByText('재고 등록', { selector: '.header-title' })).toBeInTheDocument();
});

it('로그인 창은 가운데 정렬된 구역 안에서 열려도 왼쪽 정렬이다 (REQ-155)', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
  expect(css).toMatch(/\n\.sheet \{[^}]*text-align: left/);
});
