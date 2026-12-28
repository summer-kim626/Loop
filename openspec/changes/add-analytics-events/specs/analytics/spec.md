# Spec Delta — analytics

## MODIFIED Requirements

### Requirement: GTM 설치
`REQ-142` · 근거: 사용자 결정 G1 ~ G4(2026-12-22), E1 · E2 · T4(2026-12-28)

앱의 모든 화면과 랜딩 페이지는 사용자가 동의한 뒤에만 같은 Loop 전용 GTM 컨테이너(`GTM-5PM6TTZD`)를 페이지마다 한 번 불러와야 한다(SHALL). 자바스크립트가 꺼진 브라우저에서는 동의를 받을 수 없으므로 GTM을 불러오지 않아야 한다(SHALL NOT). 재고와 소비 기록을 `dataLayer`에 넣어서는 안 된다(SHALL NOT). 다만 REQ-149의 허용 목록에 있는 이벤트와 파라미터는 넣을 수 있다(MAY). GTM을 불러오지 못해도 앱은 그대로 동작해야 한다(SHALL).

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
- **WHEN** 사용자가 계산하고 결정한다
- **THEN** 오류 화면 없이 계산과 냉장고 기능이 평소처럼 동작한다

## ADDED Requirements

### Requirement: 서비스 이벤트 전송 — 랜딩과 입력
`REQ-148` · `REQ-138` · 근거: 이벤트 텍소노미 v1, 사용자 결정 T1 · T2 · T6(2026-12-28)

동의한 사용자가 아래 행동을 하면 이벤트를 보내야 한다(SHALL). "재료"는 `ingredient_category`와 `quantity_range`다.

| 이벤트 | 발생 조건 | 파라미터 |
|---|---|---|
| `cta_click` | 랜딩에서 앱으로 가는 버튼을 누름 | `cta_id` |
| `simulator_view` | 계산기가 50% 이상, 1초 이상 보임. 화면에 들어올 때마다 1회 | `view_location` |
| `form_start` | 계산 입력 화면에서 처음 값을 넣거나 예시를 고름. 화면에 들어올 때마다 1회 | `form_id` |

#### Scenario: 랜딩에서 앱으로
- **GIVEN** 동의한 사용자가 랜딩을 보고 있다
- **WHEN** 첫 화면의 [Loop로 계산해 보기]를 누른다
- **THEN** `cta_click`(hero)이 한 번 가고 앱이 열린다

### Requirement: 서비스 이벤트 전송 — 계산
`REQ-148` · `REQ-138` · 근거: 이벤트 텍소노미 v1, 사용자 결정 T1(2026-12-28)

동의한 사용자가 아래 행동을 하면 이벤트를 보내야 한다(SHALL).

| 이벤트 | 발생 조건 | 파라미터 |
|---|---|---|
| `simulation_submit` | 재료와 양을 채우고 [분석하기]나 입력 화면의 질문 칩을 누름. 오류 화면의 재시도 포함 | `submit_source`, 재료 |
| `simulation_complete` | 계산 결과가 표시됨 | `result_type`, 재료 |
| `simulation_recalculate` | 결과 화면에서 계산 기준을 저장하거나 질문 칩을 누름 | `recalc_type`, 재료 |

#### Scenario: 다시 계산
- **WHEN** 결과 화면에서 한 끼 사용량을 바꿔 저장한다
- **THEN** `simulation_recalculate`(basis_edit)와 `simulation_complete`(recalculated)가 가고 `simulation_submit`은 가지 않는다

### Requirement: 서비스 이벤트 전송 — 결정과 냉장고
`REQ-148` · `REQ-138` · 근거: 이벤트 텍소노미 v1, 사용자 결정 T1 · T2 · T6(2026-12-28)

동의한 사용자가 아래 행동을 하면 이벤트를 보내야 한다(SHALL).

| 이벤트 | 발생 조건 | 파라미터 |
|---|---|---|
| `decision_start` | [샀어요]나 [안 살게요]를 눌러 확인 창이 열림 | `choice`, 재료 |
| `decision_cancel` | 확인 창을 확정하지 않고 닫음 | `choice`, `cancel_type` |
| `decision_complete` | 결정이 기록됨 | `choice`, 재료 |
| `inventory_add` | 냉장고 저장에 성공함. 여러 재료를 한 번에 담아도 1회 | `add_source`, `item_count`, 재료 |
| `sign_up` | 시연용 가입 저장에 성공함 | `method`, `sign_up_source` |

#### Scenario: 안 사기로 결정
- **GIVEN** 동의한 사용자가 결과를 보고 있다
- **WHEN** [안 살게요] → [네, 안 살게요]를 누른다
- **THEN** `decision_start`(skip)와 `decision_complete`(skip)가 가고 `inventory_add`는 가지 않는다

#### Scenario: 확인 창을 닫음
- **WHEN** [샀어요]로 연 창을 바깥을 눌러 닫는다
- **THEN** `decision_cancel`(buy, close)이 가고 `decision_complete`는 가지 않는다

#### Scenario: 직접 담기
- **WHEN** 가입자가 재고 등록에서 채소와 육류를 하나씩 담는다
- **THEN** `inventory_add`(register, `item_count` 2, 재료 `multiple`)가 한 번 간다

### Requirement: 이벤트 순서와 중복 방지
`REQ-148` · `REQ-138` · 근거: 이벤트 텍소노미 v1, 사용자 결정 T1 · T2 · T6(2026-12-28)

