# Tasks — add-simulation-fallback

> Jira: [SCRUM-71](https://seungyeop2002.atlassian.net/browse/SCRUM-71) AC2 ~ AC4 · [SCRUM-21](https://seungyeop2002.atlassian.net/browse/SCRUM-21) · [SCRUM-69](https://seungyeop2002.atlassian.net/browse/SCRUM-69) AC3 · [SCRUM-17](https://seungyeop2002.atlassian.net/browse/SCRUM-17)

## 1. 실패 판정 로직

- [x] 1.1 `analyze`에 10초 타임아웃과 parse 1회 자동 재시도 · `confidence: 'low'` 결과를 넣고 가짜 타이머로 "10초 초과 → 재요청 없이 timeout", "첫 실패만 → 정상", "두 번 실패 → low 결과" 테스트로 확인 (REQ-050 · REQ-051 · SCRUM-21)
- [x] 1.2 `unknown_ingredient` · `unit_unsupported` 분기와 후보 추천(편집 거리 ≤ 2, 최대 3개, 시연 시 같은 분류)을 만들고 "양퍄 → 양파", "후보 없음" 테스트로 확인 (REQ-052 · SCRUM-17)
- [x] 1.3 연속 실패 저장(`loop:v1:fail-streak`, 시스템 실패만, 성공 시 0)을 만들고 "3회 → 제안", "성공 → 0", "재료 실패는 미집계" 테스트로 확인 (REQ-053)

## 2. 오류 화면

- [x] 2.1 SIM-04(안내 · [다시 시도] · [입력 내용 수정] · 서버 오류 시 평균 끼니 · 알림 제안 카드)를 만들고 "입력 내용 수정 → 입력 유지", "서버 오류 → 평균 약 10끼" 테스트로 확인 (REQ-050 · REQ-053 · SCRUM-71 AC2 · AC4)
- [x] 2.2 SIM-04-B("재료 이름을 다시 확인해 주세요" · 후보 칩 · [입력 내용 수정])를 만들고 "후보 클릭 → 재분석 → 결과" 테스트로 확인 (REQ-052 · SCRUM-69 AC3)
- [x] 2.3 결과 화면 신뢰도 낮음 안내 띠와 입력 화면 단위 오류 안내를 만들고 렌더 테스트로 확인 (REQ-051 · REQ-052 · SCRUM-71 AC3)

## 3. 통합 확인 · RTM

- [x] 3.1 시연 패널에서 오류 4종을 차례로 켜고 양파 1kg을 분석해 각각 기대 화면이 나오는지, 토글을 끄면 정상 결과로 돌아오는지 직접 확인하고 Figma SIM-04 · SIM-04-B와 비교 (REQ-050 ~ REQ-053, REQ-004)
- [x] 3.2 `docs/traceability.md`에서 REQ-050 ~ REQ-053 행을 갱신

## 4. Figma 반영 ([figma-check.md](../../../docs/figma-check.md))

- [x] 4.1 오류 화면 공통 제목 · 종류별 안내 · 입력한 내용 카드 · 오류 코드 줄을 만들고 "타임아웃 → SIM-504 · 입력한 내용", "서버 오류 → SIM-500 · 잠시 후 다시 시도" 테스트로 확인. 기존 오류 화면 테스트를 새 문구에 맞게 고친다 (REQ-050 · REQ-053 · D-14)
- [x] 4.2 375px에서 Figma SIM-04(`12:778`)와 다시 비교
