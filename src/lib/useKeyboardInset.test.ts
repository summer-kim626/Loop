import { describe, it, expect } from 'vitest';
import { keyboardInset } from './useKeyboardInset';

describe('키보드 높이', () => {
  it('키보드가 열리면 가려진 높이', () => expect(keyboardInset(812, { height: 476, offsetTop: 0 })).toBe(336));
  it('스크롤로 화면이 올라가도 계산', () => expect(keyboardInset(812, { height: 476, offsetTop: 40 })).toBe(296));
  it('주소창 정도의 작은 변화는 0', () => expect(keyboardInset(812, { height: 756, offsetTop: 0 })).toBe(0));
});
