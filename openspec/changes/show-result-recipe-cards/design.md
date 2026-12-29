# Design — show-result-recipe-cards

## Context

`Result.tsx`는 `matchRecipes`의 결과를 `.recipe` 목록으로 그린다. 홈과 레시피 화면은 `RecipeCard`를 쓴다. 관련 Figma는 F-02 SIM-03 ⑤다.

## Decisions

### D1. 카드
`RecipeCard.tsx`에 결과 화면용 `ResultRecipeCard`를 더한다. 담는 정보가 달라 기존 `RecipeCard`에 선택 값을 늘리지 않고, 아이콘(`RecipeIcon`)과 스타일(`lot-card recipe-card`)만 함께 쓴다. 순서는 아이콘 → 이름 → 조리 시간 → 모자란 재료 → 1끼 사용량 → 최대 N끼(바로 가능한 카드만)이고, 마지막 둘은 카드 아래쪽에 맞춘다.

### D2. 값
- 1끼 사용량: `RECIPES`에서 그 레시피의 확인 재료 `amountBase`를 `formatBase`로 적는다.
- 최대 N끼: `matchRecipes`의 `servings`를 총 끼니 수 이하로 적는다. 구역 제목의 끼니 수도 이 값을 더한 것이다. 재료가 더 필요한 카드는 값을 넘기지 않고, 쓰는 곳이 없어진 `recipeMeals`는 지운다. 매칭 로직은 바꾸지 않는다.

### D3. 배치
`.recipe-grid`에 `.result-recipes`를 더해 2 · 4 · 2열로 바꾼다. 바깥 `.card`는 없애고 제목은 `section-title`로 맞춘다. `.recipe` · `.recipe-servings` 스타일은 이 화면에서만 쓰므로 함께 지운다.

### D4. 색과 상태
새 색은 없다. 바로 가능한 카드는 `--color-primary-soft`, 나머지는 `--color-surface`, 모자란 재료 테두리는 `--color-warning`과 글자다. Empty는 "이 재료로 찾은 레시피가 없어요"를 흰 카드에 보인다. Loading · Error는 분석 화면이 맡아 바뀌지 않는다. mock 데이터와 localStorage 키는 바뀌지 않는다.

## 배치 시험 (2026-12-30)

프로젝트 코드를 바꾸지 않고 브라우저에서만 양파 1망(1kg) 결과를 카드로 바꿔 보았다. 320 · 375 · 768 · 1280px에서 글자가 카드 안에 들어갔다.

## Risks

- [결과 화면이 길어짐] → 카드 한 줄이 목록 한 줄보다 높고 최대 개수도 늘어 휴대폰에서 스크롤이 늘어난다. 결정 버튼은 하단에 고정돼 있어 그대로 누를 수 있다.
- [카드의 끼니를 더한 값 ≠ 구역 제목] → 레시피가 같은 재료를 나눠 써서 합이 총 끼니 수를 넘으면 제목은 총 끼니 수로 자른다. 카드는 4개까지만 보여 합이 작을 수도 있다.
- [색만으로 모자람을 알기 어려운 사용자] → 화면 낭독기에는 "필요"를 읽어 준다(Y12).
