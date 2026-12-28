# Design — add-analytics-consent

## Context

- GTM 코드가 `index.html`과 `landing.html`의 `<head>`에 있어 화면을 열면 바로 실행된다.
- 앱(`/`)과 랜딩(`/landing`)은 주소의 출처가 같아 localStorage를 함께 쓴다. 코드는 서로 다른 진입점(`src/main.tsx`, `src/landing/mount.ts`)에서 시작한다.
- 설정 패널(`DemoPanel`)은 시연 모드와 내 냉장고 모드에서 모두 열린다.

## Goals / Non-Goals

- 목표: 동의하기 전에는 아무것도 보내지 않고, 고른 뒤에는 한 번만 묻는다.
- 제외: 이벤트 전송, 광고 태그, 처리방침 페이지.

## Decisions

### D1. 동의한 뒤에만 GTM을 불러온다

Google 동의 모드로 "거부" 상태를 알려 주는 방법도 있지만, GTM 자체는 먼저 불러온다. E2는 자동 수집까지 막는 결정이므로 **스크립트를 아예 불러오지 않는다.**

HTML의 GTM 코드와 `<noscript>`를 지우고 `src/analytics/gtm.ts`의 `loadGtm()`으로 옮긴다. 이미 불러왔으면 아무것도 하지 않는다. 앱과 랜딩이 같은 함수를 쓴다.

### D2. 동의 저장

키 `loop:v1:analytics-consent`, 값 `{ "choice": "granted" | "denied", "at": "2026-12-28" }`. 없거나 형식이 틀리면 고르지 않은 상태다.

`storage.ts`의 `read`는 값이 없을 때 기본값을 저장하고 `clearAll`은 `KEYS`를 모두 지운다. 둘 다 맞지 않으므로 `KEYS`에 넣지 않고 `src/analytics/consent.ts`에서 따로 읽고 쓴다. 저장에 실패하면 메모리에만 둔다.

### D3. 배너

- 앱은 React 컴포넌트, 랜딩은 `mount.ts`처럼 DOM으로 만든다. 문구 상수는 함께 쓴다.
- 위치는 앱 `.app-frame`의 맨 위, 랜딩 `<body>`의 맨 위다. 문서 흐름에 넣어 내용을 아래로 민다. 하단에 고정하면 결과 화면의 [안 살게요] · [샀어요]와 탭 바를 가린다.
- `role="region"`과 `aria-label="이용 기록 수집 동의"`를 붙인다. 초점을 빼앗지 않는다.
- 앱: 배경 `--color-surface`, 글자 `--color-text`, 두 버튼은 같은 너비의 `.btn btn-secondary`. [동의]만 강조하지 않는다. 랜딩은 랜딩 팔레트를 쓴다.

### D4. 철회

1. `denied`를 저장한다.
2. `window['ga-disable-<측정 ID>'] = true`로 이미 불러온 GA4를 멈춘다. 새로고침할 때 나가는 마지막 전송도 막기 위해서다.
3. Clarity와 Meta 픽셀에 동의 철회를 알리고, `_ga*` · `_fbp` · `_fbc` · `_clck` · `_clsk` 쿠키를 지운다.
4. `location.reload()`.

새로고침하면 결과 화면처럼 메모리에만 있는 내용은 사라진다. 드문 행동이므로 받아들인다.

다른 탭에서 철회하면 그 탭의 Clarity와 Meta 픽셀도 멈춰야 하므로, `storage` 이벤트를 받아 새로고침한다.

### D4-1. Clarity 가리기

`index.html`의 `#root`에 `data-clarity-mask="true"`를 붙인다. 안쪽 요소에도 모두 적용되고, 가린 글자는 Clarity로 전송되지 않는다(공식 문서). GTM이나 Clarity 설정을 바꿔도 유지되도록 콘솔이 아니라 코드에 둔다.

문서에 없는 것: 재료 그림, `aria-label`. 주소 경로도 가려지지 않아 시연 재고의 `/fridge/seed-egg`가 Clarity와 Meta에 남을 수 있다. 예시 데이터라 사용자 정보는 아니고, 사용자가 담은 재고의 ID는 무작위다.

### D5. 5대 상태

| 상태 | 화면 |
|---|---|
| Normal | 고른 뒤: 배너 없음 |
| Active | 고르기 전: 배너 |
| Error | 저장 실패: 이번 페이지에만 적용 |
| Loading · Empty | 해당 없음 |

## Mock 데이터 · localStorage

새 키는 `loop:v1:analytics-consent` 하나다. 시연 시나리오와 백업 형식은 바꾸지 않는다.

## Risks / Trade-offs

- **데이터가 줄어든다.** 동의한 사람만 남아 전체 방문자와 성향이 다를 수 있다. 보고할 때 "동의한 방문 기준"이라고 밝힌다.
- **기존 방문자에게도 배너가 보인다.** 동의를 받은 적이 없으므로 맞는 동작이다. 전에 만들어진 `_ga` 쿠키는 거부를 고르면 지운다.
- **첫 화면이 아래로 밀린다.** 랜딩 히어로의 CTA가 375px에서 첫 화면에 남는지 확인한다.
- **측정 ID를 코드에 적는다.** 페이지에 공개되는 값이라 비밀값이 아니다.
- **되돌리기:** HTML에 GTM 코드를 다시 넣고 배너를 뺀다.

## Figma 참조

- 배너 프레임은 등록된 목록에 없다. `[확인 필요]`
