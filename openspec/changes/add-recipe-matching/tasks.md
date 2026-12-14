# Tasks — add-recipe-matching

> Jira: [SCRUM-14](https://seungyeop2002.atlassian.net/browse/SCRUM-14) · [SCRUM-33](https://seungyeop2002.atlassian.net/browse/SCRUM-33) · [SCRUM-34](https://seungyeop2002.atlassian.net/browse/SCRUM-34) · [SCRUM-35](https://seungyeop2002.atlassian.net/browse/SCRUM-35) · [SCRUM-36](https://seungyeop2002.atlassian.net/browse/SCRUM-36) · [SCRUM-38](https://seungyeop2002.atlassian.net/browse/SCRUM-38)

## 1. 매칭 로직

- [x] 1.1 시나리오 재료별 레시피 mock 데이터를 보강(바로 가능 ≥ 1 · 재료 필요 ≥ 2)하고 형식 검증 테스트로 확인 (REQ-060 · SCRUM-33 · SCRUM-34)
- [x] 1.2 `matchRecipes` 후보 · 분류 · 모자란 재료 · servings를 만들고 "양파 달걀볶음 바로 가능", "양파 감자조림 감자 2개 필요", "레시피 없음" 테스트로 확인 (REQ-060 · SCRUM-35)
- [x] 1.3 알레르기 · 기피 제외와 기한 지난 재고 미집계를 만들고 D2 속성 테스트로 금지 레시피 0건 확인 (REQ-061 · SCRUM-38)
- [x] 1.4 `simulate()`의 `meals_now`를 채우고 "6끼", "상한 10끼" 테스트와 기존 engine 테스트 전체 통과 확인 (REQ-060)

## 2. 결과 화면 레시피 영역

- [x] 2.1 SIM-03 ⑤ 두 구역 · 모자란 재료 칩 · 빈 상태 · 준비 중 안내를 만들고 "두 구역 표시", "레시피 없음", "판정 영향 없음" 렌더 테스트로 확인 (REQ-062 · SCRUM-36)

## 3. 통합 확인 · RTM

- [x] 3.1 시나리오 ① ② ③과 알레르기(새우)를 넣은 프로필로 결과 화면 레시피 영역을 직접 확인하고 Figma SIM-03 ⑤와 비교 (REQ-060 ~ REQ-062)
- [x] 3.2 `docs/traceability.md`에서 REQ-060 ~ REQ-062 행을 갱신 (REQ-062 신규 행 추가)

## 4. Figma 반영 ([figma-check.md](../../../docs/figma-check.md))

- [x] 4.1 레시피 행 끼니 수와 구역 제목 끼니 수를 만들고 "바로 6끼 · 나머지 4끼", "나머지 0 이하 → 재료가 더 필요해요" 렌더 테스트로 확인 (REQ-062 · D-12)
- [x] 4.2 375px에서 Figma SIM-03 ⑤(`12:597`)와 다시 비교
