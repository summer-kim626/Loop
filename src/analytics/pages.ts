/** GA4로 보내는 화면 주소 (REQ-150). 목록에 없는 경로는 보내지 않는다 */
const PATHS = ['/', '/landing', '/simulate', '/simulate/analyzing', '/simulate/result', '/simulate/error', '/fridge', '/fridge/add', '/recipes', '/my'];
const CAMPAIGN = /^(utm_[a-z_]+|gclid|gbraid|wbraid|fbclid|n_[a-z_]+)$/;

export function cleanPath(pathname: string): string | null {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/landing.html') return '/landing';
  if (PATHS.includes(p)) return p;
  return /^\/fridge\/[^/]+$/.test(p) ? '/fridge/detail' : null;
}

/** 재고 ID를 빼고, 광고 유입 값만 남긴 주소 */
export function cleanLocation(pathname: string, search = window.location.search): string {
  const kept = new URLSearchParams([...new URLSearchParams(search)].filter(([k]) => CAMPAIGN.test(k))).toString();
  return `${window.location.origin}${cleanPath(pathname) ?? '/'}${kept ? `?${kept}` : ''}`;
}
