import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { INGREDIENTS } from './ingredients';
import { ingredientIcon } from './ingredientIcons';

const dir = resolve(process.cwd(), 'src/assets/ingredients');

describe('재료 아이콘 (REQ-096)', () => {
  it('그림이 없는 재료는 대파 · 두부 · 김치 · 애호박 · 콩나물 5종', () => {
    const missing = INGREDIENTS.filter((i) => !ingredientIcon(i.id)).map((i) => i.id).sort();
    expect(missing).toEqual(['bean_sprouts', 'green_onion', 'kimchi', 'tofu', 'zucchini']);
  });
  it('번들 SVG 15개와 MIT 라이선스가 있고, 스크립트 · 외부 링크가 없다', () => {
    const svgs = readdirSync(dir).filter((f) => f.endsWith('.svg'));
    expect(svgs).toHaveLength(15);
    expect(existsSync(resolve(dir, 'LICENSE-fluentui-emoji.txt'))).toBe(true);
    for (const f of svgs) expect(readFileSync(resolve(dir, f), 'utf8')).not.toMatch(/<script|href="http/);
  });
});
