# Design — add-landing-page

## Context

- 앱은 Vite 단일 페이지(`index.html` → `src/main.tsx`)이고, Vercel은 `npm run build` 결과 `dist/`를 올린다. `vercel.json`은 모든 경로를 `/index.html`로 리라이트한다(앱 라우팅용).
- 랜딩 페이지는 React 없이 HTML · CSS만 쓰는 정적 페이지다. 앱 번들과 섞이지 않는다.
- Figma 프레임 없음 `[확인 필요]`. 시안은 `marketing/landing/landing design.jpg`.

## Goals / Non-Goals

**Goals:** 랜딩 페이지와 이미지가 배포 결과에 들어가 `/landing`에서 보이게 한다. 앱 동작 변경 없음.

**Non-Goals:** 랜딩을 앱 첫 화면으로 바꾸기, 랜딩을 React로 옮기기, 이미지 최적화(WebP 등).

## Decisions

### D1. 루트 `landing.html` + Vite 멀티 페이지 입력

`vite.config.ts`의 `build.rollupOptions.input`에 `index.html`과 `landing.html`을 둔다. Vite는 HTML 입력의 위치를 그대로 출력 경로로 쓰므로, `src/landing.html`로 두면 `dist/src/landing.html`이 된다. 그래서 루트로 옮긴다. 개발 서버에서는 `/landing.html`로 열린다.

### D2. 이미지는 `public/landing/`

`public/`은 빌드 때 `dist/`로 그대로 복사된다. `marketing/landing/loop-asset-set/`에서 실제로 쓰는 14개(이미지 13 + 파비콘 `loop-symbol.png`)만 복사하고, 원본 세트 · zip · 카드 합본 이미지는 `marketing/`에 남긴다. 경로는 `/landing/<폴더>/<파일>` 절대 경로라 어떤 주소(`/landing`, `/landing.html`)에서 열어도 깨지지 않는다.

### D3. `vercel.json` 리라이트

Vercel은 실제 파일(`/landing.html`, `/landing/*.png`)을 리라이트보다 먼저 내준다. 확장자 없는 `/landing`은 파일이 아니므로 전체 리라이트보다 앞에 `{"source": "/landing", "destination": "/landing.html"}`을 둔다. `/landing/` 아래 이미지 경로는 실제 파일이라 영향이 없다.

### D4. 색 · 폰트

- 폰트: Pretendard(앱과 같은 CDN CSS).
- 랜딩은 시안의 진한 초록 배경을 쓰므로 페이지 안에서만 쓰는 CSS 변수(`--green-800` 등)를 `:root`에 둔다. 앱 토큰 파일(`src/styles/tokens.css`)은 건드리지 않는다.
- CTA 배경은 CLAUDE.md `--color-primary`(`#147A52`, 흰 글자 약 5.3:1)를 쓴다. 시안의 밝은 초록(Figma `#1F9D6B` 계열)은 흰 글자 대비가 AA에 못 미쳐 CTA에 쓰지 않는다(CLAUDE.md §3).
- 진한 초록 위 강조 글자(`#3FD47F`)와 보조 글자(`#D5E4D9`)는 배경(`#0F3D20`) 대비 4.5:1 이상.

### D5. 상태

정적 페이지라 Loading · Empty · Error 데이터 상태가 없다. 이미지가 없을 때는 장식 이미지가 `alt=""`라 문구 흐름이 깨지지 않는다(REQ-131). localStorage · mock 데이터를 쓰지 않는다.

## Risks

- Vercel이 실제 파일을 리라이트보다 먼저 주는 동작은 문서 기준이다. 배포 후 `/landing` · `/landing.html` · 이미지 1개를 직접 열어 확인한다(tasks 3.2).
