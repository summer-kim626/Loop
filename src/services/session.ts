import type { SimulationInput, SimulationResult } from '../domain/simulate';
import type { AnalyzeOutcome } from './analyze';

/** 화면 사이에 넘기는 메모리 상태 (새로고침하면 사라짐 — simulation-result design D2) */
export interface PendingRequest {
  input: SimulationInput;
  countsTowardLimit: boolean;
}

export interface ShownResult {
  resultId: string;
  input: SimulationInput;
  result: SimulationResult;
  answer?: string;
  question?: string;
  lowConfidence: boolean;
  reducedView: boolean;
}

export const session: {
  pending: PendingRequest | null;
  shown: ShownResult | null;
  error: (AnalyzeOutcome & { ok: false }) | null;
  lastInput: SimulationInput | null;
} = { pending: null, shown: null, error: null, lastInput: null };
