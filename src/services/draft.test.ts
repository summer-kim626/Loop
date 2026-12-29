import { describe, expect, it } from 'vitest';
import { INGREDIENTS, getIngredient } from '../data/ingredients';
import { defaultUnit, supportedUnits } from '../domain/units';
import { EMPTY_DRAFT, withIngredient, type PurchaseDraft } from './draft';

const ing = (id: string) => getIngredient(id)!;
const onion: PurchaseDraft = { ...EMPTY_DRAFT, name: '양파', ingredientId: 'onion', quantity: '500', unit: 'g' };

describe('재료에 맞는 단위 (REQ-153)', () => {
  it('모든 재료: 기본 단위와 판매 단위는 고를 수 있는 단위에 들어 있다', () => {
    for (const i of INGREDIENTS) {
      expect(supportedUnits(i), i.name).toContain(defaultUnit(i));
      for (const u of i.salesUnits) expect(supportedUnits(i), `${i.name} ${u.label}`).toContain(u.unit);
    }
  });
  it.each([
    ['onion', ['g', 'kg', '개', '봉', '망']], ['egg', ['개', '봉']], ['milk', ['ml', 'L']], ['green_onion', ['g', 'kg', '개', '단']],
  ])('%s의 단위', (id, units) => { expect(supportedUnits(ing(id))).toEqual(units); });

  it('수량이 없으면 기본 단위를 넣는다', () => {
    expect(withIngredient(EMPTY_DRAFT, '계란', ing('egg'))).toMatchObject({ name: '계란', ingredientId: 'egg', unit: '개', quantity: '' });
    expect(withIngredient({ ...onion, quantity: '' }, '우유', ing('milk'))).toMatchObject({ unit: 'ml' });
  });
  it('수량만 있으면 수량을 두고 기본 단위를 넣는다', () => {
    expect(withIngredient({ ...EMPTY_DRAFT, quantity: '3' }, '계란', ing('egg'))).toMatchObject({ unit: '개', quantity: '3' });
  });
  it('계산할 수 있는 단위면 유지, 아니면 기본 단위로 바꾸고 수량을 비운다', () => {
    expect(withIngredient({ ...onion, quantity: '2', unit: 'kg' }, '대파', ing('green_onion'))).toMatchObject({ unit: 'kg', quantity: '2' });
    expect(withIngredient(onion, '계란', ing('egg'))).toMatchObject({ unit: '개', quantity: '' });
  });
  it('선택이 풀리면 수량이 있을 때만 단위를 유지한다', () => {
    expect(withIngredient(onion, '양', undefined)).toMatchObject({ ingredientId: null, unit: 'g', quantity: '500' });
    expect(withIngredient({ ...onion, quantity: '' }, '양', undefined)).toMatchObject({ ingredientId: null, unit: null });
  });
  it('같은 재료면 단위와 수량을 건드리지 않는다', () => {
    expect(withIngredient({ ...onion, unit: '망' }, '양 파', ing('onion'))).toMatchObject({ unit: '망', quantity: '500' });
  });
});
