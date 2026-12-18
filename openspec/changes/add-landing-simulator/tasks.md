# Tasks — add-landing-simulator

> Jira: 대응 이슈 없음 `[확인 필요]`. 근거는 2026-12-18 사용자 요청.

## 1. 로직

- [x] 1.1 `src/landing/simulate.ts`: 순수 함수 `runSimulation` · 시나리오별 양 규칙(처음 · 스텝 · 범위) 구현 (REQ-133 · REQ-134)
- [x] 1.2 `src/landing/simulate.test.ts`: 3개 시나리오 처음 양의 판정이 buy · reduce · skip이고 앱 `analyze` 계산과 같은 `calc`를 낸다. 양 범위 · 스텝 경계 (REQ-133 · REQ-134)

## 2. 화면

- [x] 2.1 `landing.html`: 시뮬레이터 마크업 · 스타일(데스크톱 2단 · 860px 이하 한 열) · 모듈 스크립트, JS 없을 때 구역 숨김 (REQ-133)
- [x] 2.2 `src/landing/mount.ts` 화면 연결(+ `mount.test.ts`): 시나리오 선택 · ± · 결과 · 레시피 · 오류 방어 문구 · 앱 링크 (REQ-133)

## 3. 확인 · RTM

- [x] 3.1 `npm test` · `npm run build` 통과, `dist/assets` 크기 확인 (REQ-133 · REQ-134) — 2026-12-18: 테스트 257건 · 빌드 통과, 랜딩 전용 JS 3.9kB + 공용 청크(josa) 18kB 추가
- [x] 3.2 `vite preview`로 375 · 1200px 가로 스크롤 없음, 시나리오 3개 · ± 경계 · 결과 문구 · CTA 이동 · 키보드 조작 확인 (REQ-133) — 2026-12-18: `vite preview`에서 시나리오 3개 결과(그대로 사기 · 줄여서 사기 · 이번엔 사지 않기) · 375 · 1024px scrollWidth = 화면 너비 · ± 버튼 48px · 대비 6.1 ~ 7.0:1 확인. JS 없음 · 키보드(Tab/Enter) 실조작은 자동 테스트와 마크업(button · aria-pressed)으로만 확인, 사람 손 확인 남음
- [x] 3.3 `docs/traceability.md`에 REQ-133 · REQ-134 행과 변경 이력 추가
