# Proposal — add-analytics-events

## Why

Loop의 핵심 지표는 "사기 전 확인 후 결정한 횟수"다(N-05, `add-simulation-result` proposal 인용). 지금은 GTM만 설치되어 있어 계산과 결정이 몇 번 일어났는지 알 수 없다. 이벤트 텍소노미 v1을 확정했으므로(2026-12-28), 동의한 사용자의 행동을 이벤트로 보낸다.

## What Changes

- **서비스 이벤트 11종 전송**: 랜딩 버튼, 계산, 결정, 냉장고 추가, 가입. (REQ-148 · REQ-138)
- **허용 목록**: 텍소노미에 있는 이벤트와 파라미터만 보낸다. 재료 이름 · 정확한 양 · 가격은 보내지 않는다. (REQ-149 · REQ-142 변경)
- **화면 주소 정리**: 재고 상세 주소의 내부 ID를 빼고 보낸다. 시연 재고의 ID에는 `seed-egg`처럼 재료 이름이 들어 있다. (REQ-150)
- **시연용 가입**: 안내 문구를 바꾸고, 동의한 사람의 `sign_up` 이벤트만 예외로 허용한다. (REQ-139 변경)
- **프로젝트 규칙**: 승인 후 CLAUDE.md §4에 예외를 더한다(아래).

### 개발 범위 (Must)

REQ-138 · REQ-148 · REQ-149 · REQ-150 · REQ-142(변경) · REQ-139(변경)

### 제외 범위 (Won't)

- 원본 실습 데이터에 대응이 없는 이벤트(계산 실패 등)
- 텍소노미에서 뺀 이벤트 12종
- 광고 매체 전환 태그의 새 설정(게시된 Meta 픽셀은 유지, `add-analytics-consent` E12), A/B 테스트, 대시보드
- GTM · GA4 콘솔 설정(사용자가 직접, 설정값은 design에 정리)
- 가입자가 결과 화면에서 추가할 때 저장 실패를 안내하지 않는 기존 동작의 수정

## 결정 사항

| ID | 항목 | 결정 | 상태 |
|---|---|---|---|
| T1 | 이벤트 | 텍소노미 v1의 16종(자동 수집 5 · 서비스 11). 원본에 없는 이벤트는 만들지 않음 | 사용자 확정 (2026-12-28) |
| T2 | 전환 | 핵심 `decision_complete`, 보조 `inventory_add`(`add_source = result`) | 사용자 확정 (2026-12-28) |
| T3 | 재료 정보 | 분류와 용량 구간만 | 사용자 확정 (2026-12-28) |
| T4 | 기존 금지 | REQ-142의 금지는 유지하고 허용 목록만 예외 | 사용자 확정 (2026-12-28) |
| T5 | 가입 | 가입 정보는 보내지 않고 `sign_up` 이벤트만 허용 | 사용자 확정 (2026-12-28) |
| T6 | 순서 | `decision_complete` → `inventory_add` → `sign_up` | 사용자 확정 (2026-12-28) |
| T7 | page_view | GA4 자동 전송 대신 앱이 정리한 주소로 보낸다. 이벤트 이름은 그대로 | 사용자 확정 (2026-12-28) |
| T8 | 시연 사용 | 시연 모드에서 한 행동도 동의했으면 보낸다. 모든 신규 방문자가 시연 모드로 시작하기 때문이다 | 사용자 확정 (2026-12-28) |
| T9 | CLAUDE.md §4 | 아래 예외 문구 추가 | 사용자 확정 (2026-12-28) |

### CLAUDE.md §4에 더할 문구 (T9)

> 예외(2026-12-28 승인, `add-analytics-events`): 수집에 동의한 사용자의 이용 이벤트는 GA4와 Meta 픽셀로, 글자를 가린 화면 기록은 Microsoft Clarity로 보낼 수 있다. 재료 분류 · 용량 구간 · 구매 결정까지만 허용하고, 재료 이름 · 정확한 양 · 가격 · 재고 목록은 여전히 금지.

지금 규칙은 재고 · 소비 기록을 기기와 백업 파일에만 두게 하므로 예외가 필요하다.

### 가입 안내 문구

| 지금 | 바꿀 문구 |
|---|---|
| 시연용 가입이에요. 개인정보를 받지 않고 이 기기에만 저장해요 | 시연용 가입이에요. 개인정보를 받지 않고, 가입 여부는 이 기기에 저장해요 |

## `[확인 필요]`

- GA4 자동 수집 이벤트(`scroll`, `user_engagement`)까지 정리한 주소로 보내지는지. GTM 설정 뒤 실제 요청으로 확인한다

## 참조 자료

- 이벤트 텍소노미 v1: https://claude.ai/artifact/6V2E6U4buR76SeXGZ3A9XT
- 사용자 결정 2026-12-28 (T1 ~ T6)
- N-05(PRD) 핵심 지표는 저장소 문서의 인용으로 확인. 원문은 2026-12-28에도 열리지 않음 `[확인 필요]`
- CLAUDE.md §4, 원본 목록: `docs/sources.md`

## Capabilities

### Modified Capabilities

- `analytics`: 이벤트 전송, 허용 목록, 화면 주소 정리
- `membership`: 가입 안내 문구와 `sign_up` 예외

## Impact

- `src/analytics/`(이벤트 모듈), `src/pages/`의 SimulateInput · Analyzing · Result · ErrorPage · Register, `src/components/`의 DemoPanel · JoinNotice, `src/services/session.ts`, `src/landing/mount.ts`, `landing.html`
- `add-analytics-consent`가 먼저 구현되어야 한다. 두 change를 함께 배포한다
- 계산 결과와 저장 데이터는 바뀌지 않는다
