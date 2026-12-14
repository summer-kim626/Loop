# Proposal — add-app-foundation

## Why

Sprint 1의 모든 화면(홈 · 사기 전 확인)은 같은 앱 틀, 컬러 시스템, mock 데이터 위에서 동작한다. 백엔드 없이 발표 시연까지 해야 하므로(CLAUDE.md §4), 화면을 만들기 전에 공통 셸과 시연용 데이터 · 오류 체험 장치를 먼저 갖춘다.

## What Changes

- 모바일 퍼스트 앱 셸: 최대 너비 440px 중앙 정렬 카드형 레이아웃, 데스크톱에서는 가운데 정렬 (REQ-001)
- 60:30:10 컬러 토큰 · Pretendard 폰트 · 공통 헤더 · 하단 탭바(홈 / 냉장고 / 사기 전 확인 / 레시피 / 마이), 미구현 탭은 "준비 중" 안내 (REQ-001, REQ-005)
- 한국어 mock 데이터: 재료 사전 · 레시피 · 재고 · 소비 이력 · 프로필, 시연 시나리오 3종(양파 1kg · 닭다리살 2kg · 계란 30구) + localStorage 저장 (REQ-002)
- 시연 패널: [예시 데이터 채우기] 버튼 (REQ-003), [오류 Fallback 체험] 토글 (REQ-004)
- 로그인된 mock 사용자 1명으로 고정 (승인 Q6)
- 정적 빌드(`npm run build`) · Vercel 배포 설정

### 개발 범위 (Must)

REQ-001 · REQ-002 · REQ-003 · REQ-004 · REQ-005

### 제외 범위 (Won't)

- 로그인 · 회원가입 · 로그인 바텀시트(P-01) — mock 사용자로 대체
- 실제 백엔드 · DB · 외부 API · 푸시 알림
- 냉장고 · 레시피 · 마이 탭의 실제 화면 (Sprint 1 범위 밖)

## Capabilities

### New Capabilities

- `app-shell`: 앱 공통 레이아웃, 컬러 · 타이포 체계, 헤더 · 탭바 내비게이션
- `demo-data`: mock 데이터 시드와 저장, 시연용 예시 데이터 채우기와 오류 Fallback 체험 설정

### Modified Capabilities

없음

## Impact

- 새 프로젝트 골격: `package.json`, Vite 설정, `src/` 구조, `vercel.json`
- 이후 모든 Change가 이 셸 · 토큰 · mock 데이터 저장소를 사용한다

## 관련 Jira

- [SCRUM-11](https://seungyeop2002.atlassian.net/browse/SCRUM-11) 에픽 (직접 대응하는 스토리 없음 — CLAUDE.md 요구 사항)

## 참조 자료

| 소스 ID | 자료 | URL |
|---|---|---|
| — | CLAUDE.md §1 · §3 · §4 (프로젝트 목표 · 컬러 시스템 · 데이터 · 배포 제약) | 저장소 `CLAUDE.md` |
| N-05 | Day08 PRD §3 사용자 시나리오 (mock 시나리오 원본) | https://app.notion.com/p/Day08-prd-435db552eeff80038d2cfb4230b5d6a8 |
| N-09 | Day10 운영 정책서 ⑤ Fallback E-01 ~ E-04, P-01 | https://app.notion.com/p/432db552eeff804f990cc6f371ef046e |
| F-01 | 프로토타입 컴포넌트 Header · Button · Tab Bar | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=0-1 |
| F-02 | 스토리보드 HOME-01 ⑥ 하단 탭바 | https://www.figma.com/design/CviUM3stADTyltWQeq6CEj/LOOP?node-id=12-198 |
| — | Sprint 1 분석 · 승인 Q5 · Q6 · Q8 | `docs/sprint1-analysis.md` |
