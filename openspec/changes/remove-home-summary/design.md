# Design — remove-home-summary

## Decisions

### D1. 남는 화면

홈은 인사 → 사기 전 확인 카드 → 기한 임박 재료 순서다. 1024px 이상은 지금처럼 2단이고 왼쪽 열에 인사와 카드만 남는다.

### D2. 지우는 코드

`countThisWeek`, `startOfWeek`, `SAVED_AMOUNT_EXAMPLE`은 다른 곳에서 쓰지 않아 지운다. `.metrics` 스타일과 `freshKinds`는 마이페이지와 냉장고 화면이 쓰므로 남긴다.

## Mock 데이터 · localStorage

바뀌는 키는 없다. 결정 기록은 계속 저장하고 마이페이지가 읽는다.

## Risks / Trade-offs

- 사기 전 확인 횟수는 로그인한 사용자만 마이페이지에서 볼 수 있다.

## Figma 참조

- F-02 HOME-01 ④: 원본에는 요약 지표가 남아 있다.
