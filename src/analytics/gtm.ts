/** GTM 불러오기 · 멈추기 (REQ-142 · REQ-146 · REQ-147). 두 ID는 페이지에 공개되는 값이라 비밀값이 아니다 */
export const GTM_ID = 'GTM-5PM6TTZD';
export const GA_ID = 'G-HF9BDDPNNP';

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
    /** GTM이 불러오는 Microsoft Clarity · Meta 픽셀 */
    clarity?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  }
}

const SCRIPT_ID = 'loop-gtm';
const DISABLE_KEY = `ga-disable-${GA_ID}`;

export function pushData(data: Record<string, unknown>): void {
  (window.dataLayer ??= []).push(data);
}

/**
 * 수집이 켜져 있을 때만 부른다. 이미 불러왔으면 다시 불러오지 않는다.
 * GA4가 실제 주소(재고 ID 포함) 대신 쓰도록 정리한 주소를 먼저 넣는다 (REQ-150).
 */
export function loadGtm(pageLocation: string): void {
  (window as unknown as Record<string, unknown>)[DISABLE_KEY] = false;
  if (document.getElementById(SCRIPT_ID)) return;
  pushData({ page_location: pageLocation });
  pushData({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.id = SCRIPT_ID;
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.append(s);
}

export const isGtmLoaded = () => document.getElementById(SCRIPT_ID) !== null;

/** 이미 불러온 GA4 · Clarity · Meta 픽셀의 수집을 멈춘다 */
export function disableTools(): void {
  (window as unknown as Record<string, unknown>)[DISABLE_KEY] = true;
  try { window.clarity?.('consent', false); } catch { /* noop */ }
  try { window.fbq?.('consent', 'revoke'); } catch { /* noop */ }
}

const COOKIES = /^(_ga.*|_fbp|_fbc|_clck|_clsk)$/;

export function clearCookies(): void {
  const host = location.hostname;
  const parts = host.split('.');
  const domains = ['', ...parts.map((_, i) => parts.slice(i).join('.'))];
  for (const c of document.cookie.split(';')) {
    const name = c.split('=')[0].trim();
    if (!COOKIES.test(name)) continue;
    for (const d of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? `; domain=${d}` : ''}`;
    }
  }
}
