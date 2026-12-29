# Design — add-demo-login

## Context

- 가입 여부는 `loop:v1:member`의 `joinedAt`이다. `join()`과 `joinAndAdd()`가 바꾼다.
- 가입을 요구하는 곳은 `Result.tsx`, `Register.tsx`, `DemoPanel.tsx`(모드 전환 · 백업 불러오기)다.
- `#root` 전체에 Clarity 가림(`data-clarity-mask`)이 있다. 앱은 Beusable과 GTM(GA4 · Meta 픽셀)도 불러온다.

## Goals / Non-Goals

- 목표: 로그인 흐름을 시연하면서 입력값을 남기지 않는다.
- 제외: 실제 보안. 시연 계정은 화면과 코드에 공개된 값이고, 폼은 데이터를 보호하지 않는다.

## Decisions

### D1. 상태

`Member`에 선택 항목 `loggedOut?: true`를 더한다. 저장 키와 `joinedAt`의 뜻(값이 있으면 로그인)은 그대로다.

- 로그아웃: `{ joinedAt: null, loggedOut: true }`
- 처음 로그인 판단: `joinedAt`이 null이고 `loggedOut`이 없을 때. 이때만 `sign_up`을 보낸다.
- [처음 상태로 되돌리기]는 키를 지우므로 다시 처음 로그인이 된다.

### D2. 로그인 시트

`LoginSheet({ onSuccess, onClose })`를 만들고 `BottomSheet`를 쓴다. 한 번에 시트 하나만 보여 준다. 부모는 자기 시트 대신 `LoginSheet`를 그리고, 양 같은 입력 상태는 부모가 들고 있어 취소하면 그대로 돌아온다.

값이 맞으면 `onSuccess()`를 부르고, 부모가 기존 `join()` · `joinAndAdd()`로 저장과 하려던 일을 끝낸다. 저장에 실패하면 이전 시트로 돌아가고 기존 저장 실패 안내가 보인다.

### D3. 입력값 보호

- 값은 `LoginSheet`의 컴포넌트 상태에만 둔다. 닫으면 사라진다.
- 비밀번호는 `type="password"`, 두 입력란은 `autocomplete="off"`. 브라우저가 저장을 권할 수는 있다.
- `<form>`은 제출 기본 동작을 막아 주소나 네트워크로 값이 가지 않게 한다.
- 2026-12-29 로컬 확인: 표식 값을 넣고 로그인해 GA4 · Meta 픽셀 · Clarity(압축 해제) 요청에 입력값이 0건이었다. Beusable은 로컬에서 데이터를 보내지 않아 배포 사이트에서 확인한다. `[확인 필요]`

### D4. 화면

순서: 제목 "로그인" → 시연 계정 안내(`.notice`) → ID → 비밀번호 → 오류(`.field-error`, `role="alert"`) → [취소](`.btn-ghost`) · [로그인](`.btn-primary`).

열리면 ID에 커서를 두고, 오류는 `aria-describedby`로 입력란과 잇는다. 색은 `--color-primary` · `--color-danger` · `--color-text-sub`만 쓴다.

[로그아웃]은 패널의 "내 데이터" 구역에 `.btn-ghost`로 둔다.

### D5. 5대 상태

| 상태 | 화면 |
|---|---|
| Normal | 빈 폼과 시연 계정 안내 |
| Active | 입력 중 |
| Empty | 빈칸 안내 |
| Error | 맞지 않는 값, 저장 실패 |
| Loading | 해당 없음. 기기 안에서 바로 비교한다 |

## Mock 데이터 · localStorage

시연 계정 상수 `{ id: 'demo', password: 'demo1234' }`는 코드에 둔다. 새 저장 키는 없다.

## Risks / Trade-offs

- **진짜 비밀번호를 넣을 수 있다.** 시연 계정과 주의 문구를 폼 안에 보이고, 입력값을 남기지 않는다.
- **저장까지 한 단계가 늘어난다.** 계산은 로그인 없이 쓰게 두어 영향을 줄인다.
- **로그아웃해도 재고가 보인다.** 계정별로 데이터를 나누지 않기 때문이다. 로그아웃 안내에 적는다.
- **되돌리기:** `joinedAt`의 뜻이 그대로여서 코드만 되돌리면 된다.

## Figma 참조

- 로그인 화면 원본 없음 `[확인 필요]`. 기존 바텀시트 형식을 따른다.
