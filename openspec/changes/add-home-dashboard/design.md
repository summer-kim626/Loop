# Design — add-home-dashboard

## Context

- 셸 · 탭바 · 저장소는 `add-app-foundation`(design D3 ~ D5)을 쓴다. 요구사항은 `specs/home-dashboard` 참고.
- 재고는 동기적으로 localStorage에서 읽으므로 로딩 상태가 사실상 없다.

## Goals / Non-Goals

**Goals:** HOME-01의 ③ 진입 카드 · ④ 요약 지표 · ⑤ 임박 재료를 mock 재고로 동작시키기.

**Non-Goals:** 알림 아이콘 ①의 알림 목록, 냉장고 탭 화면.

## Decisions

### D1. Figma 기준 프레임
- 스토리보드 [HOME-01 12:198](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-198), 프로토타입 [01 홈 3:2](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=3-2).

### D2. 5대 상태

| 상태 | 표현 |
|---|---|
| Normal | 진입 카드 · 지표 3개 · 임박 재료 최대 3개 |
| Loading | 없음 (동기 읽기). 첫 렌더에 깜빡임이 없도록 저장소 읽기를 렌더 전에 끝낸다 |
| Empty | "이번 주는 여유 있어요" (임박 재료 영역만) |
| Error | 재고 데이터 손상 → `storage`가 시드를 돌려줌 (사용자에게 오류 노출 없음) |
| Active | 카드 · 지표 눌림: `--color-primary` 10% 섞은 배경 |

### D3. D-day 계산과 색
- D-day = 기한 날짜 − 오늘 날짜 (KST, `clock` 모듈). 시각은 무시하고 날짜만 비교.
- 정렬: 기한 지남(오래된 순) → D-day 작은 순. 같은 재료의 여러 구매 건은 각각 한 줄(P-06 구매 건 단위).
- 7일 초과 재료는 목록에서 뺀다(빈 상태 판정 기준).

| 조건 | 글자 | 토큰 |
|---|---|---|
| 기한 지남 | "기한 지남" | `--color-danger` |
| D-0 | "D-day" | `--color-danger` |
| D-1 | "D-1" | `--color-danger` |
| D-2 ~ 3 | "D-2" · "D-3" | `--color-warning` |
| D-4 ~ 7 | "D-n" | `--color-text-sub` |

- 배지는 연한 배경(`color-mix` 토큰 12%) + 진한 글자로 대비 4.5:1 이상.

### D4. 요약 지표
- 냉장고 재료 수: 기한 지나지 않은 재고의 재료 종류 수.
- 이번 주 사기 전 확인: `loop:v1:decisions`에서 이번 주(월 ~ 일) 기록 수. 키가 아직 없으면 0.
- 아낀 금액: 고정 mock 값 + "예시" 라벨 (계산 근거가 원본에 없음 `[확인 필요]`).

### D5. 사용 토큰
`--color-bg`(화면) · `--color-surface`(카드) · `--color-primary`(진입 카드 CTA) · `--color-danger` · `--color-warning` · `--color-text` · `--color-text-sub`.

### D6. Figma 반영 (figma-check D-01 · D-02 · D-04)

- 헤더: 홈에서만 LOOP 오른쪽에 알림 아이콘(벨). 누르면 `COMING_SOON` 토스트.
- 인사 영역: 제목 "오늘 장 보러 가세요?" + 보조 문구. 카드 위에 둔다.
- 진입 카드: 버튼 대신 검색창 모양(돋보기 아이콘 + placeholder) 요소. 실제 입력은 받지 않고 `/simulate`로 이동하며 `state.focusName = true`를 넘겨 입력 화면이 재료 입력란에 포커스한다.
- 임박 목록 보조 줄: `remainingMeals = max(1, ⌊quantityBase / resolvePortion(...)⌋)`. 추천 레시피는 `matchRecipes(lot.ingredientId, ...)`의 `ready` 첫 항목. 없으면 "남은 양 n끼"만.

## Risks / Trade-offs

- [아낀 금액이 근거 없는 숫자] → "예시" 라벨로 실제 값이 아님을 표시.
- [시연 중 날짜가 바뀌어 D-day가 달라짐] → 시드 기한은 "오늘 기준 +n일"로 앱 실행 시점에 만든다(`add-app-foundation` 시드).
