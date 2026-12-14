# Tasks — add-simulation-engine

> Jira: [SCRUM-70](https://seungyeop2002.atlassian.net/browse/SCRUM-70) (18 · 19) · [SCRUM-69](https://seungyeop2002.atlassian.net/browse/SCRUM-69) AC2 (17)

## 1. 단위 · 사용량

- [x] 1.1 `units.ts`: 8종 단위 → 기본 단위 환산, 표기 보관, 평균 무게 표시, `unit_unsupported`를 구현하고 kg · L · 망 · 미지원 단위 단위 테스트로 확인 (REQ-013 · SCRUM-17)
- [x] 1.2 `portion.ts`: 수정값 → 이력(≥ 28일) → 평균 순서와 사용 비율 r을 구현하고 "이력 2주 → 평균 기준", "수정값 150g 우선" 테스트로 확인 (REQ-012)

## 2. 계산 · 판정

- [x] 2.1 `simulate.ts`: D3 식으로 meals_total · expiry_days · C · S · E · leftover를 구현하고 양파 1kg = 10끼 · 21일 테스트로 확인 (REQ-010 · SCRUM-18)
- [x] 2.2 cost_per_meal · small_pack을 구현하고 닭다리살 2kg 1,988원 · 500g 추천 · 가격 없음 → null 테스트로 확인 (REQ-010)
- [x] 2.3 `verdict.ts`: skip / reduce / buy 규칙과 권장 구매량을 구현하고 시나리오 ① ② ③ 시드가 buy · reduce · skip이 되도록 시드 수치를 맞춘 뒤 테스트로 고정 (REQ-011 · SCRUM-70 AC2)
- [x] 2.4 기한 지난 재고 제외(S 계산)를 구현하고 "계란 재고 전부 기한 지남 → skip 아님" 테스트로 확인 (REQ-011 · P-05)
- [x] 2.5 confidence(평균 기준 → mid, 그 외 high)를 구현하고 테스트로 확인 (REQ-012)

## 3. 이유 문장

- [x] 3.1 `reasons.ts`: D5 템플릿을 구현하고 숫자 ⊆ calc 값 · 40자 이내 · 금지어 미포함을 모든 시나리오에 대해 테스트로 확인 (REQ-011 · SCRUM-19 대체)

## 4. 통합 확인 · RTM

- [x] 4.1 `npm test`로 domain 테스트 전체 통과, 커버리지에서 `verdict.ts` 분기 100% 확인 (REQ-010 ~ REQ-013)
- [x] 4.2 `docs/traceability.md`에서 REQ-010 ~ REQ-013 행을 갱신
