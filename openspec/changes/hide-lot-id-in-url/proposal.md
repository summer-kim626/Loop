# Proposal — hide-lot-id-in-url

> **상태:** 승인 · 구현 완료, 배포 확인 대기 (2026-12-30, U2 ~ U4 포함)

## Why

예시 재고의 상세 화면을 열면 Meta 픽셀과 Clarity로 `/fridge/seed-spinach`처럼 재료 이름이 든 주소가 나간다. 재료 이름과 재고 목록의 전송을 금지한 CLAUDE.md §4에 어긋난다. 2026-12-28에 Meta에서 발견해 처리 방법 결정을 미뤄 둔 문제이고(`collect-without-consent`), 2026-12-30 배포 사이트 점검에서 Meta와 Clarity 모두 다시 확인했다.

GA4와 Beusable에는 정리한 주소를 넘기지만, Meta와 Clarity는 브라우저의 실제 주소를 직접 읽는다. 도구마다 막는 대신 주소에서 재고 ID를 뺀다.

## What Changes

- 재고 상세의 주소를 모든 재고에서 `/fridge/detail` 하나로 고정한다. (REQ-171 신규)
- 어떤 재고인지는 주소가 아니라 브라우저의 방문 기록 상태로 넘긴다. 새로고침과 뒤로 · 앞으로 가기는 지금처럼 동작한다. (REQ-171)
- **BREAKING** 재고 ID가 든 예전 주소와, 어떤 재고인지 알 수 없는 `/fridge/detail`은 냉장고 목록으로 보낸다. 예전 주소는 수집 도구를 불러오기 전에 바꾼다. (REQ-171)
- 재고 ID 전송 금지를 GA4에서 모든 수집 도구로 넓힌다. (REQ-150 변경)

### 개발 범위 (Must)

REQ-171(신규), REQ-092 · 150(변경)

### 제외 범위 (Won't)

- 재고 상세 화면의 모양과 내용, 수정 · 삭제 기능.
- 저장된 재고 ID 변경. 기기에 있는 데이터는 건드리지 않는다.
- 이벤트 종류와 파라미터, GTM 컨테이너 설정.
- Meta와 Clarity에 이미 쌓인 기록의 삭제.
- Beusable 콘솔 등록, 계산 실패 이벤트, 레시피 클릭 이벤트.

## Capabilities

### New Capabilities

없음

### Modified Capabilities

- `fridge-inventory` · `analytics`

## Impact

- 화면: `src/App.tsx`, `src/components/LotCard.tsx`, `src/pages/FridgeDetail.tsx`
- 주소 처리: `src/lib/detailPath.ts`(신규)
- 시작 순서: `src/main.tsx`
- 테스트: 상세 화면을 주소로 바로 여는 테스트(`src/pages/ui.test.tsx`, `src/pages/analytics.test.tsx`), `src/pages/detailPath.test.tsx`(신규)
- GA4: 상세 화면의 주소가 지금도 `/fridge/detail`이라 기존 지표와 이어진다.
- Meta · Clarity: 재고별로 나뉘던 상세 화면 기록이 한 주소로 모인다.

## 결정 사항

| # | 질문 | 결정 | 확인 |
|---|---|---|---|
| U1 | 해결 방법 | 상세 주소를 `/fridge/detail`로 고정하고 재고 ID를 뺀다 | 사용자 확정 (2026-12-30) |
| U2 | 새로고침 · 뒤로 · 앞으로 가기 | 보던 재고를 그대로 보여 준다 | 작성자 제안 → 사용자 승인 |
| U3 | 예전 주소, 주소만 복사해 연 경우 | 안내 없이 냉장고 목록으로 보낸다. 재고는 그 기기에만 있어 주소를 공유할 일이 거의 없다 | 작성자 제안 → 사용자 승인 |
| U4 | 보던 재고가 삭제된 경우 | 지금의 "재료를 찾을 수 없어요" 안내를 유지한다 | 작성자 제안 → 사용자 승인 |

## 확인 필요

- Meta와 Clarity에 이미 쌓인 예전 주소를 지울지. 예시 재고의 재료 이름이고 개인정보는 아니다. `[확인 필요]`
- Beusable은 콘솔 등록 전이라 화면 이동 때 어떤 주소를 보내는지 확인할 수 없다. 등록한 뒤 `collect-without-consent` 태스크 3.2에서 확인한다. `[확인 필요]`

## 참조 자료

- CLAUDE.md §4 (이용 이벤트 전송 예외, 2026-12-28)
- 사용자 결정 T3(2026-12-28), U1(2026-12-30)
- N-06 식재료 재고 상세, F-02 5대 상태: `add-fridge-inventory`의 근거를 그대로 잇는다. 주소 형식은 Notion · Figma 원본에 없으며, 이번에 원본을 다시 조회하지 않았다. 링크는 `docs/sources.md`
