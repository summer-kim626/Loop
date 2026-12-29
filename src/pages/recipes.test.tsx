import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RecipeIcon } from '../components/RecipeIcon';
import { INGREDIENTS } from '../data/ingredients';
import { RECIPE_ICONS } from '../data/recipeIcons';
import { RECIPES } from '../data/recipes';
import { setNow } from '../lib/clock';
import { clearAll, setInventory, setMember, setProfile } from '../lib/storage';
import { signIn } from '../services/membership';
import { asMember, lot, profile, TODAY } from '../test/fixtures';
import { renderApp } from '../test/render';

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); setNow(Date.parse(`${TODAY}T03:00:00Z`)); asMember(); });
afterEach(() => { act(() => clearAll()); vi.useRealTimers(); setNow(null); });

const cards = () => within(screen.getByRole('list', { name: '레시피 목록' })).getAllByRole('listitem');
const card = (name: string) => cards().find((c) => within(c).queryByText(name))!;
const isReady = (li: HTMLElement) => within(li).getByRole('button').classList.contains('ready');

describe('레시피 화면 (REQ-159 · REQ-160)', () => {
  it('로그인 없이 메뉴로 열고, 저장된 레시피를 카드로 모두 보여 준다. 누르면 개발 중 안내', async () => {
    setMember({ joinedAt: null });
    const { user } = renderApp('/');
    const tab = within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', { name: '레시피' });
    await user.click(tab);
    expect(screen.getByRole('heading', { name: '레시피' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(tab).toHaveAttribute('aria-current', 'page');
    expect(cards()).toHaveLength(RECIPES.length);
    expect(cards().some(isReady)).toBe(false);
    await user.click(within(card('김치찌개')).getByRole('button'));
    expect(screen.getByText('상세 화면 개발 중')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '레시피' })).toBeInTheDocument();
  });
  it('바로 가능: 앞쪽 · 다른 배경 · 글자. 모자란 재료는 따로 적지 않는다', () => {
    setInventory([lot('egg', 2, 5), lot('green_onion', 20, 5)]);
    renderApp('/recipes');
    expect(screen.getByText('바로 가능 2개')).toBeInTheDocument();
    expect(cards()[0]).toHaveTextContent(/^계란말이계란 · 대파바로 가능$/);
    expect(cards()[1]).toHaveTextContent(/^계란찜계란 · 대파바로 가능$/);
    expect(cards().map(isReady)).toEqual(cards().map((_, i) => i < 2));
    expect(card('닭볶음탕')).toHaveTextContent(/^닭볶음탕닭다리살 · 감자 · 당근$/);
    expect(isReady(card('닭볶음탕'))).toBe(false);
    expect(screen.queryByText(/필요/)).toBeNull();
  });
  it('빈 냉장고: 바로 가능 0개', () => {
    setInventory([]);
    renderApp('/recipes');
    expect(screen.getByText('바로 가능 0개')).toBeInTheDocument();
    expect(cards().some(isReady)).toBe(false);
  });
  it('보여 줄 레시피가 없으면 안내한다', () => {
    setProfile(profile({ dislikes: INGREDIENTS.map((i) => i.name) }));
    renderApp('/recipes');
    expect(screen.getByText('보여 줄 레시피가 없어요')).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: '레시피 목록' })).toBeNull();
  });
  it('칸 수: 2 · 768px 3 · 1024px 4', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    const cols = [...css.matchAll(/\.recipe-grid \{[^}]*repeat\((\d)/g)].map((m) => Number(m[1]));
    expect(cols).toEqual([2, 3, 4]);
  });
});

describe('재료 필터 (REQ-162)', () => {
  it('칩은 1240px부터 넘기지 않고 펼친다', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect(css).toMatch(/@media \(min-width: 1240px\) \{\s*\.chip-lines \{ flex-flow: row wrap/);
  });
  const chip = (name: string) => within(screen.getByRole('group', { name: '재료 필터' })).getByRole('button', { name });
  const names = () => cards().map((c) => c.querySelector('b')!.textContent);
  const checkbox = () => screen.getByRole('checkbox', { name: '모든 재료 포함' });

  it('하나라도 들어간 레시피가 기본이고, 다시 누르거나 [전체]를 누르면 풀린다', async () => {
    setMember({ joinedAt: null });
    signIn();
    const { user } = renderApp('/recipes');
    expect(chip('전체')).toHaveAttribute('aria-pressed', 'true');
    expect(checkbox()).not.toBeChecked();
    await user.click(chip('김치'));
    expect(names()).toEqual(['김치찌개', '참치 김치볶음밥']);
    expect(chip('전체')).toHaveAttribute('aria-pressed', 'false');
    await user.click(chip('시금치'));
    expect(names()).toEqual(['김치찌개', '시금치 계란볶음', '참치 김치볶음밥', '시금치 된장국']);
    await user.click(chip('시금치'));
    await user.click(chip('김치'));
    expect(chip('전체')).toHaveAttribute('aria-pressed', 'true');
    expect(cards()).toHaveLength(RECIPES.length);
    await user.click(chip('양파'));
    await user.click(chip('전체'));
    expect(cards()).toHaveLength(RECIPES.length);
  });
  it('체크하면 모든 재료가 들어간 레시피만, 없으면 안내', async () => {
    setInventory([]);
    const { user } = renderApp('/recipes');
    await user.click(chip('계란'));
    await user.click(chip('대파'));
    await user.click(checkbox());
    expect(names()).toEqual(['양파 달걀볶음', '계란말이', '새우 계란볶음밥', '계란찜']);
    await user.click(chip('김치'));
    expect(screen.getByText('고른 재료가 모두 들어간 레시피가 없어요')).toBeInTheDocument();
    await user.click(checkbox());
    expect(names()).toContain('김치찌개');
  });
  it('바로 가능 개수는 보이는 카드만 센다. 고른 재료는 저장하지 않는다', async () => {
    setInventory([lot('egg', 2, 5), lot('green_onion', 20, 5), lot('kimchi', 500, 9), lot('pork', 400, 3), lot('tofu', 0.5, 3)]);
    const { user } = renderApp('/recipes');
    expect(screen.getByText('바로 가능 4개')).toBeInTheDocument();
    const before = JSON.stringify({ ...localStorage });
    await user.click(chip('김치'));
    expect(screen.getByText('바로 가능 1개')).toBeInTheDocument();
    expect(JSON.stringify({ ...localStorage })).toBe(before);
  });
});

describe('요리 아이콘 (REQ-161)', () => {
  it('저장된 레시피마다 아이콘이 있고, 없으면 이름 첫 글자', () => {
    expect(Object.keys(RECIPE_ICONS).sort()).toEqual(RECIPES.map((r) => r.id).sort());
    const { container } = render(<RecipeIcon recipeId="r-new" name="잡채" />);
    expect(container.firstChild).toHaveTextContent('잡');
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });
  it('번들 SVG 6개와 MIT 라이선스가 있고, 스크립트 · 외부 링크가 없다', () => {
    const dir = resolve(process.cwd(), 'src/assets/recipes');
    const svgs = readdirSync(dir).filter((f) => f.endsWith('.svg'));
    expect(svgs).toHaveLength(6);
    expect(existsSync(resolve(dir, 'LICENSE-fluentui-emoji.txt'))).toBe(true);
    for (const f of svgs) expect(readFileSync(resolve(dir, f), 'utf8')).not.toMatch(/<script|href=/);
  });
});
