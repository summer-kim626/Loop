# landing-page — delta (add-landing-page)

## ADDED Requirements

### Requirement: 랜딩 페이지 배포
`REQ-130` · 근거: 사용자 요청 2026-12-16, CLAUDE.md §4(정적 빌드 · Vercel)

`npm run build`는 앱(`index.html`)과 함께 랜딩 페이지(`landing.html`)를 `dist/`에 만들어야 한다(SHALL). 배포된 사이트에서 `/landing.html`과 `/landing`은 랜딩 페이지를 보여야 하고(SHALL), 그 밖의 경로는 지금처럼 앱을 보여야 한다(SHALL).

#### Scenario: 빌드 결과
- **GIVEN** 저장소를 막 받았다
- **WHEN** `npm run build`를 실행한다
- **THEN** 에러 없이 끝나고 `dist/index.html`과 `dist/landing.html`이 모두 생긴다

#### Scenario: 랜딩 주소로 열기
- **GIVEN** Vercel에 배포됐다
- **WHEN** 사용자가 `/landing`으로 접속한다
- **THEN** 앱이 아니라 랜딩 페이지가 열린다

#### Scenario: 앱 경로는 그대로
- **GIVEN** Vercel에 배포됐다
- **WHEN** 사용자가 `/fridge`처럼 앱 경로로 접속한다
- **THEN** 지금처럼 앱이 열린다

### Requirement: 랜딩 에셋 배포
`REQ-131` · 근거: `marketing/landing/loop-asset-set/`, 사용자 요청 2026-12-16

랜딩 페이지의 이미지는 `public/landing/` 아래 파일을 `/landing/...` 절대 경로로 불러와야 한다(SHALL). 빌드 결과에 이 파일들이 그대로 복사돼, 배포된 페이지에서 모든 이미지가 깨지지 않고 보여야 한다(SHALL).

#### Scenario: 이미지 표시
- **GIVEN** 빌드한 `dist/`를 정적 서버로 연다
- **WHEN** `/landing.html`을 연다
- **THEN** 이미지 13개가 모두 불러와지고 깨진 이미지가 없다

#### Scenario: 이미지 경로 오류
- **GIVEN** 이미지 파일 하나가 `public/landing/`에 없다
- **WHEN** 페이지를 연다
- **THEN** 장식 이미지는 빈 대체 글(`alt=""`)이라 글이 보이지 않고, 문구 · CTA는 그대로 읽힌다

### Requirement: 랜딩 페이지 구성
`REQ-132` · 근거: `marketing/landing/landing design.jpg`, CLAUDE.md §1 · §3

랜딩 페이지는 시안의 4개 구역을 시안 문구대로 보여야 한다(SHALL): ① 히어로(로고 · 제목 "사기 전에, 몇 끼가 되는지 먼저" · 설명 · CTA · "가입 없이 바로 쓸 수 있어요" · 폰 예시: 당근 1개 · 약 3끼 · 당근 샐러드) ② "이런 순간 있었나요?" 공감 카드 3개 ③ "이렇게 계산해요" 3단계와 "내 기록은 내 기기에만" 안내 ④ 마무리 문구와 CTA. CTA [Loop로 계산해 보기]는 앱 첫 화면(`/`)으로 이동해야 한다(SHALL). 860px 이하에서는 한 열로 쌓이고 가로 스크롤이 없어야 한다(SHALL NOT 가로 스크롤). CTA 글자와 배경 대비는 WCAG AA를 지켜야 한다(SHALL).

#### Scenario: 데스크톱에서 열기
- **GIVEN** 브라우저 너비가 1200px이다
- **WHEN** 랜딩 페이지를 연다
- **THEN** 히어로는 글 왼쪽 · 폰 예시 오른쪽 2단이고, 공감 카드 3개와 3단계가 가로로 나란히 보인다

#### Scenario: 모바일에서 열기
- **GIVEN** 브라우저 너비가 375px이다
- **WHEN** 랜딩 페이지를 연다
- **THEN** 모든 구역이 한 열로 쌓이고 가로 스크롤이 없다

#### Scenario: CTA로 앱 열기
- **GIVEN** 사용자가 랜딩 페이지에 있다
- **WHEN** [Loop로 계산해 보기]를 누른다
- **THEN** 앱 첫 화면(`/`)이 열린다
