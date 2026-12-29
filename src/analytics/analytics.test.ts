import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INGREDIENTS } from '../data/ingredients';
import { clearAll } from '../lib/storage';
import { buildBackup } from '../services/backup';
import { beusableScripts, deny, gtmScripts, grant, resetAnalytics, sent, stubObserver } from '../test/analytics';
import { agree, initAnalytics, page, refuse } from '.';
import { loadBeusable } from './beusable';
import { CONSENT_KEY, getConsent, isCollecting, setConsent } from './consent';
import { enterPage, isFirstView, track } from './events';
import { GA_ID, loadGtm } from './gtm';
import { inputParams, lotsParams } from './ingredient';
import { cleanLocation, cleanPath } from './pages';
import { onSeen } from './seen';

const disabled = () => (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`];
beforeEach(resetAnalytics);
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.useRealTimers(); resetAnalytics(); });

describe('수집 설정 저장 (REQ-146 · REQ-147)', () => {
  it('처음과 형식 오류는 수집하는 상태', () => {
    expect(isCollecting()).toBe(true);
    for (const v of ['{', '"granted"', '{"choice":"yes"}']) {
      localStorage.setItem(CONSENT_KEY, v);
      expect(getConsent()).toBeNull();
      expect(isCollecting()).toBe(true);
    }
  });
  it('처음 상태로 되돌려도 남고, 백업에는 없다', () => {
    setConsent('denied');
    clearAll();
    expect(getConsent()).toBe('denied');
    expect(JSON.stringify(buildBackup())).not.toMatch(/consent|denied/);
  });
  it('저장할 수 없으면 이번 페이지에만 적용하고 false를 돌려준다', () => {
    grant();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    expect(setConsent('denied')).toBe(false);
    expect(isCollecting()).toBe(false);
    resetAnalytics();
    expect(getConsent()).toBeNull();
  });
});

describe('기본 수집 (REQ-142 · REQ-146 · REQ-152)', () => {
  it('HTML에 GTM · Beusable 코드가 없다. 끈 사람에게 불러오지 않기 위해서다', () => {
    for (const f of ['index.html', 'landing.html']) {
      expect(readFileSync(resolve(__dirname, '../..', f), 'utf8')).not.toMatch(/googletagmanager|dataLayer|beusable\.net/);
    }
  });
  it.each([['처음 열 때', () => {}], ['이전에 동의', grant]])('%s: 묻지 않고 한 번씩 불러온다', (_, set) => {
    set();
    initAnalytics();
    enterPage('/simulate');
    loadGtm('x');
    loadBeusable('x');
    expect(gtmScripts()).toBe(1);
    expect(beusableScripts()).toHaveLength(1);
    expect(document.body.querySelector('#loop-beusable')).not.toBeNull();
    expect(sent()).toEqual([{ event: 'page_view', page_location: `${location.origin}/simulate` }]);
    // 정리한 주소가 GTM 시작보다 먼저 들어간다
    expect(Object.keys(window.dataLayer![0])).toEqual(['page_location']);
  });
  it('껐거나 이전에 거부: 스크립트도 이벤트도 없다', () => {
    deny();
    initAnalytics();
    enterPage('/');
    track('cta_click', { cta_id: 'hero' });
    expect(gtmScripts()).toBe(0);
    expect(beusableScripts()).toEqual([]);
    expect(window.dataLayer).toBeUndefined();
  });
  it('Beusable에 재고 ID를 뺀 주소를 넘긴다', () => {
    window.history.replaceState(null, '', '/fridge/seed-egg');
    initAnalytics();
    window.history.replaceState(null, '', '/');
    expect(beusableScripts()).toEqual([`https://rum.beusable.net/load/b261228e161011u709?url=${encodeURIComponent(`${location.origin}/fridge/detail`)}`]);
  });
  it('처음 받은 스크립트가 수집 스크립트를 이어서 붙일 수 있다', () => {
    initAnalytics();
    window.__beusablerumclient__!.load('//rum.beusable.net/script/x');
    expect(beusableScripts()).toHaveLength(2);
  });
});

