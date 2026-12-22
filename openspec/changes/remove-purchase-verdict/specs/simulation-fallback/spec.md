# Spec Delta — simulation-fallback

## MODIFIED Requirements

### Requirement: 응답 해석 실패
`REQ-051` · 근거: N-09 E-02, N-05 예외 3, C-03, `remove-purchase-verdict` 결정 V1(2026-12-22)

분석 응답을 해석하지 못하면 사용자에게 알리지 않고 1회 다시 요청해야 한다(SHALL). 다시 실패하면 오류 화면이 아니라 결과 화면에 계산 엔진 값과 템플릿 문장(예: "양파 1kg은 약 10끼 분량이에요")만 보여 주고, 신뢰도 `low`와 "간단한 결과만 보여 드려요" 안내를 표시해야 한다(SHALL).

#### Scenario: 재시도 후 성공
- **GIVEN** 첫 응답만 해석에 실패한다
- **WHEN** 분석한다
- **THEN** 정상 결과가 보이고 신뢰도 낮음 안내는 없다

#### Scenario: 두 번 실패
- **GIVEN** 오류 체험이 "응답 해석 실패"로 켜져 있다
- **WHEN** 양파 1kg을 분석한다
- **THEN** 결과 화면에 "양파 1kg은 약 10끼 분량이에요", 21일이 보이고 "간단한 결과만 보여 드려요"가 보인다
