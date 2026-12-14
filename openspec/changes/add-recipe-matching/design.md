# Design — add-recipe-matching

## Context

- `add-simulation-engine` 결과의 `meals_now`는 `null`로 남아 있고, `add-simulation-result` 결과 화면 ⑤는 빈 슬롯이다. 이 Change가 둘을 채운다.
- 레시피 타입 `Recipe`는 `add-app-foundation` D4. 화면은 스토리보드 [SIM-03 12:597](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-597) ⑤. 요구사항은 `specs/recipe-matching` 참고.

## Goals / Non-Goals

**Goals:** 분류 · 제외 · `meals_now` 순수 함수와 결과 화면 레시피 구역.

**Non-Goals:** 레시피 상세, 소비 계획(Sprint 2).

## Decisions

### D1. `matchRecipes(input, inventory, profile, today)`
```ts
interface RecipeMatch { recipeId: string; name: string; minutes: number;
  servings: number;                                  // 바로 가능일 때 만들 수 있는 끼니 수
  missing: { ingredientId: string; amountBase: number }[]; }
```
1. 후보: 사려는 재료가 든 레시피를 정적 데이터 순서로 최대 30개.
2. 제외: 재료 중 하나라도 `profile.allergies` · `profile.dislikes`에 있으면 뺀다(재료 id와 이름 둘 다 비교).
3. 보유량: 기한이 오늘 이상인 구매 건만 합산(P-05). 사려는 재료는 구매량을 보유로 본다.
4. 분류: 사려는 재료 외 모든 재료가 1인분 양 이상 있으면 `ready`, 아니면 `needs_more`(모자란 양 = 1인분 양 − 보유량).
5. `servings` = 사려는 재료 외 재료별 ⌊보유량 ÷ 1인분 양⌋의 최솟값.
6. `meals_now` = min(M, Σ ready.servings).

- SCRUM-14 AC의 "기한 지난 재료가 든 레시피는 나오지 않는다"는 "기한 지난 재고를 쓰는 레시피로 표시하지 않는다"로 해석한다. 기한 지난 재료를 새로 사면 만들 수 있으므로 '재료가 더 필요해요'로는 보일 수 있다 `[확인 필요: 원본 의도]`.

### D2. 금지 레시피 0건 테스트 (SCRUM-38)
- 테스트 데이터: 알레르기 2종 · 기피 2종 · 기한 지난 재고 3건 조합 × 사전 재료 전체로 `matchRecipes`를 돌려, 결과 어느 목록에도 금지 재료가 든 레시피가 없고, `ready`의 어떤 레시피도 기한 지난 재고에 기대지 않음을 확인하는 속성 테스트.

### D3. 화면 구역
- 두 구역 제목: "바로 만들 수 있어요" · "재료가 더 필요해요". 각 최대 3개, 레시피 이름 · 조리 시간 · (재료 필요) 모자란 재료 칩.
- 모자란 재료 칩: `--color-warning` 테두리 + `--color-text` 글자(대비 확보). 바로 가능 표시는 `--color-success` 체크 아이콘 + "바로 가능" 글자.
- 빈 상태: 두 구역 대신 "이 재료로 찾은 레시피가 없어요" (`--color-text-sub`).
- 레시피 카드 클릭 → "준비 중이에요" 안내(SCRUM-37 제외).

### D4. 5대 상태

| 상태 | 표현 |
|---|---|
| Normal | 두 구역 |
| Loading | 결과와 함께 계산되므로 없음 (SIM-02 "레시피 매칭" 단계로 표현) |
| Empty | "이 재료로 찾은 레시피가 없어요" / 한 구역만 비면 그 구역 숨김 |
| Error | 레시피 데이터 형식 오류 → 빈 상태로 표시하고 판정은 그대로 |
| Active | 카드 눌림 |

### D5. Figma 반영 (figma-check D-12)

- 레시피 행 오른쪽에 끼니 수를 "n끼"로 표시(바로 가능 배지 대신). 바로 가능은 `servings`(총 끼니 이하), 재료 필요는 사려는 양 ÷ 레시피 1회 사용량을 나머지 끼니 수 이하로 자른 값.
- 구역 제목: `ready` 구역 "바로 만들 수 있어요" + 오른쪽 `meals_now`끼, `needsMore` 구역 "나머지 (meals_total − meals_now)끼는 이렇게". 차이가 0 이하면 "재료가 더 필요해요".

## Risks / Trade-offs

- [mock 레시피 수가 적어 대부분 비어 보임] → 시나리오 재료(양파 · 닭다리살 · 계란)마다 바로 가능 1개 이상 · 재료 필요 2개 이상이 되도록 레시피 데이터를 맞춘다.
- [별칭 · 이름 불일치로 알레르기 누락] → 알레르기는 재료 id로 저장하고, 이름 비교는 보조로만.
