import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

/** 랜딩은 앱 라우터 밖의 정적 페이지라 전체 이동한다. 개발 서버에도 있는 파일 경로를 쓴다 */
const LANDING_URL = '/landing.html';

/** 서비스 로고. 홈에서만 랜딩 페이지로 가는 링크이고, 다른 화면에서는 글자만 보인다 */
export function LogoLink({ className, children }: { className: string; children: ReactNode }) {
  const { pathname } = useLocation();
  if (pathname !== '/') return <span className={className}>{children}</span>;
  return <a className={className} href={LANDING_URL} aria-label="살까말까 소개 페이지로 이동">{children}</a>;
}
