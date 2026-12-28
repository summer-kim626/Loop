import { loadBeusable } from './beusable';
import { CONSENT_KEY, isCollecting, setConsent } from './consent';
import { sendPageView } from './events';
import { clearCookies, disableTools, isGtmLoaded, loadGtm } from './gtm';
import { cleanLocation } from './pages';

/** 설정 문구 (REQ-147) */
export const DATA_TEXT = '재고와 소비 기록은 이 기기의 브라우저와 내려받은 파일에 저장해요. 재료 분류, 용량 구간, 구매 결정 같은 이용 기록은 Google Analytics로, 화면 이용 기록은 Microsoft Clarity와 Beusable로, 방문과 행동 종류는 Meta로 보내 서비스 개선과 광고 측정에 써요. 원하지 않으면 여기에서 끌 수 있어요.';
export const NOT_SAVED_TEXT = '이 기기에 저장하지 못했어요. 다음에 열면 수집이 다시 켜져요';

const load = () => {
  const pageLocation = cleanLocation(window.location.pathname);
  loadGtm(pageLocation);
  loadBeusable(pageLocation);
};

/** 앱과 랜딩이 시작할 때 한 번 부른다. 묻지 않고 수집을 시작하고, 끈 사람만 뺀다 (REQ-146) */
export function initAnalytics(): void {
  if (isCollecting()) load();
  // 다른 탭에서 바꾼 선택을 따른다. 이미 불러온 도구는 새로고침해야 모두 멈춘다
  window.addEventListener('storage', (e) => {
    if (e.key !== CONSENT_KEY && e.key !== null) return;
    if (isCollecting()) load();
    else if (isGtmLoaded()) {
      disableTools();
      page.reload();
    }
  });
}

/** 다시 켜기 — 새로고침 없이 지금 화면부터 모은다 */
export function agree(): void {
  setConsent('granted');
  load();
  sendPageView();
}

export const page = { reload: () => window.location.reload() };

/**
 * 끄기. 모으던 도구를 멈추고 새로고침한다 (design D3).
 * 저장하지 못하면 새로고침할 때 다시 켜지므로 이 페이지에서만 멈추고 false를 돌려준다.
 */
export function refuse(): boolean {
  const saved = setConsent('denied');
  disableTools();
  clearCookies();
  if (saved) page.reload();
  return saved;
}
