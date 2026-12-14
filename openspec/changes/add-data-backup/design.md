# Design — add-data-backup

## Context

- 저장소는 `src/lib/storage.ts` 하나로 모인다. `read(key, isValid, fallback)`은 저장값이 없거나 형식이 틀리면 `fallback()`(시드)을 쓰고 저장까지 한다. `write()`는 실패를 조용히 무시한다.
- 시연 패널(`DemoPanel`)은 예시 채우기 · 오류 체험 · 처음 상태로를 담는다. 헤더의 [시연] 버튼으로 연다.
- 요구사항은 `specs/data-backup` 참고. 원본(Notion · Figma · Jira)에 이 기능의 근거가 없어 사용자 요청을 근거로 한다.

## Goals / Non-Goals

**Goals:** 한 기기 · 한 브라우저에서 내 재고를 안전하게 쓰고, 파일로 옮기거나 되살린다.

**Non-Goals:** 서버 동기화, 계정, 병합, 암호화, 자동 파일 저장.

## Decisions

### D1. 사용 모드 저장

| 키 | 값 | 기본값 |
|---|---|---|
| `loop:v1:mode` | `"demo"` \| `"real"` | 없으면 `"demo"` |
| `loop:v1:backup-meta` | `{ lastExportAt?: string(ISO), lastImportAt?: string(ISO), persist?: "granted" \| "denied" \| "unsupported" }` | `{}` |

- 기본값을 시연 모드로 두어 기존 시연 흐름 · 테스트 · 발표가 그대로 동작하게 한다(CLAUDE.md §4 시연 기능 필수).
- `clearAll()`(처음 상태로)은 시연 모드에서만 보이므로 두 키도 함께 지운다.

### D2. 모드별 기본값 (REQ-101)

`storage.ts`의 접근자가 모드를 보고 fallback을 고른다.

| 데이터 | 시연 모드 fallback | 내 냉장고 모드 fallback |
|---|---|---|
| 재고 | `seedInventory(today)` | `[]` |
| 소비 이력 | `seedConsumptionLog(today)` | `[]` |
| 프로필 | `seedProfile()` | `seedProfile()` (주 5회 · 알레르기 없음 — mock 값이 아닌 기본 설정이라 그대로 씀) |
| 결정 기록 | `[]` | `[]` |

- 손상된 저장값(형식 검증 실패)도 같은 fallback을 쓴다. 내 냉장고 모드에서 손상 시 빈 값으로 덮어쓰면 복구 기회를 잃으므로, **내 냉장고 모드에서는 손상값을 `loop:v1:corrupt:<key>`에 한 번 옮겨 둔 뒤** 빈 값을 쓴다 `[확인 필요: 복구 UI는 이번 범위 밖]`.
- 분석 서비스(`analyze.ts`)는 모드가 `real`이면 `demo.failureEnabled`를 무시한다. 헤더의 "오류 체험 중" 띠도 시연 모드에서만 보인다.

### D3. 패널 구성

```
[시연 모드]                         [내 냉장고 모드]
시연용 도구 (점선 시트)               설정 (일반 시트)
┌ 사용 모드 ────────────────┐       ┌ 사용 모드 ──────────────┐
│ 지금: 시연 모드             │       │ 지금: 내 냉장고 모드       │
│ [내 냉장고로 쓰기]          │       │ [시연 모드로 바꾸기]       │
└──────────────────────────┘       └────────────────────────┘
예시 데이터 채우기 (기존)              ┌ 내 데이터 ───────────────┐
오류 Fallback 체험 (기존)             │ 재고 n건 · 마지막 백업 …   │
처음 상태로 되돌리기 (기존)            │ (백업 권유 notice)        │
┌ 내 데이터 (같은 구역) ──────┐       │ [백업 파일 내려받기]       │
└──────────────────────────┘       │ [백업 파일 불러오기]       │
                                   │ 보관 요청 결과             │
                                   └────────────────────────┘
```

- 시연 모드에서도 내보내기 · 불러오기를 쓸 수 있다(시연 데이터를 미리 백업하는 용도).
- 헤더 버튼: 시연 모드 "시연"(점선 테두리 유지), 내 냉장고 모드 "설정"(실선).
- 전환 확인은 패널 안의 notice + 버튼 2 ~ 3개로 처리한다(기존 "예시로 채우기" 확인과 같은 패턴). 시트 위에 시트를 겹치지 않는다.

### D4. 백업 파일 형식 (REQ-102)

```json
{
  "app": "loop",
  "schemaVersion": 1,
  "exportedAt": "2026-12-15T09:30:00.000Z",
  "data": {
    "inventory": [ /* InventoryLot[] */ ],
    "profile": { /* Profile */ },
    "consumptionLog": [ /* ConsumptionLog[] */ ],
    "decisions": [ /* DecisionRecord[] */ ]
  }
}
```

- 파일 이름: `loop-backup-${today()}.json` (KST 날짜). `JSON.stringify(_, null, 2)`로 사람이 읽을 수 있게 한다.
- 내려받기: `Blob` + `URL.createObjectURL` + `<a download>` 클릭. iPhone Safari는 공유 · 저장 시트로 열린다. 네트워크 요청 없음.
- 모드는 파일에 넣지 않는다. 불러오면 항상 내 냉장고 모드가 된다(D5).

