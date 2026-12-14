import { now, today } from '../lib/clock';
import {
  getBackupMeta, getInventory, getLogs, getProfile, isInventory, isLogs, isProfile,
  setBackupMeta, setInventory, setLogs, setMode, setProfile,
} from '../lib/storage';
import { seedProfile } from '../data/scenarios';
import type { ConsumptionLog, InventoryLot, Profile } from '../data/types';
import { getDecisions, isDecisionRecords, setDecisions, type DecisionRecord } from './decisions';
import { clearDraft } from './draft';

/** JSON 백업 (REQ-102 · REQ-103, data-backup design D4 · D5) */
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 1_048_576;
export const BACKUP_STALE_DAYS = 7;

export interface BackupFile {
  app: 'loop';
  schemaVersion: number;
  exportedAt: string;
  data: {
    inventory: InventoryLot[];
    profile: Profile;
    consumptionLog: ConsumptionLog[];
    decisions: DecisionRecord[];
  };
}

export type BackupError = 'too_large' | 'not_loop' | 'newer' | 'corrupt';

export const BACKUP_ERROR_TEXT: Record<BackupError, string> = {
  too_large: '파일이 너무 커요',
  not_loop: 'Loop 백업 파일이 아니에요',
  newer: '더 새 버전의 Loop에서 만든 파일이에요',
  corrupt: '파일 내용이 손상됐어요',
};

export type ParsedBackup = { ok: true; backup: BackupFile } | { ok: false; error: BackupError };

/** 입력 초안 · 시연 설정 · 연속 실패 횟수 · 모드는 넣지 않는다 */
export function buildBackup(): BackupFile {
  return {
    app: 'loop',
    schemaVersion: BACKUP_VERSION,
    exportedAt: new Date(now()).toISOString(),
    data: { inventory: getInventory(), profile: getProfile(), consumptionLog: getLogs(), decisions: getDecisions() },
  };
}

export function backupFileName(date = today()): string {
  return `loop-backup-${date}.json`;
}

/** 검증 순서: 크기 → 형식 → 버전 → 항목 (design D5) */
export function parseBackup(text: string, size: number): ParsedBackup {
  if (size > MAX_BACKUP_BYTES) return { ok: false, error: 'too_large' };
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return { ok: false, error: 'not_loop' };
  }
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return { ok: false, error: 'not_loop' };
  const f = v as Record<string, unknown>;
  if (f.app !== 'loop' || !Number.isInteger(f.schemaVersion)) return { ok: false, error: 'not_loop' };
  if ((f.schemaVersion as number) > BACKUP_VERSION) return { ok: false, error: 'newer' };
  const d = f.data as Record<string, unknown> | undefined;
  if (typeof f.exportedAt !== 'string' || typeof d !== 'object' || d === null
    || !isInventory(d.inventory) || !isProfile(d.profile) || !isLogs(d.consumptionLog) || !isDecisionRecords(d.decisions)) {
    return { ok: false, error: 'corrupt' };
  }
  return { ok: true, backup: v as BackupFile };
}

/** 미리보기용 내보낸 날짜(KST) */
export function exportedDate(b: BackupFile): string {
  const ms = Date.parse(b.exportedAt);
  return Number.isNaN(ms) ? '날짜 모름' : new Date(ms + 9 * 3600_000).toISOString().slice(0, 10);
}

/** 검증을 통과한 백업만 받는다. 네 데이터를 통째로 바꾸고 내 냉장고 모드로 (REQ-103) */
export function applyBackup(b: BackupFile): void {
  setInventory(b.data.inventory);
  setProfile(b.data.profile);
  setLogs(b.data.consumptionLog);
  setDecisions(b.data.decisions);
  clearDraft();
  setBackupMeta({ ...getBackupMeta(), lastImportAt: new Date(now()).toISOString() });
  setMode('real');
}

/** 시연 → 내 냉장고 [빈 냉장고로 시작] (REQ-100) */
export function startEmpty(): void {
  setInventory([]);
  setLogs([]);
  setDecisions([]);
  setProfile(seedProfile());
  clearDraft();
  setMode('real');
}

/** 파일로 내려받기. 네트워크 요청 없음 (REQ-102) */
export function downloadBackup(): void {
  const blob = new Blob([JSON.stringify(buildBackup(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  setBackupMeta({ ...getBackupMeta(), lastExportAt: new Date(now()).toISOString() });
}

/** 마지막 백업 경과 일수 (KST). 없으면 null */
export function daysSinceExport(meta = getBackupMeta(), t = today()): number | null {
  if (!meta.lastExportAt) return null;
  const ms = Date.parse(meta.lastExportAt);
  if (Number.isNaN(ms)) return null;
  const d = new Date(ms + 9 * 3600_000).toISOString().slice(0, 10);
  return Math.round((Date.parse(`${t}T00:00:00Z`) - Date.parse(`${d}T00:00:00Z`)) / 86_400_000);
}

export function lastExportLabel(days: number | null): string {
  if (days === null) return '아직 없어요';
  return days <= 0 ? '오늘' : `${days}일 전`;
}

/** 백업 권유 조건 (design D7) */
export function shouldSuggestBackup(real: boolean, lotCount: number, days: number | null): boolean {
  return real && lotCount > 0 && (days === null || days > BACKUP_STALE_DAYS);
}

/** 브라우저에 데이터 보관 요청 — 내 냉장고 모드가 될 때 한 번 (REQ-104) */
export async function requestPersist(): Promise<void> {
  const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  let persist: 'granted' | 'denied' | 'unsupported' = 'unsupported';
  if (storage && typeof storage.persist === 'function') {
    try {
      persist = (await storage.persist()) ? 'granted' : 'denied';
    } catch {
      persist = 'denied';
    }
  }
  setBackupMeta({ ...getBackupMeta(), persist });
}

/** 파일 내용 읽기 (File.text가 없는 환경 대비) */
export function readFileText(file: File): Promise<string> {
  if (typeof file.text === 'function') return file.text();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}
