# RTM — 요구사항 추적 매트릭스

> 요구사항 하나가 **원본 → 스펙 → 태스크 → 코드 → 검증**까지 어떻게 이어지는지 추적한다.
> 스펙 작성 · 구현 · 아카이브 시점마다 갱신한다.

## 상태 값

`초안` → `스펙 작성` → `구현 중` → `구현 완료` → `검증 완료` → `아카이브`

## 매트릭스

| 요구사항 ID | 요구사항 | 원본 (sources.md ID) | OpenSpec change | 스펙 Requirement | 태스크 | 구현 위치 (src) | 검증 | 상태 |
|---|---|---|---|---|---|---|---|---|
| REQ-001 | 모바일 퍼스트 440px 레이아웃 · 60:30:10 컬러 토큰 · Pretendard | CLAUDE.md §1 · §3 | `add-app-foundation` | app-shell: 모바일 퍼스트 카드형 레이아웃 / 60:30:10 컬러 시스템과 접근성 대비 | 1.1 · 1.2 · 2.1 · 2.2 | `src/styles/tokens.css` · `src/styles/app.css` · `index.html` · `src/App.tsx` | `src/lib/contrast.test.ts` · `src/pages/ui.test.tsx` · 브라우저 375 · 1280px | 구현 완료 |
| REQ-002 | 한국어 mock 데이터 · 시나리오 3종 · localStorage 저장 | CLAUDE.md §4, N-05, N-09 | `add-app-foundation` | demo-data: mock 데이터 시드와 저장 / 시연 시나리오 3종 | 3.1 ~ 3.3 | `src/data/*` · `src/lib/storage.ts` · `src/lib/clock.ts` | `src/lib/storage.test.ts` | 구현 완료 |
| REQ-003 | [예시 데이터 채우기] · [처음 상태로 되돌리기] | CLAUDE.md §4 | `add-app-foundation` | demo-data: 예시 데이터 채우기 / 시연 데이터 초기화 | 4.1 · 4.3 | `src/components/DemoPanel.tsx` · `src/services/scenario.ts` | `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-004 | [오류 Fallback 체험] 토글 (4종) | CLAUDE.md §4, N-09 ⑤ | `add-app-foundation` | demo-data: 오류 Fallback 체험 토글 | 4.2 | `src/components/DemoPanel.tsx` · `src/components/Header.tsx` · `src/services/analyze.ts` | `src/pages/ui.test.tsx` · `src/services/services.test.ts` | 구현 완료 |
| REQ-005 | 공통 헤더 · 하단 탭 5개(미구현 탭 준비 중) · 로그인된 mock 사용자 **(신규)** | F-01, F-02 HOME-01 ⑥, N-09 P-01 | `add-app-foundation` | app-shell: 공통 헤더 / 하단 탭 내비게이션 / 로그인된 mock 사용자 | 2.3 ~ 2.5 | `src/components/Header.tsx` · `src/components/TabBar.tsx` · `src/App.tsx` | `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-010 | 계산 엔진: 총 끼니 · 남는 양 · 소비기한 일수 · 한 끼당 가격 · 소포장 | N-05, N-09, J-01 (SCRUM-70 AC1 · 18) | `add-simulation-engine` | consumption-simulation: 계산 엔진 수치 / 실제 한 끼당 가격과 소포장 비교 | 2.1 · 2.2 | `src/domain/simulate.ts` | `src/domain/engine.test.ts` | 구현 완료 |
| REQ-011 | 판정 buy / reduce / skip + 이유 1~3개(템플릿) | N-05, N-09, J-01 (SCRUM-70 AC2 · 19) | `add-simulation-engine` | consumption-simulation: 구매 판정 / 판정 이유 문장 | 2.3 · 2.4 · 3.1 | `src/domain/verdict.ts` · `src/domain/reasons.ts` | `src/domain/engine.test.ts` · `src/domain/verdict.test.ts` (분기 100%) | 구현 완료 |
| REQ-012 | 이력 4주 미만 → 평균 기준 · 신뢰도 | N-05 예외 1, N-06, N-09 | `add-simulation-engine` | consumption-simulation: 한 끼 사용량과 사용 빈도 결정 / 결과 신뢰도 | 1.2 · 2.5 | `src/domain/portion.ts` · `src/domain/simulate.ts` | `src/domain/engine.test.ts` | 구현 완료 |
| REQ-013 | 입력 단위 8종 → 기본 단위 환산 | N-09 P-03, J-01 (SCRUM-69 AC2 · 17) | `add-simulation-engine` | consumption-simulation: 입력 단위를 기본 단위로 환산 | 1.1 | `src/domain/units.ts` | `src/domain/engine.test.ts` | 구현 완료 |
| REQ-020 | 홈 사기 전 확인 카드 → SIM-01 | F-02 HOME-01 ③, figma-check D-01 · D-02 | `add-home-dashboard` | home-dashboard: 사기 전 확인 진입 카드 | 2.1 | `src/pages/Home.tsx` | `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-021 | 기한 임박 재료 최대 3개 · D-day 배지 · 기한 지남 · 빈 상태 | F-02 HOME-01 ⑤, N-06, J-01 (SCRUM-76 AC3 · 31), figma-check D-04 | `add-home-dashboard` | home-dashboard: 기한 임박 재료 목록 / 임박 재료 빈 상태 | 1.1 · 1.2 | `src/domain/expiry.ts` · `src/pages/Home.tsx` | `src/domain/expiry.test.ts` · `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-022 | 요약 지표 3개 · 연결 없는 링크 준비 중 | F-02 HOME-01 ④ | `add-home-dashboard` | home-dashboard: 요약 지표 | 2.2 | `src/pages/Home.tsx` | `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-030 | 필수 입력 · 검증 · [분석하기] 활성 · 입력 초안 유지 | N-05 Must 1, N-09 ①, J-01 (SCRUM-69 AC1 · 16) | `add-purchase-input` | purchase-input: 필수 입력과 분석 버튼 활성화 / 입력 초안 유지 | 1.1 · 1.2 · 2.1 | `src/pages/SimulateInput.tsx` · `src/services/validation.ts` · `src/services/draft.ts` · `src/lib/useKeyboardInset.ts` | `src/services/services.test.ts` · `src/pages/ui.test.tsx` · `src/lib/useKeyboardInset.test.ts` | 구현 완료 (수동 확인 대기) |
| REQ-031 | 재료 자동완성 · 분류 · 보관 방법 · 판매 단위 칩 | F-02 SIM-01 ② ③, J-01 (SCRUM-69 AC2 · 17), figma-check D-05 · D-06 | `add-purchase-input` | purchase-input: 재료 자동완성 / 판매 단위 칩 | 2.2 · 2.3 | `src/pages/SimulateInput.tsx` · `src/data/ingredients.ts` | `src/pages/ui.test.tsx` | 구현 완료 (수동 확인 대기) |
| REQ-032 | 단위당 가격 · 소포장 토글 · 질문 칩 · 냉장고 보유 안내 | F-02 SIM-01 ⑤ ~ ⑦, figma-check D-07 | `add-purchase-input` | purchase-input: 가격과 소포장 비교 / 질문 칩으로 분석 시작 / 냉장고 보유 재료 안내 | 2.4 ~ 2.6 | `src/pages/SimulateInput.tsx` | `src/pages/ui.test.tsx` | 구현 완료 (수동 확인 대기) |
| REQ-033 | 입력 화면 빈 상태 안내 · [예시 채우기] · 입력 없이 실행 시 안내 **(신규)** | CLAUDE.md §4, 사용자 기획 화면 5 | `add-purchase-input` | purchase-input: 입력 화면 빈 상태와 예시 채우기 | 2.7 | `src/pages/SimulateInput.tsx` · `src/components/ScenarioPicker.tsx` | `src/pages/ui.test.tsx` | 구현 완료 (수동 확인 대기) |
| REQ-040 | SIM-02 4단계 진행 · [취소] 시 입력 유지 | F-02 SIM-02, J-01 (SCRUM-71 AC1 · 20), figma-check D-10 | `add-simulation-result` | simulation-result: 분석 진행 표시 | 1.1 · 1.2 | `src/pages/Analyzing.tsx` · `src/services/analyze.ts` | `src/services/services.test.ts` · `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-041 | 판정 카드 · 이유 · 근거 지표 · 추정 고지 상시 | N-05 Must 2 · 5, G-03, J-01 (SCRUM-71 AC1), figma-check D-11 | `add-simulation-result` | simulation-result: 판정 카드와 이유 / 근거 지표와 추정 고지 | 2.1 · 2.2 | `src/pages/Result.tsx` | `src/pages/ui.test.tsx` · `src/lib/contrast.test.ts` | 구현 완료 |
| REQ-042 | 결정 기록(NSM): 담기 확인 = 그대로 / 줄여서 사기, [이번엔 안 살게요] = 안 사기 | N-05 Must 3, G-01, J-01 (SCRUM-70 AC4), 2026-12-14 사용자 결정 B안 | `add-simulation-result` | simulation-result: 판정 선택 기록 | 3.1 · 8.1 ~ 8.4 | `src/pages/Result.tsx` · `src/services/decisions.ts` | `src/services/services.test.ts` · `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-043 | 1끼 사용량 · 주간 집밥 횟수 수정 → 즉시 재계산 | N-05 Must 4, G-02, J-01 (SCRUM-70 AC5) | `add-simulation-result` | simulation-result: 근거 수정 후 재계산 | 3.2 | `src/pages/Result.tsx` (BasisSheet) | `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-044 | 소포장 한 끼당 가격 비교 | N-05 Should, F-02 SIM-03 ④ | `add-simulation-result` | simulation-result: 소포장 한 끼당 가격 비교 | 2.3 | `src/pages/Result.tsx` · `src/domain/simulate.ts` | `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-045 | 질문 칩 → 같은 조건 + question 재분석 | C-05, J-01 (SCRUM-71 AC5) | `add-simulation-result` | simulation-result: 질문 칩 재분석 | 3.3 | `src/pages/Result.tsx` · `src/domain/answers.ts` | `src/services/services.test.ts` · `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-046 | 자동 구매 없음 · [양 줄여서 보기] · [샀어요, 냉장고에 담기] | N-05 Won't, P-09, J-01 (SCRUM-70 AC3) | `add-simulation-result` | simulation-result: 구매는 사용자가 직접 | 4.1 · 4.2 | `src/pages/Result.tsx` (StoreSheet) | `src/domain/verdict.test.ts` · `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-050 | 타임아웃 10초 → SIM-04, 입력 유지 | N-09 E-01, J-01 (SCRUM-71 AC2 · 21), figma-check D-14 | `add-simulation-fallback` | simulation-fallback: 타임아웃 | 1.1 · 2.1 | `src/services/analyze.ts` · `src/pages/ErrorPage.tsx` | `src/services/services.test.ts` · `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-051 | 응답 해석 실패 → 1회 재시도 → SIM-03 low | N-09 E-02, C-03, J-01 (SCRUM-71 AC3) | `add-simulation-fallback` | simulation-fallback: 응답 해석 실패 | 1.1 · 2.3 | `src/services/analyze.ts` · `src/pages/Result.tsx` | `src/services/services.test.ts` · `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-052 | 재료 인식 실패 → SIM-04-B 후보 3개 · 단위 환산 불가 안내 | N-09 E-03, C-04, J-01 (SCRUM-69 AC3 · 17) | `add-simulation-fallback` | simulation-fallback: 재료 인식 실패 / 단위 환산 불가 | 1.2 · 2.2 · 2.3 | `src/services/candidates.ts` · `src/pages/ErrorPage.tsx` · `src/pages/SimulateInput.tsx` | `src/services/services.test.ts` · `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-053 | 서버 오류 → 평균 끼니, 연속 3회 → 알림 제안(mock) | N-09 E-04, J-01 (SCRUM-71 AC4), figma-check D-14 | `add-simulation-fallback` | simulation-fallback: 서버 오류와 연속 실패 | 1.3 · 2.1 | `src/services/failStreak.ts` · `src/pages/ErrorPage.tsx` | `src/services/services.test.ts` · `src/pages/ui.test.tsx` | 구현 완료 |
| REQ-060 | 레시피 분류(바로 가능 / 재료 필요) · meals_now | N-09 ① ③, J-01 (SCRUM-14 · 33 · 34 · 35) | `add-recipe-matching` | recipe-matching: 레시피 분류 / 지금 재료로 가능한 끼니 수 | 1.1 · 1.2 · 1.4 | `src/domain/recipes.ts` · `src/data/recipes.ts` | `src/domain/recipes.test.ts` | 구현 완료 |
| REQ-061 | 알레르기 · 기피 · 기한 지난 재료 레시피 제외 | P-05, N-05 레드라인, J-01 (SCRUM-35 · 38) | `add-recipe-matching` | recipe-matching: 먹으면 안 되는 레시피 제외 | 1.3 | `src/domain/recipes.ts` | `src/domain/recipes.test.ts` | 구현 완료 |
| REQ-062 | 결과 화면 레시피 두 구역 · 빈 상태 **(신규)** | F-02 SIM-03 ⑤, M-08, J-01 (SCRUM-36), figma-check D-12 | `add-recipe-matching` | recipe-matching: 결과 화면 레시피 영역 | 2.1 | `src/pages/Result.tsx` | `src/domain/engine.test.ts` · `src/pages/ui.test.tsx` | 구현 완료 |
| ~~REQ-070~~ | ~~하루 3회 한도 · 실패 미집계 · 00:00 초기화 · 안내 시트~~ | J-01 (SCRUM-72 · 22), P-08 `[확인 필요]` | ~~`add-daily-usage-limit`~~ (삭제) | — | — | — | — | **삭제** (2026-12-14 사용자 결정: 실제 AI API를 붙일 경우 하루 3회는 부족해 사용성이 떨어짐) |
| REQ-080 | 소비 계획 최대 10끼 · 21일 · 저장 | N-05 Should, N-09 ③, P-07, J-01 (SCRUM-15) | `add-consumption-plan` (미생성) | | | | | 보류 (Sprint 2) |

