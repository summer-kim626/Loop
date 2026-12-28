import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deny, gtmScripts, grant, resetAnalytics, sent, sentOnly, stubObserver } from '../test/analytics';

const html = readFileSync(resolve(__dirname, '../../landing.html'), 'utf8');
const banner = () => document.querySelector('section.consent');
const click = (label: string) => [...document.querySelectorAll<HTMLButtonElement>('.consent button')].find((b) => b.textContent === label)!.click();

// 문서에 붙인 이벤트 처리기가 겹치지 않도록 랜딩은 한 번만 시작한다
describe('랜딩 동의와 이벤트 (REQ-145 · REQ-148)', () => {
  beforeEach(() => { resetAnalytics(); vi.resetModules(); document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML; });
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); resetAnalytics(); document.body.innerHTML = ''; });

  it('배너가 맨 위에 있고, 동의하면 사라지고 그때부터 버튼과 노출을 보낸다', async () => {
    vi.useFakeTimers();
    stubObserver();
    document.addEventListener('click', (e) => e.preventDefault(), { once: false });
    await import('./main');
    expect(document.body.firstElementChild).toBe(banner());
    expect(gtmScripts()).toBe(0);
    click('동의');
    expect(banner()).toBeNull();
    expect(gtmScripts()).toBe(1);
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
  it.each([['동의', grant, 1], ['거부', deny, 0]] as const)('앱에서 %s를 골랐으면 배너가 없다', async (_, set, scripts) => {
    set();
    await import('./main');
    expect(banner()).toBeNull();
    expect(gtmScripts()).toBe(scripts);
  });
  it('저장 안내 문구 (REQ-132)', () => {
    expect(html).toContain('동의하면 이용 기록을 서비스 개선과 광고 측정에 써요');
    expect(html).not.toMatch(/기기에만/);
  });
});
