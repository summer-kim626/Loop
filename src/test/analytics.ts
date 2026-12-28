import { vi } from 'vitest';
import { CONSENT_KEY, resetConsentMemory } from '../analytics/consent';

export const grant = () => localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice: 'granted', at: '2026-12-28' }));
export const deny = () => localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice: 'denied', at: '2026-12-28' }));

/** dataLayer에 들어간 이벤트. 비운 값은 뺀다 */
export function sent(): Record<string, unknown>[] {
  return (window.dataLayer ?? []).filter((d) => d.event && d.event !== 'gtm.js')
    .map((d) => Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)));
}
export const sentOnly = () => sent().filter((d) => d.event !== 'page_view');
export const names = () => sentOnly().map((d) => d.event);
export const gtmScripts = () => document.querySelectorAll('script[src*="googletagmanager"]').length;

export const beusableScripts = () => [...document.querySelectorAll<HTMLScriptElement>('script[src*="beusable"]')].map((s) => s.src);

export function resetAnalytics(): void {
  delete window.dataLayer;
  document.querySelectorAll('script[src*="googletagmanager"], script[src*="beusable"]').forEach((s) => s.remove());
  resetConsentMemory();
}

/** 관찰을 시작하면 바로 보인 것으로 처리한다 */
export function stubObserver(ratio = 1): void {
  vi.stubGlobal('IntersectionObserver', class {
    constructor(private cb: (e: { intersectionRatio: number }[]) => void) {}
    observe() { this.cb([{ intersectionRatio: ratio }]); }
    disconnect() {}
  });
}
