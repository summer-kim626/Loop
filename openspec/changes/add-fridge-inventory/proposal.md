# Proposal — add-fridge-inventory

## Why

지금 앱에서는 냉장고에 무엇이 얼마나 남았는지 홈의 임박 재료 3개로만 볼 수 있다. 하단 [냉장고] 탭과 홈의 "냉장고 전체 보기"는 "준비 중이에요"만 띄운다. 그래서 마트에서 "집에 계란이 몇 개 남았지?"를 확인하는 경우(N-06 시나리오 9)나, 기한이 지난 재료를 정리하는 경우(SCRUM-76 AC3 · P-05)에 쓸 화면이 없다. 또 [샀어요, 냉장고에 담기]로 잘못 담은 양이나 기한을 고칠 방법도 없다(N-06 시나리오 5).

사기 전 확인의 판정은 보유 재고를 기준으로 한다(N-05 Must 3). 재고가 실제와 맞아야 판정도 맞으므로, 사용자가 재고를 직접 보고 고치고 지울 수 있어야 한다.

## What Changes

- **냉장고 화면(재고 목록)** 신규: 모든 재고를 소비기한이 가까운 순으로 보여 준다. 한 줄에 재료명 · 양 · 보관 방법 · D-day 배지가 있다. [전체] · [기한 임박] · [기한 지남] 필터가 있다. (REQ-090)
- **목록 빈 상태**: 재고가 없을 때와 필터 결과가 없을 때 각각 안내한다. (REQ-091)
- **재고 상세 화면** 신규: 구매일, 소비기한('예상' 표시 포함), 보관 방법, 신선도, 남은 양(끼니), 이 재료로 바로 만들 수 있는 레시피를 보여 준다. 기한이 지난 재료에는 정리 안내를 띄운다. (REQ-092)
- **재고 수정**: 상세에서 양 · 보관 방법 · 소비기한을 고친다. (REQ-093)
- **재고 삭제**: 확인을 거친 뒤 재고에서 뺀다. (REQ-094)
- **카드 그리드 · 재료 아이콘** (2026-12-15 사용자 요청): 목록을 2열 카드로 바꾸고, 카드마다 재료 일러스트(Microsoft Fluent Emoji, MIT)와 남은 기한 막대를 넣는다. 맞는 아이콘이 없으면 첫 글자 아바타를 쓴다. (REQ-090 · REQ-096)
- **진입 경로 연결**: 하단 [냉장고] 탭, 홈 "냉장고 전체 보기" 링크, 홈 "냉장고 재료" 지표, 홈 임박 재료 항목이 냉장고 화면이나 상세로 이동한다. 이 요소들은 지금 "준비 중이에요"를 띄운다. (REQ-095)

### 개발 범위 (Must)

REQ-090 · REQ-091 · REQ-092 · REQ-093 · REQ-094 · REQ-095 · REQ-096

### 제외 범위 (Won't)

- 재고 직접 등록(06 재고 등록 화면) · 사진 · 영수증 등록(PHOTO-01 ~ 05). S-01 결정에 따라 백로그로 둔다.
  - 메모(2026-12-15): 재고 직접 등록은 `add-inventory-registration`(REQ-120 ~ REQ-127)으로 옮겼다. 사진 · 영수증 등록은 계속 백로그다.
- 요리 기록에 따른 재고 차감(N-06 시나리오 6, P-07 · SCRUM-43)과 레시피 상세 화면. 상세의 레시피 항목을 누르면 "준비 중이에요"를 띄운다.
- 소비기한 푸시 알림(SCRUM-47)과 알림 설정. 필터 [기한 임박]만 화면 안에서 제공한다.
- 검색 · 정렬 방식 변경, 여러 개를 한 번에 지우기.
- 삭제한 재고를 소비 이력으로 남기기. 삭제는 먹은 것인지 버린 것인지 알 수 없어서 이력에 쓰지 않는다(design D6).

