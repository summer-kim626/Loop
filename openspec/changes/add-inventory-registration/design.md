# Design — add-inventory-registration

## Context

- 셸 · 탭바 · 저장소 · 바텀시트 · 토스트는 `add-app-foundation`, 웹 배치는 `add-web-layout`을 쓴다. 요구사항은 `specs/inventory-registration` 참고.
- 재고(`InventoryLot`, 구매 건 단위 · P-06)는 `loop:v1:inventory`에 있다. 지금은 시드 · 예시 데이터 · 결과 화면 담기 시트 · 재고 수정 / 삭제만 재고를 바꾼다.
- 이미 있는 로직을 다시 쓴다: 재료 자동완성(`SimulateInput`의 사전 검색), `toBase`(P-03), `autoExpiry`(P-04), `isValidEdit`, `IngredientIcon`(REQ-096), `BottomSheet` · `Toast` · `StorageErrorNotice`.
- Figma `06 재고 등록`(F-01 `9:173`)은 2026-12-15에 이 설계에 맞게 고쳤다(검색란 · [빼기] · CTA "(2개)", 사진 카드 · 배지 숨김). 다만 프로토타입에만 있다. 스토리보드(F-02)의 5대 상태 프레임은 없다. 상태 화면은 냉장고 · 입력 화면 패턴을 따른다. `[확인 필요]`
- Notion N-06의 IA는 "재고 등록"과 "재고 확인(등록 전 최종 검토)"을 두 화면으로 나누지만, Figma `9:173`은 하나로 합쳤다. 이 설계는 Figma를 따른다. 대조 결과 V-01 ~ V-07은 proposal "N-06 대조 결과"에 있다.

## Goals / Non-Goals

**Goals:** 사용자가 재료 여러 개를 골라 수량 · 보관 · 기한을 확인한 뒤 한 번에 재고에 넣는다. 내 냉장고 모드가 실제로 쓸 만해진다.

**Non-Goals:** 사진 · 한 문장 등록, 결과 화면 담기 시트 교체, 사용자 정의 재료, 구매 건 합치기.

## Decisions

### D1. 경로와 진입

| 경로 | 화면 | 헤더 | 탭 강조 |
|---|---|---|---|
| `/fridge/add` | 재고 등록 | 뒤로 가기 + "재고 등록" | 냉장고 |

- `App.tsx`에서 `/fridge/add`를 `/fridge/:lotId`보다 **먼저** 선언한다. 그래야 `add`가 lotId로 해석되지 않는다.
- 냉장고 화면 머리 오른쪽에 보조 버튼 [+ 재료 담기]를 둔다. 냉장고 화면에는 메인 CTA가 없으므로 10% 비율을 해치지 않는다.
- 냉장고 빈 상태에는 [재료 직접 담기](`btn-primary`)를 첫 버튼으로 두고, 기존 [사기 전 확인하러 가기]를 보조 버튼으로 내린다. 빈 냉장고에서 할 일은 먼저 채우는 것이기 때문이다.

### D2. 화면 구성 (Figma 9:173 기준, 제외 요소 빼고)

```
← 재고 등록
냉장고에 담을 재료를 확인해 주세요
소비기한은 보관 방법에 맞춰 자동으로 넣어요.

[🔍 재료 이름으로 찾기 (예: 계란, 대파)      ]   ← combobox, 후보 최대 5
이번 장보기 · 12월 15일 ▾                 2개   ← 날짜 버튼(REQ-125)
┌───────────────────────────────────────┐
│ [두] 두부            [−] 1개 [+]        │
│      보관: 냉장 ▾                [빼기] │
│ 📅 소비기한 12월 20일까지 · 약 5일  [자동] │  ← 누르면 날짜 선택
├───────────────────────────────────────┤
│ ...                                    │
└───────────────────────────────────────┘
자주 사는 재료             눌러서 한 번에 담기
[계란][대파][두부✓][우유]
[돼지고기][버섯][당근][양배추]
┌ 소비기한 자동으로 넣기            (●━) ┐
│ 재료별 평균 보관 기간으로 채워요. 직접 고칠 수도 있어요. │
└───────────────────────────────────────┘
──────────── (고정 CTA 바)
확인이 필요한 재료가 1개 있어요            ← 비활성 이유(있을 때만)
[        냉장고에 담기 (2개)        ]
```

