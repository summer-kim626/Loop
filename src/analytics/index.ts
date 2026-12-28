import { CONSENT_KEY, getConsent, setConsent } from './consent';
import { sendPageView } from './events';
import { clearCookies, disableTools, isGtmLoaded, loadGtm } from './gtm';
import { cleanLocation } from './pages';

/** 배너와 설정 문구 (REQ-145 · REQ-147) */
export const CONSENT_LABEL = '이용 기록 수집 동의';
export const CONSENT_TEXT = '더 나은 계산을 위해 이용 기록을 모아도 될까요? 화면 이용 기록(Microsoft Clarity)과 광고 측정(Meta)을 포함해요.';
export const DATA_TEXT = '재고와 소비 기록은 이 기기의 브라우저와 내려받은 파일에 저장해요. 동의하면 재료 분류, 용량 구간, 구매 결정 같은 이용 기록을 Google Analytics로, 화면 이용 기록을 Microsoft Clarity로, 방문과 행동 종류를 Meta로 보내 서비스 개선과 광고 측정에 써요. 앱 화면의 글자는 가려서 기록해요.';

const load = () => loadGtm(cleanLocation(window.location.pathname));

/** 앱과 랜딩이 시작할 때 한 번 부른다. 동의한 상태일 때만 GTM을 불러온다 (REQ-146) */
export function initAnalytics(): void {
  if (getConsent() === 'granted') load();
  // 다른 탭에서 바꾼 선택을 따른다. 이미 불러온 도구는 새로고침해야 모두 멈춘다
  window.addEventListener('storage', (e) => {
    if (e.key !== CONSENT_KEY && e.key !== null) return;
    if (getConsent() === 'granted') load();
    else if (isGtmLoaded()) {
      disableTools();
      page.reload();
    }
  });
}

/** [동의] — 새로고침 없이 지금 화면부터 모은다 */
export function agree(): void {
  setConsent('granted');
  load();
  sendPageView();
}

export const page = { reload: () => window.location.reload() };

/** [거부] 또는 철회. 모으던 중이었으면 멈추고 새로고침한다 (design D4) */
export function refuse(): void {
  const wasGranted = getConsent() === 'granted';
  setConsent('denied');
  disableTools();
  clearCookies();
  if (wasGranted) page.reload();
}
