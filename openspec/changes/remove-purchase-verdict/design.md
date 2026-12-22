# Design — remove-purchase-verdict

## Context

판정은 엔진(`verdict.ts`), 결과 화면, 결정 기록, 랜딩에서 쓴다. 숫자만 숨기고 판정을 남기면 0끼 오류가 그대로 남고 판정의 이유도 설명할 수 없어 함께 없앤다.

## Goals / Non-Goals

**Goals:** 근거를 설명할 수 있는 값만 보여 준다. 저장된 데이터를 잃지 않는다.
**Non-Goals:** 새로운 판정 규칙, 소비기한 값 수정.

## Decisions

### D1. 계산식

| 값 | 식 |
|---|---|
| `meals_total` | ⌊구매량 ÷ 한 끼 사용량⌋ |
| `meals_in_stock` | ⌊기한 남은 같은 재료 재고 ÷ 한 끼 사용량⌋ |
| `expiry_days` | 가이드 범위의 최솟값 (P-04) |
| `cost_per_meal` | 가격이 있고 총 끼니 > 0이면 round(가격 ÷ 총 끼니) |

`meals_within_expiry` · `meals_eaten` · `leftover` · `verdict` · `recommended` · `reasons`와 `avgUseRate`를 없앤다. `meals_now` · `confidence`는 그대로다.

### D2. 시연 결과 (테스트 기대값)

| 시나리오 | 총 끼니 | 추가 표시 |
|---|---|---|
| ① 양파 1kg | 10끼 | 없음 |
| ② 닭다리살 2kg | 12끼 | 2kg 1,325원(더 쌈) · 500g 1,833원 |
| ③ 계란 30개 | 15끼 | 집에 이미 9끼 있어요 |

기존에는 ②에서 500g이 추천됐지만 이제 2kg이 더 싸게 나온다. 식이 "실제로 먹는 끼니"에서 "총 끼니"로 바뀌었기 때문이다.

### D3. 응답 해석 실패 (REQ-051)

`parseResponse`는 `verdict` · `reasons` 대신 `calc.meals_total` · `calc.expiry_days`가 숫자인지 확인한다. 두 번 실패하면 "양파 1kg은 약 10끼 분량이에요" 문장과 계산값만 보여 준다.

### D4. 결정 기록 호환

- 새 기록은 `choice: 'buy' | 'skip'`이고 `systemVerdict`를 쓰지 않는다.
- 읽을 때는 이전 값(`choice: 'reduce'`, `systemVerdict`)도 허용하고 바꾸지 않는다. 형식 검증이 실패하면 기록 전체가 비워지므로 이 호환이 꼭 필요하다.
- 백업 형식 버전은 1을 유지한다. 새 백업을 이전 버전 앱에서 여는 경우는 지원하지 않는다.

### D5. 컬러 토큰

| 요소 | 토큰 |
|---|---|
| 결과 카드 | `--color-surface` + `--shadow-card`, 숫자 `--color-text` |
| 소비기한 줄 | `--color-text` |
| 집에 있는 끼니 | `--color-text` + 정보 아이콘. 경고가 아니라 사실이므로 상태 색을 쓰지 않는다 |
| "한 끼가 더 싸요" | `--color-success` + 글자 |

### D6. 5대 상태

| 상태 | 화면 |
|---|---|
| Normal | 끼니 수 · 소비기한 |
| Empty | 0끼, "한 끼 분량보다 적은 양이에요" |
| Active | [이번엔 안 살게요] 선택, 1끼 사용량 수정 |
| Error | 기존 오류 화면 유지 |
| Loading | 기존 분석 중 화면 유지 |

## Risks / Trade-offs

- **앱이 결론을 내려 주지 않는다.** 많이 사는 것을 막는 힘이 약해진다. 끼니 수와 소비기한을 가까이 두어 직접 비교하게 한다.
- **한 끼당 가격이 많이 사는 쪽에 유리하다.** 남겨 버리는 양을 반영하지 않는다. "추천"을 붙이지 않고 소비기한을 함께 보여 준다.
- **닭다리살이 "냉장 20일"로 크게 보인다.** 자료 값은 1 ~ 2일이다. 이 change만 먼저 배포하지 않고 `simplify-inventory-registration` 1.4(값 수정)와 함께 배포한다.
- **되돌리기:** 저장 데이터를 바꾸지 않으므로 코드만 되돌리면 된다. 단, 되돌린 앱은 `systemVerdict`가 없는 새 기록을 읽지 못한다.

`add-web-layout`의 "판정 답" 영역은 "결과 카드"로 읽는다. 배치는 바뀌지 않는다.

## Figma 참조

- SIM-03은 F-02(docs/sources.md)에 있다. 아직 이전 디자인이다.
