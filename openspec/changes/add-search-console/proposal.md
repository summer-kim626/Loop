# Proposal — add-search-console

## Why

Loop 배포 사이트(https://loop-seven-rosy.vercel.app/)를 Google Search Console에 등록하려고 한다(사용자 요청 2026-12-23). 등록하려면 소유권 인증 파일이 사이트 주소에서 열려야 하고, 검색에 보일 주소를 알리는 사이트맵이 필요하다. 지금은 둘 다 없고, 없는 파일 주소도 앱 화면(HTML)으로 응답한다.

## What Changes

- **소유권 인증 파일**: Search Console에서 받은 HTML 인증 파일을 `public/`에 그대로 넣는다. (REQ-143)
- **사이트맵**: `/`와 `/landing` 두 주소를 담은 `public/sitemap.xml`을 만든다. (REQ-144)
- **robots.txt**: 수집을 허용하고 사이트맵 위치를 알리는 `public/robots.txt`를 만든다. (REQ-144)

- **네이버 소유 확인 파일**: 네이버 서치어드바이저에서 받은 HTML 확인 파일을 `public/`에 그대로 넣는다. (REQ-174, 2026-12-30 추가)
- **검색 결과 문구**: `/`와 `/landing`의 페이지 제목과 설명을 서로 다르게 바꾼다. (REQ-175, 2026-12-30 추가)

### 개발 범위 (Must)

REQ-143, REQ-144, REQ-174, REQ-175

### 제외 범위 (Won't)

- Search Console 색인 요청(사용자가 콘솔에서 직접). 소유권 [확인]과 사이트맵 제출은 C6에 따라 진행한다
- 색인 · 검색 노출 · 순위 보장
- 페이지 본문의 검색어 최적화, 앱 화면별로 다른 제목
- 대표 주소(canonical) 태그, 앱 내부 화면의 `noindex`
- 네이버 서치어드바이저의 소유 확인 · 사이트맵 제출 · 수집 요청(AI 도구로 접속할 수 없어 사용자가 직접)
- 화면 · 앱 데이터 · localStorage 변경

## 결정 사항

| ID | 항목 | 결정 | 상태 |
|---|---|---|---|
| C1 | 속성 유형 | URL 접두어 `https://loop-seven-rosy.vercel.app/` (N-12 미션 03) | 사용자 확정 (2026-12-23) |
| C2 | 소유권 확인 방법 | HTML 파일 (N-12 미션 03) | 사용자 확정 (2026-12-23) |
| C3 | 파일 위치 | `public/`. Vite 빌드 결과인 `dist/`만 배포되기 때문 | 사용자 확정 (2026-12-23) |
| C4 | 사이트맵 주소 | `/`, `/landing` 두 개. 개인 재고를 다루는 앱 내부 화면은 넣지 않는다 | 사용자 확정 (2026-12-23) |
| C5 | robots.txt | 전체 수집 허용 + 사이트맵 위치 안내 | 사용자 확정 (2026-12-23) |
| C6 | 인증 파일 추가 | 현재 계정용 파일을 추가하고 기존 파일은 그대로 둔다. 콘솔의 소유권 [확인]과 사이트맵 제출은 사용자 승인에 따라 AI가 진행한다 | 사용자 확정 (2026-12-30) |
| C7 | 네이버 등록 | 제외 범위에서 빼고 HTML 파일로 소유를 확인한다. 사이트맵과 robots.txt는 기존 파일을 함께 쓴다 | 사용자 요청 (2026-12-30) |
| C8 | 검색 결과 문구 | 제목은 "살까말까 · 서비스가 하는 일", 설명은 할 수 있는 일과 행동 안내. 없는 기능(AI · 상품 판매)은 쓰지 않는다. 문구는 search-indexing 명세를 따른다 | 사용자 확정 (2026-12-30) |

## `[확인 필요]`

없음. 인증 파일 `google06a27e202a41b976.html`은 2026-12-23에 사용자가 전달했다. 2026-12-30에 콘솔이 현재 계정용으로 다른 파일 `googleb46b78c6a907335b.html`을 요구해 추가했다. 기존 파일이 발급된 계정은 확인하지 못했다.

## 참조 자료

- 사용자 요청 2026-12-23
- N-12 DAY 1 워크북 미션 03: https://app.notion.com/p/0cab77b04961824d808a817dcdffab2c
- N-13 DAY 2 이론 가이드 PART 4: https://app.notion.com/p/1ccb77b0496183ea940601dd00e1bb80
- N-14 DAY 2 워크북 미션 04: https://app.notion.com/p/7f8b77b049618217a85c81903383fe89
- N-12 ~ N-14는 실습 교안이며 Loop 기획 원본이 아니다. Loop 기획 원본의 검색 등록 요구사항은 이번에 따로 조회하지 않았다.
- REQ-130(랜딩 배포)

## Capabilities

### New Capabilities

- `search-indexing`: 검색엔진 소유권 확인과 수집 안내 파일

## Impact

- `public/google06a27e202a41b976.html`, `public/googleb46b78c6a907335b.html`, `public/naver4a63dd5c902d41425d37adafb455acee.html`, `public/sitemap.xml`, `public/robots.txt`
- `index.html` · `landing.html`의 `<title>`과 설명 메타 태그 (REQ-175)
- `vercel.json` · `src/` 변경 없음
