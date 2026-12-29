# Spec Delta — analytics

## MODIFIED Requirements

### Requirement: 허용값 — 재료 · 결정 · 냉장고
`REQ-149` · 근거: 사용자 결정 T3 · T4(2026-12-28) · M9(2026-12-29), CLAUDE.md §4

아래 값만 보내야 한다(SHALL).

| 파라미터 | 허용값 |
|---|---|
| `choice` | buy, skip |
| `cancel_type` | cancel_button, close |
| `ingredient_category` | vegetable, meat, dairy_egg, processed, side_dish, seafood, multiple, unknown |
| `quantity_range` | small, medium, large, multiple, unknown |
| `add_source` | result, register |
| `item_count` | 1 이상의 정수 |
| `method` | demo |
| `sign_up_source` | result, register, mode_switch, backup_import, my_page |

#### Scenario: 목록에 없는 값
- **WHEN** 코드가 `choice`에 buy · skip이 아닌 값을 넣어 보내려 한다
- **THEN** 그 이벤트는 가지 않고 화면은 평소처럼 동작한다

### Requirement: 화면 주소 정리
`REQ-150` · 근거: 사용자 결정 T3(2026-12-28) · M9(2026-12-29)

화면이 바뀔 때마다 `page_view`를 한 번 보내고, 재고 상세(`/fridge/:lotId`)는 `/fridge/detail`로 바꿔 보내야 한다(SHALL). 마이페이지는 `/my`로 보내야 한다(SHALL). 광고 유입을 구분하는 주소의 UTM 값은 그대로 남겨야 한다(SHALL). GA4로 가는 어떤 요청에도 재고 ID가 들어가지 않아야 한다(SHALL NOT).

#### Scenario: 시연 재고 상세
- **WHEN** 시연 재고의 계란 상세(`/fridge/seed-egg`)를 연다
- **THEN** 화면 주소가 `/fridge/detail`로 가고, 그 화면에서 나가는 모든 GA4 요청에 `seed-egg`가 없다

#### Scenario: 광고로 들어온 방문
- **WHEN** `/landing?utm_source=naver&utm_medium=cpc`로 들어온다
- **THEN** 첫 `page_view`의 주소에 두 UTM 값이 남아 있다

#### Scenario: 화면 이동
- **WHEN** 홈에서 계산 입력 화면으로 이동한다
- **THEN** `/simulate`의 `page_view`가 정확히 한 번 간다
