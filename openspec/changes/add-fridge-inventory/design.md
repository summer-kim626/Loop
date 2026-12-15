# Design — add-fridge-inventory

## Context

- 셸 · 탭바 · 저장소 · 바텀시트 · 토스트는 `add-app-foundation`을 쓴다. 요구사항은 `specs/fridge-inventory` 참고.
- 재고(`InventoryLot`, 구매 건 단위 · P-06)는 이미 `loop:v1:inventory`에 있다. 지금은 시드 · [예시 데이터 채우기] · 결과 화면 [샀어요, 냉장고에 담기]만 재고를 바꾼다.
- D-day 배지(`expiryBadge`), 남은 끼니(`lotHint`의 `resolvePortion`), 바로 만들 수 있는 레시피(`matchRecipes`)가 이미 있어 그대로 다시 쓴다.
- Figma에는 냉장고 · 재고 상세 화면 프레임이 없다(sprint1-analysis M-05 · M-06). 화면 배치는 홈 임박 목록(HOME-01 ⑤)과 결과 화면 바텀시트(SIM-03 담기 시트)의 패턴을 따른다. Figma에 프레임이 생기면 다시 비교한다. `[확인 필요]`

## Goals / Non-Goals

**Goals:** 냉장고 목록 · 상세 · 수정 · 삭제를 mock 재고로 동작시키고, 지금 "준비 중"인 진입점을 연결한다.

**Non-Goals:** 사진 등록, 요리에 따른 재고 차감, 레시피 상세, 알림.

## Decisions

### D1. 화면과 경로

| 경로 | 화면 | 헤더 | 하단 탭 강조 |
|---|---|---|---|
| `/fridge` | 냉장고(목록) | 공통 헤더(알림 아이콘 → 준비 중) | 냉장고 |
| `/fridge/:lotId` | 재고 상세 | 뒤로 가기(← 냉장고) + 재료명 | 냉장고 |

- `TabBar`의 냉장고 탭 `path`를 `/fridge`로 바꾸고, 강조 조건 `pathname.startsWith('/fridge')`는 기존 로직이 그대로 처리한다.
- 상세 뒤로 가기는 `navigate('/fridge')`로 고정한다. 홈에서 상세로 바로 들어와도 냉장고 목록으로 돌아가게 해 경로를 단순하게 한다.

### D2. 화면 구성 (Figma 프레임 없음 — 홈 · 결과 패턴 재사용)

```
냉장고                         재료 7종
[전체 8] [기한 임박 3] [기한 지남 1]     ← chips (aria-pressed)
┌──────────────┐ ┌──────────────┐
│ [🥬 48px]     │ │ [두]          │  ← 아이콘 타일 (D11), 없으면 첫 글자
│ 시금치         │ │ 두부          │
│ 200g · 냉장   │ │ 1모 · 냉장    │
│ ░░░░░░ 기한 지남│ │ ▓░░░░ D-1    │  ← 남은 기한 막대(aria-hidden) + 배지
└──────────────┘ └──────────────┘    ← 카드 전체가 버튼, 2열 그리드

← 계란                                   ← 재고 상세
┌ 카드: 양 18개 · 남은 양 9끼 ───────┐
│ 신선도  여유 있어요 [D-5]          │
│ 소비기한 12월 20일 [예상]           │
│   보관 방법별 평균 기한으로 계산했어요 │
│ 보관 냉장 · 구매일 12월 15일        │
└──────────────────────────────────┘
바로 만들 수 있는 레시피 (최대 3)
[수정] (보조 버튼)   [삭제] (오류 색 글자 버튼)
```

