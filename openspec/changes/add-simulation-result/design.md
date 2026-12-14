# Design — add-simulation-result

## Context

- 원본은 분석을 서버 + LLM 호출로 가정한다(N-09 ②). 이 MVP는 브라우저 안에서 `simulate()`를 부르고, 체감과 오류 시연을 위해 지연 · 오류 주입을 흉내 낸다(승인 Q5, CLAUDE.md §4).
- 화면: 스토리보드 [SIM-02 12:489](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-489) · [SIM-03 12:597](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-597), 프로토타입 [03 분석 중 3:178](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=3-178) · [04 분석 결과 4:88](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=4-88).
- 요구사항은 `specs/simulation-result` 참고.

## Goals / Non-Goals

**Goals:** 분석 요청 흐름(입력 → 분석 중 → 결과), 결과 화면 ② ③ ④ ⑥ ⑦, 결정 기록, 근거 수정, 담기.

**Non-Goals:** 오류 화면 분기(`add-simulation-fallback`이 `analyze`의 실패 결과를 처리), 레시피 영역 ⑤(`add-recipe-matching`이 빈 슬롯을 채움).

## Decisions

### D1. 분석 요청 모듈 `analyze`
```ts
type AnalyzeOutcome =
  | { ok: true; result: SimulationResult; answer?: string }
  | { ok: false; error: 'timeout' | 'parse' | 'unknown_ingredient' | 'server'; candidates?: string[] };
function analyze(input: SimulationInput, signal: AbortSignal): Promise<AnalyzeOutcome>;
```
- 정상: 단계마다 600ms(총 약 2.4초) 지연 후 `simulate()` 결과. 단계 진행은 콜백으로 화면에 알린다.
- 시연 오류: 요청 시점에 `loop:v1:demo`를 읽어 켜져 있으면 해당 `error`로 끝낸다. 이 Change에서는 실패 결과를 받으면 일단 입력 화면으로 돌려보낸다(오류 화면은 다음 Change).
- `AbortSignal`로 [취소] 처리. 취소된 요청은 결과 화면으로 가지 않는다.
- 대안: Web Worker → 계산이 가벼워 불필요.

### D2. 화면 흐름과 상태 전달
- `/simulate` → `/simulate/analyzing`(입력을 라우터 state로) → `/simulate/result`(결과를 메모리 store에).
- 결과 화면을 새로고침하면 결과가 없으므로 `loop:v1:draft`로 다시 분석하거나 입력 화면으로 보낸다(초안이 있으면 재분석).

### D3. 결과 화면 구성 (SIM-03 번호)

| 영역 | 내용 | 토큰 |
|---|---|---|
| ① 헤더 | 뒤로가기 → 입력 화면 | `--color-surface` |
| ② 판정 카드 | 배지(글자 + 색) · 이유 1 ~ 3 · 권장 구매량 · 추정 고지 · (판정 선택은 D11) | buy `--color-success`, reduce `--color-warning`, skip `--color-danger` |
| ③ 근거 지표 | 총 끼니 · 기한 일수 · 남는 양 · 한 끼당 가격, 근거 행 "주 n회 집밥 · 1끼 xg 기준" + [수정] | `--color-text` · `--color-text-sub` |
| ④ 소포장 비교 | 두 열 비교 + "추천" 라벨 | `--color-primary` |
| ⑤ 레시피 | 빈 슬롯 (`add-recipe-matching`) | — |
| ⑥ 더 궁금한 점 | 질문 칩 3개 | `--color-primary` 테두리 |
| ⑦ 하단 CTA | [양 줄여서 보기](reduce일 때만) · [샀어요, 냉장고에 담기] | `--color-primary` |