`simulation_complete`와 `decision_complete`는 결과 하나에 한 번만 보내야 한다(SHALL). 한 번의 클릭으로 결정 · 추가 · 가입이 함께 끝나면 모두 처리한 뒤 `decision_complete` → `inventory_add` → `sign_up` 순서로 보내야 한다(SHALL). 저장에 실패한 추가와 가입은 보내지 않아야 한다(SHALL NOT). 이벤트 전송이 실패해도 화면 동작은 바뀌지 않아야 한다(SHALL).

#### Scenario: 계산하고 가입하며 추가
- **GIVEN** 동의한 미가입자가 양파 1kg을 입력했다
- **WHEN** [분석하기] → [샀어요] → [가입하고 추가하기]를 누른다
- **THEN** `simulation_submit`, `simulation_complete`, `decision_start`, `decision_complete`(buy), `inventory_add`(result), `sign_up`(result)이 이 순서로 한 번씩 간다

#### Scenario: 결과 중복 방지
- **GIVEN** 같은 결과 화면이 다시 그려진다
- **WHEN** 이벤트를 확인한다
- **THEN** `simulation_complete`는 그 결과에 대해 한 번만 있다

#### Scenario: 저장 실패
- **GIVEN** 기기에 저장할 수 없다
- **WHEN** [가입하고 추가하기]를 누른다
- **THEN** `inventory_add`, `sign_up`, `decision_complete`가 가지 않는다

### Requirement: 보내는 값의 허용 목록
`REQ-149` · 근거: 사용자 결정 T3 · T4(2026-12-28), CLAUDE.md §4

`dataLayer`에는 REQ-148의 이벤트와 `page_view`, `page_view`의 정리한 주소(REQ-150), 허용값 요구사항의 파라미터만 넣어야 한다(SHALL). 재료 이름 · 재료 ID · 정확한 양 · 가격 · 재고 목록 · 끼니 수를 보내지 않아야 한다(SHALL NOT).

#### Scenario: 앞 이벤트의 값이 섞이지 않음
- **GIVEN** `decision_complete`(buy)를 보냈다
- **WHEN** 이어서 `sign_up`을 보낸다
- **THEN** GA4에 도착한 `sign_up`에 `choice`와 재료 값이 없다

### Requirement: 허용값 — 랜딩과 계산
`REQ-149` · 근거: 사용자 결정 T3 · T4(2026-12-28), CLAUDE.md §4

아래 값만 보내야 한다(SHALL).

| 파라미터 | 허용값 |
|---|---|
| `cta_id` | hero, closing, simulator_result, simulator_error |
| `view_location` | landing, app |
| `form_id` | purchase_form |
| `submit_source` | cta, question_chip, retry |
| `result_type` | initial, recalculated |
| `recalc_type` | basis_edit, question_chip |

#### Scenario: 목록에 없는 버튼
- **WHEN** 코드가 `cta_id`에 목록에 없는 값을 넣어 보내려 한다
- **THEN** 그 이벤트는 가지 않고 앱 이동은 그대로 된다

### Requirement: 허용값 — 재료 · 결정 · 냉장고
`REQ-149` · 근거: 사용자 결정 T3 · T4(2026-12-28), CLAUDE.md §4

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
| `sign_up_source` | result, register, mode_switch, backup_import |

#### Scenario: 목록에 없는 값
- **WHEN** 코드가 `choice`에 buy · skip이 아닌 값을 넣어 보내려 한다
- **THEN** 그 이벤트는 가지 않고 화면은 평소처럼 동작한다

### Requirement: 용량 구간 기준
`REQ-149` · 근거: 사용자 결정 T3 · T4(2026-12-28), CLAUDE.md §4

용량 구간은 g · ml이면 500 이하 small, 500 초과 1,000 이하 medium, 1,000 초과 large이고, 개수이면 5 이하 small, 6 ~ 15 medium, 16 이상 large여야 한다(SHALL). 사전에 없는 재료나 환산할 수 없는 단위는 `unknown`이어야 한다(SHALL).

#### Scenario: 용량 경계
- **WHEN** 양파 500g, 양파 1kg, 닭다리살 2kg, 계란 15개, 계란 30개를 각각 계산한다
- **THEN** 용량 구간은 small, medium, large, medium, large다

#### Scenario: 사전에 없는 재료
- **WHEN** 사전에 없는 재료 "두리안" 2개를 분석한다
- **THEN** 분류와 용량이 `unknown`이고, 어떤 값에도 "두리안"이 없다

### Requirement: 화면 주소 정리
`REQ-150` · 근거: 사용자 결정 T3(2026-12-28)

화면이 바뀔 때마다 `page_view`를 한 번 보내고, 재고 상세(`/fridge/:lotId`)는 `/fridge/detail`로 바꿔 보내야 한다(SHALL). 광고 유입을 구분하는 주소의 UTM 값은 그대로 남겨야 한다(SHALL). GA4로 가는 어떤 요청에도 재고 ID가 들어가지 않아야 한다(SHALL NOT).

#### Scenario: 시연 재고 상세
- **WHEN** 시연 재고의 계란 상세(`/fridge/seed-egg`)를 연다
- **THEN** 화면 주소가 `/fridge/detail`로 가고, 그 화면에서 나가는 모든 GA4 요청에 `seed-egg`가 없다

#### Scenario: 광고로 들어온 방문
- **WHEN** `/landing?utm_source=naver&utm_medium=cpc`로 들어온다
- **THEN** 첫 `page_view`의 주소에 두 UTM 값이 남아 있다

#### Scenario: 화면 이동
- **WHEN** 홈에서 계산 입력 화면으로 이동한다
- **THEN** `/simulate`의 `page_view`가 정확히 한 번 간다