- (2026-12-15 변경) 목록은 2열 카드 그리드다(D11). 카드 전체를 `<button>`으로 감싸 키보드로 열 수 있게 한다. 상세의 정보 카드 머리에도 같은 아이콘 타일을 크게(64px) 둔다.
- 상세 정보는 결과 화면 근거 카드의 `dl.facts` 행 패턴을 쓴다.
- 메인 CTA(10%)는 쓰지 않는다. 이 화면에는 "다음 단계로 가는" 행동이 없기 때문이다. 빈 상태의 [재료 직접 담기]만 `btn-primary`이고, [사기 전 확인하러 가기]는 보조 버튼이다(`add-inventory-registration` D1).

### D3. 5대 상태

| 상태 | 목록 | 상세 |
|---|---|---|
| Normal | 필터 + 기한 순 목록 | 정보 카드 + 레시피 + 수정 · 삭제 |
| Loading | 없음 (localStorage 동기 읽기) | 없음 |
| Empty | 재고 0 → "냉장고가 비어 있어요" + [재료 직접 담기] · [사기 전 확인하러 가기]. 필터 결과 0 → 필터별 문구 | 레시피 0 → "지금 재고로 바로 만들 수 있는 레시피가 없어요" |
| Error | 재고 데이터 손상 → `storage`가 시드로 복구(기존 동작) | 없는 `lotId` → "재료를 찾을 수 없어요" + [냉장고로 돌아가기]. 수정 입력 오류 → [저장] 비활성 + 안내 |
| Active | 줄 · 칩 눌림: `--color-primary` 10% 섞은 배경, 선택 칩 `aria-pressed` | 시트 열림, [빼기] 확인 시트 |

### D4. 필터와 신선도 구간

D-day 계산 · 배지 글자 · 색은 `add-home-dashboard` D3를 그대로 쓴다. 목록은 7일 제한(`EXPIRING_WINDOW_DAYS`)을 적용하지 않는다.

| D-day | 배지 | 필터 | 상세 신선도 글자 | 토큰 |
|---|---|---|---|---|
| < 0 | "기한 지남" | 기한 지남 | "기한 지남" | `--color-danger` |
| 0 ~ 1 | "D-day" · "D-1" | 기한 임박 | "곧 먹어야 해요" | `--color-danger` |
| 2 ~ 3 | "D-2" · "D-3" | 기한 임박 | "곧 먹어야 해요" | `--color-warning` |
| ≥ 4 | "D-n" | — | "여유 있어요" | `--color-text-sub` |

- "기한 임박 = D-3 이내"는 CLAUDE.md 컬러 시스템의 warning 정의("임박 상태 (D-3 이내)")를 따른다. N-06의 "신선도"에는 구간 정의가 없어 이 표로 정한다. `[확인 필요]` 원본에 신선도 기준이 생기면 바꾼다.
- 배지 글자는 대비 확보를 위해 기존처럼 본문색 글자 + 옅은 배경을 쓴다(RTM 2026-12-14 대비 수정).
- "재료 n종" = 기한이 지나지 않은 재고의 재료 종류 수. 홈 "냉장고 재료" 지표와 같은 계산이다.

### D5. 수정 시트

- 시트 제목 "재고 수정". 입력 항목은 결과 화면 담기 시트(StoreSheet)와 같다: 양 · 보관 방법 칩 · 소비기한(date). 양은 재료의 기본 단위(g · ml · 개)로만 받는다. 단위 변환 UI는 두지 않는다.
- 검증: 양 > 0(소수 허용, 숫자와 `.`만 입력), 소비기한 형식 `YYYY-MM-DD`이고 구매일 이상. 양이 정확히 0이면 삭제 안내 문구.
- 저장 시 갱신 필드:

| 필드 | 값 |
|---|---|
| `quantityBase` | 입력 양 |
| `displayLabel` | `formatBase(quantityBase, baseUnit)` (예: "1모" → "1개", "1단" → "300g"처럼 바뀔 수 있다. 판매 단위 표시는 담을 때만 쓴다) |
| `storage` | 선택 값 |
| `expiresAt` | 시트의 소비기한 |
| `expiryUserSet` | 기존 값 OR (사용자가 날짜 입력란을 직접 바꿈) |
| `id` · `ingredientId` · `purchasedAt` | 그대로 |

