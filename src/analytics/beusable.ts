/** Beusable 불러오기 (REQ-152). ID는 페이지에 공개되는 값이라 비밀값이 아니다 */
const BEUSABLE_SRC = 'https://rum.beusable.net/load/b261228e161011u709';
const SCRIPT_ID = 'loop-beusable';

declare global {
  interface Window {
    __beusablerumclient__?: { load: (src: string) => void };
  }
}

/**
 * 받은 추적 코드와 같은 일을 하되, 실제 주소 대신 재고 ID를 뺀 주소를 넘긴다 (design D2).
 * 처음 받는 스크립트가 `load`를 다시 불러 수집 스크립트를 붙이므로 이 함수를 반드시 둔다.
 */
export function loadBeusable(pageLocation: string): void {
  if (document.getElementById(SCRIPT_ID)) return;
  const append = (src: string, id?: string) => {
    const s = document.createElement('script');
    if (id) s.id = id;
    s.async = true;
    s.src = src;
    document.body.append(s);
  };
  window.__beusablerumclient__ = { load: (src) => append(src) };
  append(`${BEUSABLE_SRC}?url=${encodeURIComponent(pageLocation)}`, SCRIPT_ID);
}
