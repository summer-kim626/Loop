import { startOfWeek, today } from '../lib/clock';
import { newId } from '../lib/ids';
import { KEYS, isRealMode, read, write } from '../lib/storage';
import type { Verdict } from '../domain/verdict';

export interface DecisionRecord {
  id: string;
  resultId: string;
  date: string;
  ingredientId: string | null;
  systemVerdict: Verdict;
  choice: Verdict;
}

const VERDICTS: readonly string[] = ['buy', 'reduce', 'skip'];

/** 결정 기록 형식 검증 — 백업 불러오기에도 쓴다 (data-backup design D5) */
export const isDecisionRecords = (v: unknown): v is DecisionRecord[] =>
  Array.isArray(v) && v.every((r) => {
    if (typeof r !== 'object' || r === null) return false;
    const d = r as Record<string, unknown>;
    return typeof d.id === 'string' && typeof d.resultId === 'string' && typeof d.date === 'string'
      && (d.ingredientId === null || typeof d.ingredientId === 'string')
      && VERDICTS.includes(d.systemVerdict as string) && VERDICTS.includes(d.choice as string);
  });

const EMPTY: DecisionRecord[] = [];

export function getDecisions(): DecisionRecord[] {
  return read(KEYS.decisions, isDecisionRecords, () => EMPTY, isRealMode());
}

export function setDecisions(list: DecisionRecord[]): void {
  write(KEYS.decisions, list);
}

/** 같은 결과(resultId)의 기록은 덮어쓴다 (REQ-042) */
export function recordDecision(resultId: string, ingredientId: string | null, systemVerdict: Verdict, choice: Verdict): void {
  const list = getDecisions();
  const existing = list.find((r) => r.resultId === resultId);
  const rec: DecisionRecord = {
    id: existing?.id ?? newId('dec'), resultId, date: today(), ingredientId, systemVerdict, choice,
  };
  write(KEYS.decisions, existing ? list.map((r) => (r.resultId === resultId ? rec : r)) : [...list, rec]);
}

/** [이번엔 안 살게요] 되돌리기 (REQ-042, design D11) */
export function removeDecision(resultId: string): void {
  write(KEYS.decisions, getDecisions().filter((r) => r.resultId !== resultId));
}

export function countThisWeek(list: DecisionRecord[], t = today()): number {
  const start = startOfWeek(t);
  return list.filter((r) => r.date >= start && r.date <= t).length;
}
