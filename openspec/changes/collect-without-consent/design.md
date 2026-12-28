# Design — collect-without-consent

## Context

- `src/analytics/`의 `track` · `sendPageView` · `initAnalytics`는 저장된 값이 `granted`일 때만 동작한다.
- 저장된 값은 `granted` · `denied` · 없음(`null`)이다. 없음은 배너에서 고르지 않은 사람이다.
- Beusable 코드는 `?url=`에 현재 주소를 넣어 스크립트를 불러온다. 시연 재고 상세 주소에는 `seed-egg`처럼 재료 이름이 있다.
- 앱의 글자 가림(`data-clarity-mask`)은 Clarity 전용이다.

## Decisions

### D1. "거부가 아니면 수집"

조건을 `=== 'granted'`에서 `!== 'denied'`로 바꾼다. 판정은 `consent.ts`의 `isCollecting()` 하나로 모은다. 저장 키와 형식을 그대로 쓰므로 이미 거부한 사람은 계속 꺼져 있다.

### D2. Beusable은 코드로 불러온다

받은 코드를 HTML에 그대로 붙이지 않고 `src/analytics/beusable.ts`가 같은 스크립트를 `<body>`에 한 번 추가한다. 그래야 끈 사람에게 불러오지 않고, `?url=`에 `cleanLocation`으로 정리한 주소를 넣을 수 있다. GTM과 같은 시점에 부른다. 처음 받은 스크립트가 `window.__beusablerumclient__.load`로 수집 스크립트를 이어 붙이므로 이 함수도 원본처럼 둔다.

`?url=`을 정리해도 불러온 스크립트가 주소나 화면 글자를 직접 읽을 수 있다. 배포 전에 실제 요청으로 확인하고, 재료 이름이나 재고 ID가 나가면 앱에서는 불러오지 않는다.

### D3. 끄기

끄면 GA4 · Clarity · Meta를 멈추고 쿠키를 지운 뒤 새로고침한다. Beusable은 새로고침 뒤 불러오지 않는 것으로 멈춘다. 확인된 Beusable 쿠키가 있으면 `clearCookies`에 더한다.

기기에 저장하지 못하면 새로고침할 때 다시 켜진다. 이때는 새로고침하지 않고 세 도구를 멈춘 채, 다음에 열면 다시 켜진다고 알린다. Beusable은 이 페이지를 닫을 때까지 멈추지 못할 수 있다.

### D4. 배너 삭제

`ConsentBanner.tsx`, 랜딩의 `mountConsent`, `CONSENT_TEXT`와 배너 스타일을 지운다.

## Mock 데이터 · localStorage

새 키와 mock 데이터는 없다. 새 화면과 컬러 토큰도 없다.

## Risks / Trade-offs

- **방문자가 모르는 사이에 수집된다.** 배너가 없어 설정과 랜딩의 안내를 읽어야 알 수 있다. 법적 요건은 `[확인 필요]`다.
- **개발 환경의 기록이 섞인다.** 로컬에서도 바로 전송된다. 개발 중에는 스위치를 끈다.
- **랜딩만 본 사람은 앱 설정까지 가야 끌 수 있다.**
- **되돌리기:** 판정 조건과 배너를 되살리면 된다.