## Capabilities

### New Capabilities

- `fridge-inventory`: 냉장고 재고 목록 · 상세 · 수정 · 삭제와 진입 경로

### Modified Capabilities

없음. `home-dashboard`(REQ-021 · 022)와 `app-shell`(REQ-005)의 "준비 중" 문장 일부를 이 change가 대신한다. 두 capability는 아직 `openspec/specs/`에 아카이브되지 않아 delta로 고칠 수 없다. 그래서 REQ-095에 바뀐 동작을 적고, 해당 change의 스펙 문장 정리를 태스크로 둔다(design D8).

## Impact

- 새 경로: `/fridge`(목록), `/fridge/:lotId`(상세)
- 새 정적 자산: `src/assets/ingredients/*.svg` (Fluent Emoji Flat, MIT, 앱에 번들)
- 재고 쓰기: `loop:v1:inventory` 수정 · 삭제. 새 localStorage 키는 없다.
- 고치는 화면: 탭바(냉장고 탭), 홈(전체 보기 링크 · 재료 지표 · 임박 항목)
- 다시 쓰는 로직: D-day 배지(`add-home-dashboard` D3), 한 끼 사용량(`add-simulation-engine`), 바로 만들 수 있는 레시피(`add-recipe-matching`), 보관 방법별 소비기한(P-04)
- 사기 전 확인 판정은 수정 · 삭제된 재고를 그대로 쓴다. 엔진은 바뀌지 않는다.

## 관련 Jira

- [SCRUM-76](https://seungyeop2002.atlassian.net/browse/SCRUM-76) AC3: 재고 목록에서 임박 재료 구분, 기한 지난 재료는 '기한 지남'으로 남김 · 하위 [SCRUM-31](https://seungyeop2002.atlassian.net/browse/SCRUM-31)
- [SCRUM-47](https://seungyeop2002.atlassian.net/browse/SCRUM-47): "재고 목록(임박 재료 필터)" 연결 화면. 알림 발송은 범위 밖이다.
- 재고 상세 · 수정 · 삭제를 다루는 Jira 스토리는 없다. `[확인 필요]` 필요하면 Jira에 스토리를 추가한다(사용자 확인 후).

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| N-06 | Day07 IA: 식재료 재고 상세(구매 날짜 · 보관 기간 · 신선도 · 용량 · 활용 레시피), 시나리오 5(저장 후 기한 수정 · '예상' 표시) · 9(중복 구매 방지) | https://app.notion.com/p/Day07-42cdb552eeff80c0ae35d70aab696b1a |
| N-05 | Day08 PRD Must 3: 판정은 보유 재고 기준 | https://app.notion.com/p/Day08-prd-435db552eeff80038d2cfb4230b5d6a8 |
| N-09 | P-04 소비기한 자동 계산 · P-05 기한 지난 재료 · P-06 구매 건 단위 | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
| J-01 | SCRUM-76 AC3 · SCRUM-31 · SCRUM-47 | https://seungyeop2002.atlassian.net/jira/software/projects/SCRUM/boards/1 |
| F-01 | 냉장고 화면 프레임 없음(sprint1-analysis M-05 · M-06). 하단 탭 · 배지 · 바텀시트 컴포넌트만 참고 `[확인 필요]` | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=0-1 |

## 2026-12-15 변경: 카드 디자인

사용자가 "리스트 말고 아이콘 · 그래픽이 있는 카드"를 요청하고 참고 오픈소스 중 Fluent Emoji 카드를 골랐다. REQ-090 목록 표현을 카드 그리드로 바꾸고 REQ-096(재료 아이콘)을 추가했다. 홈 임박 목록은 이번 변경 범위가 아니다(첫 글자 아바타 유지).

| 소스 | 자료 | URL |
|---|---|---|
| 외부 오픈소스 | Microsoft Fluent Emoji (MIT) | https://github.com/microsoft/fluentui-emoji |
