# Spec Delta — simulation-result

## ADDED Requirements

### Requirement: 로그인 전 결과와 추가 시트
`REQ-046` · 근거: 사용자 요청(2026-12-30), REQ-140 · REQ-168

로그인하지 않은 사용자의 추가 시트에는 관리 안내만 보이고, 로그인하면 어느 냉장고에 담기는지는 따로 적지 않아야 한다(SHALL NOT). [추가 안 할게요]를 누르면 재고와 로그인 상태는 바꾸지 않고 "샀어요"만 기록해야 한다(SHALL).

#### Scenario: 로그인 전 계란 결과
- **GIVEN** 로그아웃 상태다
- **WHEN** 계란 30개를 분석한다
- **THEN** "집에 이미 n끼 있어요"가 보이지 않는다
