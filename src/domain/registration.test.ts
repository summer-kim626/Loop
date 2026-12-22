import { describe, expect, it } from 'vitest';
import {
  addOrBump, canDecrease, emptyDraft, expiryText, invalidCount, itemError, newItem, removeItem, setAutoExpiry,
  setManualExpiry, setPurchasedAt, setQuantity, setStorage, stepQuantity, toLots, type RegisterDraft,
} from './registration';

const T = '2026-12-15';
let n = 0;
const key = () => `k${++n}`;
const add = (d: RegisterDraft, id: string) => addOrBump(d, id, key());
const only = (d: RegisterDraft, id: string) => d.items.find((i) => i.ingredientId === id)!;

describe('담기 · 기본값 · 스테퍼 (REQ-121 · REQ-122 · REQ-123)', () => {
  it('두부 기본값: 1개 · 냉장 · − 비활성', () => {
    const tofu = newItem('tofu', emptyDraft(T), 'a');
    expect([tofu.quantity, tofu.unit, tofu.storage]).toEqual([1, '개', 'fridge']);
    expect(canDecrease(tofu)).toBe(false);
  });

  it('같은 재료를 다시 담으면 항목은 하나, 수량은 한 단계 증가', () => {
    let d = add(emptyDraft(T), 'tofu');
    d = add(d, 'tofu');
    expect(d.items).toHaveLength(1);
    expect(d.items[0].quantity).toBe(2);
  });

  it('우유 1L에 + → 1.5L', () => {
    let d = add(emptyDraft(T), 'milk');
    expect([d.items[0].quantity, d.items[0].unit]).toEqual([1, 'L']);
    d = add(d, 'milk');
    expect(d.items[0].quantity).toBe(1.5);
  });

  it('최소값에서 −는 줄지 않고, +2 −1 = 2개', () => {
    const tofu = newItem('tofu', emptyDraft(T), 'a');
    expect(stepQuantity(tofu, -1).quantity).toBe(1);
    expect(stepQuantity(stepQuantity(stepQuantity(tofu, 1), 1), -1).quantity).toBe(2);
  });

  it('g 단위는 100씩, 계란은 30개에서 시작', () => {
    expect(stepQuantity(newItem('pork', emptyDraft(T), 'a'), 1).quantity).toBe(700);
    expect(newItem('egg', emptyDraft(T), 'a').quantity).toBe(30);
  });

  it('항목 빼기', () => {
    let d = add(add(emptyDraft(T), 'tofu'), 'milk');
    d = removeItem(d, only(d, 'tofu').key);
    expect(d.items.map((i) => i.ingredientId)).toEqual(['milk']);
  });
});

describe('수량 직접 입력 · 오류 (REQ-123 · REQ-126)', () => {
  it.each(['0', '-1', '', 'abc'])('"%s" → 수량 오류', (text) => {
    let d = add(emptyDraft(T), 'milk');
    d = setQuantity(d, d.items[0].key, text);
    expect(itemError(d.items[0], d)).toBe('quantity');
    expect(invalidCount(d)).toBe(1);
    expect(toLots(d, key)).toBeNull();
  });
});

describe('소비기한 자동 · 직접 · 구매일 (REQ-124 · REQ-125)', () => {
  it('자동 기한: 두부 12월 20일 · 약 5일', () => {
    const d = add(emptyDraft(T), 'tofu');
    expect(d.items[0].expiresAt).toBe('2026-12-20');
    expect(expiryText(d.items[0].expiresAt!, d.purchasedAt)).toBe('소비기한 12월 20일까지 · 약 5일');
  });

  it('감자 실온 → 냉장으로 바꾸면 12월 22일 · 약 7일', () => {
    let d = add(emptyDraft(T), 'potato');
    expect(d.items[0].expiresAt).toBe('2026-12-29');
    d = setStorage(d, d.items[0].key, 'fridge');
    expect(d.items[0].expiresAt).toBe('2026-12-22');
    expect(expiryText(d.items[0].expiresAt!, d.purchasedAt)).toBe('소비기한 12월 22일까지 · 약 7일');
  });

  it('가이드가 없는 보관 방법(두부 냉동) → 기한 비움 · no_guide', () => {
    let d = add(emptyDraft(T), 'tofu');
    d = setStorage(d, d.items[0].key, 'freezer');
    expect(d.items[0].expiresAt).toBeNull();
    expect(itemError(d.items[0], d)).toBe('no_guide');
  });

  it('직접 넣은 기한은 보관 방법 · 토글이 바뀌어도 유지', () => {
    let d = add(emptyDraft(T), 'milk');
    d = setManualExpiry(d, d.items[0].key, '2026-12-18');
    d = setStorage(d, d.items[0].key, 'room');
    d = setAutoExpiry(d, false);
    expect([d.items[0].expiresAt, d.items[0].expiryMode]).toEqual(['2026-12-18', 'manual']);
  });

  it('토글 끄기: 자동 항목만 비우고, 다시 켜면 다시 계산', () => {
    let d = add(add(emptyDraft(T), 'tofu'), 'milk');
    d = setManualExpiry(d, only(d, 'milk').key, '2026-12-18');
    d = setAutoExpiry(d, false);
    expect(only(d, 'tofu').expiresAt).toBeNull();
    expect(itemError(only(d, 'tofu'), d)).toBe('expiry_missing');
    expect(only(d, 'milk').expiresAt).toBe('2026-12-18');
    d = setAutoExpiry(d, true);
    expect(only(d, 'tofu').expiresAt).toBe('2026-12-20');
  });

  it('어제 산 재료: 구매일 12월 14일 → 두부 12월 19일', () => {
    let d = add(emptyDraft(T), 'tofu');
    d = setPurchasedAt(d, '2026-12-14');
    expect(d.items[0].expiresAt).toBe('2026-12-19');
  });

  it('기한이 구매일보다 앞서면 오류', () => {
    let d = add(emptyDraft(T), 'tofu');
    d = setManualExpiry(d, d.items[0].key, '2026-12-10');
    expect(itemError(d.items[0], d)).toBe('expiry_before_purchase');
  });
});

describe('재고로 바꾸기 (REQ-126 · P-03 · P-06)', () => {
  it('우유 1.5L → 1500ml · "1.5L", 자동 기한은 expiryUserSet false', () => {
    let d = add(emptyDraft(T), 'milk');
    d = setQuantity(d, d.items[0].key, '1.5');
    const [lot] = toLots(d, () => 'lot-1')!;
    expect(lot).toMatchObject({ quantityBase: 1500, displayLabel: '1.5L', purchasedAt: T, storage: 'fridge', expiryUserSet: false });
  });

  it('직접 기한 → expiryUserSet true', () => {
    let d = add(emptyDraft(T), 'milk');
    d = setManualExpiry(d, d.items[0].key, '2026-12-18');
    expect(toLots(d, () => 'x')![0].expiryUserSet).toBe(true);
  });

  it('항목마다 구매 건 하나 — 기존 재고와 합치지 않는다', () => {
    const d = add(add(emptyDraft(T), 'egg'), 'milk');
    let i = 0;
    const lots = toLots(d, () => `new-${++i}`)!;
    expect(lots.map((l) => [l.id, l.ingredientId, l.quantityBase])).toEqual([['new-1', 'egg', 30], ['new-2', 'milk', 1000]]);
  });

  it('빈 목록은 null', () => {
    expect(toLots(emptyDraft(T), key)).toBeNull();
  });
});
