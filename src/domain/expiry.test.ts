import { describe, expect, it } from 'vitest';
import { expiryBadge, expiringLots } from './expiry';
import { addDays } from '../lib/clock';
import { lot, TODAY } from '../test/fixtures';

describe('D-day 배지 (REQ-021)', () => {
  it.each([
    [-1, '기한 지남', 'danger'], [0, 'D-day', 'danger'], [1, 'D-1', 'danger'], [2, 'D-2', 'warning'],
    [3, 'D-3', 'warning'], [4, 'D-4', 'muted'], [7, 'D-7', 'muted'],
  ])('%i일 → %s (%s)', (d, text, tone) => {
    expect(expiryBadge(addDays(TODAY, d), TODAY)).toMatchObject({ text, tone });
  });
  it('임박 순 3개, 8일 이상 제외, 기한 지남 맨 앞', () => {
    const list = expiringLots([lot('potato', 3, 5), lot('tofu', 1, 1), lot('milk', 1000, 2), lot('onion', 1000, 10),
      lot('spinach', 200, -1)], TODAY);
    expect(list.map((x) => x.lot.ingredientId)).toEqual(['spinach', 'tofu', 'milk']);
    expect(expiringLots([lot('onion', 1000, 8)], TODAY)).toEqual([]);
  });
});
