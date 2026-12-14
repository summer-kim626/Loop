# Design — add-simulation-engine

## Context

- 원본(N-09 ②)의 처리 순서는 "LLM 입력 해석 → 계산 엔진 → LLM 문장"이다. 이 MVP는 LLM을 쓰지 않으므로(승인 Q5) **사전 매칭 → 계산 엔진 → 템플릿 문장**으로 바꾼다.
- 원본에는 판정을 가르는 계산식이 없다(분석 M-02). 승인 Q4의 규칙을 아래 D3처럼 수식으로 고정한다.
- 데이터 타입 · 시드는 `add-app-foundation` design D4 · D6을 쓴다. 요구사항은 `specs/` 참고.

## Goals / Non-Goals

**Goals:** 화면 · 저장소와 독립된 순수 함수, 시나리오 3종을 기대 판정으로 재현하는 테스트.

**Non-Goals:** 화면 표시, 분석 지연 · 오류 주입(`add-simulation-result` · `add-simulation-fallback`), 소비 계획 `plan`.

## Decisions

### D1. 모듈 구성 (`src/domain/`)

| 모듈 | 입력 → 출력 |
|---|---|
| `units.ts` | (재료, 수량, 입력 단위) → 기본 단위 수량 · 표기 · 평균 무게 여부 / `unit_unsupported` |
| `portion.ts` | (재료, 프로필, 소비 이력, 오늘) → 한 끼 사용량 · 주간 사용 비율 · 평균 기준 여부 |
| `simulate.ts` | `SimulationInput` → `SimulationResult` (아래 D2) |
| `verdict.ts` | 계산값 → `buy` / `reduce` / `skip` + 권장 구매량 |
| `reasons.ts` | 계산값 + 판정 → 이유 1 ~ 3개 |

### D2. 입력 · 출력 형태 (N-09 ① ③을 따름)

```ts
interface SimulationInput {
  ingredientId: string; quantity: number; unit: InputUnit;
  price?: number; compareSmallPack?: boolean; question?: string;
}
interface SimulationResult {
  calc: { meals_total: number; meals_now: number | null; leftover: number;  // 기본 단위
          expiry_days: number; meals_within_expiry: number;
          cost_per_meal: number | null; small_pack: SmallPack | null; };
  verdict: 'buy' | 'reduce' | 'skip'; recommended_quantity_base: number | null;
  reasons: string[];                // 1~3개, 각 40자 이내
  confidence: 'low' | 'mid' | 'high';
  basis: { portion_base: number; weekly_home_meals: number; average_based: boolean;
           average_weight_unit: boolean; };
}
```

### D3. 계산식

| 값 | 식 |
|---|---|
| 한 끼 사용량 `p` | 프로필 수정값 ?? (이력 ≥ 28일 ? 이력의 회당 평균 : 사전 `avgPortionBase`) |
| 사용 비율 `r` | 이력 ≥ 28일 ? (주당 사용 횟수 ÷ 주간 집밥 횟수, 최대 1) : 사전 `avgUseRate` |
| `expiry_days` | 기본 보관 방법 가이드 범위의 최솟값 (P-04) |
| 기한 안 소비 가능 끼니 `C` | ⌊주간 집밥 횟수 × r × expiry_days ÷ 7⌋ |
| 재고 끼니 `S` | ⌊기한 안 지난 같은 재료 재고 합 ÷ p⌋ (기한 지난 구매 건 제외, P-05) |
| `meals_total` `M` | ⌊구매량 ÷ p⌋ |
| 실제로 먹는 구매분 끼니 `E` | min(M, max(C − S, 0)) — 재고를 먼저 쓴다(P-06 기한 빠른 건부터) |
| `leftover` | 구매량 − E × p |
| `cost_per_meal` | 가격이 있고 E > 0이면 round(가격 ÷ E), 아니면 null |
| `meals_now` | `add-recipe-matching`이 채운다. 이 Change에서는 `null` |

판정(승인 Q4):
1. S ≥ C 이고 S > 0 → `skip`
2. 아니면 S + M > C → `reduce`, 권장 구매량 = (C − S) × p를 넘지 않는 가장 큰 판매 단위(없으면 (C − S) × p)
3. 아니면 → `buy`

- 사용 비율 `r`을 두는 이유: "주간 집밥 횟수"를 고치면 결과가 바로 바뀌어야 한다(REQ-043). 사용 빈도를 직접 저장하면 집밥 횟수 수정이 결과에 반영되지 않는다.
- 대안: 재료별 주간 사용 횟수를 그대로 쓰기 → 집밥 횟수 수정이 무의미해져 채택하지 않음.

### D4. 시나리오 시드 수치 (테스트 기대값)

| 시나리오 | p | 주간 집밥 · r | expiry | C | S | M | E | 판정 |
|---|---|---|---|---|---|---|---|---|
| ① 양파 1kg | 100g | 5 · 0.8 | 21일 | 12 | 0 | 10 | 10 | `buy` |
| ② 닭다리살 2kg | 166g | 4 · 0.7 | 20일 | 8 | 0 | 12 | 8 | `reduce` (권장 1kg 이하 판매 단위) |
| ③ 계란 30개 | 2개 | 7 · 0.4 | 21일 | 8 | 9 (재고 18개) | 15 | 0 | `skip` |

②의 소포장 500g(5,500원)은 M = 3, E = 3 → 한 끼당 1,833원으로 2kg(1,988원)보다 싸서 추천된다. 시드 수치는 mock 값이며 원본 수치가 아니다 `[확인 필요: 실제 평균값은 원본에 없음]`.

### D5. 이유 문장 템플릿

| 판정 | 템플릿 예 (중괄호는 calc 값) |
|---|---|
| `buy` | "{M}끼 분량이고 {expiry_days}일 안에 다 쓸 수 있어요" |
| `reduce` | "{expiry_days}일 안에 {M}끼 중 {E}끼만 쓸 수 있어요" / "{small_pack.label}이 한 끼당 {차액}원 싸요" |
| `skip` | "집에 있는 양으로 {expiry_days}일 동안 충분해요" |
| 공통 | 평균 기준이면 "1인 가구 평균 사용량 기준이에요" |

- 테스트: 문장 안 숫자 집합 ⊆ calc 값 집합, 길이 ≤ 40자, 금지어 목록(사세요 · 놓치지 · 지금 바로 · 서두르) 미포함.

### D6. 레시피 매칭은 별도 Change
- 레시피 분류 · 제외 · `meals_now`는 `add-recipe-matching`에서 `src/domain/recipes.ts`로 만든다. 이 Change의 결과 형태에는 `meals_now: null`만 둔다.

## Risks / Trade-offs

- [mock 평균값이 실제와 다름] → 결과에 "평균 기준" 표시, 사용자가 바로 고칠 수 있게 함(REQ-043).
- [판정 규칙이 단순함] → 원본 Eval 기준(사람 판정 일치 80%)은 이 MVP에서 측정하지 않는다. 규칙은 `verdict.ts` 한 곳에 모아 바꾸기 쉽게 한다.
- [내림 계산으로 0끼] → 구매량 < 한 끼 사용량이면 M = 0. 이 경우 판정은 `buy`, 이유에 "한 끼 분량보다 적어요"를 쓴다.

## Open Questions

- 재료별 평균 한 끼 사용량 · 사용 비율의 실제 값 (원본 없음). mock 값으로 진행하고 원본이 생기면 시드만 바꾼다.
