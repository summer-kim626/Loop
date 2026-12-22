import { describe, expect, it } from 'vitest';
import { addOrBump, emptyDraft, setQuantity, toLots } from '../domain/registration';
import { KEYS, clearAll, setMode } from '../lib/storage';
import { clearRegisterDraft, loadRegisterDraft, saveRegisterDraft } from './registerDraft';

const T = '2026-12-15';

/** 새로 고침 = 메모리 캐시 없이 localStorage에서 다시 읽기 */
function reload(): void {
  const raw = localStorage.getItem(KEYS.registerDraft);
  clearRegisterDraft();
  if (raw !== null) localStorage.setItem(KEYS.registerDraft, raw);
}

describe('작성 중 목록 저장 (REQ-127 · design D7)', () => {
  it('새로 고침 후에도 목록 · 구매일이 남는다', () => {
    let d = addOrBump(addOrBump(emptyDraft(T), 'tofu', 'a'), 'milk', 'b');
    d = { ...d, purchasedAt: '2026-12-14' };
    saveRegisterDraft(d);
    reload();
    const back = loadRegisterDraft(T);
    expect(back.items.map((i) => i.ingredientId)).toEqual(['tofu', 'milk']);
    expect(back.purchasedAt).toBe('2026-12-14');
  });

  it('잘못된 수량(NaN)은 다시 읽어도 잘못된 수량이다', () => {
    let d = addOrBump(emptyDraft(T), 'milk', 'a');
    d = setQuantity(d, 'a', '0x');
    saveRegisterDraft(d);
    reload();
    expect(Number.isNaN(loadRegisterDraft(T).items[0].quantity)).toBe(true);
  });

  it('[처음 상태로 되돌리기](clearAll) 후 비어 있다', () => {
    saveRegisterDraft(addOrBump(emptyDraft(T), 'tofu', 'a'));
    clearAll();
    expect(loadRegisterDraft(T).items).toEqual([]);
  });

  it('모드를 바꾸면 비어 있다', () => {
    saveRegisterDraft(addOrBump(emptyDraft(T), 'tofu', 'a'));
    setMode('real');
    expect(loadRegisterDraft(T).items).toEqual([]);
  });

  it('미래 구매일은 오늘로 맞춘다', () => {
    saveRegisterDraft(addOrBump({ ...emptyDraft('2026-12-20') }, 'tofu', 'a'));
    reload();
    const d = loadRegisterDraft(T);
    expect(d.purchasedAt).toBe(T);
    expect(d.items).toHaveLength(1);
  });

  it('이전 버전의 작성 중 목록: 재료 · 수량 · 구매일만 남기고 새 규칙으로 담을 수 있다', () => {
    localStorage.setItem(KEYS.registerDraft, JSON.stringify({
      purchasedAt: '2026-12-14', autoExpiry: false,
      items: [{ key: 'a', ingredientId: 'tofu', quantity: 2, unit: '개', storage: 'freezer', expiresAt: null, expiryMode: 'auto' }],
    }));
    const d = loadRegisterDraft(T);
    expect(d).toEqual({ purchasedAt: '2026-12-14', items: [{ key: 'a', ingredientId: 'tofu', quantity: 2, unit: '개' }] });
    expect(toLots(d, () => 'x')).toMatchObject([{ storage: 'fridge', expiresAt: '2026-12-19', expiryUserSet: false }]);
  });
});
