import { getMode, useStored } from '../lib/storage';

export const KEEP_TEXT = '냉장고에 추가하면 소비기한과 남은 끼니를 계속 관리할 수 있어요';
export const DEMO_CLEAR_TEXT = '로그인하면 예시 재고와 기록을 지우고 내 냉장고로 시작해요';

/** 로그인 버튼 바로 위 안내. 시연 모드에서만 보인다 (REQ-140) */
export function LoginNotice() {
  const demo = useStored(getMode) === 'demo';
  return demo ? <div className="notice notice-warning">{DEMO_CLEAR_TEXT}</div> : null;
}
