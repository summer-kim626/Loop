import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function lum(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const token = (name: string) => css.match(new RegExp(`--color-${name}:\\s*(#[0-9A-Fa-f]{6})`))![1];

describe('컬러 토큰 대비 (REQ-001, WCAG AA)', () => {
  it('메인 CTA 흰 글자 4.5:1 이상', () => {
    expect(contrast(token('primary'), '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
  });
  it('본문 · 보조 텍스트가 배경 · 표면 위에서 4.5:1 이상', () => {
    for (const bg of [token('bg'), token('surface')]) {
      expect(contrast(token('text'), bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(token('text-sub'), bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('오류 · 성공 색 글자는 흰 표면 위 4.5:1 이상, 경고 색은 큰 글자 3:1 이상', () => {
    expect(contrast(token('danger'), '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    expect(contrast(token('success'), '#FFFFFF')).toBeGreaterThanOrEqual(3);
    expect(contrast(token('warning'), '#FFFFFF')).toBeGreaterThanOrEqual(3);
  });
  it('판정 · D-day 배지 글자가 배지 배경 위에서 4.5:1 이상 (REQ-041, REQ-021)', () => {
    const mix = (c: string, pct: number, base: string) => '#' + [1, 3, 5].map((i) => {
      const v = Math.round(parseInt(c.slice(i, i + 2), 16) * pct + parseInt(base.slice(i, i + 2), 16) * (1 - pct));
      return v.toString(16).padStart(2, '0');
    }).join('');
    const soft = (name: string) => {
      const m = css.match(new RegExp(`--color-${name}-soft:\\s*color-mix\\(in srgb, var\\(--color-([a-z-]+)\\) (\\d+)%`))!;
      return mix(token(m[1]), Number(m[2]) / 100, token('surface'));
    };
    const app = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    for (const tone of ['danger', 'warning', 'success', 'muted']) {
      const rule = app.match(new RegExp(`\\.badge-${tone} \\{[^}]*color: var\\(--color-([a-z-]+)\\)`))!;
      expect(contrast(token(rule[1]), soft(tone)), tone).toBeGreaterThanOrEqual(4.5);
    }
    // 바로 만들 수 있는 레시피 카드의 글자 (REQ-160)
    expect(contrast(token('text'), soft('primary'))).toBeGreaterThanOrEqual(4.5);
  });
});
