# Tasks — add-landing-page

> Jira: 대응 이슈 없음 `[확인 필요]`. 근거는 2026-12-16 사용자 요청과 시안 이미지.

## 1. 페이지 · 에셋

- [x] 1.1 `src/landing.html`을 루트 `landing.html`로 옮기고 이미지 경로를 `/landing/...`로, CTA 색을 `--color-primary` 값으로 바꾼다 (REQ-130 · REQ-131 · REQ-132)
- [x] 1.2 쓰는 이미지 14개를 `public/landing/`에 복사한다 (REQ-131)

## 2. 빌드 · 배포 설정

- [x] 2.1 `vite.config.ts`에 `build.rollupOptions.input`(index · landing)을 넣는다 (REQ-130)
- [x] 2.2 `vercel.json`에 `/landing` → `/landing.html` 리라이트를 전체 리라이트 앞에 넣는다 (REQ-130)

## 4. 히어로 예시 이미지 교체 (2026-12-18)

- [x] 4.1 히어로 폰 예시를 광고 이미지와 같게 바꾼다: 브로콜리 1개 · 약 2끼 · 브로콜리 볶음 → 당근 1개 · 약 3끼 · 당근 샐러드. 사용자가 준 투명 배경 이미지(2026-12-18)를 840×619로 줄여 `public/landing/hero/hero-phone.png`를 교체하고, 이미지에 반짝 표시가 없어 HTML의 반짝 SVG는 지운 채 둔다. 대체 글(alt) 갱신 (REQ-132)
- [x] 4.2 브라우저에서 1200 · 375px 히어로 확인 — 2026-12-18: `vite preview`에서 당근 이미지 표시, 375px scrollWidth = 화면 너비

## 3. 확인 · RTM

- [x] 3.1 `npm test` · `npm run build` 통과, `dist/landing.html` · `dist/landing/` 확인, `vite preview`로 `/landing.html` 이미지 13개 · 375 · 1200px 가로 스크롤 · CTA 이동 확인 (REQ-130 ~ REQ-132) — 2026-12-16: 테스트 237건 · 빌드 통과, `dist/landing.html` · `dist/landing/` 생성. `vite preview`에서 이미지 13개 모두 로드, 375 · 1200px scrollWidth = 화면 너비, 히어로 CTA → `/` 앱 홈 이동 확인. `/landing`(확장자 없음) 리라이트는 Vercel에서만 동작해 3.2에서 확인
- [ ] 3.2 Vercel 배포 후 `/landing` · `/landing.html` · 이미지 1개 · `/fridge`(앱) 직접 열기 (REQ-130 · REQ-131)
- [x] 3.3 `docs/traceability.md`에 REQ-130 ~ REQ-132 행과 변경 이력을 추가한다
