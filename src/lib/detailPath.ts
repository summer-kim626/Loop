/** 재고 상세 주소 (REQ-171). 재고 ID는 주소에 넣지 않고 방문 기록 상태로 넘긴다 */
export const DETAIL_PATH = '/fridge/detail';

export interface DetailState { lotId: string }

/** 방문 기록 상태에서 재고 ID를 꺼낸다. 없거나 형식이 틀리면 null */
export function lotIdOf(state: unknown): string | null {
  const id = typeof state === 'object' && state !== null ? (state as Partial<DetailState>).lotId : null;
  return typeof id === 'string' ? id : null;
}

/**
 * 재고 ID가 든 예전 주소를 냉장고 목록으로 바꾼다 (hide-lot-id-in-url design D3).
 * Meta 픽셀과 Clarity는 실제 주소를 읽으므로 수집 도구를 불러오기 전에 불러야 한다.
 */
export function replaceOldDetailUrl(): void {
  const { pathname, search } = window.location;
  if (/^\/fridge\/(?!(add|detail)\/?$)./.test(pathname)) window.history.replaceState(null, '', `/fridge${search}`);
}
