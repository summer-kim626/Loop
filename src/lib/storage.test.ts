import { describe, expect, it } from 'vitest';
import { CORRUPT_PREFIX, KEYS, getInventory, setInventory, getDemo, setDemo, clearAll, isInventory } from './storage';
import { seedInventory } from '../data/scenarios';
import { SCENARIOS } from '../data/scenarios';
import { setNow } from './clock';
import { asMember, TODAY } from '../test/fixtures';

setNow(Date.parse(`${TODAY}T03:00:00Z`));

describe('storage (REQ-002)', () => {
  it('로그인 전에는 저장된 재고가 있어도 비어 있고, 저장값은 그대로다 (REQ-168)', () => {
    expect(getInventory()).toEqual([]);
    localStorage.setItem(KEYS.inventory, JSON.stringify(seedInventory(TODAY)));
    expect(getInventory()).toEqual([]);
    asMember();
    expect(getInventory()).toHaveLength(8);
  });
  it('손상된 재고 → 빈 재고, 원본은 따로 남긴다', () => {
    asMember();
    localStorage.setItem(KEYS.inventory, '{broken');
    expect(getInventory()).toEqual([]);
    expect(localStorage.getItem(CORRUPT_PREFIX + KEYS.inventory)).toBe('{broken');
    localStorage.setItem(KEYS.inventory, JSON.stringify([{ id: 1 }]));
    expect(getInventory()).toEqual([]);
  });
  it('저장 후 다시 읽기 (새로고침 뒤 유지)', () => {
    asMember();
    const next = [...seedInventory(TODAY), { ...seedInventory(TODAY)[0], id: 'added' }];
    setInventory(next);
    expect(JSON.parse(localStorage.getItem(KEYS.inventory)!).map((l: { id: string }) => l.id)).toContain('added');
    expect(getInventory().map((l) => l.id)).toContain('added');
  });
  it('발표 설정 저장 · 초기화', () => {
    setDemo({ failureEnabled: true, failureType: 'server' });
    expect(getDemo()).toEqual({ failureEnabled: true, failureType: 'server' });
    clearAll();
    expect(getDemo().failureEnabled).toBe(false);
  });
  it('시나리오 시드 3종이 형식 검증 통과', () => {
    expect(SCENARIOS).toHaveLength(3);
    expect(isInventory(seedInventory(TODAY))).toBe(true);
  });
});
