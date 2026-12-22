# Proposal — add-gtm

## Why

Loop 배포 사이트(https://loop-seven-rosy.vercel.app/)에는 측정 코드가 없어 방문을 셀 수 없다. 사용자는 GA4를 쓰기로 했고(2026-12-22), 그 앞 단계로 Google Tag Manager(GTM) 설치를 요청했다.

## What Changes

- **GTM 설치**: `index.html`(앱)과 `landing.html`(랜딩)의 `<head>`와 `<body>`에 같은 Loop 전용 GTM 컨테이너 코드를 넣는다. (REQ-142)
- **프로젝트 규칙**: CLAUDE.md §4에서 외부 전송(서버 전송) 금지 문구를 삭제했다.

### 개발 범위 (Must)

REQ-142

### 제외 범위 (Won't)

- 결정 행동 이벤트 설계와 `dataLayer.push` 코드(REQ-138 보류)
- 재고 · 소비 기록을 GTM으로 보내는 코드
- 방문자 동의 배너
- GTM 컨테이너 · GA4 속성 만들기와 태그 게시(사용자가 콘솔에서 직접)
- `layout.html` 추가(Loop에는 쓰는 화면이 없음)

## 결정 사항

| ID | 항목 | 결정 | 상태 |
|---|---|---|---|
| G1 | 컨테이너 | Loop용 새 GTM 컨테이너 `GTM-5PM6TTZD`(계정 `Loop-GTM`)를 쓴다 | 사용자 확정 |
| G2 | 설치 위치 | `index.html`만으로 랜딩도 수집되면 `index.html`만 쓴다. 안 되면 다시 알린다 | 확인 결과 안 됨 → G4 |
| G3 | 외부 전송 | 금지 규칙 자체를 삭제한다. GA4를 사용한다 | 사용자 확정 |
| G4 | 랜딩 포함 | `index.html`과 `landing.html` 둘 다 넣는다. `/landing`은 `index.html`을 거치지 않고 `landing.html`을 바로 열기 때문 | 사용자 확정 |

## `[확인 필요]`

- **동의 방식**: 방문자 동의를 받을지 정하지 않았다(REQ-138).

## 참조 자료

- 사용자 요청 · 결정 2026-12-22 (G1 ~ G4)
- CLAUDE.md §4, REQ-130(랜딩 배포), REQ-138(GA4 보류)
- Notion(N-xx) · Figma(F-xx)에 측정 도구 기획 없음 `[확인 필요]`

## Capabilities

### New Capabilities

- `analytics`: 방문 측정 도구 설치

## Impact

- `index.html`, `landing.html`
- 화면 · 앱 데이터 · localStorage 변경 없음
