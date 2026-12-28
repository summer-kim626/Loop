# Spec Delta — analytics

## MODIFIED Requirements

### Requirement: GTM 설치
`REQ-142` · 근거: 사용자 결정 G1 ~ G4(2026-12-22), E1 · E2(2026-12-28)

앱의 모든 화면과 랜딩 페이지는 사용자가 동의한 뒤에만 같은 Loop 전용 GTM 컨테이너(`GTM-5PM6TTZD`)를 페이지마다 한 번 불러와야 한다(SHALL). 자바스크립트가 꺼진 브라우저에서는 동의를 받을 수 없으므로 GTM을 불러오지 않아야 한다(SHALL NOT). 재고와 소비 기록을 `dataLayer`에 넣어서는 안 된다(SHALL NOT). GTM을 불러오지 못해도 앱은 그대로 동작해야 한다(SHALL).

#### Scenario: 동의한 사용자가 앱을 열 때
- **GIVEN** 동의한 상태다
- **WHEN** 사용자가 `/` 또는 `/fridge`를 연다
- **THEN** Loop 컨테이너 ID로 GTM 스크립트를 한 번 불러온다. 화면을 이동해도 다시 불러오지 않는다

#### Scenario: 동의한 사용자가 랜딩을 열 때
- **GIVEN** 동의한 상태다
- **WHEN** 사용자가 `/landing` 또는 `/landing.html`을 연다
- **THEN** 앱과 같은 컨테이너 ID로 GTM 스크립트를 한 번 불러온다

#### Scenario: 동의하지 않은 사용자
- **GIVEN** 고르지 않았거나 거부한 상태다
- **WHEN** 앱이나 랜딩을 연다
- **THEN** GTM 스크립트와 noscript iframe을 불러오지 않는다

#### Scenario: GTM이 차단될 때
- **GIVEN** 동의한 상태이고 브라우저가 GTM을 차단한다
- **WHEN** 사용자가 앱을 연다
- **THEN** 오류 화면 없이 계산과 냉장고 기능이 평소처럼 동작한다
