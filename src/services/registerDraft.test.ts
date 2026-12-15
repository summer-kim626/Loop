import { describe, expect, it } from 'vitest';
import { addOrBump, emptyDraft, setQuantity } from '../domain/registration';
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
  it('새로 고침 후에도 목록 · 구매일 · 토글이 남는다', () => {
    let d = addOrBump(addOrBump({ ...emptyDraft(T), autoExpiry: false }, 'tofu', 'a'), 'milk', 'b');
    d = { ...d, purchasedAt: '2026-12-14' };
    saveRegisterDraft(d);
    reload();
    const back = loadRegisterDraft(T);
    expect(back.items.map((i) => i.ingredientId)).toEqual(['tofu', 'milk']);
    expect([back.purchasedAt, back.autoExpiry]).toEqual(['2026-12-14', false]);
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

  it('미래 구매일은 오늘로 맞추고 자동 기한도 다시 계산한다', () => {
    saveRegisterDraft(addOrBump({ ...emptyDraft('2026-12-20') }, 'tofu', 'a'));
    reload();
    const d = loadRegisterDraft(T);
    expect(d.purchasedAt).toBe(T);
    expect(d.items[0].expiresAt).toBe('2026-12-20');
  });
});
