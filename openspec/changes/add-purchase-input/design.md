# Design — add-purchase-input

## Context

- Figma: 스토리보드 [SIM-01 12:354](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-354), 프로토타입 [02 입력 3:105](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=3-105). 요구사항은 `specs/purchase-input` 참고.
- 재료 사전 · 재고 타입은 `add-app-foundation` D4, 단위 환산은 `add-simulation-engine` `units.ts`.

## Goals / Non-Goals

**Goals:** 입력 검증 · 자동완성 · 칩 · 초안 저장 · 분석 시작 요청 객체(`SimulationInput`) 만들기.

**Non-Goals:** 분석 실행과 화면 전환 이후(`add-simulation-result`), 재료 인식 실패 처리(`add-simulation-fallback`).

## Decisions

### D1. 폼 상태와 초안
- 폼 상태 하나(`PurchaseDraft`)를 `useReducer`로 관리하고, 바뀔 때마다 300ms 디바운스로 `loop:v1:draft`에 저장.
```ts
interface PurchaseDraft { name: string; ingredientId: string | null;
  quantity: string; unit: InputUnit | null; price: string;
  compareSmallPack: boolean; smallPackTouched: boolean; selectedChip: string | null; }
```
- 문자열로 보관하고 검증 시 숫자로 바꾼다(입력 중 "1." 같은 값 유지).
- 분석 시작 시 `SimulationInput`으로 바꿔 라우터 상태로 넘긴다. 초안은 [샀어요, 냉장고에 담기] 완료 시에만 지운다.

### D2. 자동완성
- 정규화(공백 제거 · 소문자) 후 이름 · 별칭의 부분 일치. 앞 글자 일치를 먼저, 최대 5개.
- 사전에서 고르지 않고 직접 친 이름이 사전 이름 · 별칭과 정확히 같으면 자동으로 `ingredientId`를 채운다. 아니면 `null`로 분석 → 재료 인식 실패 경로.
- 접근성: `role="combobox"` + `listbox`, 위 · 아래 키와 Enter 지원.

### D3. 단위당 가격
- g · kg → 100g당, ml · L → 100ml당, 개 · 봉 · 망 · 단 → 환산 후 기본 단위 기준(개는 1개당). 환산 불가 단위면 표시하지 않음.

### D4. 질문 칩 목록
- 정적 목록 3개: "1인 가구 기준으로 많아요?", "냉동하면 얼마나 가요?", "소포장이 나을까요?"(가격 있을 때만).
- 질문 답변은 템플릿(`add-simulation-result` design D6)에서 만든다.

### D5. 5대 상태

| 상태 | 표현 |
|---|---|
| Normal | 입력 폼 + 하단 고정 [분석하기] |
| Loading | 없음 (사전 · 재고는 동기) |
| Empty | 처음 진입: 빈 상태 안내 + [예시 채우기], 칩 · 버튼 비활성 모양(`aria-disabled`, 누르면 안내 문구) |
| Error | 필드 아래 오류 글자 `--color-danger` + 입력 테두리 |
| Active | 선택된 칩 `--color-primary` 테두리 + 연한 배경, 버튼 눌림 |

### D6. 사용 토큰
`--color-surface`(입력 카드) · `--color-primary`([분석하기], 선택 칩, 토글 켬) · `--color-danger`(검증 오류) · `--color-text` · `--color-text-sub`(단위당 가격, 보유 재료 안내).

### D7. Figma 반영 (figma-check D-05 · D-06 · D-07)

- 화면 제목 · 설명을 입력 카드 위에 둔다.
- 분류 · 보관 표시는 재료 입력란 안 오른쪽(보조 텍스트). 입력란 오른쪽 여백을 늘려 겹치지 않게 한다.
- 칩 상태: `selectedChip: salesUnitLabel | 'custom' | null`. 수량 · 단위 입력란은 `selectedChip === 'custom'` 또는 사전 밖 재료 또는 초안 값이 칩과 불일치일 때 보인다. 예시 채우기 값이 칩과 맞으면 그 칩이 선택된다.
- 소포장 설명: 입력 양보다 작은 판매 단위 중 가격이 있는 단위를 먼저, 그중 가장 큰 것. 엔진 `small_pack`은 가격 있는 단위만 비교하므로 이 순서로 맞춘다. 가격 있는 단위가 없으면 가장 큰 더 작은 단위를 가격 없이 보여 준다.

## Risks / Trade-offs

- [사전에 없는 재료가 많음] → 시연 시나리오 재료 + 흔한 재료 20종 이상으로 사전을 채움(`add-app-foundation` 3.1). 그 외는 재료 인식 실패 화면에서 후보로 안내.
- [하단 고정 버튼이 모바일 키보드에 가림] → `visualViewport` 높이에 맞춰 버튼 위치 조정, 안 되면 폼 끝에 같은 버튼을 한 번 더 둔다.
