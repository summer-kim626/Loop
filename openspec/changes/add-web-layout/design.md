# Design — add-web-layout

## Context

- 모든 화면은 `App.tsx`의 `.app > .app-frame`(최대 440px) 안에 그려지고, 하단 탭(`TabBar`) · 하단 CTA(`.cta-bar`) · 바텀시트(`.sheet`) · 토스트가 `--app-max: 440px`에 맞춰 `position: fixed`로 가운데 정렬된다.
- Figma(F-01 · F-02)에는 웹 프레임이 없다 `[확인 필요]`. 배치는 기존 모바일 화면의 정보 위계를 그대로 넓힌다.

## Goals / Non-Goals

**Goals:** 같은 컴포넌트 · 같은 DOM 순서로 너비에 따라 모바일 / 레일 / 사이드바 3단계 배치. 기능 · 데이터 변경 없음.

**Non-Goals:** 웹 전용 화면, 새 컬러 · 폰트, 다크 모드.

## Decisions

### D1. 브레이크포인트

| 이름 | 너비 | 내비게이션 | 본문 |
|---|---|---|---|
| mobile | < 768px | 하단 탭(지금) | 화면 너비 꽉 채움(440px 제한 없앰) |
| rail | 768 ~ 1023px | 왼쪽 레일 88px | 한 단, 최대 720px |
| web | ≥ 1024px | 왼쪽 사이드바 232px | 화면별 2단(D4), 최대 1120px |

CSS 미디어 쿼리만 쓴다(JS 너비 감지 없음). 그래서 SSR · 정적 빌드 · 테스트(jsdom)에 영향이 없다.

### D2. 내비게이션은 하나의 `<nav>`

하단 탭과 사이드바를 따로 그리지 않고 `TabBar` 하나를 CSS로 바꾼다. 같은 버튼이 두 번 생기면 스크린리더가 메뉴를 두 번 읽고, 테스트에서 이름이 겹친다. `aria-label`은 "하단 메뉴" → **"주 메뉴"**로 바꾼다(웹에서는 하단이 아님).

- 사이드바 로고 "LOOP"는 장식이므로 `nav::before`의 CSS 글자로 넣는다(헤더 로고와 DOM 텍스트가 겹치지 않게). 768px 이상에서는 헤더 로고를 숨겨 로고가 한 번만 보인다(REQ-110).
- 현재 메뉴: 사이드바에서 `--color-primary-soft` 배경 + `--color-primary` 글자 + 굵게. 모바일은 지금처럼 글자색만.

### D3. 셸 구조

```
.app (grid: [nav] [main])
 ├─ nav.tabbar      ← 768+ : position sticky, 높이 100dvh
 └─ .app-frame      ← 본문 열. 헤더 · main.page · .cta-bar
```

- `.app`은 768px 이상에서 `grid-template-columns: var(--nav-w) 1fr`. `TabBar`를 `.app-frame` 앞으로 옮겨 DOM 순서가 화면 순서와 같게 한다(키보드 Tab 순서: 메뉴 → 본문). 모바일에서는 `position: fixed; bottom: 0`이라 화면 위치는 그대로다.
- `.page`는 `max-width`(rail 720 · web 1120)와 `margin-inline: auto`.
- `.cta-bar`는 768px 이상에서 `position: sticky; bottom: 0`으로 본문 열 아래에 붙고, 안쪽 너비는 `.page`와 같게 맞춘다.
- 바텀시트 `.scrim`은 768px 이상에서 `align-items: center`, `.sheet`는 최대 520px · 네 모서리 둥글게 · 손잡이(`.sheet-grip`) 숨김.
- 토스트는 웹에서 하단 탭이 없으므로 `bottom: 32px`, 본문 열 가운데(`left: calc(50% + var(--nav-w) / 2)`).

### D4. 화면별 2단 (≥ 1024px)

DOM 순서를 바꾸지 않고 묶음 요소만 더한다(1024px 미만에서는 `display: contents`라 배치 영향 없음). 2단 그리드는 `align-content: start`로 행이 화면 높이만큼 늘어나지 않게 한다.

| 화면 | 묶음 | 배치 |
|---|---|---|
| Home | `.home-main`(인사 · 카드 · 요약) / `.home-side`(기한 임박) | `grid-template-columns: 1.15fr 1fr`, 오른쪽 위 정렬 |
| Result | `.result-main`(안내 · 질문과 답 · 답 · 결정) / `.result-side`(근거 · 레시피 · 더 궁금한 점) | `5fr 6fr`, 왼쪽 `position: sticky; top: 72px` |
| FridgeDetail | 묶음 없음(자식이 하나씩이라 grid 위치만 지정) | 재고 카드(1열 1행) · 버튼(1열 2행) / 레시피(2열, 2행 걸침) |
| Fridge | 묶음 없음 | `.lot-grid`를 `repeat(auto-fill, minmax(200px, 1fr))` |
| SimulateInput · Analyzing · ErrorPage | `.page.narrow` | 최대 720px |

결과 화면의 질문과 답(`.qa`) · 안내는 지금 DOM에서 답보다 앞에 있으므로 왼쪽 열 맨 위에 둔다(순서 유지).

### D5. 사용하는 컬러 토큰

`--color-bg`(본문 영역 · 넓은 화면 여백), `--color-surface`(사이드바 · 대화상자), `--color-primary` / `--color-primary-soft`(현재 메뉴), `--color-border`(사이드바 오른쪽 선), `--color-text` · `--color-text-sub`(메뉴 글자). 새 HEX 없음.

### D6. mock 데이터 · localStorage

변경 없음.

## Risks / Trade-offs

- `display: contents`는 일부 오래된 브라우저에서 접근성 트리 버그가 있었다 → 묶음 요소는 `div`(의미 없음)로만 쓰고 그 안의 `section` 제목 구조는 그대로 둔다.
- 결과 왼쪽 열 sticky는 왼쪽 내용이 화면보다 길면 아래가 잘려 보일 수 있다 → `max-height` 대신 `align-self: start`만 주고, 왼쪽이 화면보다 길면 sticky가 자연스럽게 스크롤된다(top 기준).
