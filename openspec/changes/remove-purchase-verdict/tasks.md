# Tasks — remove-purchase-verdict

## 1. 계산

- [x] 1.1 `simulate.ts` · `portion.ts`를 새 계산식으로 바꾸고 `verdict.ts` · `reasons.ts` · `avgUseRate`를 삭제. "시금치 1단 4끼 · 3일", "집밥 횟수와 무관", "기한 지난 재고 제외", 22종 모두 판매 단위 1개로 0끼가 아닌지 테스트로 확인 (REQ-010 · REQ-011 · REQ-012)
- [x] 1.2 `scenarios.ts`에서 `expectedVerdict`를 없애고 시나리오 3종이 10 · 12 · 15끼인지 테스트로 확인 (REQ-002)
- [x] 1.3 `analyze.ts`의 응답 검증과 템플릿, `answers.ts`의 질문을 고치고 "두 번 실패" 테스트로 확인 (REQ-045 · REQ-051)
- [x] 1.4 `decisions.ts`를 샀어요 / 안 샀어요로 바꾸고 "이전 기록", 이전 백업 불러오기 테스트로 확인 (REQ-042)

## 2. 화면

- [x] 2.1 결과 화면을 결과 카드 · 집에 있는 끼니 · 1끼 사용량 수정 · 가격 비교로 바꾸고 각 시나리오 렌더 테스트로 확인 (REQ-041 · REQ-043 · REQ-044 · REQ-046 · REQ-136)
- [x] 2.2 입력 · 결과 화면에서 "1인 가구 기준으로 많아요?" 칩을 없애고 렌더 테스트로 확인 (REQ-045)
- [x] 2.3 랜딩 시뮬레이터 결과와 `landing.html`의 판정 문구 · 배지 색을 고치고 랜딩 테스트로 확인 (REQ-133 · REQ-134)

## 3. 통합 확인 · RTM

- [x] 3.1 `npm test` · `npm run build` 통과를 확인하고, 375 · 1280px에서 시나리오 3종과 시금치 결과, 글자 대비(WCAG AA)를 확인 (REQ-041 · REQ-136)
- [x] 3.2 docs/traceability.md의 구현 위치 · 검증 · 상태를 갱신 (REQ-136)
