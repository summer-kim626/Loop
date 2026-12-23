# Design — add-search-console

## Context

- Vercel은 `npm run build` 결과인 `dist/`만 배포한다. Vite는 `public/`의 파일을 이름과 내용 그대로 `dist/` 최상위에 복사한다.
- `vercel.json`은 `/landing`을 `landing.html`로, 나머지 주소를 `index.html`로 보낸다. 실제 파일이 있으면 그 파일이 먼저 응답한다. 랜딩 이미지(`public/landing/`)도 이 방식으로 제공한다.
- 2026-12-23 배포 사이트 확인: `/robots.txt`와 `/sitemap.xml`은 파일이 없는데도 200과 앱 HTML을 응답한다. `/`와 `/landing`에는 `noindex`가 없다.
- 화면 변경이 없어 Figma 프레임, 컬러 토큰, 5대 상태는 해당 없음.

## Decisions

### D1. 세 파일 모두 `public/`에 두기

빌드 설정과 `vercel.json`을 바꾸지 않는다. 인증 파일은 이름 변경, 줄바꿈 정리, 서식 정리를 하지 않는다. 인증 파일은 누구나 여는 공개 파일이라 비밀값이 아니다.

### D2. 사이트맵은 고정 파일로 두기

주소가 두 개뿐이라 생성 도구를 추가하지 않는다. 수정일(`lastmod`)은 관리하지 않으므로 넣지 않는다.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://loop-seven-rosy.vercel.app/</loc></url>
  <url><loc>https://loop-seven-rosy.vercel.app/landing</loc></url>
</urlset>
```

### D3. robots.txt

```txt
User-agent: *
Allow: /

Sitemap: https://loop-seven-rosy.vercel.app/sitemap.xml
```

### D4. 상태 코드가 아니라 내용으로 확인하기

파일이 빠져도 200이 나오므로, 배포 확인은 응답 본문을 `public/`의 파일과 비교한다.

### D5. 데이터

새 mock 데이터와 localStorage 키는 없다.

## Risks

- 사이트맵에 없는 앱 내부 화면도 Google이 링크로 발견해 색인할 수 있다. 재고 데이터는 각 기기에만 있어 Google에 보이지 않는다.
- `/landing`과 `/landing.html`은 같은 내용이다. Google이 대표 주소를 다르게 고르면 canonical 태그를 별도 change로 검토한다.
- 도메인을 바꾸면 사이트맵과 robots.txt의 주소를 고치고 새 속성을 등록해야 한다.
- 인증 파일을 지우면 소유권 확인이 풀릴 수 있다.
