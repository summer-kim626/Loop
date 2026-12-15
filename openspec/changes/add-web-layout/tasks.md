# Tasks — add-web-layout

> Jira: 대응 이슈 없음 `[확인 필요]`. 근거는 2026-12-15 사용자 요청.

## 1. 선행

- [x] 1.1 CLAUDE.md §1 레이아웃 문장을 반응형(768px 미만 모바일 · 이상 웹)으로 바꾼다 (REQ-001)

## 2. 셸

- [x] 2.1 `tokens.css`에 `--nav-w` · `--content-max` · `--narrow-max`를 두고, `.app` 그리드 · `.app-frame` 440px 제한 제거 · `.page` 최대 너비를 만든다 (REQ-001 · REQ-110)
- [x] 2.2 `TabBar`를 `.app-frame` 앞으로 옮기고 `aria-label`을 "주 메뉴"로, 768px 레일 · 1024px 사이드바(로고 `::before`) · 헤더 로고 숨김 CSS를 만든다. 렌더 테스트의 메뉴 이름을 갱신 (REQ-005 · REQ-111)
- [x] 2.3 `.cta-bar` sticky, 바텀시트 → 가운데 대화상자, 토스트 위치를 768px 이상에서 바꾼다 (REQ-112)

## 3. 화면별 배치

- [x] 3.1 Home · Result · FridgeDetail에 열 묶음 요소를 넣고 1024px 2단 CSS, Fridge 그리드 자동 열, 입력 · 분석 중 · 오류 `.narrow`를 만든다 (REQ-112)

## 4. 확인 · RTM

- [ ] 4.1 `npm test` · `npm run build` 통과, 브라우저 375 · 600 · 820 · 1280 · 1920px에서 홈 · 냉장고 · 재고 상세 · 입력 · 결과 · 시연 패널을 열어 가로 스크롤 없음 · 배치 · 키보드 순서를 확인 (REQ-001 · REQ-005 · REQ-110 ~ REQ-112) — 2026-12-15: 테스트 191개 · 빌드 통과. 브라우저 375 · 820 · 1280 · 1920px에서 홈 · 냉장고 · 재고 상세 · 입력 · 결과 · 시연 대화상자 확인, 가로 스크롤 없음(scrollWidth = 화면 너비), 1920px 본문 1120px. 600px · 실기기(iPhone · iPad) 확인 대기
- [x] 4.2 `docs/traceability.md`에 REQ-110 ~ REQ-112 행 추가, REQ-001 · REQ-005 행 갱신
