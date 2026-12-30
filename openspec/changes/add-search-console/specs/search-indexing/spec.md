# search-indexing — delta (add-search-console)

## ADDED Requirements

### Requirement: 소유권 인증 파일
`REQ-143` · 근거: 사용자 요청 2026-12-23, N-12 미션 03

사이트는 Search Console이 발급한 HTML 인증 파일을 사이트 최상위 주소에서 발급받은 이름과 내용 그대로 제공해야 한다(SHALL). 소유권을 확인한 뒤에도 이 파일을 계속 제공해야 한다(SHALL). 계정마다 다른 파일이 발급되면 발급받은 파일을 모두 제공해야 한다(SHALL).

#### Scenario: 인증 파일 주소를 열 때
- **GIVEN** 인증 파일이 들어간 사이트가 배포됐다
- **WHEN** 로그인하지 않은 방문자가 `/<인증 파일 이름>`을 연다
- **THEN** 앱 화면이 아니라 발급받은 파일과 같은 `google-site-verification` 내용이 보인다

#### Scenario: 인증 파일이 배포에 빠졌을 때
- **GIVEN** 인증 파일이 빌드 결과에 없다
- **WHEN** `/<인증 파일 이름>`이 상태 코드 200과 앱 화면으로 응답한다
- **THEN** 배포 확인은 실패로 기록하고, 소유권 확인을 진행하지 않는다

### Requirement: 네이버 소유 확인 파일
`REQ-174` · 근거: 사용자 요청 2026-12-30

사이트는 네이버 서치어드바이저가 발급한 HTML 확인 파일을 사이트 최상위 주소에서 발급받은 이름과 내용 그대로 제공해야 한다(SHALL). 소유를 확인한 뒤에도 이 파일을 계속 제공해야 한다(SHALL).

#### Scenario: 네이버 확인 파일 주소를 열 때
- **GIVEN** 네이버 확인 파일이 들어간 사이트가 배포됐다
- **WHEN** 로그인하지 않은 방문자가 `/<네이버 확인 파일 이름>`을 연다
- **THEN** 앱 화면이 아니라 발급받은 파일과 같은 `naver-site-verification` 내용이 보인다

### Requirement: 사이트맵과 수집 안내
`REQ-144` · 근거: 사용자 요청 2026-12-23, N-13 PART 4, N-14 미션 04

사이트는 `/sitemap.xml`에서 `https://loop-seven-rosy.vercel.app/`와 `https://loop-seven-rosy.vercel.app/landing` 두 주소만 담은 사이트맵을 제공해야 한다(SHALL). `/robots.txt`는 모든 수집을 허용하고 사이트맵의 전체 주소를 안내해야 한다(SHALL). 재고 등 앱 내부 화면의 주소를 사이트맵에 넣어서는 안 된다(SHALL NOT).

#### Scenario: 사이트맵을 열 때
- **GIVEN** 사이트맵이 들어간 사이트가 배포됐다
- **WHEN** 검색엔진이 `/sitemap.xml`을 연다
- **THEN** 앱 화면이 아닌 올바른 XML이 응답하고, 두 주소만 전체 주소로 들어 있다

#### Scenario: robots.txt를 열 때
- **GIVEN** robots.txt가 들어간 사이트가 배포됐다
- **WHEN** 검색엔진이 `/robots.txt`를 연다
- **THEN** 앱 화면이 아닌 텍스트가 응답하고, 전체 수집 허용과 사이트맵 주소가 들어 있다

#### Scenario: 기존 화면을 열 때
- **GIVEN** 인증 파일, 사이트맵, robots.txt가 들어간 사이트가 배포됐다
- **WHEN** 사용자가 `/`, `/fridge`, `/landing`을 연다
- **THEN** 이전과 같은 앱 화면과 랜딩 페이지가 열린다
