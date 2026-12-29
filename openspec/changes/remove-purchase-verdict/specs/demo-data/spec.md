# Spec Delta — demo-data

## MODIFIED Requirements

### Requirement: 시연 시나리오 3종
`REQ-002` · 근거: N-05 §3 정상 1 · 2 · 3, `remove-purchase-verdict` 결정 V1(2026-12-22)

mock 데이터는 재료와 양이 다른 시나리오 3종을 재현할 수 있어야 한다(SHALL): ① 양파 1kg(재고 없음), ② 닭다리살 2kg + 가격 + 소포장 비교, ③ 계란 30구(재고 계란 18개).

#### Scenario: 시나리오별 결과
- **GIVEN** 시나리오 ①, ②, ③의 데이터를 각각 불러왔다
- **WHEN** 각 입력으로 분석한다
- **THEN** 차례로 10끼, 12끼와 한 끼당 가격 비교, 15끼와 "집에 이미 18개 있어요"가 보인다