### D5. 불러오기 검증 순서 (REQ-103)

1. `file.size > 1_048_576` → "파일이 너무 커요"
2. `JSON.parse` 실패, 또는 `app !== "loop"`, 또는 `schemaVersion`이 정수가 아님 → "Loop 백업 파일이 아니에요"
3. `schemaVersion > 1` → "더 새 버전의 Loop에서 만든 파일이에요"
4. `data`의 네 항목을 기존 검증 함수(`isInventory` · `isProfile` · `isLogs` · 결정 기록 검증)로 확인. 하나라도 실패 → "파일 내용이 손상됐어요"
5. 통과 → 미리보기(건수 · 내보낸 날짜 KST) → 확인 시 네 키를 쓰고, 입력 초안을 지우고, 모드를 `real`로, `lastImportAt`을 갱신

- 결정 기록 검증은 지금보다 엄격하게(`id` · `resultId` · `date` · `choice` · `systemVerdict` 형식) 만들어 `decisions.ts`에서 내보낸다.
- 파일 읽기는 `file.text()`만 쓴다. 파일 내용은 화면에 그대로 끼워 넣지 않는다(건수 · 날짜만 표시).
- 네 키는 하나씩 쓰지만, 모두 검증한 뒤에만 쓰기를 시작하므로 반쯤 바뀐 상태가 생기지 않는다. 쓰기 중 저장 실패가 나면 D6 안내를 띄운다.

### D6. 저장 실패 안내 (REQ-104)

- `write()`가 `setItem` 예외를 잡으면 `storageError` 이벤트를 내보낸다(구독자 목록은 기존 `subscribe`와 별도).
- 앱 루트의 `StorageErrorNotice`가 이벤트를 받아 화면 위쪽에 경고 띠(`role="alert"`, [닫기], 8초 뒤 자동으로 닫힘) "저장하지 못했어요. 백업 파일을 내려받아 두세요"를 띄운다. 같은 안내는 10초 안에 한 번만 띄운다.
  - 구현 중 변경(2026-12-15): 처음엔 토스트였지만, 저장 직후 뜨는 성공 토스트("냉장고에서 뺐어요" 등)가 같은 자리를 덮어써 안내가 사라졌다. 그래서 토스트와 따로 띄운다.
- 저장에 실패한 키는 메모리에만 있는 값으로 표시해 두고, 다시 읽을 때 그 값을 돌려준다. 그래야 저장소가 비어 있어도 시드로 되돌아가지 않고 이번 세션 화면이 계속 동작한다(테스트로 발견).

### D7. 보관 요청과 백업 권유 (REQ-104)

- 내 냉장고 모드로 바뀌는 순간(전환 · 불러오기) `navigator.storage?.persist?.()`를 한 번 부르고 결과를 `backup-meta.persist`에 저장한다. API가 없으면 `"unsupported"`이고 문구를 숨긴다.
- 백업 권유 조건: 모드 `real` && 재고 1건 이상 && (`lastExportAt` 없음 || 오늘 − lastExportAt > 7일).
- "마지막 백업" 표시는 "오늘" · "n일 전" · "아직 없어요".

### D8. 다른 change와의 관계

- `add-app-foundation`의 `demo-data` 스펙(REQ-002 "저장값이 없으면 시드", REQ-003 · 004 시연 패널)이 내 냉장고 모드에서는 달라진다. 아직 아카이브 전이라 MODIFIED delta를 쓸 수 없다.
- 구현할 때 해당 스펙 문장에 "시연 모드에서"라는 조건과 REQ-100 · 101 참조를 넣는다(태스크 5.1, 사용자 확인 후).
- 아카이브 순서: `add-app-foundation` → … → `add-fridge-inventory` → `add-data-backup`.

### D9. 사용하는 컬러 토큰

`--color-surface`(시트) · `--color-primary`(내려받기 버튼, 선택 모드 표시) · `--color-warning-soft`(전환 · 백업 권유 notice) · `--color-danger-soft`(불러오기 오류 · 덮어쓰기 경고) · `--color-text` · `--color-text-sub` · `--color-border`(설정 버튼 실선).

## Risks / Trade-offs

- 사용자가 백업을 안 하면 브라우저 데이터 삭제 시 복구할 수 없다 → 7일 권유와 보관 요청으로 줄이되, 완전히 막지는 못한다.
- 불러오기는 통째로 바꾸므로 두 기기에서 따로 쓰면 한쪽 데이터가 사라진다 → 미리보기에서 건수와 날짜를 보여 주고 확인을 받는다. 병합은 범위 밖.
- 내 냉장고 모드 기본값이 `seedProfile()`(주 5회)라서, 사용자 습관과 다를 수 있다 → 결과 화면의 근거 [수정](REQ-043)으로 고칠 수 있다.
- CLAUDE.md "실사용자 데이터 범위 밖"과 충돌 → 구현 전 사용자 승인 후 CLAUDE.md에 예외를 적는다(proposal 참고).
