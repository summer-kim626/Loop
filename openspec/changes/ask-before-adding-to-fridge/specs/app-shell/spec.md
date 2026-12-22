# Spec Delta — app-shell

## REMOVED Requirements

### Requirement: 로그인된 mock 사용자

**Reason**: 재고를 추가할 때 가입을 권하려면 미가입 상태가 필요하다(사용자 결정 A1 · A2 · A6, 2026-12-22).

**Migration**: `membership`의 REQ-139 · REQ-140이 대신한다. 로그인 없이 사기 전 확인을 쓰는 동작은 REQ-139에서 유지한다. 실제 인증 요청은 여전히 만들지 않는다.
