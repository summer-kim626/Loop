# Spec Delta — analytics

## MODIFIED Requirements

### Requirement: 허용값 — 재료 · 결정 · 냉장고
`REQ-149` · 근거: 사용자 결정 T3 · T4(2026-12-28) · M9(2026-12-29), 사용자 요청(2026-12-30), CLAUDE.md §4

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
| `sign_up_source` | result, register, backup_import, my_page, empty_fridge, demo_tool |

#### Scenario: 목록에 없는 값
- **WHEN** 코드가 `choice`에 buy · skip이 아닌 값을 넣어 보내려 한다
- **THEN** 그 이벤트는 가지 않고 화면은 평소처럼 동작한다
