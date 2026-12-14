# Design — add-app-foundation

## Context

- 저장소에는 아직 소스코드가 없다 (`src/` 비어 있음). 이 Change가 프로젝트 골격을 처음 만든다.
- 제약: 정적 빌드 · Vercel 배포, 백엔드 · 인증 · 외부 API 없음, 데이터는 mock + localStorage (CLAUDE.md §4).
- 이유와 범위는 proposal.md 참고. 요구사항은 `specs/app-shell`, `specs/demo-data` 참고.

## Goals / Non-Goals

**Goals:**
- 이후 Change 2 ~ 8이 그대로 올라탈 수 있는 셸 · 라우팅 · 토큰 · 데이터 저장소 계층
- 시연 시나리오 3종을 한 번에 불러오고 오류를 재현하는 장치

**Non-Goals:**
- 화면별 기능(홈 · 입력 · 결과)은 각 Change에서 만든다
- 계산 로직은 `add-simulation-engine`에서 만든다

## Decisions

### D1. 기술 스택 — Vite + React + TypeScript + Vitest (승인 Q8)
- React Router(브라우저 라우팅) + `vercel.json` rewrite로 새로고침 시 SPA 경로 유지.
- 테스트: Vitest + React Testing Library + jsdom. 
- 스타일: 전역 `tokens.css`(CSS 변수) + 컴포넌트별 CSS Modules. CSS-in-JS · UI 라이브러리는 쓰지 않는다 — 토큰 외 색 사용을 막기 쉽고 의존성이 적다.
- 대안: Next.js(정적 export 가능하지만 서버 기능이 필요 없고 설정이 무거움) → 채택하지 않음.

### D2. 컬러 토큰 (CLAUDE.md §3)

| 토큰 | 값 | 쓰임 |
|---|---|---|
| `--color-bg` | `#F8FAFC` | 앱 바깥 · 본문 배경 (60%) |
| `--color-surface` | `#FFFFFF` | 카드 · 시트 · 헤더 · 탭바 (30%) |
| `--color-primary` | `#147A52` | 메인 CTA · 현재 탭 · 강조 수치 (10%) |
| `--color-success` | `#059669` | 그대로 사기 · 신선 |
| `--color-warning` | `#D97706` | 줄여서 사기 · D-2~3 · 추가 필요 재료 |
| `--color-danger` | `#DC2626` | 이번엔 사지 않기 · D-1 이하 · 기한 지남 · 오류 |
| `--color-text` | `#1F2933` | 본문 |
| `--color-text-sub` | `#6B7280` | 보조 텍스트 |

- 연한 배경(배지 · 선택 상태)과 테두리는 새 HEX를 만들지 않고 `color-mix(in srgb, var(--color-*) N%, var(--color-surface))`로 만든다. 파생 변수(`--color-primary-soft`, `--color-border` 등)는 `tokens.css` 안에서만 정의한다.
- 폰트: Pretendard (CDN `@font-face`, 실패 시 시스템 sans-serif).
- Figma 변수(초록 `#1F9D6B`, Noto Sans KR)와 다른 점은 CLAUDE.md 기준을 따른다.

### D3. 화면 경로

| 경로 | 화면 | Figma |
|---|---|---|
| `/` | HOME-01 홈 | [12:198](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-198) |
| `/simulate` | SIM-01 입력 | [12:354](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-354) |
| `/simulate/analyzing` | SIM-02 분석 중 | [12:489](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-489) |
| `/simulate/result` | SIM-03 결과 | [12:597](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-597) |
| `/simulate/error` | SIM-04 · SIM-04-B 오류 | [12:778](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-778) · [88:665](https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=88-665) |

이 Change에서는 경로와 빈 화면 틀만 만들고, 각 화면은 해당 Change가 채운다.

### D4. mock 데이터 구조

정적 데이터(코드에 포함, 저장소에 쓰지 않음):

```ts
type BaseUnit = 'g' | 'ml' | 'ea';
type InputUnit = 'g' | 'kg' | 'ml' | 'L' | '개' | '봉' | '망' | '단';
type Storage = 'fridge' | 'freezer' | 'room';

interface Ingredient {             // 재료 사전
  id: string;                      // 'onion'
  name: string;                    // '양파'
  aliases: string[];               // ['양파', '햇양파']
  category: string;                // '채소'
  defaultStorage: Storage;
  baseUnit: BaseUnit;
  unitToBase: Partial<Record<InputUnit, number>>; // 망 → 1000 (g), 단 → 평균 무게
  avgPortionBase: number;          // 1인 가구 평균 한 끼 사용량
  avgWeeklyUses: number;           // 1인 가구 평균 주간 사용 끼니 수
  shelfLifeDays: Partial<Record<Storage, [number, number]>>; // 범위 → 짧은 값 사용(P-04)
  salesUnits: { label: string; quantity: number; unit: InputUnit; price?: number }[];
}

interface Recipe { id: string; name: string; minutes: number;
  ingredients: { ingredientId: string; amountBase: number }[]; }
```

