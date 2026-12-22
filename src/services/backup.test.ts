import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setNow } from '../lib/clock';
import {
  clearAll, CORRUPT_PREFIX, getInventory, getLogs, getMode, KEYS, onStorageError, setDemo, setInventory, setMode,
} from '../lib/storage';
import { seedInventory } from '../data/scenarios';
import { lot, inputFor, TODAY } from '../test/fixtures';
import { analyze, TIMEOUT_MS } from './analyze';
import {
  applyBackup, BACKUP_VERSION, backupFileName, buildBackup, daysSinceExport, MAX_BACKUP_BYTES, parseBackup,
  shouldSuggestBackup, startEmpty,
} from './backup';
import { getDecisions, recordDecision } from './decisions';
import { EMPTY_DRAFT, loadDraft, saveDraft } from './draft';

beforeEach(() => setNow(Date.parse(`${TODAY}T03:00:00Z`)));
afterEach(() => { setNow(null); vi.restoreAllMocks(); });

const text = (v: unknown) => JSON.stringify(v);
const parse = (v: unknown) => { const t = text(v); return parseBackup(t, t.length); };

describe('사용 모드 · 기본값 (REQ-100 · REQ-101 · design D1 · D2)', () => {
  it('기본은 시연 모드이고 저장값이 없으면 시드', () => {
    expect(getMode()).toBe('demo');
    expect(getInventory().length).toBe(seedInventory(TODAY).length);
  });
  it('내 냉장고 모드 + 저장값 없음 → 빈 재고 · 빈 소비 이력', () => {
    setMode('real');
    expect(getInventory()).toEqual([]);
    expect(getLogs()).toEqual([]);
  });
  it('내 냉장고 모드의 손상값은 corrupt 키에 한 번 옮겨 둔다', () => {
    setMode('real');
    localStorage.setItem(KEYS.inventory, '{broken');
    expect(getInventory()).toEqual([]);
    expect(localStorage.getItem(CORRUPT_PREFIX + KEYS.inventory)).toBe('{broken');
  });
  it('clearAll은 모드 · 백업 기록도 지운다', () => {
    setMode('real');
    clearAll();
    expect(localStorage.getItem(KEYS.mode)).toBeNull();
    expect(getMode()).toBe('demo');
  });
  it('빈 냉장고로 시작: 재고 · 소비 이력 · 결정 기록 · 초안 비움', () => {
    recordDecision('r1', 'egg', 'skip');
    saveDraft({ ...EMPTY_DRAFT, name: '계란' });
    startEmpty();
    expect(getMode()).toBe('real');
    expect(getInventory()).toEqual([]);
    expect(getDecisions()).toEqual([]);
    expect(loadDraft().name).toBe('');
  });
});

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

describe('내 냉장고 모드의 오류 체험 무시 (REQ-101)', () => {
  it('real + failureEnabled → 정상 결과', async () => {
    vi.useFakeTimers();
    setDemo({ failureEnabled: true, failureType: 'server' });
    setMode('real');
    setInventory([lot('onion', 100, 5)]);
    const p = analyze(inputFor('onion'));
    await vi.advanceTimersByTimeAsync(TIMEOUT_MS + 1000);
    expect((await p).ok).toBe(true);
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
  it('적용: 재고가 파일 내용으로 바뀌고 내 냉장고 모드', () => {
    setInventory([lot('egg', 10, 3)]);
    const b = buildBackup();
    setInventory([lot('milk', 1000, 1), lot('tofu', 1, 1)]);
    applyBackup(b);
    expect(getInventory().map((l) => l.ingredientId)).toEqual(['egg']);
    expect(getMode()).toBe('real');
  });
});

describe('백업 권유 (REQ-104 · design D7)', () => {
  it('8일 전 → 권유, 재고 0 · 시연 모드 · 7일 이내 → 없음', () => {
    const at = (d: number) => ({ lastExportAt: new Date(Date.parse(`${TODAY}T03:00:00Z`) - d * 86_400_000).toISOString() });
    expect(daysSinceExport(at(8), TODAY)).toBe(8);
    expect(shouldSuggestBackup(true, 3, 8)).toBe(true);
    expect(shouldSuggestBackup(true, 3, null)).toBe(true);
    expect(shouldSuggestBackup(true, 0, null)).toBe(false);
    expect(shouldSuggestBackup(false, 3, null)).toBe(false);
    expect(shouldSuggestBackup(true, 3, 7)).toBe(false);
  });
});
