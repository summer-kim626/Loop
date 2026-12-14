# Tasks — add-daily-usage-limit

> Jira: [SCRUM-72](https://seungyeop2002.atlassian.net/browse/SCRUM-72) AC1 · AC2 · [SCRUM-22](https://seungyeop2002.atlassian.net/browse/SCRUM-22)

## 1. 집계

- [x] 1.1 `usage` 모듈(D1 읽기 · 날짜 바뀌면 0 · 증가)을 만들고 가짜 시계로 "자정 초기화", "같은 날 누적" 테스트로 확인 (REQ-070 · SCRUM-22)
- [x] 1.2 D2 집계 지점에 연결하고 "성공만 집계", "결과 화면 칩 재분석 미집계", "신뢰도 낮음 미집계" 테스트로 확인 (REQ-070 · SCRUM-72 AC1)

## 2. 표시 · 차단

- [x] 2.1 입력 화면 "오늘 남은 분석 n회"와 한도 안내 시트를 만들고 "4번째 시도 → 시트 · 분석 안 함", "시트 닫기 → 입력 유지" 테스트로 확인 (REQ-070 · SCRUM-72 AC2)

## 3. 통합 확인 · RTM

- [x] 3.1 분석 3회 성공 → 4번째 차단 → 시연 패널 초기화 → 다시 가능 흐름을 직접 확인 (REQ-070)
- [x] 3.2 `docs/traceability.md`에서 REQ-070 행을 갱신 (상태 보류 → 스펙 작성 이후 단계)
