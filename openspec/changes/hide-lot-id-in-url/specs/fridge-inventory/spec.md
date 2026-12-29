# Spec Delta — fridge-inventory

## ADDED Requirements

### Requirement: 재고 상세 주소
`REQ-171` · 근거: 사용자 결정 U1(2026-12-30), CLAUDE.md §4

재고 상세의 주소는 모든 재고에서 `/fridge/detail`이어야 하고(SHALL), 주소의 경로 · 쿼리 · 해시 어디에도 재고 ID나 재료 이름이 들어가서는 안 된다(SHALL NOT). 새로고침하거나 뒤로 · 앞으로 가기로 돌아와도 보던 재고를 보여야 한다(SHALL). 어떤 재고인지 알 수 없는 `/fridge/detail`과 재고 ID가 든 예전 주소(`/fridge/<재고 ID>`)는 냉장고 목록으로 보내야 하고(SHALL), 뒤로 가기로 그 주소에 다시 들어가지 않아야 한다(SHALL NOT).

#### Scenario: 카드에서 열기
- **GIVEN** 로그인한 사용자의 냉장고에 예시 재고 시금치가 있다
- **WHEN** 홈이나 냉장고에서 시금치 카드를 누른다
- **THEN** 시금치 상세가 보이고 주소는 `/fridge/detail`이다

#### Scenario: 새로고침
- **GIVEN** 시금치 상세를 보고 있다
- **WHEN** 새로고침한다
- **THEN** 시금치 상세가 그대로 보인다

#### Scenario: 앞으로 가기
- **GIVEN** 계란 상세를 보고 냉장고로 돌아온 뒤 시금치 상세를 열었다
- **WHEN** 뒤로 가기를 두 번, 앞으로 가기를 두 번 누른다
- **THEN** 마지막에 시금치 상세가 보인다

#### Scenario: 주소만으로 열기
- **GIVEN** 새 탭이라 어떤 재고인지 알 수 없다
- **WHEN** `/fridge/detail`을 연다
- **THEN** 냉장고 목록이 보이고 주소는 `/fridge`다

#### Scenario: 예전 주소
- **GIVEN** 사용자가 예전에 `/fridge/seed-egg`를 즐겨찾기했다
- **WHEN** 그 주소를 연다
- **THEN** 냉장고 목록이 보이고 주소는 `/fridge`다

#### Scenario: 재고 등록 주소
- **WHEN** `/fridge/add`를 연다
- **THEN** 냉장고 목록이 아니라 재고 등록 화면이 보인다

## MODIFIED Requirements

### Requirement: 없는 재고
`REQ-092` · 근거: F-02 5대 상태(Error), 사용자 결정 U1(2026-12-30)

보던 재고가 이미 삭제된 상태에서 그 상세로 돌아오면 "재료를 찾을 수 없어요" 안내와 [냉장고로 돌아가기] 버튼을 보여야 한다(SHALL). 안내에 주소가 잘못됐다는 말을 넣지 않아야 한다(SHALL NOT). 주소만으로 들어온 경우는 "재고 상세 주소"(REQ-171)를 따른다.

#### Scenario: 없는 재고
- **GIVEN** 상세를 보던 재고를 다른 탭에서 삭제했다
- **WHEN** 상세를 새로고침한다
- **THEN** "재료를 찾을 수 없어요"와 [냉장고로 돌아가기]가 보이고, 버튼을 누르면 냉장고 화면으로 이동한다