- 자동 기한 배지는 Figma대로 "자동"이다. N-06 시나리오 5의 '예상' 표시는 저장한 뒤 재고 상세(REQ-092)에서 보인다(V-06, 2026-12-15 사용자 결정).
- Figma와 다른 점: 한 문장 입력란 → 재료 검색란, 사진 등록 카드 삭제(결정 Q1), 항목 배지("사기 전 확인" · "추천으로 추가") 삭제, [빼기] 추가(Figma에 항목 삭제 수단이 없음).
- 자주 사는 재료 칸에는 Figma의 짧은 이름(돼지고기 · 버섯)을 쓰고, 담을 목록 항목에는 사전 이름(돼지고기 앞다리살 · 팽이버섯)을 쓴다. 매핑: 계란 `egg` · 대파 `green_onion` · 두부 `tofu` · 우유 `milk` · 돼지고기 `pork` · 버섯 `enoki` · 당근 `carrot` · 양배추 `cabbage`.
- 보관 방법 변경과 날짜 선택은 `BottomSheet` 안의 칩 · `<input type="date">`로 한다(재고 수정 시트와 같은 패턴). 구매일은 `max=오늘`, 소비기한은 `min=구매일`이다.
- 웹(768px 이상)에서는 입력 화면과 같이 본문 720px 한 열이고, CTA는 본문 열 아래에 고정한다(REQ-112).

### D3. 컬러 토큰

| 요소 | 토큰 |
|---|---|
| 화면 배경 | `--color-bg` |
| 검색란 · 목록 카드 · 격자 칸 · 토글 카드 | `--color-surface` |
| [냉장고에 담기] CTA · 토글 켜짐 · 선택된 칸 테두리 · "자동" 배지 글자 | `--color-primary` |
| "직접" 배지 | `--color-text-sub` 글자 + 테두리 |
| 오류 문구(수량 · 기한 · 사전에 없는 재료) | `--color-danger` + 경고 아이콘 + 글자 |
| [빼기] | `--color-text-sub` 글자 버튼(삭제 확인이 없는 가벼운 행동이라 danger를 쓰지 않음) |

상태는 색만으로 보이지 않는다. 선택된 칸은 체크 아이콘, 배지는 "자동" · "직접" 글자, 오류는 문장으로 같이 보인다.

### D4. 수량 스테퍼 단계

| 단위 | 한 단계 | 최소 |
|---|---|---|
| 개 · 봉 · 망 · 단 | 1 | 1 |
| g · ml | 100 | 100 |
| kg · L | 0.5 | 0.5 |

- 새 항목의 수량 · 단위 = `salesUnits[0]`(예: 계란 30개, 우유 1L, 양파 1망, 두부 1개).
- 단위는 바꾸지 않는다(첫 판매 단위로 고정). 단위 선택이 필요하다는 피드백이 오면 다음 change에서 다룬다.
- 직접 입력은 소수 둘째 자리까지 받고, 저장할 때 `toBase`로 기본 단위 값으로 바꾼다. 환산이 실패하면(`ok: false`) 그 항목을 오류로 표시한다. 첫 판매 단위는 사전이 환산을 보장하므로 실제로는 일어나지 않는다.
- `displayLabel` = `{수량}{단위}`(예: "1.5L", "30개", "1망"). 재고 수정(REQ-093)이 기본 단위로 라벨을 다시 쓰는 방식은 그대로 둔다.

### D5. 도메인 함수 (`src/domain/registration.ts`, 순수 함수)

