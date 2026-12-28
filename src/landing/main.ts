import { CONSENT_LABEL, CONSENT_TEXT, agree, initAnalytics, refuse } from '../analytics';
import { getConsent, subscribeConsent } from '../analytics/consent';
import { enterPage, track, type EventParams } from '../analytics/events';
import { onSeen } from '../analytics/seen';
import './mount';

/** 동의 배너 (REQ-145). 앱과 같은 문구 · 같은 저장값을 쓴다 */
export function mountConsent(): void {
  if (getConsent() !== null) return;
  const box = document.createElement('section');
  box.className = 'consent';
  box.setAttribute('aria-label', CONSENT_LABEL);
  const text = document.createElement('p');
  text.textContent = CONSENT_TEXT;
  const actions = document.createElement('div');
  for (const [label, action] of [['거부', refuse], ['동의', agree]] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', action);
    actions.append(b);
  }
  box.append(text, actions);
  document.body.prepend(box);
  const stop = subscribeConsent(() => {
    if (getConsent() === null) return;
    box.remove();
    stop();
  });
}

/** 랜딩 이벤트 (REQ-148): 앱으로 가는 버튼과 체험 계산기 */
export function mountEvents(): void {
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest<HTMLElement>('a[data-cta]') : null;
    if (a) track('cta_click', { cta_id: a.dataset.cta as EventParams<'cta_click'>['cta_id'] });
  });
  const sim = document.getElementById('simulator');
  if (sim) onSeen(sim, () => track('simulator_view', { view_location: 'landing' }));
}

export function startLanding(): void {
  initAnalytics();
  enterPage('/landing');
  mountConsent();
  mountEvents();
}

startLanding();
