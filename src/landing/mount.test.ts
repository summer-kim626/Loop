import { beforeEach, describe, expect, it } from 'vitest';
import { mountSimulator } from './mount';

function setup(): HTMLElement {
  document.body.innerHTML = `
    <section id="simulator" hidden>
      <div data-sim="chips"></div>
      <button data-sim="minus"></button><output data-sim="qty"></output><button data-sim="plus"></button>
      <p data-sim="fridge"></p><p data-sim="basis"></p><div data-sim="result"></div>
    </section>`;
  return document.getElementById('simulator') as HTMLElement;
}
const q = (sel: string) => document.querySelector(sel) as HTMLElement;
const text = (sel: string) => q(sel).textContent ?? '';

describe('landing mount (REQ-133)', () => {
  let root: HTMLElement;
  beforeEach(() => { root = setup(); mountSimulator(root); });

  it('구역을 보이고 처음엔 양파 1kg · 10끼 · 판정 없음', () => {
    expect(root.hidden).toBe(false);
    expect(text('[data-sim="qty"]')).toBe('1kg');
    expect(text('[data-sim="result"]')).toContain('10끼');
    expect(text('[data-sim="result"]')).toContain('냉장 21일 안에 드세요');
    expect(text('[data-sim="result"]')).not.toMatch(/그대로 사|줄여서|사지 않|집에 이미/);
    expect(text('[data-sim="fridge"]')).toContain('재고가 없어요');
  });

  it('시나리오 버튼 3개, 선택한 것만 눌린 상태', () => {
    const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-sim="chips"] button')];
    expect(chips).toHaveLength(3);
    expect(chips.map((c) => c.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
  });

  it('닭다리살 2kg → 12끼 · 냉동 안내, 계란 30개 → 15끼 · 집에 18개', () => {
    const chips = document.querySelectorAll<HTMLButtonElement>('[data-sim="chips"] button');
    chips[1].click();
    expect(text('[data-sim="qty"]')).toBe('2kg');
    expect(text('[data-sim="result"]')).toContain('12끼');
    expect(text('[data-sim="result"]')).toContain('냉장 1일 안에 드세요나눠서 냉동하면 90일까지 보관할 수 있어요');
    chips[2].click();
    expect(text('[data-sim="qty"]')).toBe('30개');
    expect(text('[data-sim="result"]')).toContain('15끼');
    expect(text('[data-sim="result"]')).toContain('집에 이미 18개 있어요');
    expect(q('.sim-stock svg')).not.toBeNull();
    expect(text('[data-sim="fridge"]')).toContain('18개');
  });

  it('레시피 카드: 1끼 사용량, 바로 가능한 카드만 최대 끼니, 모자란 재료, 누를 수 없음 (REQ-062 · REQ-133)', () => {
    document.querySelectorAll<HTMLButtonElement>('[data-sim="chips"] button')[2].click();
    const [ready, more] = [...document.querySelectorAll('.sim-recipes')];
    expect(ready.querySelector('h4')!.textContent).toBe('바로 만들 수 있어요 15끼');
    expect(more.querySelector('h4')!.textContent).toBe('재료가 더 필요해요');
    const cards = [...ready.querySelectorAll('li')].map((c) => c.textContent);
    expect(cards).toHaveLength(3);
    expect(cards).toContain('계란말이10분1끼에 계란 2개최대 15끼');
    const needs = [...more.querySelectorAll('li')];
    expect(needs).toHaveLength(4);
    for (const c of needs) {
      expect(c.querySelector('.sim-missing .sr-only')!.textContent).toBe(' 필요');
      expect(c.textContent).toMatch(/1끼에 계란 \d+개/);
      expect(c.textContent).not.toMatch(/최대/);
    }
    expect(document.querySelector('.sim-recipes button, .sim-recipes a')).toBeNull();
  });

  it('± 버튼이 경계에서 비활성이 되고, 시나리오를 바꾸면 처음 양으로 돌아간다', () => {
    const minus = q('[data-sim="minus"]') as HTMLButtonElement;
    const plus = q('[data-sim="plus"]') as HTMLButtonElement;
    for (let i = 0; i < 12; i += 1) plus.click();
    expect(text('[data-sim="qty"]')).toBe('5kg');
    expect(plus.disabled).toBe(true);
    for (let i = 0; i < 12; i += 1) minus.click();
    expect(text('[data-sim="qty"]')).toBe('0.5kg');
    expect(minus.disabled).toBe(true);
    document.querySelectorAll<HTMLButtonElement>('[data-sim="chips"] button')[2].click();
    expect(text('[data-sim="qty"]')).toBe('30개');
    expect(minus.disabled).toBe(false);
  });

  it('앱으로 가는 링크가 있다', () => {
    expect((q('[data-sim="result"] a.cta') as HTMLAnchorElement).getAttribute('href')).toBe('/');
  });

  it('localStorage를 쓰지 않는다', () => {
    expect(localStorage.length).toBe(0);
  });

  it('#simulator가 없으면 아무것도 하지 않는다', () => {
    document.body.innerHTML = '';
    expect(() => mountSimulator(null)).not.toThrow();
  });
});
