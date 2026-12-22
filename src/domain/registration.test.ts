import { describe, expect, it } from 'vitest';
import {
  addOrBump, autoStock, canDecrease, emptyDraft, expiryText, invalidCount, isValidItem, newItem, removeItem,
  setPurchasedAt, setQuantity, stepQuantity, toLots, type RegisterDraft,
} from './registration';
import { INGREDIENTS } from '../data/ingredients';

const T = '2026-12-15';
let n = 0;
const key = () => `k${++n}`;
const add = (d: RegisterDraft, id: string) => addOrBump(d, id, key());
const only = (d: RegisterDraft, id: string) => d.items.find((i) => i.ingredientId === id)!;

describe('담기 · 기본값 · 스테퍼 (REQ-121 · REQ-122 · REQ-123)', () => {
  it('두부 기본값: 1개 · − 비활성', () => {
    const tofu = newItem('tofu', 'a');
    expect(tofu).toEqual({ key: 'a', ingredientId: 'tofu', quantity: 1, unit: '개' });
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
    const tofu = newItem('tofu', 'a');
    expect(stepQuantity(tofu, -1).quantity).toBe(1);
    expect(stepQuantity(stepQuantity(stepQuantity(tofu, 1), 1), -1).quantity).toBe(2);
  });

  it('g 단위는 100씩, 계란은 30개에서 시작', () => {
    expect(stepQuantity(newItem('pork', 'a'), 1).quantity).toBe(700);
    expect(newItem('egg', 'a').quantity).toBe(30);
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
    expect(isValidItem(d.items[0])).toBe(false);
    expect(invalidCount(d)).toBe(1);
    expect(toLots(d, key)).toBeNull();
  });
});

describe('소비기한 자동 · 구매일 (REQ-124 · REQ-125 · REQ-129)', () => {
  const line = (id: string, purchasedAt = T) => {
    const a = autoStock(id, purchasedAt)!;
    return expiryText(a.storage, a.expiresAt, purchasedAt);
  };
  it.each([
    ['tofu', '냉장 기준 약 5일 · 12월 20일까지'],
    ['potato', '실온 기준 약 2주 · 12월 29일까지'],
    ['shrimp', '냉장 기준 약 1일 · 12월 16일까지'],
  ])('%s → %s', (id, text) => { expect(line(id)).toBe(text); });

  it('어제 산 두부: 12월 19일까지', () => {
    expect(line('tofu', '2026-12-14')).toBe('냉장 기준 약 5일 · 12월 19일까지');
  });

  it('22종 모두 자동 기한이 있어 담을 수 있다', () => {
    for (const i of INGREDIENTS) expect(toLots(add(emptyDraft(T), i.id), key), i.name).toHaveLength(1);
  });
});

describe('재고로 바꾸기 (REQ-126 · P-03 · P-06)', () => {
  it('우유 1.5L → 1500ml · "1.5L", 자동 기한은 expiryUserSet false', () => {
    let d = add(emptyDraft(T), 'milk');
    d = setQuantity(d, d.items[0].key, '1.5');
    const [lot] = toLots(d, () => 'lot-1')!;
    expect(lot).toMatchObject({ quantityBase: 1500, displayLabel: '1.5L', purchasedAt: T, storage: 'fridge', expiryUserSet: false });
  });

  it('구매일을 바꾸면 모든 항목의 구매일 · 기한이 같이 바뀐다', () => {
    const d = setPurchasedAt(add(add(emptyDraft(T), 'tofu'), 'shrimp'), '2026-12-14');
    expect(toLots(d, key)!.map((l) => [l.purchasedAt, l.storage, l.expiresAt])).toEqual([
      ['2026-12-14', 'fridge', '2026-12-19'], ['2026-12-14', 'fridge', '2026-12-15'],
    ]);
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
