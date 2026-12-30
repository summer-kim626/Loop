import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

// 검색 결과에 보일 제목과 설명 (REQ-175)
it.each([
  ['index.html', '살까말까 · 장보기 전 냉장고 재고와 끼니 계산',
    '사려는 재료와 냉장고 재고로 몇 끼가 되는지 계산해요. 집에 있는 재료로 만들 레시피도 추천해 드려요.'],
  ['landing.html', '살까말까 · 몇 끼 먹을지 알려 주는 식재료 계산기',
    '살 재료와 양을 고르면 몇 끼 분량인지, 언제까지 먹어야 하는지 알려 드려요. 가입 없이 바로 계산해 보세요.'],
])('%s의 제목과 설명이 명세와 같다 (REQ-175)', (file, title, description) => {
  const doc = new DOMParser().parseFromString(readFileSync(resolve(process.cwd(), file), 'utf8'), 'text/html');
  expect(doc.title).toBe(title);
  expect(doc.querySelectorAll('meta[name="description"]')).toHaveLength(1);
  expect(doc.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(description);
});
