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

  it('구역을 보이고 처음엔 양파 1kg · 그대로 사기', () => {
    expect(root.hidden).toBe(false);
    expect(text('[data-sim="qty"]')).toBe('1kg');
    expect(text('[data-sim="result"]')).toContain('그대로 사기');
    expect(text('[data-sim="result"]')).toContain('그대로 사도 좋아요');
    expect(text('[data-sim="fridge"]')).toContain('재고가 없어요');
  });

  it('시나리오 버튼 3개, 선택한 것만 눌린 상태', () => {
    const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-sim="chips"] button')];
    expect(chips).toHaveLength(3);
    expect(chips.map((c) => c.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
  });

  it('닭다리살 → 줄여서 사기 · 2kg, 계란 → 사지 않기 · 재고 18개', () => {
    const chips = document.querySelectorAll<HTMLButtonElement>('[data-sim="chips"] button');
    chips[1].click();
    expect(text('[data-sim="qty"]')).toBe('2kg');
    expect(text('[data-sim="result"]')).toContain('줄여서 사기');
    chips[2].click();
    expect(text('[data-sim="qty"]')).toBe('30개');
    expect(text('[data-sim="result"]')).toContain('이번엔 사지 않기');
    expect(text('[data-sim="fridge"]')).toContain('18개');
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

  it('앱으로 가는 링크가 있고 판정 기호는 스크린리더에서 숨긴다', () => {
    expect((q('[data-sim="result"] a.cta') as HTMLAnchorElement).getAttribute('href')).toBe('/');
    expect(q('.sim-badge-mark').getAttribute('aria-hidden')).toBe('true');
  });

  it('localStorage를 쓰지 않는다', () => {
    expect(localStorage.length).toBe(0);
  });

  it('#simulator가 없으면 아무것도 하지 않는다', () => {
    document.body.innerHTML = '';
    expect(() => mountSimulator(null)).not.toThrow();
  });
});
