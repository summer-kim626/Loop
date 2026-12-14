# Proposal — add-simulation-fallback

## Why

분석이 실패했을 때 입력을 잃거나 빈 화면을 보면 사용자는 다시 오지 않는다. 운영 정책서는 실패 유형 4가지(E-01 ~ E-04)마다 사용자가 볼 화면과 다음 행동을 정해 두었다(N-09 ⑤). 발표 시연에서도 [오류 Fallback 체험]으로 이 흐름을 보여 줘야 한다(CLAUDE.md §4).

## What Changes

- 타임아웃(10초) → 오류 화면(SIM-04), 입력 유지, [다시 시도] · [입력 내용 수정] (REQ-050)
- 응답 해석 실패 → 1회 재시도 → 그래도 실패하면 계산값 + 템플릿 문장으로 결과 화면, 신뢰도 낮음 표시 (REQ-051)
- 재료 인식 실패 → 재료 인식 실패 화면(SIM-04-B), 비슷한 재료 후보 3개 → 그 이름으로 다시 분석 (REQ-052)
- 서버 오류 → 오류 화면에 평균 기준 끼니 수, 연속 3회 실패 시 "결과 알림 받기" 제안(mock) (REQ-053)
- 단위 환산 불가 → 입력 화면으로 돌아가 단위 아래 안내 (REQ-052)

### 개발 범위 (Must)

REQ-050 · REQ-051 · REQ-052 · REQ-053

### 제외 범위 (Won't)

- 실제 푸시 알림 발송 · 알림 권한 요청 (UI mock만)
- 오류 로그 수집 · 모니터링 연동
- 원본 오류 코드(SIM-422 등) 노출 — 예시값이라 쓰지 않음 (M-14)
- (2026-12-14 추가) Figma 화면 비교 결과 D-14를 반영한다. 자세한 차이는 `docs/figma-check.md`에 있다.

## Capabilities

### New Capabilities

- `simulation-fallback`: 분석 실패 유형별 사용자 화면 · 복구 행동 · 연속 실패 처리

### Modified Capabilities

없음

## Impact

- `/simulate/error` 화면(SIM-04 · SIM-04-B), `analyze` 모듈의 타임아웃 · 재시도 처리
- 저장 키 `loop:v1:fail-streak` 사용 시작
- `add-app-foundation`의 [오류 Fallback 체험] 설정으로 4종을 재현

## 관련 Jira

- [SCRUM-71](https://seungyeop2002.atlassian.net/browse/SCRUM-71) AC2 ~ AC4 · 하위 [SCRUM-21](https://seungyeop2002.atlassian.net/browse/SCRUM-21) (제목 문구는 C-03 이전 것, AC 기준으로 구현 — M-10)
- [SCRUM-69](https://seungyeop2002.atlassian.net/browse/SCRUM-69) AC3 재료 인식 실패 · 하위 [SCRUM-17](https://seungyeop2002.atlassian.net/browse/SCRUM-17)

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| N-09 | ⑤ Fallback E-01 ~ E-04, P-11(본문 미확인) | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
| N-05 | 예외 시나리오 2 · 3 | https://app.notion.com/p/Day08-prd-435db552eeff80038d2cfb4230b5d6a8 |
| F-02 | 스토리보드 SIM-04 · SIM-04-B | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-778 · https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=88-665 |
| F-01 | 프로토타입 05 분석 오류 · 05-B 재료 인식 실패 | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=4-212 · https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=87-343 |
| — | 결정 C-03 · C-04, 불일치 M-10 · M-14 | `docs/sync-check.md`, `docs/sprint1-analysis.md` |
