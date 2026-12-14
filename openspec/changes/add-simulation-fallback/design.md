# Design — add-simulation-fallback

## Context

- `add-simulation-result` D1의 `analyze`가 `{ ok: false, error }`를 돌려주는 지점을 이 Change가 화면으로 잇는다.
- 화면: 스토리보드 [SIM-04 12:778](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-778) · [SIM-04-B 88:665](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=88-665), 프로토타입 [05 분석 오류 4:212](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=4-212) · [05-B 재료 인식 실패 87:343](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=87-343). 05-B로 들어가는 프로토타입 연결은 없다(M-14) — 구현은 E-03 규칙으로 들어간다.
- 요구사항은 `specs/simulation-fallback` 참고.

## Goals / Non-Goals

**Goals:** 실패 4종 + 단위 환산 불가의 화면 분기, 재시도 · 타임아웃 · 연속 실패 계산, 후보 추천.

**Non-Goals:** 실제 네트워크 오류 처리(네트워크 요청이 없음).

## Decisions

### D1. 실패 처리 위치

| 실패 | 발생 | 처리 | 화면 |
|---|---|---|---|
| timeout | `analyze`의 10초 타이머 / 시연 주입 | streak +1 | SIM-04 (안내 + 두 버튼) |
| parse | 시연 주입 (첫 시도 · 재시도 모두 실패) | 1회 자동 재시도 → 실패 시 `simulate()` 결과 + `confidence: 'low'` | SIM-03 + 안내 띠 |
| unknown_ingredient | `ingredientId === null` 또는 시연 주입 | streak 변화 없음 | SIM-04-B |
| server | 시연 주입 | streak +1, 평균값으로 `simulate()` 시도 | SIM-04 + 평균 끼니 |
| unit_unsupported | `units.ts` | streak 변화 없음 | SIM-01 단위 오류 |

- 시연 주입 시 오류는 짧은 지연(약 1.5초) 뒤 돌려준다. 실제 10초를 기다리지 않는다. 10초 타이머 자체는 단위 테스트(가짜 타이머)로 검증한다.
- 연속 실패는 사용자 입력 잘못(재료 · 단위)과 구분해 시스템 실패(timeout · server)만 센다.

### D2. 후보 추천
- 이름 정규화 후 사전 이름 · 별칭과 편집 거리(Levenshtein) 계산, 거리 ≤ 2이거나 부분 일치인 것을 거리 순 최대 3개.
- 시연 주입으로 재료가 사전에 있는데도 실패시키는 경우, 입력 재료와 같은 분류의 재료 3개를 후보로 쓴다(입력 재료 포함).
- 후보 선택 → 초안의 이름 · `ingredientId` 교체 → 분석 중 화면.

### D3. 연속 실패 `loop:v1:fail-streak`
```ts
interface FailStreak { count: number; lastFailedAt: string | null; }
```
- 성공 시 0. 3 이상이면 오류 화면에 "결과 알림 받기" 카드. 누르면 "알림을 신청했어요 (예시 기능)" 안내만.

### D4. 5대 상태

| 상태 | SIM-04 | SIM-04-B |
|---|---|---|
| Normal | 안내 + 버튼 2개 (+ 평균 끼니) | 안내 + 후보 칩 + [입력 내용 수정] |
| Loading | [다시 시도] 후 분석 중 화면 | 후보 선택 후 분석 중 화면 |
| Empty | — | 후보 0개 → 칩 영역 숨김 |
| Error | 3회 연속 → 알림 제안 카드 | — |
| Active | 버튼 눌림 | 후보 칩 눌림 |

### D5. 사용 토큰
`--color-danger`(오류 아이콘 + "분석 오류" 글자), `--color-warning`(신뢰도 낮음 안내 띠, 글자는 `--color-text`), `--color-primary`([다시 시도], 후보 칩 테두리), `--color-surface` · `--color-text-sub`.

### D6. Figma 반영 (figma-check D-14)

- SIM-04 구성: 아이콘 → 제목 "분석을 끝내지 못했어요" → 종류별 안내(타임아웃 "분석이 오래 걸리고 있어요", 서버 "잠시 후 다시 시도해 주세요") + "입력한 내용은 그대로 남아 있어요" → 입력한 내용 카드(`session.lastInput`) → 평균 끼니(서버 오류) → 알림 제안(3회 연속) → 오류 코드 줄 → 버튼 2개.
- 오류 코드: `ERROR_CODE = { timeout: 'SIM-504', server: 'SIM-500' }`. 실제 문의 기능은 없다.
- SIM-04-B(재료 인식 실패)는 바꾸지 않는다.

## Risks / Trade-offs

- [parse 실패를 실제로는 만들 수 없음] → 시연 주입으로만 재현됨을 문서 · 시연 패널 설명에 적는다.
- [편집 거리 후보가 엉뚱함] → 거리 ≤ 2 제한, 없으면 후보 없이 안내.
- [P-11 대기 시간 세부 규칙 미확인] → N-09 E-01의 10초를 따른다 `[확인 필요: P-11 본문]`.
