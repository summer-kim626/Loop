# Spec Delta — analytics

## MODIFIED Requirements

### Requirement: GTM 설치
`REQ-142` · 근거: 사용자 결정 G1 ~ G4(2026-12-22), T4 · B1(2026-12-28)

앱의 모든 화면과 랜딩 페이지는 수집을 끄지 않은 사용자에게 같은 Loop 전용 GTM 컨테이너(`GTM-5PM6TTZD`)를 페이지마다 한 번 불러와야 한다(SHALL). 자바스크립트가 꺼진 브라우저에서는 GTM을 불러오지 않아야 한다(SHALL NOT). 재고와 소비 기록을 `dataLayer`에 넣어서는 안 된다(SHALL NOT). 다만 REQ-149의 허용 목록에 있는 이벤트와 파라미터는 넣을 수 있다(MAY). GTM을 불러오지 못해도 앱은 그대로 동작해야 한다(SHALL).

#### Scenario: 앱이나 랜딩을 처음 열 때
- **GIVEN** 수집 설정을 바꾼 적이 없다
- **WHEN** 사용자가 `/`, `/fridge` 또는 `/landing`을 연다
- **THEN** 묻지 않고 같은 컨테이너 ID로 GTM 스크립트를 한 번 불러온다. 앱 안에서 화면을 이동해도 다시 불러오지 않는다

#### Scenario: 수집을 끈 사용자
- **GIVEN** 수집을 껐다
- **WHEN** 앱이나 랜딩을 연다
- **THEN** GTM 스크립트와 noscript iframe을 불러오지 않는다

#### Scenario: GTM이 차단될 때
- **GIVEN** 브라우저가 GTM을 차단한다
- **WHEN** 사용자가 계산하고 결정한다
- **THEN** 오류 화면 없이 계산과 냉장고 기능이 평소처럼 동작한다

### Requirement: 서비스 이벤트 전송 — 랜딩과 입력
`REQ-148` · `REQ-138` · 근거: 이벤트 텍소노미 v1, 사용자 결정 T1 · T2 · T6 · B1(2026-12-28)

수집을 끄지 않은 사용자가 아래 행동을 하면 이벤트를 보내야 한다(SHALL). "재료"는 `ingredient_category`와 `quantity_range`다.

| 이벤트 | 발생 조건 | 파라미터 |
|---|---|---|
| `cta_click` | 랜딩에서 앱으로 가는 버튼을 누름 | `cta_id` |
| `simulator_view` | 계산기가 50% 이상, 1초 이상 보임. 화면에 들어올 때마다 1회 | `view_location` |
| `form_start` | 계산 입력 화면에서 처음 값을 넣거나 예시를 고름. 화면에 들어올 때마다 1회 | `form_id` |

#### Scenario: 랜딩에서 앱으로
- **GIVEN** 수집을 끄지 않은 사용자가 랜딩을 보고 있다
- **WHEN** 첫 화면의 [Loop로 계산해 보기]를 누른다
- **THEN** `cta_click`(hero)이 한 번 가고 앱이 열린다

### Requirement: 서비스 이벤트 전송 — 계산
`REQ-148` · `REQ-138` · 근거: 이벤트 텍소노미 v1, 사용자 결정 T1 · B1(2026-12-28)

수집을 끄지 않은 사용자가 아래 행동을 하면 이벤트를 보내야 한다(SHALL).

| 이벤트 | 발생 조건 | 파라미터 |
|---|---|---|
| `simulation_submit` | 재료와 양을 채우고 [분석하기]나 입력 화면의 질문 칩을 누름. 오류 화면의 재시도 포함 | `submit_source`, 재료 |
| `simulation_complete` | 계산 결과가 표시됨 | `result_type`, 재료 |
| `simulation_recalculate` | 결과 화면에서 계산 기준을 저장하거나 질문 칩을 누름 | `recalc_type`, 재료 |

#### Scenario: 다시 계산
- **WHEN** 결과 화면에서 한 끼 사용량을 바꿔 저장한다
- **THEN** `simulation_recalculate`(basis_edit)와 `simulation_complete`(recalculated)가 가고 `simulation_submit`은 가지 않는다

