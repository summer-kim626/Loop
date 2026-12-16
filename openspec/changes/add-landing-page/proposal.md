# Proposal — add-landing-page

## Why

사용자(프로젝트 담당자)가 랜딩 페이지 시안(`marketing/landing/landing design.jpg`)과 에셋 세트(`marketing/landing/loop-asset-set/`)로 HTML 랜딩 페이지를 만들었다(2026-12-16). 지금 페이지는 빌드 입력이 아니라서 `npm run build` 결과(`dist/`)에 들어가지 않는다. 그래서 Vercel에 배포해도 보이지 않고, `vercel.json`의 전체 리라이트(`/(.*) → /index.html`) 때문에 앱 화면이 대신 열린다. 사용자는 Vercel에 배포되도록 고쳐 달라고 요청했다(2026-12-16).

## What Changes

- **랜딩 페이지 배포**: 랜딩 페이지를 루트 `landing.html`로 두고 Vite 빌드 입력(멀티 페이지)에 넣는다. 배포 주소는 `/landing.html`이고 `/landing`으로도 열린다. (REQ-130)
- **에셋 배포**: 페이지에서 쓰는 이미지 13개(+ 파비콘 1개)를 `public/landing/`에 두고 `/landing/...` 절대 경로로 쓴다. 원본 세트는 `marketing/landing/`에 그대로 둔다. (REQ-131)
- **페이지 내용**: 시안의 4개 구역(히어로 · 공감 카드 3개 · 계산 3단계와 기기 저장 안내 · 마무리 CTA). CTA 2개는 앱 첫 화면(`/`)으로 이동한다. 모바일(860px 이하)에서는 한 열로 쌓인다. (REQ-132)

### 개발 범위 (Must)

REQ-130 · REQ-131 · REQ-132

### 제외 범위 (Won't)

- 앱 안 화면 · 기능 · 데이터 변경. 앱 첫 화면(`/`)은 그대로 앱이다(랜딩으로 바꾸지 않음)
- 분석 도구 · 쿠키 · 외부 스크립트(웹 폰트 CSS 제외)
- 랜딩 문구 · 이미지 새로 만들기. 시안과 에셋 세트에 있는 것만 쓴다
- 커스텀 도메인 · SEO 설정(OG 이미지 등)

## ⚠️ 원본 근거 `[확인 필요]`

Notion(N-xx) · Figma(F-xx) · Jira(J-xx)에 랜딩 페이지 기획 · 화면이 없다. 근거는 사용자가 준 시안 이미지와 에셋 세트, 사용자 요청이다. 문구는 시안 그대로이며, 서비스 설명은 CLAUDE.md §1 한 줄 정의(2026-12-16, N-05 기준)와 맞는다. Figma에 랜딩 프레임을 추가할지, Jira 이슈를 만들지는 사용자 확인이 필요하다.

에셋 README는 히어로 폰 이미지의 "브로콜리 볶음"이 메뉴 추천처럼 보일 수 있다고 경고한다. 레시피 추천은 CLAUDE.md §1 한 줄 정의(2026-12-16)에 들어 있어 그대로 쓴다.

## 참조 자료

- 사용자 요청 2026-12-16: "랜딩 페이지 에셋을 사용해서 landing design.jpg를 html로 구현해줘", "landing.html로 이름 수정해서 src 폴더에 넣어줘", 배포되게 진행 승인
- `marketing/landing/landing design.jpg`, `marketing/landing/loop-asset-set/README.md`
- CLAUDE.md §1 · §3 · §4

## Jira

대응 이슈 없음 `[확인 필요]`

## Capabilities

### New Capabilities

- `landing-page`: 서비스 소개 랜딩 페이지와 그 배포

## Impact

- 새 파일: `landing.html`, `public/landing/*.png`
- `vite.config.ts`(`build.rollupOptions.input`에 `landing.html` 추가), `vercel.json`(`/landing` 리라이트)
- `src/landing.html` 삭제(루트로 이동)
- 앱 코드 · 데이터 · localStorage 변경 없음
