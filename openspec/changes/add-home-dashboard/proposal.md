# Proposal — add-home-dashboard

## Why

홈은 사기 전 확인의 주 진입점이고, 기한이 임박한 재료를 먼저 보여 줘 중복 구매와 폐기를 줄이는 첫 화면이다(F-02 HOME-01, N-06 시나리오 2 · 9). Sprint 1에서 사용자가 앱을 열고 사기 전 확인까지 가는 길을 만든다.

## What Changes

- 홈 상단 "사기 전 확인" 카드 → 입력 화면(SIM-01) 이동 (REQ-020)
- 기한 임박 재료 최대 3개, D-day 배지(D-1 이하 · D-2 ~ 3 · D-4 이상), "기한 지남", 빈 상태 문구 (REQ-021)
- 요약 지표 3개(mock 값), 연결 화면이 없는 링크 · 탭은 "준비 중" 처리 (REQ-022)

### 개발 범위 (Must)

REQ-020 · REQ-021 · REQ-022

### 제외 범위 (Won't)

- 냉장고 탭 재고 목록 · 재고 직접 등록 · 수정 화면 (재고는 mock 데이터와 `add-simulation-result`의 [샀어요, 냉장고에 담기]로만 바뀜) → 재고 목록 · 수정 · 삭제는 2026-12-15 `add-fridge-inventory`(REQ-090 ~ 095)에서 다룬다. 직접 등록은 여전히 범위 밖
- 주간 · 월간 리포트, 알림 목록 화면 (M-06)
- 푸시 알림 실제 발송
- (2026-12-14 추가) Figma 화면 비교 결과 D-01 · D-02 · D-04를 반영한다. 자세한 차이는 `docs/figma-check.md`에 있다.

## Capabilities

### New Capabilities

- `home-dashboard`: 홈 화면의 사기 전 확인 진입, 기한 임박 재료 표시, 요약 지표

### Modified Capabilities

없음

## Impact

- `/` 경로 화면, 재고 읽기(`loop:v1:inventory`). 쓰기 없음
- `add-app-foundation`의 셸 · 탭바 · 저장소를 사용

## 관련 Jira

- [SCRUM-76](https://seungyeop2002.atlassian.net/browse/SCRUM-76) AC3 홈 재고 · 임박 표시 · 하위 [SCRUM-31](https://seungyeop2002.atlassian.net/browse/SCRUM-31)

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| F-02 | 스토리보드 HOME-01 ① ~ ⑥ | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-198 |
| F-01 | 프로토타입 01 홈 | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=3-2 |
| N-06 | Day07 사용자 시나리오 2 · 9 (임박 재료 확인) | https://app.notion.com/p/Day07-42cdb552eeff80c0ae35d70aab696b1a |
| N-09 | P-05 기한 지난 재료 처리 | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
