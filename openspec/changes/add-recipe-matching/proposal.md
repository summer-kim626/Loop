# Proposal — add-recipe-matching

## Why

사려는 재료를 기한 안에 다 쓰려면 "무엇을 해 먹을지"가 보여야 한다. 레시피 매칭은 지금 재료로 바로 가능한 끼니 수(`meals_now`)의 근거가 되고, 알레르기 · 기피 · 기한 지난 재료가 든 레시피를 내놓지 않는 것이 레드라인이다(N-05, P-05).

## What Changes

- 사려는 재료가 든 레시피(정적 mock 최대 30개)를 "바로 만들 수 있음" / "재료가 더 필요함"으로 분류, 모자란 재료 계산 (REQ-060)
- 지금 재료로 가능한 끼니 수(`meals_now`)를 계산 결과에 채움 (REQ-060)
- 알레르기 · 기피 재료 레시피 제외, 기한 지난 재고는 보유로 세지 않음 (REQ-061)
- 결과 화면 ⑤ 레시피 영역 두 구역 표시, 빈 상태, 상세는 "준비 중" (REQ-062 — 신규 ID)

### 개발 범위 (Must)

REQ-060 · REQ-061 · REQ-062

### 제외 범위 (Won't)

- 레시피 상세 화면 (SCRUM-37)
- 외부 레시피 검색 API (SCRUM-34) — 정적 mock 데이터
- 레시피 '탭' UI (M-08: Figma 두 구역 기준)
- 레시피 결과로 판정을 바꾸는 것 (C-02)
- (2026-12-14 추가) Figma 화면 비교 결과 D-12를 반영한다. 자세한 차이는 `docs/figma-check.md`에 있다.

## Capabilities

### New Capabilities

- `recipe-matching`: 재고와 구매 예정 재료로 레시피를 분류 · 제외하고, 가능한 끼니 수와 결과 화면 레시피 영역을 제공

### Modified Capabilities

없음

## Impact

- `src/domain/recipes.ts` 신설, `simulate()` 결과의 `meals_now`를 채움(이전 Change에서는 `null`)
- `add-simulation-result` 결과 화면의 ⑤ 슬롯 채움
- 레시피 정적 데이터는 `add-app-foundation`에서 만든 것을 사용

## 관련 Jira

- [SCRUM-14](https://seungyeop2002.atlassian.net/browse/SCRUM-14) · 하위 [SCRUM-33](https://seungyeop2002.atlassian.net/browse/SCRUM-33) 레시피 데이터 · [SCRUM-34](https://seungyeop2002.atlassian.net/browse/SCRUM-34) 후보 검색(정적 대체) · [SCRUM-35](https://seungyeop2002.atlassian.net/browse/SCRUM-35) 분류 · 제외 필터 · [SCRUM-36](https://seungyeop2002.atlassian.net/browse/SCRUM-36) 결과 표시 · [SCRUM-38](https://seungyeop2002.atlassian.net/browse/SCRUM-38) 금지 레시피 0건 테스트

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| N-09 | ① `recipe_candidates` ≤ 30, ③ `meals_now`, P-05 기한 지난 재료 | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
| N-05 | 레드라인(먹으면 안 되는 재료 추천 금지) | https://app.notion.com/p/Day08-prd-435db552eeff80038d2cfb4230b5d6a8 |
| F-02 | 스토리보드 SIM-03 ⑤ | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-597 |
| — | 불일치 M-08, 결정 C-02 | `docs/sprint1-analysis.md`, `docs/sync-check.md` |