- 판정 배지 색은 연한 배경 + 진한 글자. 경고 색 글자(#D97706)는 흰 배경 대비가 3:1 수준이라 배지 글자는 굵게 16px 이상, 또는 배경을 경고색으로 채우고 `--color-text` 글자를 쓴다.

### D4. 결정 기록 `loop:v1:decisions`
```ts
interface DecisionRecord { id: string; resultId: string; date: string; ingredientId: string | null;
  systemVerdict: 'buy' | 'reduce' | 'skip'; choice: 'buy' | 'reduce' | 'skip'; }
```
- 결과마다 `resultId`를 만들고 같은 `resultId`의 기록은 덮어쓴다(REQ-042 선택 바꾸기).
- 근거 수정으로 판정이 바뀌면 선택 UI만 풀고 기존 기록은 남긴다(이미 결정한 사실은 유지).

### D5. 근거 수정
- 바텀시트: 1끼 사용량(기본 단위, 1 이상) · 주간 집밥 횟수(1 ~ 21).
- 저장하면 `profile.portionOverrides[ingredientId]`, `profile.weeklyHomeMeals`를 갱신하고 `simulate()`를 지연 없이 다시 호출(REQ-043 "그 자리에서").

### D6. 질문 답변 템플릿

| 질문 | 답 템플릿 |
|---|---|
| 1인 가구 기준으로 많아요? | "주 {n}회 집밥 기준 {expiry_days}일 동안 {C}끼 먹을 수 있어서, {M}끼 분량은 {많아요/적당해요}" |
| 냉동하면 얼마나 가요? | 사전에 냉동 기한이 있으면 "냉동하면 약 {freezer_min}일까지 보관할 수 있어요", 없으면 "냉동 보관 정보가 없어요" |
| 소포장이 나을까요? | small_pack 결과로 "{label}이 한 끼당 {차액}원 {싸요/비싸요}" |

- 질문을 붙인 분석은 `answer`를 함께 돌려준다. 판정 계산은 질문과 무관하게 같다.

### D7. 냉장고에 담기 (승인 Q7)
- 시트 기본값: 양 = 현재 결과의 구매량(양 줄여서 보기 중이면 권장량), 보관 = 재료 기본 보관, 기한 = 오늘 + `expiry_days`(사용자가 고치면 `expiryUserSet: true`).
- 확인 → `InventoryLot` 추가 → 초안 삭제 → `/` 이동 + "냉장고에 담았어요" 안내.

### D8. 5대 상태

| 상태 | SIM-02 | SIM-03 |
|---|---|---|
| Normal | 4단계 진행 | 결과 전 영역 |
| Loading | 단계별 스피너 → 체크 | 근거 수정 재계산은 즉시라 없음 |
| Empty | — | 결과 없음(새로고침) → 재분석 또는 입력 화면 |
| Error | 실패 결과 → (다음 Change) | — |
| Active | [취소] 눌림 | 선택된 판정 버튼 · 칩 눌림 |

### D9. Figma 반영 (figma-check D-10 · D-11)

- 분석 중: `Header`에 `hideBack` 옵션. 단계 라벨은 `STEP_LABELS` 교체. 중간 결과 줄은 입력값으로 미리 계산(보관 기한 = `shelfLifeDays[기본 보관]`을 "평균 n일 / n주"로, 사용량 = `resolvePortion`, 레시피 = 재고 중 함께 쓸 재료 이름 2개 + 나머지 수). 결과 미리보기는 회색 막대 3줄(장식, `aria-hidden`).
- 결과 판정 카드: 배지 → 큰 숫자(`meals_total`) + 설명 → 판정 제목 → 이유 → `meals_now / meals_total` 진행 막대(`role="meter"` + 글자) → 추정 고지 → 결정 버튼 → 기록 안내.

### D10. 결과 화면 정보 위계 개편 (2026-12-14 사용자 요청: "정보가 많아 구분이 힘들다")

- 문제: 판정 카드 한 장에 9가지 요소, 같은 숫자(총 끼니 · 지금 재료 끼니)가 3번 반복, 모든 영역이 같은 흰 카드라 위계가 없음.
- 화면을 4단으로 나눈다. 단 사이 간격(24px)을 단 안 간격(10 ~ 14px)보다 크게 둔다.

| 단 | 내용 | 표현 |
|---|---|---|
| 답 | 배지 · 재료 → 판정 제목 → 큰 끼니 숫자 + 설명 → 끼니 블록 → 이유 → 추정 고지 | 판정색 연한 배경 패널(`--color-*-soft`), 그림자 없음 |
| 결정 | [이번엔 안 살게요] 한 버튼 · 기록 안내(D11) | 카드 없이 배경 위 |
| 근거 | "이렇게 계산했어요" 라벨 · 값 행(총 끼니 · 소비기한 · 남는 양 · 한 끼당 가격) · 근거 행 [수정] · 소포장 비교(같은 카드 안 하위 구역) | 흰 카드 1장 |
| 활용 | 레시피 · 더 궁금한 점 | 흰 카드 · 칩 |

- 끼니 블록: `meals_total` ≤ 24이면 한 칸 = 한 끼. 채운 칸 = 지금 재료로 바로(`meals_now`), 빈 칸(테두리만) = 재료가 더 필요. 위에 "지금 냉장고 재료 n / m끼" 글자를 둔다(색만으로 구분하지 않음). 25끼 이상이면 기존 막대. `role="meter"` 유지.
- "지금 재료로 바로" 지표는 끼니 블록과 겹쳐 근거 행에서 뺀다(스펙 근거 지표 목록에 없음).
- 결정 구역은 ② 판정 카드 밖 독립 구역이다(내용은 D11).
- 판정 제목을 큰 숫자 위로 올린다: 사용자가 먼저 찾는 것은 "살까 말까"의 답. 이유는 여전히 큰 숫자 아래(스펙 순서 유지).

### D11. 결정 기록을 담기와 합치기 (2026-12-14 사용자 결정 B안)

- 이유: [그대로 살게요] · [줄여서 살게요]와 [샀어요, 냉장고에 담기]가 같은 행동을 두 번 묻는다. 3버튼을 없애고, 산 경우는 담기 확인을 결정으로 쓴다.
- 담기 확인 시 `recordDecision(resultId, 재료, 시스템 판정, choice)`: 담은 양 < 처음 분석한 구매량(`originalQuantityBase`)이면 `reduce`, 아니면 `buy`. `ShownResult.originalQuantityBase`는 [양 줄여서 보기]로 결과를 바꿀 때 처음 구매량을 넘겨받는다.
- 안 사는 경우만 버튼 하나: [이번엔 안 살게요](`aria-pressed` 토글). 다시 누르면 `removeDecision(resultId)`로 기록을 지운다(실수 되돌리기).
- 같은 `resultId`는 덮어쓴다(D4 그대로): 안 사기 → 나중에 담기 → `buy`/`reduce`로 바뀜.
- 대안: 3버튼 유지(원본과 일치하지만 담기와 중복), 결정 기록 삭제(안 사기 결정을 남길 곳이 없어 NSM을 못 셈) → 사용자 결정으로 B안.
- 원본 차이: Figma SIM-03 · Jira SCRUM-70 AC4는 3버튼으로 적혀 있다. 원본은 고치지 않고 `docs/sync-check.md`에 차이를 기록한다.

## Risks / Trade-offs

- [가짜 지연이 시연에서 답답함] → 단계당 600ms로 짧게, 상수 하나로 조절.
- [경고 색 대비 부족] → D3의 배지 규칙으로 AA 확보, 대비 테스트 추가.
- [근거 수정이 다른 재료에도 영향] → 1끼 사용량은 재료별 저장, 주간 집밥 횟수만 전역.
