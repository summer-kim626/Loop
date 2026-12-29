# Design — hide-lot-id-in-url

## Context

재고 상세는 `/fridge/:lotId`를 쓴다. 예시 재고의 ID는 `seed-egg`처럼 재료 이름이고, 사용자가 담은 재고의 ID는 무작위다. `cleanLocation()`이 GA4와 Beusable에 넘기는 주소는 정리하지만, Meta 픽셀과 Clarity는 `document.location`을 직접 읽어 정리할 틈이 없다.

## Decisions

### D1. 재고 ID는 방문 기록 상태로 넘긴다
`LotCard`에서 `navigate('/fridge/detail', { state: { lotId } })`로 열고, `FridgeDetail`은 `useParams` 대신 `useLocation().state`에서 읽는다. 브라우저가 방문 기록마다 상태를 보관하므로 새로고침과 뒤로 · 앞으로 가기에서 유지된다. 값이 문자열이 아니면 없는 것으로 본다.

| 대안 | 고르지 않은 이유 |
|---|---|
| 예시 재고 ID를 `seed-1`처럼 바꾸기 | 이미 저장된 기기를 옮겨야 하고, 재고 ID는 계속 전송된다 |
| GTM에서 Meta · Clarity의 주소를 덮어쓰기 | 도구마다 따로 막아야 하고, 도구를 더하면 다시 샌다 |
| 쿼리나 해시로 넘기기 | 두 도구가 주소 전체를 읽는다 |
| `sessionStorage`에 마지막 재고 저장 | 뒤로 · 앞으로 가기에서 다른 재고가 보일 수 있다 |

### D2. 경로

| 경로 | 화면 |
|---|---|
| `/fridge/add` | 재고 등록 (그대로) |
| `/fridge/detail` | 상태에 재고 ID가 있으면 상세, 없으면 `/fridge`로 바꿔 보냄 |
| `/fridge/*` | `/fridge`로 바꿔 보냄 |

바꿔 보낼 때는 모두 `replace`를 써서 뒤로 가기에 남기지 않는다.

### D3. 예전 주소는 수집보다 먼저 바꾼다
라우터가 주소를 바꾸는 때는 화면을 그린 뒤라, 그 전에 `initAnalytics()`가 도구를 불러온다. 그래서 `src/main.tsx`에서 `initAnalytics()`보다 먼저 예전 주소를 `history.replaceState`로 `/fridge`로 바꾼다. 쿼리(UTM)는 유지하고 `/fridge/add`와 `/fridge/detail`은 건드리지 않는다. 수집을 껐는지와 상관없이 실행한다. D2의 `/fridge/*`는 앱 안에서 잘못된 주소로 갔을 때의 안전장치로 둔다.

상태 없이 `/fridge/detail`을 바로 연 경우에는 재고 ID가 없으므로 라우터에 맡긴다. 이때 `page_view`는 `/fridge/detail`과 `/fridge`로 한 번씩 간다.

### D4. `cleanPath`는 그대로 둔다
`/fridge/<무엇이든>` → `/fridge/detail` 규칙을 남긴다. 주소에 ID가 다시 들어가도 GA4와 Beusable은 막는다.

### D5. 화면 상태

| 상태 | 화면 |
|---|---|
| Normal · Active | 지금의 상세 화면 그대로 |
| Error | 보던 재고가 삭제됨: "재료를 찾을 수 없어요". 설명은 "이미 냉장고에서 뺀 재료예요." |
| Empty | 어떤 재고인지 모름: 냉장고 목록으로 이동 |
| Loading | 해당 없음 |

새 화면과 새 색상 토큰이 없다. mock 데이터와 localStorage 키도 바뀌지 않는다. 관련 Figma 원본은 F-02이며 주소 형식은 다루지 않는다.

## Risks

- [재고를 즐겨찾기한 사용자는 목록부터 봄] → 목록에서 한 번 더 누르면 된다.
- [방문 기록 상태를 읽는 도구가 있으면 ID가 나갈 수 있음] → 배포 전후 Meta · Clarity 요청 내용을 직접 확인한다(태스크 3.2 · 3.3).
- [Clarity 전송은 압축돼 주소가 안 보일 수 있음] → 압축을 푼 내용에서 `seed-`를 찾는다.
- [이전 버전으로 되돌림] → 저장 데이터가 그대로라 문제없다.
