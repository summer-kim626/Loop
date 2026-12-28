# Design — add-analytics-events

## Context

- `add-analytics-consent`가 동의 확인(`consent.ts`)과 GTM 불러오기(`gtm.ts`)를 만든다. 이 change는 그 위에 이벤트를 더한다.
- 화면 이동은 새 페이지를 열지 않고 주소만 바꾼다. 재고 상세 주소에 재고 ID가 들어가고, 시연 재고 ID는 `seed-egg`처럼 재료 이름을 담고 있다.
- 결과 화면의 가입자 추가는 `setInventory`의 저장 결과를 확인하지 않는다.
- 개발 모드의 `StrictMode`는 effect를 두 번 실행한다.
- 화면 배치는 바뀌지 않는다. 컬러 토큰과 Figma 프레임은 해당 없음.

## Decisions

### D1. 보내는 길은 하나

`src/analytics/events.ts`의 `track(name, params)`만 `dataLayer.push`를 부른다.

1. 저장된 동의가 `granted`가 아니면 끝낸다. 매번 다시 읽으므로 다른 탭에서 철회해도 멈춘다.
2. 이벤트 이름 · 파라미터 이름 · 값을 허용 목록과 비교하고, 다르면 보내지 않는다. 타입으로도 막는다.
3. `try/catch`로 감싸 화면 동작에 영향을 주지 않는다.

GTM은 이전에 넣은 값을 기억한다. 그대로 두면 `decision_complete`의 `choice`가 다음 `sign_up`에 붙는다. 그래서 `track`은 쓰지 않는 파라미터를 모두 `undefined`로 함께 넣는다.

### D2. 재료 분류와 용량 구간

`src/analytics/ingredient.ts`에서 재료 사전의 분류를 영어 코드로 바꾸고, `toBase`로 환산한 양을 구간으로 바꾼다. 화면은 이 결과만 `track`에 넘긴다.

`inventory_add`는 결과 화면에서 사용자가 고친 양을 기준으로 하고, 등록 화면에서 2가지 이상이면 용량은 `multiple`, 분류는 모두 같을 때만 그 분류를 쓰고 다르면 `multiple`이다.

### D3. 이벤트를 부르는 위치

| 이벤트 | 위치 |
|---|---|
| `cta_click` | 랜딩의 앱 링크. 정적 버튼은 `data-cta` 속성, 계산기 안 버튼은 `mount.ts` |
| `simulator_view` | `IntersectionObserver` 50% + 1초. 랜딩 `#simulator`, 앱의 입력 카드 |
| `form_start` | `SimulateInput`의 `update` · `fillExample` 첫 호출 |
| `simulation_submit` | `SimulateInput.start`, `ErrorPage.retry` |
| `simulation_recalculate` | `Result`의 `applyBasis` · `ask` |
| `simulation_complete` | `Result`에서 결과가 표시될 때. `resultId`로 한 번만 |
| `decision_start` · `decision_cancel` | `Result`의 두 확인 창 |
| `decision_complete` | `confirmSkip` · `finishBuy`의 `recordDecision` 뒤 |
| `inventory_add` | `Result.addToFridge` · `Register`의 저장 성공 뒤 |
| `sign_up` | `join` · `joinAndAdd`가 성공한 곳: 결과, 등록, 모드 전환, 백업 불러오기 |

- 결과 화면의 질문 칩은 분석 화면을 거쳐 새 결과를 만든다. `session.pending`에 `kind: 'initial' | 'recalculated'`를 넣어 `result_type`을 정한다. 이 계산이 실패해 재시도하면 `kind`를 이어 쓴다.
- 미가입자의 추가는 `joinAndAdd` 전에 가입 여부를 기억해 두고, 성공한 뒤 순서대로 보낸다.
- 가입자의 추가는 `setInventory`의 반환값이 참일 때만 `inventory_add`를 보낸다. 화면 동작은 바꾸지 않는다.
- [취소]는 `cancel_button`, 닫기 · 바깥 누름 · Esc는 `close`다. 확인 창을 연 채 뒤로 가면 보내지 않는다.

### D4. page_view

GA4의 "브라우저 기록 이벤트 기반 페이지 변경"을 끄고 Google 태그의 자동 `page_view`도 끈다. 앱과 랜딩이 `page_view`를 직접 보낸다. `page_location`은 출처 + 정리한 경로 + 원래 쿼리(UTM)다.

`scroll` · `user_engagement`는 GA4가 직접 보내므로 실제 주소를 쓸 수 있다. 그래서 앱은 GTM을 시작하기 **전에** 정리한 `page_location`을 `dataLayer`에 넣고, Google 태그가 이 값을 쓰게 한다. 자동 이벤트의 주소는 처음 연 화면으로 남을 수 있어, 화면별 머문 시간은 정확하지 않다. 4.2에서 실제 요청에 재고 ID가 없는지 확인하고, **남아 있으면 배포하지 않는다.** 쿼리는 UTM과 광고 클릭 ID만 남긴다.

