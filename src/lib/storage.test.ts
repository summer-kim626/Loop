import { describe, expect, it } from 'vitest';
import { KEYS, getInventory, setInventory, getDemo, setDemo, clearAll, isInventory } from './storage';
import { seedInventory } from '../data/scenarios';
import { SCENARIOS } from '../data/scenarios';
import { setNow } from './clock';
import { TODAY } from '../test/fixtures';

setNow(Date.parse(`${TODAY}T03:00:00Z`));

describe('storage (REQ-002)', () => {
  it('빈 저장소 → 시드', () => {
    expect(getInventory().map((l) => l.id)).toEqual(seedInventory(TODAY).map((l) => l.id));
  });
  it('손상된 데이터 → 시드', () => {
    localStorage.setItem(KEYS.inventory, '{broken');
    expect(getInventory().length).toBe(seedInventory(TODAY).length);
    localStorage.setItem(KEYS.inventory, JSON.stringify([{ id: 1 }]));
    expect(getInventory().length).toBe(seedInventory(TODAY).length);
  });
  it('저장 후 다시 읽기 (새로고침 뒤 유지)', () => {
    const next = [...getInventory(), { ...getInventory()[0], id: 'added' }];
    setInventory(next);
    expect(JSON.parse(localStorage.getItem(KEYS.inventory)!).map((l: { id: string }) => l.id)).toContain('added');
    expect(getInventory().map((l) => l.id)).toContain('added');
  });
  it('시연 설정 저장 · 초기화', () => {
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