describe('끄기 (REQ-147)', () => {
  it('저장 → 전송 중지 → 쿠키 삭제 → 새로고침', () => {
    const reload = vi.spyOn(page, 'reload').mockImplementation(() => {});
    document.cookie = '_ga=GA1.1.1.1; path=/';
    document.cookie = '_ga_HF9BDDPNNP=x; path=/';
    for (const c of ['_fbp', '_fbc', '_clck', '_clsk']) document.cookie = `${c}=x; path=/`;
    document.cookie = 'keep=1; path=/';
    const clarity = vi.fn();
    const fbq = vi.fn(() => { throw new Error('x'); });
    vi.stubGlobal('clarity', clarity);
    vi.stubGlobal('fbq', fbq);
    agree();
    expect(disabled()).toBe(false);
    refuse();
    expect(getConsent()).toBe('denied');
    expect(disabled()).toBe(true);
    expect(document.cookie).toBe('keep=1');
    expect(clarity).toHaveBeenCalledWith('consent', false);
    expect(fbq).toHaveBeenCalledWith('consent', 'revoke');
    expect(reload).toHaveBeenCalledTimes(1);
    track('cta_click', { cta_id: 'hero' });
    expect(sent().map((e) => e.event)).toEqual(['page_view']);
  });
  it('다시 켜면 새로고침 없이 시작한다', () => {
    const reload = vi.spyOn(page, 'reload').mockImplementation(() => {});
    deny();
    initAnalytics();
    enterPage('/');
    agree();
    expect(gtmScripts()).toBe(1);
    expect(beusableScripts()).toHaveLength(1);
    expect(sent().map((e) => e.event)).toEqual(['page_view']);
    expect(reload).not.toHaveBeenCalled();
  });
  it('저장하지 못하면 새로고침하지 않고 이 페이지에서 멈춘다', () => {
    const reload = vi.spyOn(page, 'reload').mockImplementation(() => {});
    initAnalytics();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    expect(refuse()).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    expect(disabled()).toBe(true);
    track('cta_click', { cta_id: 'hero' });
    expect(sent()).toEqual([]);
  });
  it('다른 탭에서 끄면 이 탭도 멈추고 새로고침한다', () => {
    const reload = vi.spyOn(page, 'reload').mockImplementation(() => {});
    grant();
    initAnalytics();
    deny();
    window.dispatchEvent(new StorageEvent('storage', { key: CONSENT_KEY }));
    expect(disabled()).toBe(true);
    expect(reload).toHaveBeenCalled();
  });
});

