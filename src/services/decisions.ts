import { startOfWeek, today } from '../lib/clock';
import { newId } from '../lib/ids';
import { KEYS, read, write } from '../lib/storage';
import type { Verdict } from '../domain/verdict';

export interface DecisionRecord {
  id: string;
  resultId: string;
  date: string;
  ingredientId: string | null;
  systemVerdict: Verdict;
  choice: Verdict;
}

const isRecords = (v: unknown): v is DecisionRecord[] =>
  Array.isArray(v) && v.every((r) => typeof r === 'object' && r !== null && typeof (r as DecisionRecord).resultId === 'string');

const EMPTY: DecisionRecord[] = [];

export function getDecisions(): DecisionRecord[] {
  return read(KEYS.decisions, isRecords, () => EMPTY);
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