저장 데이터(localStorage):

```ts
interface InventoryLot {           // 구매 건 단위 (P-06)
  id: string; ingredientId: string;
  quantityBase: number; displayLabel: string;   // '1망' 등 입력 표기 보관 (P-03)
  purchasedAt: string; storage: Storage; expiresAt: string;
  expiryUserSet: boolean;          // 사용자가 직접 입력한 기한은 덮어쓰지 않음 (P-04)
}
interface Profile { weeklyHomeMeals: number; allergies: string[]; dislikes: string[];
  portionOverrides: Record<string, number>; }   // 재료별 1끼 사용량 수정값
interface ConsumptionLog { ingredientId: string; amountBase: number; date: string; }
interface DemoSettings { failureEnabled: boolean;
  failureType: 'timeout' | 'parse' | 'unknown_ingredient' | 'server'; }
```

### D5. localStorage 키

모든 키는 `loop:v1:` 접두어를 쓴다. 버전을 올리면 이전 키는 무시하고 시드로 시작한다.

| 키 | 값 | 이 Change에서 |
|---|---|---|
| `loop:v1:inventory` | `InventoryLot[]` | 생성 |
| `loop:v1:profile` | `Profile` | 생성 |
| `loop:v1:consumption-log` | `ConsumptionLog[]` | 생성 |
| `loop:v1:demo` | `DemoSettings` | 생성 |
| `loop:v1:draft` | SIM-01 입력 초안 | 키만 예약 (`add-purchase-input`) |
| `loop:v1:decisions` | 판정 선택 기록 | 키만 예약 (`add-simulation-result`) |
| `loop:v1:fail-streak` | 연속 실패 횟수 | 키만 예약 (`add-simulation-fallback`) |
| `loop:v1:usage` | 일일 사용 횟수 | 키만 예약 (`add-daily-usage-limit`) |

- 저장소 접근은 `storage` 모듈 하나로 모으고, 읽을 때 형식 검증에 실패하면 시드를 돌려준다.
- 날짜는 KST 기준 ISO 문자열. 시연 재현성을 위해 "오늘"은 `clock` 모듈 하나에서 얻는다.

### D6. 시나리오 시드

| 시나리오 | 입력 | 재고 · 프로필 | 기대 판정 |
|---|---|---|---|
| ① 양파 1kg | 양파 1kg (1망) | 감자 · 달걀 · 돼지고기 등, 양파 없음, 소비 이력 8주 | `buy` |
| ② 닭다리살 2kg | 닭다리살 2kg · 15,900원 · 소포장 비교 켬 | 주간 집밥 4회, 닭다리살 이력 있음 | `reduce` |
| ③ 계란 30구 | 계란 30개 | 재고 계란 18개 | `skip` |

정확한 수치(1끼 사용량 · 보관 기한)는 `add-simulation-engine` 테스트에서 판정이 기대값과 맞도록 맞춘다. 기본 시드는 시나리오 ①과 같다.

### D7. 시연 패널
- 헤더 오른쪽의 작은 [시연] 버튼으로 바텀시트를 연다. 실제 사용자 기능과 섞이지 않게 점선 테두리 + "시연용" 라벨.
- 시트 구성: [예시 데이터 채우기](시나리오 3종) · [오류 Fallback 체험] 토글 + 오류 종류 4개 · [처음 상태로 되돌리기].
- 오류 체험이 켜지면 화면 위쪽에 "오류 체험 중: 타임아웃" 띠를 고정 표시한다.
- 분석 요청 모듈(`add-simulation-result`에서 구현)은 요청 시점에 `loop:v1:demo`를 읽어 오류를 주입한다.

## Risks / Trade-offs

- [Pretendard CDN 실패] → 시스템 폰트로 대체되어 글자 폭이 달라질 수 있음. 레이아웃은 고정 너비 텍스트에 의존하지 않게 만든다.
- [시연 패널이 실제 기능처럼 보임] → "시연용" 라벨 · 점선 스타일로 구분.
- [localStorage 스키마 변경] → 키 버전 접두어로 이전 데이터를 무시.

## Migration Plan

- 신규 프로젝트라 마이그레이션 없음. Vercel 프로젝트 연결은 사용자가 Vercel 대시보드에서 한다 (빌드 명령 `npm run build`, 출력 `dist`).