describe('Clarity 화면 가리기 (REQ-151)', () => {
  it('앱 전체를 가리고, 푸는 표시가 없다', () => {
    const html = readFileSync(resolve(__dirname, '../../index.html'), 'utf8');
    expect(html).toContain('<div id="root" data-clarity-mask="true">');
    const src = readdirSync(resolve(__dirname, '..'), { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.'));
    for (const f of src) expect(readFileSync(resolve(__dirname, '..', f), 'utf8')).not.toContain('clarity-unmask');
  });
});

describe('허용 목록 (REQ-149)', () => {
  beforeEach(grant);
  it('목록에 없는 이벤트 · 값 · 추가 파라미터 · 빠진 파라미터는 보내지 않는다', () => {
    const t = track as unknown as (n: string, p: Record<string, unknown>) => void;
    t('simulation_error', {});
    t('toString', {});
    t('cta_click', { cta_id: 'other' });
    t('cta_click', { cta_id: 'hero', ingredient: '양파' });
    t('decision_complete', { choice: 'buy' });
    t('inventory_add', { add_source: 'result', item_count: 1.5, ingredient_category: 'meat', quantity_range: 'small' });
    expect(sent()).toEqual([]);
  });
  it('앞 이벤트의 값을 비운다', () => {
    track('decision_complete', { choice: 'buy', ingredient_category: 'meat', quantity_range: 'large' });
    track('sign_up', { method: 'demo', sign_up_source: 'result' });
    const last = window.dataLayer!.at(-1)!;
    for (const k of ['choice', 'ingredient_category', 'quantity_range', 'item_count']) {
      expect(k in last).toBe(true);
      expect(last[k]).toBeUndefined();
    }
  });
  it('dataLayer가 고장 나도 던지지 않는다', () => {
    window.dataLayer = { push() { throw new Error('x'); } } as unknown as Record<string, unknown>[];
    expect(() => track('cta_click', { cta_id: 'hero' })).not.toThrow();
    expect(() => enterPage('/')).not.toThrow();
  });
});

describe('재료 분류와 용량 구간 (REQ-149)', () => {
  const p = (name: string, quantity: number, unit: 'g' | 'kg' | '개' | 'L') => inputParams({ ingredientId: null, name, quantity, unit });
  it('경계값', () => {
    expect([p('양파', 500, 'g'), p('양파', 501, 'g'), p('양파', 1, 'kg'), p('닭다리살', 2, 'kg'), p('계란', 5, '개'), p('계란', 15, '개'), p('계란', 30, '개')]
      .map((x) => x.quantity_range)).toEqual(['small', 'medium', 'medium', 'large', 'small', 'medium', 'large']);
  });
  it('사전에 없는 재료와 환산할 수 없는 단위는 unknown, 이름은 넣지 않는다', () => {
    expect(p('두리안', 2, '개')).toEqual({ ingredient_category: 'unknown', quantity_range: 'unknown' });
    expect(p('양파', 1, 'L')).toEqual({ ingredient_category: 'vegetable', quantity_range: 'unknown' });
  });
  it('사전의 모든 분류에 코드가 있다', () => {
    for (const i of INGREDIENTS) expect(lotsParams([{ ingredientId: i.id, quantityBase: 1 }]).ingredient_category).not.toBe('unknown');
  });
  it('여러 재료를 담을 때', () => {
    const o = { ingredientId: 'onion', quantityBase: 500 };
    expect(lotsParams([o, { ingredientId: 'pork', quantityBase: 600 }])).toEqual({ item_count: 2, ingredient_category: 'multiple', quantity_range: 'multiple' });
    expect(lotsParams([o, { ingredientId: 'carrot', quantityBase: 100 }]).ingredient_category).toBe('vegetable');
  });
});

describe('화면 주소 정리 (REQ-150)', () => {
  it('재고 ID를 빼고 UTM만 남긴다', () => {
    expect(cleanPath('/fridge/seed-egg')).toBe('/fridge/detail');
    expect(cleanPath('/fridge/add')).toBe('/fridge/add');
    expect(cleanPath('/my')).toBe('/my');
    expect(cleanPath('/recipes')).toBe('/recipes');
    expect(cleanPath('/landing.html')).toBe('/landing');
    expect(cleanPath('/없는-화면')).toBeNull();
    expect(cleanLocation('/landing', '?utm_source=naver&utm_medium=cpc&q=양파')).toBe(`${location.origin}/landing?utm_source=naver&utm_medium=cpc`);
  });
});

describe('노출과 중복 (REQ-148)', () => {
  it('50% 이상 1초를 채워야 노출', () => {
    vi.useFakeTimers();
    const cb = vi.fn();
    stubObserver(0.4);
    onSeen(document.body, cb);
    vi.advanceTimersByTime(2000);
    expect(cb).not.toHaveBeenCalled();
    stubObserver(0.5);
    onSeen(document.body, cb);
    vi.advanceTimersByTime(999);
    expect(cb).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(cb).toHaveBeenCalledTimes(1);
    onSeen(document.body, cb)();
    vi.advanceTimersByTime(2000);
    expect(cb).toHaveBeenCalledTimes(1);
  });
  it('같은 결과는 한 번만', () => {
    expect([isFirstView('r-1'), isFirstView('r-1'), isFirstView('r-2')]).toEqual([true, false, true]);
  });
});
