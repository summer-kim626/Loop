# Design — add-daily-usage-limit

## Context

- 정책 P-08 본문을 읽지 못해(분석 문서 '읽지 못한 원본'), Jira SCRUM-72 AC만 근거로 한다. Figma에 화면이 없어 기존 바텀시트 패턴을 쓴다.
- 요구사항은 `specs/daily-usage-limit` 참고.

## Goals / Non-Goals

**Goals:** 횟수 집계 · 차단 · 안내를 가장 단순하게.

**Non-Goals:** 결제 · 플랜, 서버 검증, 위변조 방지.

## Decisions

### D1. 저장 `loop:v1:usage`
```ts
interface DailyUsage { date: string /* KST YYYY-MM-DD */; count: number; }
```
- 읽을 때 `date`가 오늘(`clock`)과 다르면 `{ date: 오늘, count: 0 }`으로 본다(자정 초기화를 타이머 없이 처리).
- 한도 상수 `DAILY_LIMIT = 3`.

### D2. 집계 지점 (M-13 가정)
- 증가: 입력 화면 [분석하기] · 입력 화면 질문 칩에서 시작한 분석이 `ok: true`이고 `confidence !== 'low'`일 때 1회.
- 미증가: 모든 실패, 결과 화면 질문 칩 재분석, [양 줄여서 보기], 근거 수정 재계산.
- 재료 인식 실패 화면에서 후보로 다시 분석해 성공하면 1회로 센다(입력을 고쳐 새로 분석한 것으로 봄).
- 칩 재분석을 한도에 넣을지는 원본에 없다(M-13). 사용자에게 불리하지 않은 쪽(미집계)으로 두고 `[확인 필요: P-08]`로 남긴다.

### D3. 차단 위치
- 분석 시작 직전(`startAnalysis`)에서 남은 횟수를 확인. 0이면 라우팅하지 않고 시트를 연다. 진행 중 분석에는 영향 없음.

### D4. 화면
- 입력 화면 [분석하기] 위 작은 글자 "오늘 남은 분석 n회" (`--color-text-sub`, 0회면 `--color-danger` + "0회" 글자).
- 안내 시트: 제목 "오늘 무료 분석 3회를 모두 썼어요", 본문 "내일 0시에 다시 쓸 수 있어요", 버튼 [확인](`--color-primary`). 유료 안내 · 결제 버튼 없음.

### D5. 5대 상태

| 상태 | 표현 |
|---|---|
| Normal | 남은 n회 표시 |
| Loading | 없음 |
| Empty | 해당 없음 (0회는 Error로 봄) |
| Error | 0회 → 빨간 표시, 시작 시 안내 시트 |
| Active | 시트 [확인] 눌림 |

## Risks / Trade-offs

- [브라우저 저장소라 지우면 한도 우회] → mock MVP라 감수(proposal 제외 범위).
- [시연 중 한도에 걸림] → 시연 패널 [처음 상태로 되돌리기]로 초기화. 필요 시 시연 패널에 횟수 초기화만 따로 두는 것은 구현 시 판단.

## Open Questions

- P-08 본문의 실제 한도 · 집계 규칙. 확인되면 상수와 D2만 바꾼다.
