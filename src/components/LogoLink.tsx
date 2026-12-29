import type { ReactNode } from 'react';

/** 랜딩은 앱 라우터 밖의 정적 페이지라 전체 이동한다. 개발 서버에도 있는 파일 경로를 쓴다 */
const LANDING_URL = '/landing.html';

/** 랜딩 페이지로 가는 서비스 로고. 내비게이션은 모든 화면, 모바일 헤더는 홈에서만 쓴다 */
export function LogoLink({ className, children }: { className: string; children: ReactNode }) {
  return <a className={className} href={LANDING_URL} aria-label="살까말까 소개 페이지로 이동">{children}</a>;
}
