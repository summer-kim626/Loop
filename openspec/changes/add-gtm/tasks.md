# Tasks — add-gtm

## 0. 시작 전

- [x] 0.1 CLAUDE.md §4의 외부 전송 금지 문구 삭제 (REQ-142)
- [x] 0.2 사용자가 만든 Loop용 컨테이너 ID를 받는다 (REQ-142) — `GTM-5PM6TTZD`
- [x] 0.3 랜딩 포함 여부를 정하고 스펙에 반영한다 (REQ-142) — 2026-12-22 둘 다 넣기로 확정
- [x] 0.4 구현 승인을 받는다 — 2026-12-22

## 1. 설치

- [x] 1.1 `index.html`과 `landing.html`에 같은 GTM 코드를 넣는다 (REQ-142)
- [x] 1.2 `npm test` · `npm run build` 통과, `dist/index.html` · `dist/landing.html`의 ID 확인, 브라우저에서 GTM 로드와 앱 동작 확인 (REQ-142) — 2026-12-22: 테스트 271개 · 빌드 통과, `vite preview`의 `/` · `/fridge` · `/landing.html`에서 GTM 1회 로드, 콘솔 오류 없음. GTM 차단 상황은 따로 확인하지 않음
- [x] 1.3 배포 뒤 사이트 소스에서 ID 확인 (REQ-142) — 2026-12-22: `/` · `/fridge` · `/simulate` · `/landing` · `/landing.html` 확인

## 2. RTM

- [x] 2.1 `docs/traceability.md`의 REQ-142와 변경 이력을 갱신한다
