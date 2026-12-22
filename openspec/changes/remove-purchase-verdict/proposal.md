# Proposal — remove-purchase-verdict

> **변경 (2026-12-22):** [이번엔 안 살게요]의 위치와 되돌리기(REQ-042)는 [`move-skip-button-to-cta`](../move-skip-button-to-cta/proposal.md)가 대체했다.

## Why

기한이 짧은 재료는 어떤 양을 사도 "0끼"로 나온다. 판정이 쓰는 "기한 안에 먹을 수 있는 끼니"(주간 집밥 횟수 × 사용 비율 × 소비기한 ÷ 7)를 내림하면 0이 되기 때문이다. 주 4회 집밥에서 시금치 1단은 0.34끼라 "4끼 중 0끼만 쓸 수 있어요"가 된다. 지금도 시금치 · 팽이버섯 · 콩나물 · 오이 · 소고기가 그렇다.

사용 비율은 출처가 없는 mock 값인데 판정을 좌우한다. 그래서 예외 규칙을 더하지 않고 이 값과 판정을 없앤다. 화면은 산 양이 몇 끼인지와 소비기한을 보여 주고, 살지는 사용자가 정한다. 서비스 한 줄 정의(2026-12-16)인 "몇 끼가 되는지 계산하고, 레시피를 추천한다"와도 맞는다.

## What Changes

- **BREAKING** 판정(그대로 / 줄여서 / 사지 않기), 이유 문장, 권장 구매량, [양 줄여서 보기], 기한에 남는 양을 없앤다. (REQ-010 · 011 · 041 · 046)
- 결과 카드: "4끼 · 냉장 3일 안에 드세요", 재고가 있으면 "집에 이미 9끼 있어요". (REQ-041 · REQ-136)
- 계산에서 사용 비율과 주간 집밥 횟수를 뺀다. 근거 수정은 1끼 사용량만 받는다. (REQ-012 · 043)
- 한 끼당 가격 = 가격 ÷ 총 끼니. "추천" 대신 "한 끼가 더 싸요"만 표시한다. (REQ-010 · 044)
- 결정 기록은 샀어요 / 안 샀어요로 남긴다. NSM "사기 전 확인 후 결정한 횟수"는 계속 셀 수 있다. (REQ-042)
- "1인 가구 기준으로 많아요?" 질문 칩을 없앤다. 답이 삭제한 값에 의존한다. (REQ-045)
- 랜딩 시뮬레이터와 시연 시나리오 3종을 같은 결과로 맞춘다. (REQ-002 · 133 · 134)

### 개발 범위 (Must)

REQ-002 · 010 · 012 · 041 ~ 046 · 051 · 062 · 133 · 134(변경), REQ-011(삭제), REQ-136(신규)

### 제외 범위 (Won't)

- 소비기한 값 수정과 등록 입력 제거: `simplify-inventory-registration`에서 다룬다.
- 저장된 프로필에서 주간 집밥 횟수 필드 삭제: 이전 데이터 · 백업과 호환되게 남기고 쓰지 않는다.
- 알림, 구매 연결.

## Capabilities

### New Capabilities

없음

### Modified Capabilities

- `consumption-simulation` · `simulation-result` · `demo-data` · `landing-simulator` · `simulation-fallback` · `recipe-matching`

## Impact

- 삭제: `src/domain/verdict.ts` · `src/domain/reasons.ts`와 그 테스트
- 로직: `src/domain/{simulate,portion,answers}.ts`, `src/services/{analyze,decisions,backup}.ts`, `src/data/{scenarios,ingredients,types}.ts`
- 화면: `src/pages/Result.tsx`, `src/pages/SimulateInput.tsx`(질문 칩), `src/landing/{simulate,mount}.ts`, `landing.html`(히어로 · 3단계 문구와 배지 색)

## 확정된 결정 (2026-12-22)

| # | 질문 | 결정 | 확인 |
|---|---|---|---|
| V1 | 0끼 문제를 어떻게 풀까? | **판정을 없애고** 몇 끼 분량 · 소비기한 · 집에 있는 끼니만 보여 준다 | 사용자 확정 |
| V2 | 중복 구매는 어떻게 알릴까? | "집에 이미 n끼 있어요" 한 줄 | 사용자 확정(V1에 포함) |
| V3 | 소포장 "추천"은? | "한 끼가 더 싸요"로 바꾼다. 남길 위험을 계산하지 않으므로 추천하면 많이 사라는 권유가 된다 | 작성자 제안 |
| V4 | "1인 가구 기준으로 많아요?" 칩은? | 없앤다 | 작성자 제안 |

최소 1끼 보장 · 올림 계산은 출처 없는 사용 비율에 계속 기대므로 채택하지 않았다.

## 원본과의 차이

| 원본 | 지금 내용 | 이 change | 처리 |
|---|---|---|---|
| N-05 Must 3 | 판정 3종 + 이유 | 삭제 | 원본 미수정. 접근 확인 필요 |
| N-05 Must 4 | 1끼 소비량 · 주간 집밥 횟수 수정 | 1끼 사용량만 | 원본 미수정 |
| N-09 ③ | `verdict` · `reasons` · `leftover` | 삭제 | 원본 미수정 |
| F-02 SIM-03 | 판정 배지 · 양 줄여서 보기 | 결과 카드 | 원본 미수정 |

이번에 원본을 다시 조회하지 않고 기존 스펙과 docs/sync-check.md의 기록으로 비교했다.

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| — | 사용자 결정 V1 · V2 (2026-12-22) | 이 문서 |
| N-05 | Day08 PRD | https://app.notion.com/p/Day08-prd-435db552eeff80038d2cfb4230b5d6a8 |
| N-09 | AI Spec Sheet | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
