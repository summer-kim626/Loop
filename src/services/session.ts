import type { SimulationInput, SimulationResult } from '../domain/simulate';
import type { AnalyzeOutcome } from './analyze';

/** 화면 사이에 넘기는 메모리 상태 (새로고침하면 사라짐 — simulation-result design D2) */
export interface PendingRequest {
  input: SimulationInput;
}

export interface ShownResult {
  resultId: string;
  input: SimulationInput;
  result: SimulationResult;
  answer?: string;
  question?: string;
  lowConfidence: boolean;
  reducedView: boolean;
  /** 처음 분석한 구매량(기본 단위). [양 줄여서 보기] 뒤에도 유지 — 담기 결정 구분용 (design D11) */
  originalQuantityBase?: number;
}

export const session: {
  pending: PendingRequest | null;
  shown: ShownResult | null;
  error: (AnalyzeOutcome & { ok: false }) | null;
  lastInput: SimulationInput | null;
} = { pending: null, shown: null, error: null, lastInput: null };