- 보관 방법 변경 시 기한 다시 계산(P-04): `expiryUserSet`이 false이고 날짜를 아직 직접 바꾸지 않았으면 `addDays(purchasedAt, shelfLifeDays[storage][0])`. 해당 보관 방법의 가이드가 없으면 날짜를 그대로 두고 안내 문구를 보인다.
- 저장은 `setInventory(inventory.map(...))` 한 번으로 한다. `useStored` 구독으로 홈 · 목록이 자동 갱신된다.

### D6. 삭제

- 확인 시트 문구: "{재료명} {displayLabel}{을/를} 냉장고에서 뺄까요?" (조사는 `josa` 유틸). [빼기]는 `--color-danger` 배경 + 흰 글자(대비 약 4.8:1, AA 통과), [취소]는 보조 버튼.
- 지운 뒤 `navigate('/fridge', { replace: true })`로 이동해 브라우저 뒤로 가기로 삭제된 상세에 돌아오지 않게 한다. 그래도 들어오면 D3의 "재료를 찾을 수 없어요"가 처리한다.
- 소비 이력(`loop:v1:consumptionLog`)에는 쓰지 않는다. 삭제 사유(다 먹음 / 버림)를 알 수 없어 이력에 넣으면 1끼 사용량이 틀어진다. 되돌리기 기능은 두지 않는다(확인 시트로 실수를 막는다).

### D7. 상세의 레시피와 남은 끼니

- 남은 끼니: 홈 `lotHint`와 같은 계산(`resolvePortion` → ⌊양 ÷ 1끼⌋, 최소 1). 홈 · 상세가 같은 함수를 쓰도록 `lotHint`의 끼니 계산을 `domain`의 순수 함수(`lotMeals`)로 뽑는다.
- 레시피: `matchRecipes(ingredientId, quantityBase, inventory, profile, today).ready`에서 앞 3개. 알레르기 · 기피 · 기한 지난 재료 제외는 `matchRecipes`가 이미 한다(REQ-061). 이 재료가 기한 지남이면 호출하지 않는다(P-05, 홈과 같은 규칙).

### D8. 다른 change와의 관계

- `add-app-foundation`(REQ-005 "냉장고 탭 → 준비 중")과 `add-home-dashboard`(REQ-021 "냉장고 전체 보기 → 준비 중", REQ-022 "연결 화면 없는 지표")의 문장 일부가 REQ-095와 겹친다. 두 change는 아직 아카이브 전이라 MODIFIED delta를 쓸 수 없다.
- 그래서 이 change를 구현할 때 두 change의 스펙 문장을 REQ-095에 맞게 고친다(태스크 4.1, 사용자 확인 후 openspec-update-change). 아카이브 순서는 `add-app-foundation` → `add-home-dashboard` → `add-fridge-inventory`.
- 기존 테스트 중 "냉장고 탭 → 준비 중", "냉장고 전체 보기 → 준비 중"을 확인하는 것은 새 동작에 맞게 바꾼다.

### D9. 데이터 · 저장소

- 새 localStorage 키 없음. 읽기 · 쓰기: `loop:v1:inventory`. 읽기만: `loop:v1:profile`(알레르기 · 기피 · 1끼 사용량), `loop:v1:consumptionLog`(1끼 사용량).
- 시연용 시드(`seedInventory`)에 이미 기한 지남(시금치) · 임박(두부 · 우유 · 돼지고기) · 여유(계란 · 김치) · 실온(감자)이 섞여 있어 필터 세 가지를 모두 시연할 수 있다. 시드는 바꾸지 않는다.

### D10. 사용하는 컬러 토큰

`--color-bg`(화면 배경) · `--color-surface`(목록 · 상세 카드, 시트) · `--color-primary`(빈 상태 CTA, 선택 칩 테두리, 눌림 배경 10%) · `--color-danger`(기한 지남 · D-1 이하 배지, [빼기]) · `--color-warning`(D-2 ~ 3 배지) · `--color-text` · `--color-text-sub`(보조 줄, D-4 이상 배지, "예상" 표시).

