# Proposal — remove-home-summary

> **상태:** 승인 · 구현 완료 (2026-12-29, 사용자가 삭제를 직접 요청)

## Why

사용자가 홈의 "이번 주 요약" 삭제를 요청했다(2026-12-29). 삭제하는 이유는 따로 적지 않았다. `[확인 필요]`

## What Changes

- 홈에서 "이번 주 요약" 구역(냉장고 재료 · 사기 전 확인 · 아낀 금액 예시)을 없앤다. (REQ-022 삭제)
- 요약 지표로 냉장고에 가던 길을 없앤다. "냉장고 전체 보기"와 냉장고 메뉴는 남는다. (REQ-095 변경)
- 이 구역에서만 쓰던 이번 주 횟수 계산과 예시 금액을 코드에서 지운다.

### 개발 범위 (Must)

REQ-022(삭제), REQ-042 · 095 · 100 · 112(문장 변경)

### 제외 범위 (Won't)

- 마이페이지의 요약(REQ-157), 홈의 기한 임박 목록 변경.
- 저장된 결정 기록 삭제.
- 아낀 금액을 다른 화면에 넣는 것. 사용자가 보류했다(`add-my-page` M1).

## Capabilities

### New Capabilities

없음

### Modified Capabilities

- `home-dashboard` · `app-shell` · `fridge-inventory` · `data-backup` · `simulation-result`

## Impact

- `src/pages/Home.tsx`, `src/services/decisions.ts`, `src/lib/clock.ts`, `src/pages/ui.test.tsx`, `src/services/services.test.ts`
- 저장 형식과 백업 파일은 그대로다.

## 원본과의 차이

| 원본 | 지금 내용 | 이 change | 처리 |
|---|---|---|---|
| F-02 HOME-01 ④ | 홈에 요약 지표 3개 | 없음 | 원본 미수정 |

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| — | 사용자 요청 (2026-12-29) | 이 문서 |
| F-02 | 스토리보드 HOME-01. `docs/figma-check.md` D-03의 기록 | `docs/sources.md` |
