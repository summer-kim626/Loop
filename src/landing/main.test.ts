import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { beusableScripts, deny, gtmScripts, resetAnalytics, sent, sentOnly, stubObserver } from '../test/analytics';

const html = readFileSync(resolve(__dirname, '../../landing.html'), 'utf8');
const banner = () => document.querySelector('section.consent');

// 문서에 붙인 이벤트 처리기가 겹치지 않도록 랜딩은 한 번만 시작한다
describe('랜딩 수집과 이벤트 (REQ-146 · REQ-148 · REQ-152)', () => {
  beforeEach(() => { resetAnalytics(); vi.resetModules(); document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML; });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); resetAnalytics(); document.body.innerHTML = ''; });

  it('배너 없이 바로 수집하고 버튼과 노출을 보낸다', async () => {
    vi.useFakeTimers();
    stubObserver();
    document.addEventListener('click', (e) => e.preventDefault(), { once: false });
    await import('./main');
    expect(banner()).toBeNull();
    expect(gtmScripts()).toBe(1);
    expect(beusableScripts()).toHaveLength(1);
    vi.advanceTimersByTime(1000);
    document.querySelectorAll<HTMLElement>('a[href="/"]').forEach((a) => a.click());
    expect(sent()[0]).toMatchObject({ event: 'page_view', page_location: `${location.origin}/landing` });
    expect(sentOnly()).toEqual([
      { event: 'simulator_view', view_location: 'landing' },
      { event: 'cta_click', cta_id: 'hero' },
      { event: 'cta_click', cta_id: 'simulator_result' },
      { event: 'cta_click', cta_id: 'closing' },
    ]);
  });
  it('앱에서 껐으면 아무것도 불러오지 않는다', async () => {
    deny();
    await import('./main');
    expect(gtmScripts()).toBe(0);
    expect(beusableScripts()).toEqual([]);
  });
  it('저장 안내 문구 (REQ-132)', () => {
    expect(html).toContain('이용 기록은 서비스 개선과 광고 측정에 쓰고, 앱 설정에서 끌 수 있어요');
    expect(html).not.toMatch(/기기에만|동의하면/);
  });
});