## Risks / Trade-offs

- Figma 프레임 없이 만든다 → 기존 컴포넌트와 패턴만 써서 화면 간 일관성을 유지하고, 프레임이 생기면 figma-check에 비교를 추가한다.
- 수정 후 표시 양이 판매 단위("1모")에서 기본 단위("1개")로 바뀐다 → 단위를 바꾸는 입력을 두지 않아 범위를 줄인 대가다. 사용자가 불편하다고 하면 단위 선택을 추가한다.
- 삭제를 이력에 남기지 않아 폐기량 지표(아낀 금액)에 쓸 수 없다 → 아낀 금액은 아직 예시 값이고, 폐기 기록은 요리 기록 · 차감(P-07) 작업과 함께 다룬다.

### D11. 카드 그리드와 재료 아이콘 (2026-12-15 추가, REQ-090 · REQ-096)

- **출처**: Microsoft Fluent Emoji의 **Flat** 스타일 SVG(MIT). 3D는 PNG라 용량이 크고 카드 크기(48px)에서 차이가 작아 쓰지 않는다. 받은 파일은 그림 이름으로 `src/assets/ingredients/<그림>.svg`(예: `egg.svg`, 고기 두 종이 함께 쓰는 `meat.svg`)에 저장하고 Vite가 번들한다(외부 주소 호출 없음, CLAUDE.md §4). 같은 폴더에 `LICENSE-fluentui-emoji.txt`(MIT 전문)를 둔다.
- **연결**: `src/data/ingredientIcons.ts`에서 `ingredientId → 이미지 URL`을 정한다. 재료 사전(`Ingredient`) 타입은 바꾸지 않는다.

| 재료 | Fluent Emoji | 재료 | Fluent Emoji |
|---|---|---|---|
| 양파 | Onion | 시금치 · 양배추 | Leafy green |
| 닭다리살 | Poultry leg | 당근 | Carrot |
| 계란 | Egg | 팽이버섯 | Mushroom |
| 감자 | Potato | 마늘 | Garlic |
| 우유 | Glass of milk | 새우 | Shrimp |
| 돼지고기 · 소고기 | Cut of meat | 슬라이스 치즈 | Cheese wedge |
| 베이컨 | Bacon | 참치캔 | Canned food |
| 오이 | Cucumber | | |

- **아이콘 없음(첫 글자 아바타)**: 대파 · 두부 · 김치 · 애호박 · 콩나물. 비슷한 다른 재료 그림(예: 애호박에 오이)을 쓰면 잘못 알아볼 수 있어 쓰지 않는다.
- **아이콘 타일**: `--color-primary-soft` 둥근 사각형 위에 아이콘. `<img alt="" aria-hidden>`으로 장식 처리(재료명 글자가 바로 옆에 있음).
- **남은 기한 막대**: 비율 = clamp((소비기한 − 오늘) ÷ (소비기한 − 구매일), 0, 1). 구매일 = 소비기한이면 남은 날이 0 이상일 때 1. 높이 6px, 트랙 `--color-muted-soft`, 채움은 배지 단계와 같은 `--color-danger` · `--color-warning` · `--color-text-sub`. `aria-hidden`.
- **그리드**: `grid-template-columns: repeat(2, 1fr)`, 간격 10px, 카드는 `--color-surface` + `--shadow-card`. 320px 화면에서도 2열을 유지한다(카드 최소 너비 약 140px).
- **색 규칙 예외** `[확인 필요]`: 아이콘 SVG 안의 색은 일러스트 자산의 고유 색이라 CLAUDE.md §3 토큰 규칙의 대상이 아닌 것으로 본다. UI 요소(타일 · 막대 · 배지 · 글자)는 모두 토큰만 쓴다.
