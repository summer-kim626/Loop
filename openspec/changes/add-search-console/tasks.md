# Tasks — add-search-console

## 0. 시작 전

- [x] 0.1 결정 C1 ~ C5와 구현 승인을 받는다 (REQ-143 · REQ-144) — 2026-12-23
- [x] 0.2 사용자가 Search Console에서 URL 접두어 속성을 추가하고 받은 HTML 인증 파일을 전달한다 (REQ-143) — `google06a27e202a41b976.html`

## 1. 파일 추가

- [x] 1.1 인증 파일을 이름과 내용 그대로 `public/`에 넣는다 (REQ-143)
- [x] 1.2 `public/sitemap.xml`과 `public/robots.txt`를 만든다 (REQ-144)
- [x] 1.3 `npm test` · `npm run build` 통과, `dist/`의 세 파일이 `public/`과 같은지, 사이트맵이 올바른 XML인지 확인한다 (REQ-143 · REQ-144) — 2026-12-23: 테스트 271개 · 빌드 통과, 세 파일이 `dist/`와 `vite preview` 응답에서 `public/`과 같음, XML 검사 통과
- [x] 1.4 현재 계정용 인증 파일 `googleb46b78c6a907335b.html`을 `public/`에 추가하고 기존 파일은 유지한다 (REQ-143) — 2026-12-30

## 2. 배포 확인

- [x] 2.1 푸시할 브랜치를 사용자에게 확인하고 배포한다 (REQ-143 · REQ-144) — 2026-12-23: `main`, 커밋 `359767b`
- [x] 2.2 배포 사이트에서 세 파일의 본문이 `public/`과 같은지, `/` · `/fridge` · `/landing`이 그대로 열리는지 확인한다 (REQ-143 · REQ-144) — 2026-12-23: 세 파일 본문 일치, 세 화면 200과 기존 제목 확인
- [ ] 2.3 배포 사이트에서 추가한 인증 파일의 본문이 `public/`과 같은지 확인한다 (REQ-143)

## 3. Search Console

- [ ] 3.1 소유권 [확인]을 누르고 결과를 캡처한다 (REQ-143)
- [ ] 3.2 Sitemaps에 `sitemap.xml`을 제출하고 상태를 기록한다 (REQ-144)
- [ ] 3.3 `/`와 `/landing`의 색인 생성을 요청하고 요청일 · 다음 점검일을 기록한다. 색인과 검색 노출은 확인한 것만 적는다 (REQ-144)

## 4. RTM

- [x] 4.1 `docs/traceability.md`의 REQ-143 · REQ-144와 변경 이력을 갱신한다
