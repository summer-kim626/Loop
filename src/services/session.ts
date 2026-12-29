import type { ResultType } from '../analytics/events';
import type { SimulationInput, SimulationResult } from '../domain/simulate';
import type { AnalyzeOutcome } from './analyze';

/** 화면 사이에 넘기는 메모리 상태 (새로고침하면 사라짐 — simulation-result design D2) */
export interface PendingRequest {
  input: SimulationInput;
  /** 처음 계산인지 다시 계산인지 — 이벤트의 result_type (REQ-148). 없으면 initial */
  kind?: ResultType;
}

export interface ShownResult {
  resultId: string;
  input: SimulationInput;
  result: SimulationResult;
  answer?: string;
  question?: string;
  lowConfidence: boolean;
  kind?: ResultType;
}

export const session: {
  pending: PendingRequest | null;
  shown: ShownResult | null;
  error: (AnalyzeOutcome & { ok: false }) | null;
  lastInput: SimulationInput | null;
  /** 실패한 요청의 kind. 재시도에 이어 쓴다 */
  lastKind?: ResultType;
  /** 결과 화면에서 방금 추가한 구매 건. 냉장고 화면이 한 번 읽고 지운다 (REQ-173) */
  newLotId: string | null;
} = { pending: null, shown: null, error: null, lastInput: null, newLotId: null };
