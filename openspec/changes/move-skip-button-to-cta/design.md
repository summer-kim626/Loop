# Design — move-skip-button-to-cta

## Context

- [이번엔 안 살게요]는 `Result.tsx`의 `.decide` 구역에 있고 `aria-pressed` 토글이다. [샀어요, 냉장고에 담기]는 `.cta-bar`에 있다.
- 결정은 `recordDecision`이 `loop:v1:decisions`에 저장한다. 홈의 "사기 전 확인" 횟수가 이 값을 쓴다.

## Goals / Non-Goals

- 목표: 두 결정을 같은 줄에 두고, 안 사기를 확인받아 기록하고 끝낸다.
- 제외: GA4 연동, 기록 되돌리기, 저장 형식 변경.

## Decisions

### D1. 배치

`.cta-bar` 안에 `.decide-actions` 묶음을 둔다. `display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 7fr); gap: 8px`. 비율은 간격을 뺀 너비로 계산한다.

| 화면 | 묶음 너비 | [안 살게요] | [샀어요, 냉장고에 담기] |
|---|---|---|---|
| 320px | 288px | 84px | 196px |
| 375px | 343px | 약 100px | 약 235px |
| 768 ~ 1023px | 본문 너비 | 30% | 70% |
| 1024px 이상 | 440px, 오른쪽 정렬 | 약 130px | 약 302px |

1024px 이상의 `.page.result + .cta-bar > .btn` 규칙(최소 220px)은 비율을 깨므로 없앤다.

### D2. 모양

- 두 버튼 모두 `.btn`(높이 52px, 글자 16px, 같은 모서리)을 쓴다.
- [안 살게요]: `--color-surface` 배경, `--color-text` 글자, `--color-border` 테두리. 좌우 여백은 8px로 줄인다.
- [샀어요, 냉장고에 담기]: `--color-primary` 그대로. 메인 CTA는 하나만 둔다.
- 화면 순서와 키보드 순서는 [안 살게요] → [샀어요, 냉장고에 담기]다.

### D3. 확인 팝업과 확인 뒤 순서

기존 `BottomSheet`를 쓴다. 모바일은 아래에서 올라오는 시트, 768px 이상은 가운데 대화상자다. 재고 빼기 · 등록 나가기 확인과 같은 형식이다.

- 제목: "{재료} {양}, 안 살까요?" / 설명: "안 사기로 기록하고 입력한 내용은 지워요."
- 왼쪽 [취소](`.btn-ghost`), 오른쪽 [네, 안 살게요](`.btn-primary`). 삭제가 아니므로 `--color-danger`는 쓰지 않는다.
- 팝업을 연 것만으로는 기록하지 않는다.

[네, 안 살게요]를 누르면:

`recordDecision(…, 'skip')` → `clearDraft()` → `session.shown = null` → 토스트 → `navigate('/simulate', { replace: true })`

- 토스트는 라우트 밖 `ToastProvider`가 그리므로 이동한 뒤에도 2초간 보인다. 이동을 늦추지 않는다.
- `session.shown`을 비우므로 뒤로 가도 결과가 다시 열리지 않는다.
- 저장에 실패하면 기존 `StorageErrorNotice`가 안내한다.

### D4. 없애는 것

`.decide` 구역, `.skip-btn` · `.decide-done` · `.decide-note` 스타일, `removeDecision`. 다른 곳에서 쓰지 않는지 확인하고 지운다.

### D5. 5대 상태

| 상태 | 화면 |
|---|---|
| Normal | 두 버튼 |
| Active | [안 살게요]를 누르면 확인 팝업 |
| Empty | 0끼 결과에서도 두 버튼 그대로 |
| Error | 저장 실패 안내 후 이동 |
| Loading | 해당 없음. 저장이 즉시 끝난다 |

## Mock 데이터 · localStorage

새 키와 mock 데이터는 없다. `loop:v1:decisions`에 쓰고 `loop:v1:draft`를 지운다.

## Risks / Trade-offs

- **안 사기에 한 단계가 더 든다.** 실수는 줄지만 팝업에서 그만두는 사용자가 생길 수 있다. GA4 이벤트를 설계할 때 버튼 클릭과 확인을 나눠 볼지 정한다.
- **확인한 뒤에는 되돌릴 수 없다.** 다시 분석해 담으면 "안 샀어요"와 "샀어요"가 1건씩 남아 안 사기 횟수가 실제보다 많을 수 있다. GA4 지표를 설계할 때 고려한다.
- **기기 내 기록만으로는 전체 사용자를 집계할 수 없다.** GA4 연동 전까지의 한계다.
- **되돌리기:** 저장 형식이 그대로여서 코드만 되돌리면 된다.

## Figma 참조

- F-01 `4:88` CTA Bar: https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/?node-id=4-88 (2026-12-22 구조 조회)
