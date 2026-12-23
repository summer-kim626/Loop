# 프로젝트 기획 자료 원본 (Single Source of Truth)

> 모든 스펙 · 디자인 · 구현 판단의 근거가 되는 원본 목록이다.
> 스펙·RTM에서는 **소스 ID**(예: `N-05`, `F-02`)로 인용한다.
> 새 원본이 생기면 여기에 먼저 등록한다.

## 1. Notion — 서비스 기획

| ID | 구분 | 문서명 (Notion 제목) | 링크 |
|---|---|---|---|
| N-00 | 프로젝트 메인 페이지 | 실습 | https://app.notion.com/p/429db552eeff808fb725f60b6b96e0a1?source=copy_link |
| N-01 | 문제 정의 및 사용자 리서치 | Day 01. 서비스 기획 및 시장 분석 | https://app.notion.com/p/Day-01-424db552eeff80d495a4c63247c4a95b?source=copy_link |
| N-02 | 문제 정의 및 사용자 리서치 | Day 02. 고객 페르소나, 설문 및 인터뷰 | https://app.notion.com/p/Day-02-425db552eeff80b59eb5d1b7bc52408e?source=copy_link |
| N-03 | 문제 정의 및 사용자 리서치 | Day 03. POV | https://app.notion.com/p/Day-03-POV-425db552eeff80299868e7e2dc556157?source=copy_link |
| N-04 | PRD & 서비스 정책서 | Day 04. AI 적용 판단과 사업성 점검 | https://app.notion.com/p/Day-04-AI-429db552eeff8003aa51fd15e3584bfd?source=copy_link |
| N-05 | PRD & 서비스 정책서 | Day08. prd | https://app.notion.com/p/Day08-prd-435db552eeff80038d2cfb4230b5d6a8?source=copy_link |
| N-06 | IA & 사용자 시나리오 | Day07. 서비스 흐름과 화면 설계 | https://app.notion.com/p/Day07-42cdb552eeff80c0ae35d70aab696b1a?source=copy_link |
| N-07 | 아이디어 발산 | Day05. 아이디어 발산 | https://app.notion.com/p/42adb552eeff80d98495e59e5b52947a |
| N-08 | MVP 범위 결정 | Day06. 아이디어수렴과 MVP 범위 결정 | https://app.notion.com/p/42bdb552eeff808fb414e2138b0b9b74 |
| N-09 | PRD & 서비스 정책서 | Day10. 운영 정책서 (정책 P-xx · AI Spec Sheet · Fallback E-xx) | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
| N-10 | 실습 교안 (Loop 기획 원본 아님) | DAY 6 · 광고비를 쓰기 전에 (워크북) | https://app.notion.com/p/43eb77b049618098bc21d56797e08bed |
| N-11 | 실습 교안 (Loop 기획 원본 아님) | DAY 6 _ 검색 광고와 전환 추적 _ 이론 가이드 | https://app.notion.com/p/43eb77b0496180a0b4cbfd8a07255817 |
| N-12 | 실습 교안 (Loop 기획 원본 아님) | DAY 1 · 첫 출근, 출시 D-Day (워크북) | https://app.notion.com/p/0cab77b04961824d808a817dcdffab2c |
| N-13 | 실습 교안 (Loop 기획 원본 아님) | DAY 2 · 초기 사용자 확보와 지표 체계 (이론 가이드) | https://app.notion.com/p/1ccb77b0496183ea940601dd00e1bb80 |
| N-14 | 실습 교안 (Loop 기획 원본 아님) | DAY 2 · 첫 고객은 어디서 (워크북) | https://app.notion.com/p/7f8b77b049618217a85c81903383fe89 |

> 원본 목록에 Day 04 링크가 두 번 들어 있어 하나(N-04)로 합쳤다.
> N-07 ~ N-09는 메인 페이지(N-00) 하위에 있던 문서로, 2026-12-14 사용자 확인 후 추가했다.
>
> **문서 간 우선순위**: 같은 내용이 여러 문서에 있으면 최신 산출물을 기준으로 한다 — 정책·AI 명세는 N-09, 기능 범위·지표는 N-05(PRD), 화면 구조·시나리오는 N-06. 그래도 충돌하면 사용자에게 확인한다.

