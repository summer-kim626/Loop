# Design — improve-ingredient-autocomplete

## Context

- 자동완성 `suggest()`와 콤보박스는 `SimulateInput.tsx`에 있다. 재고 등록 화면도 `suggest()`를 쓴다.
- `findExactIngredient()`는 정식 이름과 별칭을 함께 맞춘다. 입력 화면, `analyze()`, `Analyzing.tsx`, 이용 이벤트, 재고 등록 화면이 쓴다.
- 단위 환산은 `toBase()`가 맡는다.

## Goals / Non-Goals

- 목표: 재료를 고르면 맞는 단위가 보이게 하고, 의도하지 않은 재료로 계산하지 않는다.
- 제외: 재고 등록 화면, 랜딩, 재료 사전 확장.

## Decisions

### D1. 이름 일치

`findIngredientByName(name)`을 추가해 정식 이름만 맞춘다. 입력 화면, `analyze()`, `Analyzing.tsx`, `analytics/ingredient.ts`가 이 함수를 쓴다. 재고 등록 화면은 `findExactIngredient()`를 계속 쓴다.

이용 이벤트도 함께 바꿔야 선택하지 않은 "파"가 채소로 집계되지 않는다. 값은 기존 허용 목록의 `unknown`이라 이벤트 정의는 바뀌지 않는다.

### D2. 계산할 수 있는 단위

`supportedUnits(ingredient)`는 `INPUT_UNITS`를 `toBase(ingredient, 1, unit).ok`로 거른다. 별도 표를 만들지 않아 환산 규칙과 어긋나지 않는다.

| 재료 | 자동 단위 | 고를 수 있는 단위 |
|---|---|---|
| 양파 | g | g · kg · 개 · 봉 · 망 |
| 계란 | 개 | 개 · 봉 |
| 우유 | ml | ml · L |
| 대파 | g | g · kg · 개 · 단 |

### D3. 재료가 바뀔 때

선택된 재료 ID가 바뀔 때만 REQ-153의 규칙을 적용한다. 판단은 순수 함수로 분리해 테스트한다. 예시 채우기와 초안 복원은 저장된 값을 그대로 쓴다.

### D4. 화면

- 순서: 재료 → 양(칩, 수량 · 단위 입력란) → 가격 → 소포장 비교.
- 칩 선택 상태는 수량 · 단위에서 계산한다. `PurchaseDraft.selectedChip`은 저장 형식 호환을 위해 남기고 화면 판단에는 쓰지 않는다.
- 안내 문구는 `.field-hint`(`--color-text-sub`)를 쓴다. 분석을 막지 않으므로 `--color-danger`는 쓰지 않는다. 입력란과 `aria-describedby`로 연결한다.

### D5. 5대 상태

| 상태 | 화면 |
|---|---|
| Normal | 재료 선택 · 단위 자동 입력 |
| Active | 드롭다운 열림, 방향키와 Enter로 선택 |
| Empty | 제안 없음 → 입력란을 벗어나면 안내 |
| Error | 계산할 수 없는 단위로 돌아온 경우 기존 안내(REQ-052) |
| Loading | 해당 없음. 기기 안에서 바로 찾는다 |

## Mock 데이터 · localStorage

새 키와 mock 데이터는 없다. `loop:v1:draft` 형식도 그대로다.

## Risks / Trade-offs

- **"달걀"은 한 번 더 눌러야 한다.** 잘못된 재료로 계산하는 것보다 낫다고 보고 I4로 정했다.
- **입력 카드가 길어진다.** 수량 · 단위 한 줄이 늘어난다. 320 · 375px에서 확인한다.
- **되돌리기:** 저장 형식이 그대로여서 코드만 되돌리면 된다.

## Figma 참조

- F-02 SIM-01 `12:354`: 대조 기록 `docs/figma-check.md` D-06. 수량 · 단위 입력란을 항상 보여 주는 점이 다르다.
