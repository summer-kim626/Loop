# Proposal — add-purchase-input

## Why

사기 전 확인은 사려는 재료 · 양 · 가격을 30초 안에 넣는 데서 시작한다(N-05 Must 1). 입력이 번거롭거나 단위가 헷갈리면 분석까지 가지 않으므로, 재료 사전 자동완성과 판매 단위 칩으로 입력을 줄이고 필수값이 없으면 분석을 막는다.

## What Changes

- 재료 · 수량 · 단위 필수, 가격 선택. 필수값이 없거나 범위를 벗어나면 [분석하기] 비활성 (REQ-030)
- 재료 사전 자동완성 · 분류 · 기본 보관 방법 표시, 판매 단위 칩 (REQ-031)
- 가격 입력 시 100g당 가격 표시 · 소포장 비교 토글(가격 입력 시 기본 켬) · 질문 칩 · 냉장고 보유 재료 안내 (REQ-032)
- 빈 상태 안내 · [예시 채우기] · 입력 없이 [분석하기]를 누르면 안내 (REQ-033)
- 입력 초안 저장: 분석 취소 · 오류 · 뒤로가기 후 돌아와도 입력 유지 (REQ-030)

### 개발 범위 (Must)

REQ-030 · REQ-031 · REQ-032 · REQ-033

### 제외 범위 (Won't)

- 바코드 · 영수증 OCR · 음성 입력 (UI mock도 Sprint 1에서는 만들지 않음)
- 자유 문장 질문 입력 (C-05, 질문 칩만 허용)
- 재료 사전에 없는 재료의 자동 추정 (입력은 허용, 분석 단계에서 재료 인식 실패로 처리 → `add-simulation-fallback`)
- (2026-12-14 추가) Figma 화면 비교 결과 D-05 · D-06 · D-07를 반영한다. 자세한 차이는 `docs/figma-check.md`에 있다.

## Capabilities

### New Capabilities

- `purchase-input`: 사려는 재료 · 양 · 가격 · 비교 옵션 입력과 분석 시작

### Modified Capabilities

없음

## Impact

- `/simulate` 화면, `loop:v1:draft` 저장 키 사용 시작
- 단위 환산은 `add-simulation-engine`의 `units` 모듈 사용. 분석 시작 후 화면 전환은 `add-simulation-result`가 이어받음

## 관련 Jira

- [SCRUM-69](https://seungyeop2002.atlassian.net/browse/SCRUM-69) AC1 · AC2 · 하위 [SCRUM-16](https://seungyeop2002.atlassian.net/browse/SCRUM-16) SIM-01 UI · [SCRUM-17](https://seungyeop2002.atlassian.net/browse/SCRUM-17) 재료 이름 해석(자동완성 부분)

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| N-05 | PRD Must 1 입력 | https://app.notion.com/p/Day08-prd-435db552eeff80038d2cfb4230b5d6a8 |
| N-09 | ① Input 필드 정의(ingredient_name 1 ~ 20자, quantity > 0, unit 8종, price 0 ~ 1,000,000, compare_small_pack, question ≤ 100자), P-03 | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
| F-02 | 스토리보드 SIM-01 ① ~ ⑧ | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-354 |
| F-01 | 프로토타입 02 입력 | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=3-105 |
| — | 결정 C-06 (입력 단위 8종) · C-07 | `docs/sync-check.md` |