## 2. Figma — UX/UI 설계

파일: `LOOP – 핵심 화면 프로토타입` (fileKey `CviUM3stADTyltWQeq6CEj`)

| ID | 구분 | 페이지 | 링크 |
|---|---|---|---|
| F-01 | 프로토타입 (모바일 390×844) | LOOP 프로토타입 (`0:1`) | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP-%E2%80%93-%ED%95%B5%EC%8B%AC-%ED%99%94%EB%A9%B4-%ED%94%84%EB%A1%9C%ED%86%A0%ED%83%80%EC%9E%85?node-id=0-1&t=2FWjKHKvY0eotcb5-1 |
| F-02 | 스토리보드 (5대 상태 포함) | 스토리보드 (`6:173`) | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP-%E2%80%93-%ED%95%B5%EC%8B%AC-%ED%99%94%EB%A9%B4-%ED%94%84%EB%A1%9C%ED%86%A0%ED%83%80%EC%9E%85?node-id=6-173&t=2FWjKHKvY0eotcb5-1 |

화면 프레임 (스펙에서는 `F-02#SIM-03`처럼 화면 ID로 인용):

| 화면 ID | 화면명 | 스토리보드 노드 (F-02) | 프로토타입 노드 (F-01) |
|---|---|---|---|
| HOME-01 | 홈 | `12:198` | `3:2` (01 홈) |
| SIM-01 | 사기 전 확인 · 입력 | `12:354` | `3:105`, 오류 시나리오 `4:271` |
| SIM-02 | 분석 중 (대기) | `12:489` | `3:178`, 오류 시나리오 `4:321` |
| SIM-03 | 분석 결과 | `12:597` | `4:88` |
| SIM-04 | 분석 오류 | `12:778` | `4:212` |
| — | 재고 등록 | — | `9:173` (06 재고 등록) |
| PHOTO-01 | 사진 등록 · 첨부 | `26:488` | `20:207` |
| PHOTO-02 | 사진 등록 · 사진 확인 | `26:651` | `20:279` |
| PHOTO-03 | 사진 등록 · 인식 중 (대기) | `26:805` | `21:238`, 실패 시나리오 `21:300` |
| PHOTO-04 | 사진 등록 · 인식 결과 | `26:957` | `21:359` |
| PHOTO-05 | 사진 등록 · 인식 실패 | `26:1149` | `21:450` |

## 3. Jira — 사용 안 함 (2026-12-22부터)

> 사용자 결정으로 프로젝트 기간에는 Jira를 쓰지 않는다. 아래 내용은 기존 문서의 인용을 알아보기 위한 과거 기록이다. 새 문서에서는 인용하지 않는다.

| ID | 구분 | 링크 |
|---|---|---|
| J-01 | 프로젝트 `SCRUM` (이름: AIPM) 보드 | https://seungyeop2002.atlassian.net/jira/software/projects/SCRUM/boards/1?filter=&groupBy=none |

- 에픽: `SCRUM-11` LOOP MVP: 구매 전에 식재료 소비를 예측해 1인 가구의 식재료 폐기 줄이기
- 기존 문서의 `SCRUM-xx`는 이 프로젝트의 이슈 키다.

## 3-1. 외부 공개 자료 — 소비기한 기준

| ID | 자료 | 링크 |
|---|---|---|
| W-01 | USDA FSIS FoodKeeper 데이터 (버전 128, 2018-09-06) | https://www.fsis.usda.gov/shared/data/EN/foodkeeper.json |
| W-02 | FDA Refrigerator & Freezer Storage Chart (2018-03) | https://www.fda.gov/media/74435/download |

재료 사전의 소비기한에만 쓴다(2026-12-22 사용자 확정). 대조표: [shelf-life-sources.md](shelf-life-sources.md)

## 4. 자료 활용 원칙

- 서비스 정책 및 요구사항은 **Notion**을 기준으로 한다.
- 화면 구성 및 인터랙션은 **Figma**를 기준으로 한다.
- 개발 범위와 진행 상태는 **OpenSpec tasks와 RTM**을 기준으로 하고, 우선순위는 사용자에게 확인한다. (2026-12-22, Jira 사용 중단)
- 자료 간 불일치가 발생하면 임의로 결정하지 않고 담당자(사용자)에게 확인한다.

