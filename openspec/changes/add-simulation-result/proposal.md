# Proposal — add-simulation-result

> **변경 예정 (2026-12-22):** [샀어요, 냉장고에 담기] 시트의 보관 방법 · 소비기한 입력(REQ-046)은 [`simplify-inventory-registration`](../simplify-inventory-registration/proposal.md)이 대체한다.

## Why

Loop의 핵심 지표(NSM)는 "사기 전 확인 후 결정한 횟수"다(N-05). 계산 엔진이 만든 숫자와 판정을 사용자가 믿고 고를 수 있도록, 분석 진행 · 판정 · 근거 · 추정 고지를 보여 주고 근거를 고쳐 바로 다시 계산하게 한다. 구매는 끝까지 사용자가 직접 결정한다.

## What Changes

- 분석 중 화면(SIM-02): 4단계 진행 표시, [취소] 시 입력 유지 (REQ-040)
- 결과 화면(SIM-03): 판정 카드 · 이유 · 근거 지표 · "끼니 수와 소비기한은 추정값이에요" 상시 표시 (REQ-041)
- 결정 기록: [샀어요, 냉장고에 담기] 확인 = 그대로 / 줄여서 사기(담은 양으로 구분), [이번엔 안 살게요] = 안 사기 (REQ-042, 2026-12-14 B안)
- 1끼 사용량 · 주간 집밥 횟수 수정 → 즉시 재계산 (REQ-043)
- 가격이 있을 때 소포장 한 끼당 가격 비교 (REQ-044)
- 질문 칩 → 같은 조건 + 질문으로 다시 분석, 결과에 답 표시 (REQ-045)
- 자동 구매 없음. [양 줄여서 보기] · [샀어요, 냉장고에 담기](mock 재고에 추가 후 홈 이동, 승인 Q7) (REQ-046)
- 분석 요청 모듈: 지연 흉내 + 시연 오류 주입 지점 제공

### 개발 범위 (Must)

REQ-040 · REQ-041 · REQ-042 · REQ-043 · REQ-044 · REQ-045 · REQ-046

### 제외 범위 (Won't)

- 자동 구매 · 장바구니 담기 · 쇼핑몰 연결 (N-05 Won't)
- 자유 대화 · AI 대화 화면 (C-05)
- 오류 화면과 Fallback (→ `add-simulation-fallback`), 레시피 영역 ⑤ (→ `add-recipe-matching`)
- 소비 계획 저장 (SCRUM-15, Sprint 2)
- (2026-12-14 추가) Figma 화면 비교 결과 D-10 · D-11를 반영한다. 자세한 차이는 `docs/figma-check.md`에 있다.

## Capabilities

### New Capabilities

- `simulation-result`: 분석 진행 표시, 판정 결과 · 근거 · 고지 표시, 사용자 결정 기록, 근거 수정 재계산, 질문 칩 재분석, 구매 후 재고 담기

### Modified Capabilities

없음

## Impact

- `/simulate/analyzing`, `/simulate/result` 화면
- 저장 키 `loop:v1:decisions` 사용 시작, `loop:v1:inventory` · `loop:v1:profile` 쓰기
- `add-simulation-engine`의 `simulate`를 호출하는 `analyze` 요청 모듈 신설

## 관련 Jira

- [SCRUM-70](https://seungyeop2002.atlassian.net/browse/SCRUM-70) AC3 ~ AC5 · [SCRUM-71](https://seungyeop2002.atlassian.net/browse/SCRUM-71) AC1 · AC5 · 하위 [SCRUM-20](https://seungyeop2002.atlassian.net/browse/SCRUM-20) SIM-02 · SIM-03 UI

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| N-05 | PRD Must 2 ~ 5, Should(가격 비교), Won't, NSM | https://app.notion.com/p/Day08-prd-435db552eeff80038d2cfb4230b5d6a8 |
| N-09 | ③ Output, P-09 AI 결과 반영(사용자 확인 후), P-11 · P-21(본문 미확인 → Jira AC 문구로 반영) | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
| F-02 | 스토리보드 SIM-02 · SIM-03 | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-489 · https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-597 |
| F-01 | 프로토타입 03 분석 중 · 04 분석 결과 | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=3-178 · https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=4-88 |
| — | 결정 C-05 · G-01 ~ G-03, 승인 Q7 | `docs/sync-check.md`, `docs/sprint1-analysis.md` |
