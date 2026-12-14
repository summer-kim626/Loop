# Proposal — add-daily-usage-limit

## Why

Jira SCRUM-72는 무료 사용자의 사기 전 확인을 하루 3회로 제한하고, 넘으면 언제 다시 쓸 수 있는지 알려 주도록 한다. 정책 원본(P-08) 본문은 읽지 못했으므로, Jira AC 범위 안에서 간단한 안내 시트로만 구현한다(승인 Q3).

## What Changes

- 하루 3회 분석 한도, 실패한 분석은 세지 않음, 매일 00:00(KST) 초기화 (REQ-070)
- 입력 화면에 "오늘 남은 분석 n회" 표시
- 한도를 넘겨 분석을 시작하면 분석 대신 안내 시트(다시 쓸 수 있는 시각) 표시

### 개발 범위 (Must)

REQ-070

### 제외 범위 (Won't)

- 유료 플랜 · 결제 · 한도 늘리기 (CLAUDE.md §4 결제 금지)
- 서버 측 한도 검증 (mock — 브라우저 저장소 기준이라 우회 가능함을 감수)
- P-08 본문의 세부 규칙 (읽지 못함 `[확인 필요]`)

## Capabilities

### New Capabilities

- `daily-usage-limit`: 하루 분석 횟수 집계 · 제한 · 초기화와 한도 안내

### Modified Capabilities

없음

## Impact

- 저장 키 `loop:v1:usage` 사용 시작
- `add-purchase-input`의 [분석하기] · 질문 칩 시작 지점과 `add-simulation-result`의 `analyze` 성공 지점에 연결
- 시연 패널 [처음 상태로 되돌리기]로 횟수도 초기화됨

## 관련 Jira

- [SCRUM-72](https://seungyeop2002.atlassian.net/browse/SCRUM-72) AC1 · AC2 · 하위 [SCRUM-22](https://seungyeop2002.atlassian.net/browse/SCRUM-22)

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| J-01 | SCRUM-72 AC1 · AC2 (하루 3회, 실패 미집계, 초기화 안내) | https://seungyeop2002.atlassian.net/browse/SCRUM-72 |
| N-09 | P-08 무료 한도 — 임베드라 본문 미확인 `[확인 필요]` | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
| F-02 | 해당 화면 없음 (신규 안내 시트) | — |
| — | 승인 Q3, 불일치 M-13 | `docs/sprint1-analysis.md` |
