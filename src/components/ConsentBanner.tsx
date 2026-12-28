import { useSyncExternalStore } from 'react';
import { CONSENT_LABEL, CONSENT_TEXT, agree, refuse } from '../analytics';
import { getConsent, subscribeConsent } from '../analytics/consent';

export const useConsent = () => useSyncExternalStore(subscribeConsent, getConsent, () => null);

/** 이용 기록 수집 동의 배너 (REQ-145). 내용을 가리지 않게 화면 맨 위 문서 흐름에 둔다 */
export function ConsentBanner() {
  if (useConsent() !== null) return null;
  return (
    <section className="consent" aria-label={CONSENT_LABEL}>
      <p>{CONSENT_TEXT}</p>
      <div className="consent-actions">
        <button type="button" className="btn btn-secondary btn-sm" onClick={refuse}>거부</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={agree}>동의</button>
      </div>
    </section>
  );
}
