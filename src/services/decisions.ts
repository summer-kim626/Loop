import { today } from '../lib/clock';
import { newId } from '../lib/ids';
import { KEYS, isMember, read, write } from '../lib/storage';

/** 사용자의 결정: 샀어요 / 안 샀어요 (REQ-042) */
export type Choice = 'buy' | 'skip';
/** 판정이 있던 이전 버전의 값. 읽기만 하고 새로 쓰지 않는다 */
type LegacyVerdict = Choice | 'reduce';

export interface DecisionRecord {
  id: string;
  resultId: string;
  date: string;
  ingredientId: string | null;
  choice: LegacyVerdict;
  /** 이전 버전 기록에만 있다 */
  systemVerdict?: LegacyVerdict;
}

const CHOICES: readonly string[] = ['buy', 'reduce', 'skip'];

/** 결정 기록 형식 검증 — 백업 불러오기에도 쓴다 (data-backup design D5) */
export const isDecisionRecords = (v: unknown): v is DecisionRecord[] =>
  Array.isArray(v) && v.every((r) => {
    if (typeof r !== 'object' || r === null) return false;
    const d = r as Record<string, unknown>;
    return typeof d.id === 'string' && typeof d.resultId === 'string' && typeof d.date === 'string'
      && (d.ingredientId === null || typeof d.ingredientId === 'string')
      && CHOICES.includes(d.choice as string)
      && (d.systemVerdict === undefined || CHOICES.includes(d.systemVerdict as string));
  });

const EMPTY: DecisionRecord[] = [];

/** 로그인 전 기록은 따로 둔다 (REQ-168) */
const decisionsKey = () => (isMember() ? KEYS.decisions : KEYS.guestDecisions);

export function getDecisions(): DecisionRecord[] {
  return read(decisionsKey(), isDecisionRecords, () => EMPTY, true);
}

export function setDecisions(list: DecisionRecord[]): boolean {
  return write(decisionsKey(), list);
}

/** 같은 결과(resultId)의 기록은 덮어쓴다 (REQ-042) */
export function recordDecision(resultId: string, ingredientId: string | null, choice: Choice): void {
  const list = getDecisions();
  const existing = list.find((r) => r.resultId === resultId);
  const rec: DecisionRecord = {
    id: existing?.id ?? newId('dec'), resultId, date: today(), ingredientId, choice,
  };
  setDecisions(existing ? list.map((r) => (r.resultId === resultId ? rec : r)) : [...list, rec]);
}
