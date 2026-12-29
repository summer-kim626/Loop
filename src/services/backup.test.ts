import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setNow } from '../lib/clock';
import {
  clearAll, getInventory, onStorageError, setDemo, setInventory,
} from '../lib/storage';
import { asMember, lot, inputFor, TODAY } from '../test/fixtures';
import { analyze, TIMEOUT_MS } from './analyze';
import {
  applyBackup, BACKUP_VERSION, backupFileName, buildBackup, daysSinceExport, MAX_BACKUP_BYTES, parseBackup,
  shouldSuggestBackup,
} from './backup';
import { recordDecision } from './decisions';
import { EMPTY_DRAFT, saveDraft } from './draft';

beforeEach(() => { setNow(Date.parse(`${TODAY}T03:00:00Z`)); asMember(); });
afterEach(() => { setNow(null); vi.restoreAllMocks(); });

const text = (v: unknown) => JSON.stringify(v);
const parse = (v: unknown) => { const t = text(v); return parseBackup(t, t.length); };

describe('저장 실패 안내 (REQ-104 · design D6)', () => {
  it('setItem 예외 → 실패 이벤트, 화면 값은 유지', () => {
    const fn = vi.fn();
    const off = onStorageError(fn);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    setInventory([lot('egg', 10, 3)]);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(getInventory()).toHaveLength(1);
    off();
    vi.restoreAllMocks();
    clearAll();
  });
});

describe('오류 체험 (REQ-004)', () => {
  it('로그인 상태에서도 고른 오류로 끝난다', async () => {
    vi.useFakeTimers();
    setDemo({ failureEnabled: true, failureType: 'server' });
    const p = analyze(inputFor('onion'));
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS + 1000);
    expect(await p).toMatchObject({ ok: false, error: 'server' });
    vi.useRealTimers();
  });
});

describe('백업 만들기 · 읽기 (REQ-102 · REQ-103 · design D4 · D5)', () => {
  it('파일 이름 · 버전 · 네 항목, 초안 · 시연 설정 제외', () => {
    setInventory([lot('egg', 10, 3)]);
    recordDecision('r1', 'egg', 'buy');
    saveDraft({ ...EMPTY_DRAFT, name: '우유' });
    setDemo({ failureEnabled: true, failureType: 'timeout' });
    const b = buildBackup();
    expect(backupFileName()).toBe(`loop-backup-${TODAY}.json`);
    expect(b.schemaVersion).toBe(BACKUP_VERSION);
    expect(Object.keys(b.data).sort()).toEqual(['consumptionLog', 'decisions', 'inventory', 'profile']);
    expect(b.data.inventory).toHaveLength(1);
    expect(b.data.decisions).toHaveLength(1);
    expect(text(b)).not.toMatch(/failureEnabled|우유/);
  });
  it('판정이 든 이전 백업도 통과 (REQ-042)', () => {
    const b = buildBackup();
    b.data.decisions = [{ id: 'a', resultId: 'a', date: TODAY, ingredientId: 'egg', systemVerdict: 'skip', choice: 'reduce' }];
    const r = parse(b);
    expect(r.ok && r.backup.data.decisions).toEqual(b.data.decisions);
  });
  it('정상 파일은 통과', () => {
    const r = parse(buildBackup());
    expect(r.ok).toBe(true);
  });
  it('오류 4종: 크기 · 다른 파일 · JSON 아님 · 새 버전 · 손상', () => {
    expect(parseBackup('{}', MAX_BACKUP_BYTES + 1)).toEqual({ ok: false, error: 'too_large' });
    expect(parse({ app: 'other', schemaVersion: 1 })).toEqual({ ok: false, error: 'not_loop' });
    expect(parseBackup('not json', 8)).toEqual({ ok: false, error: 'not_loop' });
    expect(parse({ ...buildBackup(), schemaVersion: 2 })).toEqual({ ok: false, error: 'newer' });
    const b = buildBackup();
    const broken = { ...b, data: { ...b.data, inventory: [{ ...lot('egg', 1, 1), quantityBase: undefined }] } };
    expect(parse(broken)).toEqual({ ok: false, error: 'corrupt' });
  });
  it('적용: 재고가 파일 내용으로 바뀐다', () => {
    setInventory([lot('egg', 10, 3)]);
    const b = buildBackup();
    setInventory([lot('milk', 1000, 1), lot('tofu', 1, 1)]);
    applyBackup(b);
    expect(getInventory().map((l) => l.ingredientId)).toEqual(['egg']);
  });
});

describe('백업 권유 (REQ-104 · design D7)', () => {
  it('8일 전 → 권유, 재고 0 · 로그아웃 상태 · 7일 이내 → 없음', () => {
    const at = (d: number) => ({ lastExportAt: new Date(Date.parse(`${TODAY}T03:00:00Z`) - d * 86_400_000).toISOString() });
    expect(daysSinceExport(at(8), TODAY)).toBe(8);
    expect(shouldSuggestBackup(true, 3, 8)).toBe(true);
    expect(shouldSuggestBackup(true, 3, null)).toBe(true);
    expect(shouldSuggestBackup(true, 0, null)).toBe(false);
    expect(shouldSuggestBackup(false, 3, null)).toBe(false);
    expect(shouldSuggestBackup(true, 3, 7)).toBe(false);
  });
});
