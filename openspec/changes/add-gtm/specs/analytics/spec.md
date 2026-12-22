# analytics — delta (add-gtm)

## ADDED Requirements

### Requirement: GTM 설치
`REQ-142` · 근거: 사용자 결정 G1 ~ G4(2026-12-22)

앱의 모든 화면과 랜딩 페이지는 같은 Loop 전용 GTM 컨테이너(`GTM-5PM6TTZD`) 코드를 한 번만 불러와야 한다(SHALL). 재고와 소비 기록을 `dataLayer`에 넣어서는 안 된다(SHALL NOT). GTM을 불러오지 못해도 앱은 그대로 동작해야 한다(SHALL).

#### Scenario: 앱을 열 때
- **GIVEN** GTM 코드가 들어간 사이트가 배포됐다
- **WHEN** 사용자가 `/` 또는 `/fridge`를 연다
- **THEN** 페이지 소스에 Loop 컨테이너 ID가 있고 GTM 스크립트를 한 번 불러온다

#### Scenario: 랜딩을 열 때
- **GIVEN** GTM 코드가 들어간 사이트가 배포됐다
- **WHEN** 사용자가 `/landing` 또는 `/landing.html`을 연다
- **THEN** 앱과 같은 컨테이너 ID로 GTM 스크립트를 한 번 불러온다

#### Scenario: GTM이 차단될 때
- **GIVEN** 브라우저가 GTM을 차단한다
- **WHEN** 사용자가 앱을 연다
- **THEN** 오류 화면 없이 계산과 냉장고 기능이 평소처럼 동작한다
