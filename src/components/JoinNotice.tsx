import { getMode, useStored } from '../lib/storage';

export const KEEP_TEXT = '냉장고에 추가하면 소비기한과 남은 끼니를 계속 관리할 수 있어요';
export const JOIN_TEXT = '시연용 가입이에요. 개인정보를 받지 않고, 가입 여부는 이 기기에 저장해요';
export const DEMO_CLEAR_TEXT = '가입하면 예시 재고와 기록을 지우고 내 냉장고로 시작해요';

/** 가입 버튼 바로 위 안내 (REQ-139 · REQ-140) */
export function JoinNotice() {
  const demo = useStored(getMode) === 'demo';
  return (
    <>
      {demo && <div className="notice notice-warning">{DEMO_CLEAR_TEXT}</div>}
      <p className="field-hint">{JOIN_TEXT}</p>
    </>
  );
}
