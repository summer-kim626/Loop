# Proposal — add-simulation-engine

## Why

사기 전 확인의 핵심은 "이 양을 기한 안에 다 먹을 수 있는가"에 대한 숫자와 판정이다(N-05 §1 핵심 문제). PRD는 **숫자는 계산 엔진이 만든다**고 정했고(Must 2), 판정 기준은 기한 안 소진 가능성과 보유 재고다(C-01 · C-02). 화면보다 먼저, 화면과 독립된 계산 · 판정 로직을 테스트로 고정한다.

## What Changes

- 입력 단위 8종을 기본 단위(g · ml · 개)로 환산하고 입력 표기를 보관 (REQ-013)
- 계산 엔진: 총 끼니 수 · 남는 양 · 소비기한 일수 · 실제 한 끼당 가격 · 소포장 비교 (REQ-010)
- 판정 `buy` / `reduce` / `skip` 규칙(승인 Q4)과 이유 1 ~ 3개 템플릿 문장(승인 Q5) (REQ-011)
- 소비 이력 4주 미만이면 1인 가구 평균값 사용 + 평균 기준 표시 (REQ-012)

### 개발 범위 (Must)

REQ-010 · REQ-011 · REQ-012 · REQ-013

### 제외 범위 (Won't)

- LLM 호출 · 프롬프트 (SCRUM-19) — 템플릿 문장으로 대체 (승인 Q5)
- 레시피 후보 검색 API (SCRUM-34) — 정적 mock 레시피에서 검색
- 화면 표시 — `add-simulation-result`
- 레시피 매칭과 '지금 재료로 가능한 끼니 수'(`meals_now`) — `add-recipe-matching`
- 소비 계획 `plan` 생성 (SCRUM-15) — Sprint 2

## Capabilities

### New Capabilities

- `consumption-simulation`: 구매 예정 재료의 끼니 수 · 소진 가능성 계산과 구매 판정 · 이유 생성

### Modified Capabilities

없음

## Impact

- 순수 함수 모듈(`src/domain/…`)과 단위 테스트. 화면 · 저장소 변경 없음
- `add-app-foundation`의 데이터 타입 · 시드를 사용한다

## 관련 Jira

- [SCRUM-70](https://seungyeop2002.atlassian.net/browse/SCRUM-70) AC1 ~ AC3 · 하위 [SCRUM-18](https://seungyeop2002.atlassian.net/browse/SCRUM-18) 계산 엔진 · [SCRUM-19](https://seungyeop2002.atlassian.net/browse/SCRUM-19) 판정 문장(템플릿으로 대체)
- [SCRUM-69](https://seungyeop2002.atlassian.net/browse/SCRUM-69) AC2 기본 단위 · 하위 [SCRUM-17](https://seungyeop2002.atlassian.net/browse/SCRUM-17) 재료 이름 해석(사전 매칭 부분)

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| N-05 | PRD Must 2 · 3, 예외 1, 시나리오 정상 1 ~ 3, 레드라인 | https://app.notion.com/p/Day08-prd-435db552eeff80038d2cfb4230b5d6a8 |
| N-09 | AI Spec Sheet ① Input · ② 처리 순서 · ③ Output(`calc`, `verdict`, `reasons`, `confidence`), P-03 · P-04 · P-05 · P-06 | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
| N-06 | 시나리오 3 · 7 (평균 소비량 대체, 1kg = 10끼 / 300g = 3끼) | https://app.notion.com/p/Day07-42cdb552eeff80c0ae35d70aab696b1a |
| F-02 | SIM-03 ② 판정 카드 · ③ 근거 지표 · ④ 소포장 비교 · ⑤ 레시피 (값 정의) | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-597 |
| — | 판정 규칙 · LLM 대체 승인 (Q4 · Q5), 결정 C-01 · C-02 · C-06 | `docs/sprint1-analysis.md`, `docs/sync-check.md` |
