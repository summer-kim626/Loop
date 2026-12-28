import { initAnalytics } from '../analytics';
import { enterPage, track, type EventParams } from '../analytics/events';
import { onSeen } from '../analytics/seen';
import './mount';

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
  mountEvents();
}

startLanding();
