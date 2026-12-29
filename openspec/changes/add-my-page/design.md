# Design — add-my-page

## Context

- `TabBar`가 마이 메뉴에서 토스트를 띄운다. `LoginSheet`는 성공했을 때 할 일을 `onSuccess`로 받는다.
- 홈의 재료 수는 `freshKinds()`, 이번 주 횟수는 `countThisWeek()`로 센다.
- 시연 데이터를 비우는 `startEmpty()`는 사기 전 확인 초안을, `setMode()`는 재고 등록 목록을 함께 지운다.

## Goals / Non-Goals

- 목표: 계정과 요약을 한 화면에 보이고, 로그인하지 않은 사용자를 로그인으로 잇는다.
- 제외: 아낀 금액, 설정 이동.

## Decisions

### D1. 로그인 팝업

팝업은 `TabBar`가 연다. 마이 메뉴를 누르면 로그인 여부를 보고 `/my`로 이동하거나 `LoginSheet`를 그린다. 팝업은 `nav` 밖에 그려 화면 전체를 덮는다. `LoginSheet`에 `notice` 자리를 더해 시연 모드 안내(`LoginNotice`)를 넣는다.

`/my`는 로그아웃 상태이면 `<Navigate to="/" replace state={{ login: true }} />`로 보내고, `TabBar`가 이 값을 보고 팝업을 한 번 연 뒤 값을 지운다. 새로고침해도 다시 열리지 않는다.

### D2. 로그인 처리

`loginOnly()`를 `membership.ts`에 만든다. `join()`에 성공하고 시연 모드이면 작성 중인 두 초안을 보관한 뒤 `startEmpty()`를 부르고 되돌려 놓는다. 내 냉장고 모드이면 `join()`만 한다. 처음 로그인이면 `sign_up`을 `my_page`로 보낸다.

### D3. 로그아웃 순서

로그아웃하면 `/my`의 보호 규칙(D1)이 팝업을 열 수 있다. [로그아웃]은 이동이 끝난 뒤에도 팝업 요청이 남지 않게 처리하고, 테스트로 "홈으로 이동 · 팝업 없음"을 확인한다. 이동은 `replace`로 해서 뒤로 가도 마이페이지가 기록에 남지 않는다.

### D4. 화면

- 제목 "마이페이지" → ID 카드 → "요약" 카드 2개 → [로그아웃](`.btn-ghost`).
- 요약은 홈의 `.metric`을 2열로 쓴다. 확인 횟수는 버튼이 아니라 글자로 둔다.
- ID는 `DEMO_ACCOUNT.id`에서 읽는다. 로그인할 수 있는 계정이 하나라 ID를 저장하지 않는다.
- 색은 `--color-surface` · `--color-text` · `--color-text-sub`만 쓴다. 768px 이상은 `.page.narrow` 너비를 따른다.

### D5. 5대 상태

| 상태 | 화면 |
|---|---|
| Normal | ID와 요약 |
| Active | 메뉴 강조, 로그인 팝업 |
| Empty | 0과 0회 |
| Error | 로그인 저장 실패 안내 |
| Loading | 해당 없음. 기기에서 바로 읽는다 |

## Mock 데이터 · localStorage

새 키는 없다. `loop:v1:inventory` · `decisions` · `member`를 읽는다.

## Risks / Trade-offs

- **시연 모드에서 로그인하면 요약이 0으로 시작한다.** M3의 결과다. 발표에서 값을 보여 주려면 로그인한 뒤 재료를 담거나, 시연 모드로 바꿔 예시를 채운다.
- **전체 누적은 이 기기의 기록만 센다.** 기록을 지우거나 백업을 불러오면 숫자가 바뀐다.
- **되돌리기:** 저장 형식이 그대로여서 코드만 되돌리면 된다.

## Figma 참조

- 마이 화면 원본 없음 `[확인 필요]`. 홈 요약 카드 형식을 따른다.
