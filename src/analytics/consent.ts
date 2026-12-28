import { today } from '../lib/clock';

/**
 * 이용 기록 수집 동의 (REQ-145 ~ REQ-147, analytics-consent design D2).
 * storage.ts의 KEYS에 넣지 않는다 — [처음 상태로 되돌리기]와 백업에서 빼기 위해서다.
 */
export const CONSENT_KEY = 'loop:v1:analytics-consent';
export type Consent = 'granted' | 'denied';

const listeners = new Set<() => void>();
/** 기기에 저장하지 못했을 때 이번 페이지에서만 쓰는 값 */
let memory: Consent | null = null;

/** 고르지 않았거나 형식이 틀리면 null */
export function getConsent(): Consent | null {
  if (memory) return memory;
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CONSENT_KEY) ?? 'null');
    const choice = typeof v === 'object' && v !== null ? (v as { choice?: unknown }).choice : null;
    return choice === 'granted' || choice === 'denied' ? choice : null;
  } catch {
    return null;
  }
}

export function setConsent(choice: Consent): void {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ choice, at: today() }));
    memory = null;
  } catch {
    memory = choice;
    // 이전 동의가 남아 있으면 다음에 열 때 거부가 뒤집힌다
    try { localStorage.removeItem(CONSENT_KEY); } catch { /* noop */ }
  }
  listeners.forEach((l) => l());
}

/** 다른 탭에서 바꾼 선택도 알린다 */
export function subscribeConsent(listener: () => void): () => void {
  const onStorage = (e: StorageEvent) => { if (e.key === CONSENT_KEY || e.key === null) listener(); };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function resetConsentMemory(): void {
  memory = null;
}