> 태스크 번호는 각 change의 `tasks.md` 기준. 모든 change의 마지막 태스크는 이 문서 갱신이다.

## 변경 이력

| 날짜 | 요구사항 ID | 내용 |
|---|---|---|
| 2026-12-14 | — | 문서 생성 |
| 2026-12-14 | REQ-001 ~ REQ-080 | Sprint 1 분석 승인(Q1 ~ Q8)에 따라 RTM 초안 반영, Change 8개 명세 작성 → 상태 '스펙 작성'. REQ-080은 Sprint 2 보류 |
| 2026-12-14 | REQ-005 · REQ-062 | 신규: 공통 헤더 · 탭 · mock 사용자(REQ-005), 결과 화면 레시피 영역(REQ-062). REQ-060 · 061 로직은 계획대로 `add-recipe-matching`에 둠 |
| 2026-12-14 | REQ-033 · REQ-050 ~ REQ-052 | 사용자 기획(화면 5 · Fallback 규칙) 반영: 입력 빈 상태 · 예시 채우기 신규, E-01 자동 재시도 없음 · E-02 템플릿 문장 예 · E-03 안내 문구 "재료 이름을 다시 확인해 주세요" 명시 |
| 2026-12-14 | REQ-001 ~ REQ-070 | Sprint 1 구현: 구현 위치 · 검증 기록. 자동 테스트 105개 통과 · `npm run build` 성공. 대비 테스트로 찾은 danger · muted 배지 글자 대비 미달(4.13 · 4.27:1)을 본문색 글자로 수정. Figma 화면 비교가 들어간 수동 확인 태스크가 남은 REQ는 "구현 완료 (수동 확인 대기)" |
| 2026-12-14 | REQ-020 ~ REQ-070 | Figma(F-01 · F-02) 화면 비교와 수동 흐름 확인 → [figma-check.md](figma-check.md). 구현은 스펙과 일치하고, 스펙과 Figma 사이 차이 14건(D-01 ~ D-14)은 반영 여부 결정 대기. REQ-020 ~ 022 · REQ-070은 수동 확인을 마쳐 "구현 완료" |
| 2026-12-14 | REQ-020 · 021 · 031 · 032 · 040 · 041 · 050 · 053 · 062 | Figma 차이 유형 A 10건(D-01 · 02 · 04 ~ 07 · 10 ~ 12 · 14)을 스펙 · 설계 · 태스크에 반영(사용자 승인). 오류 코드 SIM-504 · SIM-500, 남은 끼니 = 재고 양 ÷ 1끼 사용량으로 확정. 상태 "스펙 변경 · 재구현 필요" |
| 2026-12-14 | REQ-020 · 021 · 031 · 032 · 040 · 041 · 050 · 053 · 062 | Figma 반영 재구현: `Home.tsx` · `Header.tsx` · `SimulateInput.tsx` · `Analyzing.tsx` · `Result.tsx` · `ErrorPage.tsx`. 테스트 112개 통과, Figma 재비교 완료. 구현 중 고친 것: 기한 지난 재고에 레시피 추천이 붙던 문제(REQ-061), 재료 필요 레시피 끼니 수가 나머지 끼니를 넘던 문제, 소포장 설명을 엔진 비교 규칙(가격 있는 단위 우선)에 맞춤 |
| 2026-12-14 | REQ-030 ~ 033 · REQ-040 ~ 046 · REQ-050 ~ 053 · REQ-060 ~ 062 | 브라우저 수동 확인(375px): 시나리오 ① · ③ 담기까지(냉장고 재료 · 확인 횟수 반영), 오류 4종과 토글 끄기, 새우 알레르기 시 새우 레시피 제외 → REQ-040 ~ 062 "구현 완료". 확인 중 고친 것: 수량 · 단위 뒤 조사 오류("30개으로", "을(를)") → `src/lib/josa.ts`, 키보드가 [분석하기]를 가리는 문제 → `visualViewport`로 버튼을 키보드 위로 올림(design 위험 대응). 실제 휴대폰 키보드 확인이 남아 REQ-030 ~ 033은 "수동 확인 대기". 테스트 119개 통과 |
| 2026-12-14 | REQ-070 | 하루 분석 횟수 제한 삭제(사용자 결정). `add-daily-usage-limit` change 삭제, `src/services/usage.ts` · 입력 화면 "오늘 남은 분석 n회" · 한도 안내 시트 · 저장 키 `loop:v1:usage` 제거. 원본 Jira SCRUM-72는 수정하지 않음. 실제 AI API 연동 시 비용 · 남용 대응은 서버 쪽 새 change에서 다시 정한다 |
| 2026-12-14 | REQ-041 · REQ-042 · REQ-044 | 결과 화면 정보 위계 개편(사용자 요청 "정보가 많아 구분이 힘들다", `add-simulation-result` design D10 · tasks 7): 답(판정색 패널 · 제목 → 큰 숫자 → 끼니 블록 → 이유) → 결정(카드 밖 3칸 세그먼트) → 근거(라벨 · 값 행 + 소포장 비교 하위 구역) → 활용. 진행 막대를 한 칸 = 한 끼 블록으로 바꾸고 레시피 구역 "바로 / 나머지"와 같은 표식을 씀. 근거 행의 중복 지표 "지금 재료로 바로" 제거. 테스트 118개 통과, 375px 시나리오 ② · ③ 확인 |
| 2026-12-14 | REQ-042 · REQ-046 | 결정 기록을 담기와 합침(사용자 결정 B안, design D11 · tasks 8): [그대로 살게요] · [줄여서 살게요] 삭제, [샀어요, 냉장고에 담기] 확인 시 담은 양 < 처음 구매량이면 "줄여서 사기", 아니면 "그대로 사기"로 자동 기록. [이번엔 안 살게요]는 토글 버튼 하나로 남기고 다시 누르면 기록 삭제. 홈 "사기 전 확인 n회"는 그대로 결정 기록 수. 원본(Figma SIM-03 · Jira SCRUM-70 AC4 3버튼)은 수정하지 않음 → `sync-check.md` 기록. 테스트 119개 통과 |
