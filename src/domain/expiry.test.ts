import { describe, expect, it } from 'vitest';
import { expiryBadge } from './expiry';
import { addDays } from '../lib/clock';
import { TODAY } from '../test/fixtures';

describe('D-day 배지 (REQ-090 · REQ-163)', () => {
  it.each([
    [-1, '기한 지남', 'danger'], [0, 'D-day', 'danger'], [1, 'D-1', 'danger'], [2, 'D-2', 'warning'],
    [3, 'D-3', 'warning'], [4, 'D-4', 'muted'], [7, 'D-7', 'muted'],
  ])('%i일 → %s (%s)', (d, text, tone) => {
    expect(expiryBadge(addDays(TODAY, d), TODAY)).toMatchObject({ text, tone });
  });
});
