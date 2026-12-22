# Loop 실습 결과 보고서

> 서비스: **Loop** — 사려는 재료와 양을 넣으면 내 재고·한 끼 소비량·소비기한으로 몇 끼가 되는지 계산하고, 레시피를 추천한다.  
> 기간: Day 01 ~ Day 10 기획 → Sprint 1 프론트엔드 MVP 구현 (2026-12-14 기준)  
> 방식: Notion(기획) · Figma(화면) · Jira(일정)를 MCP로 연결하고, **OpenSpec** 명세를 거쳐 AI(Claude Code)와 함께 구현

### 원본 · 결과물 링크

| 구분 | 내용 | 링크 |
|---|---|---|
| Notion | 프로젝트 메인 (Day 01 ~ Day 10 기획 문서) | [실습](https://app.notion.com/p/429db552eeff808fb725f60b6b96e0a1?source=copy_link) |
| | PRD (기능 범위 · NSM) | [Day08. prd](https://app.notion.com/p/Day08-prd-435db552eeff80038d2cfb4230b5d6a8?source=copy_link) |
| | 운영 정책서 (정책 · AI Spec Sheet · Fallback) | [Day10. 운영 정책서](https://app.notion.com/p/432db552eeff804f990cc6f371ef046e) |
| Figma | LOOP – 핵심 화면 프로토타입 | [프로토타입](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP-%E2%80%93-%ED%95%B5%EC%8B%AC-%ED%99%94%EB%A9%B4-%ED%94%84%EB%A1%9C%ED%86%A0%ED%83%80%EC%9E%85?node-id=0-1&t=2FWjKHKvY0eotcb5-1) · [스토리보드](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP-%E2%80%93-%ED%95%B5%EC%8B%AC-%ED%99%94%EB%A9%B4-%ED%94%84%EB%A1%9C%ED%86%A0%ED%83%80%EC%9E%85?node-id=6-173&t=2FWjKHKvY0eotcb5-1) |
| Jira | SCRUM 보드 (에픽 SCRUM-11) | [SCRUM 보드](https://seungyeop2002.atlassian.net/jira/software/projects/SCRUM/boards/1?filter=&groupBy=none) |
| GitHub | 소스 코드 · OpenSpec 명세 | [summer-kim626/Loop](https://github.com/summer-kim626/Loop) |
| Vercel | 배포 사이트 | [loop-seven-rosy.vercel.app](https://loop-seven-rosy.vercel.app/) |

---

## 1. 실습 개요

| 단계 | 내용 | 주요 산출물 |
|---|---|---|
| 문제 정의 · 리서치 | 시장 분석, 페르소나 · 설문 · 인터뷰, POV | Notion Day 01 ~ 03 |
| 아이디어 · 범위 결정 | AI 적용 판단 · 사업성 점검, 아이디어 발산 · 수렴, MVP 범위(MoSCoW) | Notion Day 04 ~ 06 |
| 설계 · 명세 | IA · 사용자 시나리오, PRD(Must · Should · Won't, NSM), 운영 정책서 · AI Spec Sheet · Fallback | Notion Day 07 · 08 · 10 |
| UX/UI | 핵심 화면 프로토타입 · 스토리보드(홈, 사기 전 확인 SIM-01 ~ 04) | Figma F-01 · F-02 |
| 실행 관리 | 에픽 SCRUM-11, 스토리 · 하위 작업 | Jira SCRUM 보드 |
| 구현 | 원본 동기화 점검 → OpenSpec change 작성 → 구현 · 테스트 → RTM 갱신 | `openspec/`, `src/`, `docs/` |

## 2. 결과

### 2-1. 구현한 MVP (Sprint 1)

핵심 흐름 **"사기 전 확인"** 을 처음부터 끝까지 동작하게 만들었다.

1. **홈** — 사기 전 확인 진입 카드, 기한 임박 재료(최대 3개 · D-day 배지 · 기한 지남), 요약 지표
2. **입력(SIM-01)** — 재료 자동완성, 판매 단위 칩, 단위 8종 환산, 가격 · 소포장 비교, 질문 칩
3. **분석 중(SIM-02)** — 4단계 진행 표시, 취소 시 입력 유지
4. **결과(SIM-03)** — 판정(그대로 사기 / 줄여서 사기 / 안 사기) + 이유, 근거 지표 수정 → 즉시 재계산, 추정값 고지, 레시피 두 구역(바로 가능 / 재료 필요), 알레르기 · 기피 · 기한 지난 재료 레시피 제외
5. **오류(SIM-04)** — 타임아웃 · 응답 해석 실패 · 재료 인식 실패 · 서버 오류 4종 Fallback
6. **시연 장치** — [예시 데이터 채우기] 버튼(시나리오 3종: 양파 1kg · 닭다리살 2kg · 계란 30구), [오류 Fallback 체험] 토글

LLM · 백엔드 없이 **재료 사전 매칭 + 규칙 기반 판정 + 템플릿 문장**과 `localStorage` mock 데이터로 대체했다.

**구현 화면** (모바일 390 × 844, 시나리오 ③ 계란 30구)

<table>
  <tr>
    <td align="center"><img src="images/01-home.jpg" width="180"><br>① 홈</td>
    <td align="center"><img src="images/02-input.jpg" width="180"><br>② 입력 (SIM-01)</td>
    <td align="center"><img src="images/03-analyzing.jpg" width="180"><br>③ 분석 중 (SIM-02)</td>
    <td align="center"><img src="images/04-result.jpg" width="180"><br>④ 결과 — 판정 (SIM-03)</td>
  </tr>
  <tr>
    <td align="center"><img src="images/05-result-recipes.jpg" width="180"><br>⑤ 결과 — 근거 · 레시피</td>
    <td align="center"><img src="images/06-error.jpg" width="180"><br>⑥ 오류 — 타임아웃 (SIM-04)</td>
    <td align="center"><img src="images/07-demo-panel.jpg" width="180"><br>⑦ 시연용 도구</td>
  </tr>
</table>

## 3. 배운 점

**① OpenSpec 사용법**

기능을 바로 코드로 만들지 않고 `proposal(왜) → spec(무엇을, 시나리오) → design(어떻게, 결정 기록) → tasks(할 일)` 순서로 먼저 적은 뒤 구현했다. 한 change에 사용자 가치 하나만 담으니 범위가 작아 검토가 쉬웠고, 판정 규칙처럼 원본에 없던 내용도 design에 결정으로 남겨 승인받을 수 있었다. 요구가 바뀔 때(결과 화면 정보 위계 개편, 결정 기록 방식 변경)도 스펙을 먼저 고치고 코드를 따라가게 해, AI가 만든 코드가 기획 의도에서 벗어나지 않도록 통제하는 장치가 된다는 것을 알게 됐다.

**② 기획 산출물과 산출 과정의 지표가 의사결정의 근거가 된다**

판단마다 근거를 원본 ID로 달면서, "무엇을 만들지"를 감이 아니라 문서와 지표로 정한다는 것을 체감했다.

- **NSM("사기 전 확인 후 결정한 횟수")** 이 결정 기록 기능(REQ-042)의 존재 이유가 됐고, 버튼을 줄이면서도 이 지표가 빠짐없이 기록되도록 담기 확인과 결정 기록을 합쳤다(B안).
- **PRD의 Must · Should · Won't** 가 범위를 정했다. 원본끼리 범위가 다를 때(D-02)는 최신 산출물인 PRD를 기준으로 삼았다.
- **산출 과정의 지표**도 결정을 바꿨다. 컬러 대비 테스트 수치(4.13:1)가 색 수정으로, Figma 대조 차이 14건이 스펙 변경으로, 실제 사용성 판단이 하루 3회 한도(REQ-070) 삭제로 이어졌고, 그 이유는 RTM 변경 이력에 남겼다.

**③ 기획 산출물의 유기적인 연결 흐름**

사용자 여정지도에서 찾은 불편 지점이 POV(문제 정의)가 되고, POV에서 나온 아이디어를 MVP 기능 우선순위로 수렴하고, 그 결과가 요구사항 정의서(PRD · 운영 정책서)의 Must 기능과 정책으로, 다시 Figma 화면과 Jira 스토리로 이어졌다. 구현 단계에서 RTM으로 '요구사항 ↔ 원본 ↔ 스펙 ↔ 코드 ↔ 테스트'를 연결해 보니, 앞 단계 산출물이 비어 있거나 서로 어긋나면(판정 계산식 부재, 로그인 정책과 MVP 제약 충돌 등) 그 공백이 그대로 구현 단계의 질문이 된다는 점을 확인했다. 각 산출물은 따로 만드는 문서가 아니라 다음 단계의 입력이다.