## 5. MCP 접근 점검 결과 (2026-12-14)

| 소스 | 읽기 | 쓰기 | 확인 방법 |
|---|---|---|---|
| Notion N-00 ~ N-09 | ✅ 10개 모두 본문 조회 성공 (N-09 일부 예외, 아래 참고) | ✅ 권한 있음 (미실행) | `fetch` 성공, `update_page` · `create_pages` · `create_comment` 모두 available |
| Figma F-01 · F-02 | ✅ 페이지 · 프레임 구조 조회 성공 | ⚠️ 미확인 | `get_metadata` 성공. 파일 소유 팀의 seat(Full/View)을 확인하지 못함 |
| Jira J-01 | ✅ 이슈 조회 성공 (에픽·스토리 18개 + 하위 작업) | ✅ 권한 있음 (미실행) | SCRUM 프로젝트 `edit` · `create` 권한 확인 |

- 쓰기는 원본을 바꾸므로 실제로 써 보지 않고 권한만 확인했다.
- Notion 이미지(페르소나·여정 지도·IA 다이어그램·플로우차트·2×2 매트릭스)는 본문에 이미지로만 있어 텍스트로 읽히지 않는다.
- N-09 맨 위의 임베드 블록(외부 객체)은 읽히지 않는다. 텍스트로 읽히는 정책은 P-01 ~ P-07뿐인데, N-09·Jira에서는 P-08 · P-11 · P-12 · P-13 · P-21 · P-22도 인용한다. 이 조항들은 임베드 안에 있을 가능성이 있다. `[확인 필요]`
- **2026-12-22:** N-05 · N-09를 다시 조회했으나 연결된 Notion 계정에서 페이지를 찾을 수 없었다(`object_not_found`). Jira SCRUM-75 · 77은 조회됐다. Notion 연결 계정 `[확인 필요]`

## 6. 알려진 원본 간 불일치 (사용자 확인 대기)

| # | 내용 | 관련 소스 |
|---|---|---|
| D-01 | 1인 가구 수: N-01은 824.4만(36.6%), N-05는 804.5만(36.1%) | N-01, N-05 |
| D-02 | ✅ **해결 (2026-12-14)**: MVP 범위는 **N-05(PRD) 기준**으로 확정. N-08의 MoSCoW(주문내역 등록 · 자연어 챗봇 · 레시피 추천 Must)는 이전 단계 결정으로 보고 참고만 한다 | N-05, N-08 |
| D-03 | Jira SCRUM-12 · 13은 "완료"인데 하위 작업은 모두 "해야 할 일". SCRUM-69 ~ 76이 이를 다시 나눈 스토리로 보임. 샘플 이슈 SCRUM-4 · 7 잔존 | J-01 |

> Notion · Figma · Jira 간 상세 대조 결과는 [sync-check.md](sync-check.md)에 있다 (충돌 C-xx, 누락 G-xx, 정리 R-xx).

## 변경 이력

| 날짜 | 내용 |
|---|---|
| 2026-12-14 | 문서 생성 |
| 2026-12-14 | 원본 링크 등록, Figma 화면 노드 매핑, MCP 접근 점검 결과 추가 |
| 2026-12-14 | N-07(Day05) · N-08(Day06) · N-09(Day10 운영 정책서) 추가, 원본 간 불일치 목록 추가 |
| 2026-12-14 | D-02 해결: MVP 범위는 PRD(N-05) 기준으로 확정 |
| 2026-12-22 | Notion N-05 · N-09 재조회 실패 기록 |
| 2026-12-22 | Jira(J-01) 사용 중단. 개발 범위 · 진행 상태의 기준을 OpenSpec tasks와 RTM으로 변경 |
| 2026-12-22 | 소비기한 기준 자료 W-01 · W-02 등록 |
| 2026-12-22 | 실습 교안 N-10 · N-11(Day 06) 등록. 커넥터로는 열리지 않아 브라우저로 조회 |
| 2026-12-23 | 실습 교안 N-12 ~ N-14(Day 01 · Day 02) 등록. Search Console 등록(`add-search-console`)의 근거 |
