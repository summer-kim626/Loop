# Spec Delta — analytics

## MODIFIED Requirements

### Requirement: 화면 주소 정리
`REQ-150` · 근거: 사용자 결정 T3(2026-12-28) · M9(2026-12-29) · U1(2026-12-30), 사용자 요청 2026-12-29(R1 ~ R4), CLAUDE.md §4

화면이 바뀔 때마다 `page_view`를 한 번 보내고, 재고 상세는 `/fridge/detail`로 보내야 한다(SHALL). 마이페이지는 `/my`, 레시피 화면은 `/recipes`로 보내야 한다(SHALL). 광고 유입을 구분하는 주소의 UTM 값은 그대로 남겨야 한다(SHALL). GA4 · Meta 픽셀 · Clarity · Beusable로 가는 어떤 요청에도 재고 ID가 들어가지 않아야 한다(SHALL NOT). 재고 ID가 든 예전 주소로 들어오면 수집 도구를 불러오기 전에 주소를 바꿔야 한다(SHALL).

#### Scenario: 시연 재고 상세
- **GIVEN** 수집을 끄지 않은 사용자가 로그인했다
- **WHEN** 예시 재고의 시금치 상세를 연다
- **THEN** `page_view`가 `/fridge/detail`로 한 번 가고, GA4 · Meta · Clarity로 가는 요청에 `seed-spinach`가 없다

#### Scenario: 예전 주소로 들어온 방문
- **GIVEN** 수집을 끄지 않은 사용자다
- **WHEN** `/fridge/seed-egg`를 연다
- **THEN** 첫 `page_view`가 `/fridge`로 가고, 어떤 수집 도구의 요청에도 `seed-egg`가 없다

#### Scenario: 예전 주소에 UTM 값이 있을 때
- **WHEN** `/fridge/seed-egg?utm_source=naver`를 연다
- **THEN** 첫 `page_view`의 주소에 `utm_source=naver`가 남아 있고 `seed-egg`는 없다

#### Scenario: 광고로 들어온 방문
- **WHEN** `/landing?utm_source=naver&utm_medium=cpc`로 들어온다
- **THEN** 첫 `page_view`의 주소에 두 UTM 값이 남아 있다

#### Scenario: 화면 이동
- **WHEN** 홈에서 계산 입력 화면으로 이동한다
- **THEN** `/simulate`의 `page_view`가 정확히 한 번 간다