### D5. GTM · GA4 설정 (사용자가 콘솔에서)

| 위치 | 설정 |
|---|---|
| GTM 변수 | 데이터 영역 변수: 허용 목록 파라미터 14개와 `page_location` |
| GTM Google 태그 | 측정 ID, `send_page_view` = false, `page_location` = 변수 |
| GTM GA4 이벤트 태그 | 새로 만들지 않고 게시된 태그의 Event Settings Variable에 `Loop 이벤트 매개변수`(위 변수 15개를 묶은 설정 변수)를 연결한다. 새로 만들면 이벤트가 두 번 간다 |
| GTM 설정 → 자동 이벤트 감지 관리 | 브라우저 기록 기반 페이지 변경 끔, 양식 상호작용 끔(`form_start` 이중 집계 방지), 스크롤 켬 |
| GA4 맞춤 측정기준 | `cta_id`, `view_location`, `form_id`, `submit_source`, `result_type`, `recalc_type`, `choice`, `cancel_type`, `ingredient_category`, `quantity_range`, `add_source`, `sign_up_source` (이벤트 범위) |
| GA4 맞춤 측정항목 | `item_count` |
| GA4 주요 이벤트 | `decision_complete`만. `inventory_add`를 지정하면 직접 담기까지 세므로 탐색 분석에서 `add_source = result`로 본다 |

**지금 게시된 설정(버전 4)과 다른 점** (2026-12-28 공개 컨테이너에서 확인)

| 지금 | 이대로 배포하면 | 바꿀 것 |
|---|---|---|
| GA4 이벤트 태그가 `gtm.`이 아닌 모든 이벤트를 전송, 파라미터는 전자상거래용만 | 이벤트는 가지만 `choice` · 재료 값이 빠짐 | 위 표의 변수와 파라미터 추가 |
| 화면 이동 자동 `page_view` 켜짐 | `page_view` 이중 집계, 재고 ID가 든 주소 전송 | 자동 `page_view`와 기록 기반 변경 끔 |
| 양식 상호작용 켜짐 | `form_start` 이중 집계 가능 | 끔 |
| 주요 이벤트에 `decision_complete`가 없음 | 핵심 전환으로 잡히지 않음 | `decision_complete` 추가. 기본 지정된 `purchase`는 Loop가 보내지 않으므로 그대로 둔다 |
| GA4 이벤트 태그와 Meta 픽셀 태그가 DOM 준비 때도 실행 | GA4에 `gtm.dom` 이벤트가 섞이고, Meta의 첫 PageView가 두 번 잡힘 | 두 태그에서 DOM 준비 트리거를 뺀다. 앱이 보내는 `page_view`가 대신한다 |
| Meta 픽셀 태그 | 이벤트 이름이 Meta로도 감. `sign_up`은 CompleteRegistration으로 바뀜 | 유지(E12). 태그의 `Disable Automatic Configuration`과 `Disable History Event Tracking`을 반드시 켠다. 끄면 버튼 글자(재료 이름 포함)와 이중 PageView가 전송된다 |
| Microsoft Clarity 태그 | 화면이 기록됨 | 유지(E12). 앱 글자는 코드에서 가림(REQ-151) |
| GA4 이벤트 태그가 GA4 자동 이벤트도 다시 전송 | `scroll` 이중 집계 (미리보기에서 발견) | 예외 트리거 `Loop 예외 - GA4 자동 이벤트` 연결 |

**순서**: GTM 변경은 작업공간에 저장만 하고 미리보기로 확인한다. 게시는 새 앱 배포와 같은 때 한다. 먼저 게시하면 지금 배포된 사이트의 `page_view`가 끊긴다.

## Mock 데이터 · localStorage

새 키와 mock 데이터는 없다. 실습용 합성 데이터의 `simulation_complete` 이중 기록은 분석 연습용이며 앱에는 넣지 않는다.

## Risks / Trade-offs

- **계산 실패율을 직접 볼 수 없다.** 실패 이벤트가 없어 제출과 결과의 차이로만 짐작하고, 이 차이에는 사용자 취소가 섞인다.
- **시연과 실제 사용이 섞인다.** 발표 연습은 거부 상태로 하거나 GA4 내부 트래픽 필터를 쓴다.
- **저장된 입력으로 바로 제출하면 `form_start`가 없다.** 입력 시작 → 제출 비율이 100%를 넘을 수 있다.
- **GTM 설정이 코드와 다르면 이벤트가 빠진다.** 배포 뒤 DebugView로 11종을 모두 확인한다.
- **되돌리기:** `track` 호출만 빼면 된다. 저장 데이터에 영향이 없다.