```ts
interface DraftItem {
  key: string;            // 목록 안 식별자 (ids.ts)
  ingredientId: string;
  quantity: number;       // 입력 단위 기준
  unit: InputUnit;
  storage: Storage;
  expiresAt: string | null;
  expiryMode: 'auto' | 'manual';
}
interface RegisterDraft { purchasedAt: string; autoExpiry: boolean; items: DraftItem[]; }

newItem(ingredientId, draft): DraftItem                 // 기본값 + 자동 기한
addOrBump(draft, ingredientId): RegisterDraft           // 있으면 한 단계 증가 (REQ-121 · 122)
stepQuantity(item, +1 | -1): DraftItem                  // D4
setStorage / setPurchasedAt / setAutoExpiry / setManualExpiry  // auto 항목만 재계산 (REQ-124 · 125)
itemError(item, purchasedAt): null | 'quantity' | 'expiry_missing' | 'expiry_before_purchase' | 'no_guide'
toLots(draft, newId): InventoryLot[]                    // toBase 환산, expiryUserSet = (mode === 'manual')
```

- 자동 기한 = `autoExpiry(ingredientId, storage, purchasedAt)`. `null`이면 `no_guide`.
- 토글 끔 → `auto` 항목의 `expiresAt = null`(`expiry_missing`). 다시 켬 → `auto` 항목을 다시 계산한다.
- 저장은 `setInventory([...getInventory(), ...toLots(draft)])` 한 번으로 끝낸다. 중간에 실패해도 일부만 들어가지 않는다.

### D6. 5대 상태

| 상태 | 화면 |
|---|---|
| Normal | 검색 + 목록 + 격자 + 토글 + CTA |
| Empty | 목록 자리에 빈 안내(+ 시연 모드 [예시 채우기]), CTA 비활성 |
| Active | 선택된 격자 칸(체크), 열린 자동완성 · 시트, 스테퍼 누름 |
| Error | 항목별 오류 문장 + CTA 위 이유, 사전에 없는 재료 안내, 저장 실패 경고 띠(REQ-104) |
| Loading | 없음 (localStorage 동기) |

### D7. 작성 중 목록 저장

- 키 `loop:v1:register-draft`에 `RegisterDraft`를 바뀔 때마다 저장한다. 입력 초안(`loop:v1:draft`, REQ-030)과 같은 방식이다.
- 저장 성공 · [나가기] · [처음 상태로 되돌리기](REQ-003) · 모드 전환(REQ-100) 때 지운다.
- 구매일이 저장된 지 오래돼 오늘보다 미래가 되는 일은 없다. 그래서 날짜 보정은 하지 않는다. 단, 저장된 `purchasedAt`이 오늘보다 미래면(시계 변경) 오늘로 맞춘다.
- 백업(REQ-102)에는 넣지 않는다. 작성 중 임시 값이기 때문이다.

### D8. 시연 모드 예시

[예시 채우기]는 양파 1망(냉장, 자동 기한 1월 5일) · 감자 1봉(실온, 자동 기한 12월 29일)을 담는다. Figma 목록의 두 재료를 따랐다. 시연 모드에서만 보인다(REQ-101).

### D9. 다른 change 문장 정리

`fridge-inventory`(REQ-091 빈 상태 버튼, REQ-090 머리 버튼)는 아직 아카이브 전이라 delta로 고칠 수 없다. 사용자 확인 후 `add-fridge-inventory` 스펙의 빈 상태 문장을 "[재료 직접 담기](→ 재고 등록) · [사기 전 확인하러 가기]"로 고치고, proposal의 Won't("재고 직접 등록")에 이 change로 옮겼다는 메모를 단다(tasks 4.1).

## Risks / Trade-offs

- **사전에 없는 재료는 등록할 수 없다.** 22종 밖의 재료를 산 사용자는 막힌다. 사전 확장이나 사용자 정의 재료는 별도 change로 다룬다. 안내 문구로 이유를 알려 준다.
- **자주 사는 재료가 고정 8개다.** 개인화 기준이 원본에 없어 Figma 그대로 둔다. `[확인 필요]`
- **단위를 바꿀 수 없다.** 계란을 "10구"로 사도 30개에서 줄여야 한다. 직접 입력으로 보완한다.
- **Figma CTA 개수 표기("4개")와 다르다.** 항목 수로 센다(결정 Q4 확정). 냉장고에 새로 생기는 카드 수와 같아 사용자가 결과를 예상하기 쉽다.

## Figma 참조

- `06 재고 등록`: https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=9-173
