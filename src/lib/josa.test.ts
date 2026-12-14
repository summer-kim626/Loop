import { describe, it, expect } from 'vitest';
import { eulReul, euroRo, eunNeun } from './josa';

describe('조사', () => {
  it('을/를', () => {
    expect(eulReul('계란 30개')).toBe('계란 30개를');
    expect(eulReul('양파 1kg')).toBe('양파 1kg을');
    expect(eulReul('우유 1L')).toBe('우유 1L를');
    expect(eulReul('두부 1모')).toBe('두부 1모를');
    expect(eulReul('대파 1단')).toBe('대파 1단을');
  });
  it('으로/로', () => {
    expect(euroRo('계란 30개')).toBe('계란 30개로');
    expect(euroRo('닭다리살 2kg')).toBe('닭다리살 2kg으로');
    expect(euroRo('양파 1망')).toBe('양파 1망으로');
    expect(euroRo('우유 1L')).toBe('우유 1L로');
    expect(euroRo('시금치 1')).toBe('시금치 1로');
    expect(euroRo("'줄여서 사기'")).toBe("'줄여서 사기'로");
    expect(euroRo("'그대로 사기'")).toBe("'그대로 사기'로");
    expect(euroRo("'이번엔 사지 않기'")).toBe("'이번엔 사지 않기'로");
  });
  it('은/는', () => {
    expect(eunNeun('계란 30개')).toBe('계란 30개는');
    expect(eunNeun('양파 1kg')).toBe('양파 1kg은');
  });
});
