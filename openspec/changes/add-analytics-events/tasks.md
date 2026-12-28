# Tasks — add-analytics-events

## 0. 구현 전 확인

- [x] 0.1 결정 T1 ~ T6을 사용자에게 확인받아 proposal에 기록 — 2026-12-28 (REQ-138 · REQ-148 · REQ-149)
- [x] 0.2 T7 ~ T9를 포함한 최종 검토와 구현 승인을 받는다 (전체) — 2026-12-28
- [x] 0.3 `add-analytics-consent` 구현이 끝났는지 확인한다 (REQ-142)
- [x] 0.4 승인 후 CLAUDE.md §4에 예외 문구를 더한다 (REQ-149)

## 1. 이벤트 모듈

- [x] 1.1 `track`과 허용 목록을 만들고 미동의 · 목록 밖 값 · 이전 값 비우기 · GTM 없음 테스트로 확인 (REQ-149)
- [x] 1.2 재료 분류와 용량 구간 변환을 만들고 경계값 · 사전에 없는 재료 테스트로 확인 (REQ-149)
- [x] 1.3 `page_view`와 주소 정리를 만들고 재고 상세 · UTM · 화면 이동 1회 테스트로 확인 (REQ-150)

## 2. 이벤트 연결

- [x] 2.1 랜딩: `cta_click` · `simulator_view`, 테스트로 확인 (REQ-148)
- [x] 2.2 계산: `simulator_view` · `form_start` · `simulation_submit` · `simulation_complete` · `simulation_recalculate`, 중복 방지와 재시도 테스트로 확인 (REQ-148)
- [x] 2.3 결정: `decision_start` · `decision_cancel` · `decision_complete`, 닫는 방법별 테스트로 확인 (REQ-148)
- [x] 2.4 추가와 가입: `inventory_add` · `sign_up`, 순서 · 저장 실패 · 가입 경로 4곳 테스트로 확인 (REQ-148 · REQ-139)
- [x] 2.5 가입 안내 문구를 바꾸고 기존 테스트를 맞춘다 (REQ-139)

## 3. 통합 확인

- [x] 3.1 `npm test` · `npm run build` 통과, 브라우저에서 전체 흐름의 `dataLayer` 순서와 값 확인 (REQ-148 · REQ-149) — 2026-12-28: 테스트 311개 · 빌드 통과. GTM 로드를 막고 결과 → 결정 → 가입 → 재고 상세 흐름 확인

## 4. 콘솔 설정 · 배포 (사용자와 함께)

- [x] 4.0 Meta 픽셀 · Clarity를 어떻게 할지 정한다 (REQ-149) — 2026-12-28 유지, 고지와 화면 가리기 추가
- [x] 4.1 design D5대로 GTM · GA4를 설정한다 (REQ-148) — 2026-12-28: 사용자 요청으로 Claude in Chrome에서 설정. GA4는 바로 적용, GTM은 작업공간에 저장만 하고 게시하지 않음
- [x] 4.2 GTM 미리보기에서 11종이 한 번씩 들어오는지, 재고 상세 화면의 모든 GA4 요청에 재고 ID가 없는지 확인 (REQ-148 · REQ-150) — 2026-12-28 GTM 미리보기: 실제 GA4 요청에서 11종의 순서와 값, 화면마다 `page_view` 1회, UTM 유지, `/fridge/detail` 확인. `scroll` 이중 전송을 발견해 예외 트리거로 고치고 1회로 재확인. **Meta 픽셀은 브라우저 광고 차단으로 미확인**
- [x] 4.2-1 Clarity 녹화에서 재료 이름 · 양 · 가격이 가려졌는지, 재료 그림이 보이는지 확인 (REQ-151) — 2026-12-28 전송 데이터를 풀어 확인: 앱의 글자 · 라벨 · 재료 그림 없음. 화면 주소는 남음(`/fridge/seed-egg`)
- [x] 4.3 두 change를 함께 배포하고 DebugView에서 다시 확인 (REQ-142 · REQ-148) — 2026-12-28: `main` 커밋 `1bc51d9` 배포, GTM 버전 5 게시. 배포 사이트의 실제 GA4 요청으로 확인(DebugView 화면은 열지 않음)
- [x] 4.4 Meta 픽셀의 자동 이벤트(버튼 글자에 재료 이름 포함)와 PageView 이중 전송을 끈다 (REQ-149) — 2026-12-28: GTM 버전 6 게시. 배포 사이트에서 재료 이름이 적힌 버튼을 눌러 글자 전송 0건, PageView 화면마다 1회 확인

## 5. RTM

- [x] 5.1 `docs/traceability.md`의 관련 행과 변경 이력을 갱신 (전체)
