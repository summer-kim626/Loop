# Design — simplify-inventory-registration

## Context

- 등록 화면과 자동 기한 계산은 `add-inventory-registration`, 상세의 수정 시트는 `add-fridge-inventory`(REQ-093)에 구현돼 있다.
- 재료 사전은 22종이고 `shelfLifeDays`에 보관 방법별 범위가 있다. 값은 출처 없는 예시다(`src/data/ingredients.ts` 머리 주석).
- 새로 담는 재고는 두 곳에서 만든다: 재고 등록 화면(`toLots`)과 결과 화면 담기 시트(`StoreSheet`).
- `openspec/specs/`가 아직 비어 있다. 이 change는 `add-inventory-registration` · `add-simulation-result`를 먼저 아카이브한 뒤에 아카이브한다.
- 스펙 시나리오의 "오늘"은 2026-12-15이고, 기한은 지금 사전 값을 쓴 예시다. 사전 검증(REQ-128)으로 값이 바뀌면 시나리오의 날짜도 고친다.

## Goals / Non-Goals

**Goals:** 재고를 넣을 때 재료와 양만 정하면 끝나게 한다. 자동으로 정한 값은 보이고, 나중에 고칠 수 있다.

**Non-Goals:** 판정 계산식 변경, 상세 수정 시트 변경, 재료 추가, 서버 DB.

## Decisions

### D1. 등록 항목 구성

```
[두] 두부                    [−] 1개 [+]
     냉장 기준 약 5일 · 12월 20일까지 [예상]   ← 글자만, 누를 수 없음
                                      [빼기]
```

- 화면 보조 문구가 고치는 방법을 한 번만 알린다. 항목마다 반복하지 않는다.
- 배지는 "자동" 대신 상세와 같은 "예상"을 쓴다. 등록과 상세에서 같은 뜻을 같은 말로 보인다.
- 토글 카드, 보관 방법 시트, 소비기한 시트를 없앤다. 구매일 시트는 남긴다.

### D2. 보관 가정

- `stockStorage(ingredient)`: `defaultStorage === 'freezer' ? 'fridge' : defaultStorage`.
- 두 저장 경로와 결과 계산(`expiryDaysOf`)이 이 함수를 같이 쓴다.
- 대안: 새우의 `defaultStorage`를 냉장으로 변경 → 냉동으로 파는 재료라는 정보가 없어져 제외.
- 담기 시트는 결과의 `expiry_days`와 같은 기한을 보여 준다.

### D3. 사전 출처 구조

- `Ingredient`에 `shelfLifeSource`를 더한다: 보관 방법별 `{ title, url, checkedAt }` 또는 `'unverified'`.
- 대조표는 `docs/shelf-life-sources.md`에 둔다: 재료 · 보관 방법 · 지금 값 · 자료 값 · 채택 값 · 출처 · 판단 메모.
- 자료마다 값이 다르면 짧은 쪽을 쓴다(P-04의 짧은 값 원칙).
- 후보 조사는 마쳤다(2026-12-22, [docs/shelf-life-sources.md](../../../docs/shelf-life-sources.md)). USDA FoodKeeper(W-01) + FDA 보관표(W-02)로 확정했다(결정 Q9).

### D4. 데이터와 이전 버전 호환

- localStorage 키는 그대로다: `loop:v1:inventory`, `loop:v1:register-draft`.
- `InventoryLot` 구조는 바꾸지 않는다. 새로 담는 재고는 `expiryUserSet: false`다.
- `RegisterDraft`에서 `autoExpiry`를, `DraftItem`에서 `storage` · `expiresAt` · `expiryMode`를 뺀다. 보관 방법과 기한은 재료와 구매일로 계산한다.
- 이전 형식의 작성 중 목록은 남는 필드(재료 · 수량 · 단위 · 구매일)만 읽는다. 지우지 않는다.

### D5. 사전 값 변경의 영향

- 줄이는 값은 docs/shelf-life-sources.md 3절을 따른다. `defaultStorage`는 바꾸지 않는다.
- 판정이 없어져(`remove-purchase-verdict`) 끼니 수는 소비기한과 상관없다. 바뀌는 것은 표시하는 날짜뿐이다. 닭다리살 2kg은 "12끼 · 냉장 1일 안에 드세요"가 된다.
- 시연 시나리오 3종의 재료와 끼니 수는 그대로다.

### D6. 컬러 토큰

| 요소 | 토큰 |
|---|---|
| 예상 기한 한 줄 | `--color-text-sub` (`--color-surface` 위) |
| "예상" 배지 | 재고 상세와 같은 `badge-muted` |
| [냉장고에 담기] CTA | `--color-primary` |
| 수량 오류 | `--color-danger` + 글자 |

### D7. 5대 상태

| 상태 | 바뀌는 점 |
|---|---|
| Normal | 항목에 읽기 전용 한 줄 |
| Empty | 변화 없음 |
| Active | 보관 방법 · 소비기한 시트가 없어짐. 구매일 시트는 유지 |
| Error | 수량 오류와 저장 실패만 남음. 기한 관련 오류 3종 삭제 |
| Loading | 없음 (localStorage 동기) |

## Risks / Trade-offs

- **잘못된 자동값이 검토 없이 저장된다.** → 사전 검증(REQ-128), 읽기 전용 표시, 상세에서 수정으로 줄인다.
- **기본값보다 짧은 보관 방법이 남아 있다.** 양파는 기본이 냉장(21일)이라 실온에 두면(14일) 기한이 7일 길게 잡힌다. 결정 Q3의 보정은 기본이 냉동인 재료만 다룬다. 사전 검증 뒤 차이가 큰 재료가 더 있으면 사용자에게 다시 확인한다.
- **냉동 보관하는 사용자는 기한이 짧게 잡힌다.** 임박 알림이 일찍 뜨고, 고치려면 상세에 들어가야 한다. 냉동을 자주 하는 사용자에게는 부담이 등록에서 수정으로 옮겨 갈 수 있다.
- **닭고기를 사서 바로 냉동한 사용자에게는 기한이 1일로 저장된다.** 담기 시트의 "냉동했다면 담은 뒤 재료를 눌러 바꿔 주세요" 안내(REQ-046)와 등록 화면 보조 문구로 줄인다. 시트 안내는 냉동 보관 안내(REQ-135)와 같은 조건을 쓴다: 닭다리살 · 소고기 · 새우(사용자 결정 2026-12-22).
- **포장지에 적힌 기한을 등록할 때 넣을 수 없다.** 담은 뒤 상세에서 넣는다.
- **성공 지표가 없다(결정 Q6).** 부담이 실제로 줄었는지, 자동값이 맞는지 판단할 기준이 없다. 필요해지면 재료당 등록 조작 수와 상세에서 기한을 고친 비율을 함께 보는 것을 제안한다.
- **되돌리기:** 재고 데이터 구조가 그대로라 화면과 로직만 되돌리면 된다.

## Figma 참조

- `06 재고 등록`: https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=9-173 (아직 이전 디자인)