### Requirement: 서비스 이벤트 전송 — 결정과 냉장고
`REQ-148` · `REQ-138` · 근거: 이벤트 텍소노미 v1, 사용자 결정 T1 · T2 · T6 · B1(2026-12-28)

수집을 끄지 않은 사용자가 아래 행동을 하면 이벤트를 보내야 한다(SHALL).

| 이벤트 | 발생 조건 | 파라미터 |
|---|---|---|
| `decision_start` | [샀어요]나 [안 살게요]를 눌러 확인 창이 열림 | `choice`, 재료 |
| `decision_cancel` | 확인 창을 확정하지 않고 닫음 | `choice`, `cancel_type` |
| `decision_complete` | 결정이 기록됨 | `choice`, 재료 |
| `inventory_add` | 냉장고 저장에 성공함. 여러 재료를 한 번에 담아도 1회 | `add_source`, `item_count`, 재료 |
| `sign_up` | 시연용 가입 저장에 성공함 | `method`, `sign_up_source` |

#### Scenario: 안 사기로 결정
- **GIVEN** 수집을 끄지 않은 사용자가 결과를 보고 있다
- **WHEN** [안 살게요] → [네, 안 살게요]를 누른다
- **THEN** `decision_start`(skip)와 `decision_complete`(skip)가 가고 `inventory_add`는 가지 않는다

#### Scenario: 확인 창을 닫음
- **WHEN** [샀어요]로 연 창을 바깥을 눌러 닫는다
- **THEN** `decision_cancel`(buy, close)이 가고 `decision_complete`는 가지 않는다

#### Scenario: 직접 담기
- **WHEN** 가입자가 재고 등록에서 채소와 육류를 하나씩 담는다
- **THEN** `inventory_add`(register, `item_count` 2, 재료 `multiple`)가 한 번 간다

### Requirement: 이벤트 순서와 중복 방지
`REQ-148` · `REQ-138` · 근거: 이벤트 텍소노미 v1, 사용자 결정 T1 · T2 · T6 · B1(2026-12-28)

`simulation_complete`와 `decision_complete`는 결과 하나에 한 번만 보내야 한다(SHALL). 한 번의 클릭으로 결정 · 추가 · 가입이 함께 끝나면 모두 처리한 뒤 `decision_complete` → `inventory_add` → `sign_up` 순서로 보내야 한다(SHALL). 저장에 실패한 추가와 가입은 보내지 않아야 한다(SHALL NOT). 이벤트 전송이 실패해도 화면 동작은 바뀌지 않아야 한다(SHALL).

#### Scenario: 계산하고 가입하며 추가
- **GIVEN** 수집을 끄지 않은 미가입자가 양파 1kg을 입력했다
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

## ADDED Requirements

### Requirement: Beusable 설치
`REQ-152` · 근거: 사용자 결정 B1(2026-12-28), CLAUDE.md §4

앱과 랜딩은 수집을 끄지 않은 사용자에게 Beusable 추적 코드(`b261228e161011u709`)를 페이지마다 한 번 불러와야 한다(SHALL). Beusable로 가는 요청에 재료 이름 · 정확한 양 · 가격 · 재고 ID가 들어가지 않아야 한다(SHALL NOT). 앱에서 이를 지킬 수 없으면 랜딩에서만 불러와야 한다(SHALL). Beusable을 불러오지 못해도 화면은 그대로 동작해야 한다(SHALL).

#### Scenario: 첫 방문
- **GIVEN** 수집 설정을 바꾼 적이 없다
- **WHEN** `/landing`을 연다
- **THEN** 묻지 않고 `rum.beusable.net`에서 추적 코드를 한 번 불러온다

#### Scenario: 재고 상세로 바로 들어올 때
- **WHEN** `/fridge/seed-egg`를 연다
- **THEN** Beusable로 가는 요청에 `seed-egg`와 "계란"이 없다

#### Scenario: Beusable이 차단될 때
- **GIVEN** 브라우저가 Beusable을 차단한다
- **WHEN** 랜딩에서 계산하고 앱을 연다
- **THEN** 계산 결과가 보이고 앱이 열린다
