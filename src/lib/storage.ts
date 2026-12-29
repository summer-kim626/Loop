import { useSyncExternalStore } from 'react';
import { seedProfile } from '../data/scenarios';
import type { ConsumptionLog, DemoSettings, InventoryLot, Profile } from '../data/types';

export const KEYS = {
  inventory: 'loop:v1:inventory',
  profile: 'loop:v1:profile',
  consumptionLog: 'loop:v1:consumption-log',
  demo: 'loop:v1:demo',
  draft: 'loop:v1:draft',
  decisions: 'loop:v1:decisions',
  failStreak: 'loop:v1:fail-streak',
  /** 이전 버전의 사용 모드. 앱을 열 때 한 번 읽고 지운다 (REQ-169) */
  mode: 'loop:v1:mode',
  /** 로그인 전에 고친 한 끼 양과 결정 기록. 로그인하면 계정으로 옮긴다 (REQ-168) */
  guestProfile: 'loop:v1:guest-profile',
  guestDecisions: 'loop:v1:guest-decisions',
  backupMeta: 'loop:v1:backup-meta',
  /** 재고 등록 화면의 작성 중 목록 (inventory-registration design D7) */
  registerDraft: 'loop:v1:register-draft',
  /** 시연용 로그인 여부. 백업에는 넣지 않는다 (membership design D1) */
  member: 'loop:v1:member',
} as const;

/** 손상된 저장값을 옮겨 두는 키 접두사 (data-backup design D2) */
export const CORRUPT_PREFIX = 'loop:v1:corrupt:';

type Key = (typeof KEYS)[keyof typeof KEYS];

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();
/** 저장에 실패해 메모리에만 있는 키 — 이번 세션 화면은 이 값을 계속 쓴다 (D6) */
const unsaved = new Set<string>();

function emit(): void {
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/* 저장 실패 알림 (REQ-104 · data-backup design D6) */
const errorListeners = new Set<() => void>();
export function onStorageError(listener: () => void): () => void {
  errorListeners.add(listener);
  return () => errorListeners.delete(listener);
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * 저장값을 읽는다. 없거나 형식 검증에 실패하면 fallback()을 돌려준다.
 * 같은 raw 문자열이면 같은 객체를 돌려줘 렌더가 안정적이다.
 */
export function read<T>(key: Key, isValid: (v: unknown) => v is T, fallback: () => T, keepCorrupt = false): T {
  const raw = safeGet(key);
  const hit = cache.get(key);
  if (hit && unsaved.has(key)) return hit.value as T;
  if (hit && hit.raw === raw && raw !== null) return hit.value as T;
  let value: T;
  if (raw === null) {
    value = fallback();
  } else {
    let ok = false;
    try {
      const parsed: unknown = JSON.parse(raw);
      ok = isValid(parsed);
      value = ok ? (parsed as T) : fallback();
    } catch {
      value = fallback();
    }
    if (!ok && keepCorrupt) keepCorruptRaw(key, raw);
  }
  if (raw !== null) cache.set(key, { raw, value });
  else {
    // 시드는 저장해 두어 같은 객체를 쓰게 한다
    write(key, value, false);
  }
  return value;
}

function keepCorruptRaw(key: string, raw: string): void {
  try {
    const to = CORRUPT_PREFIX + key;
    if (localStorage.getItem(to) === null) localStorage.setItem(to, raw);
  } catch {
    /* noop */
  }
}

/** 저장에 성공하면 true. 실패해도 화면은 메모리 캐시로 계속 동작한다 */
export function write<T>(key: Key, value: T, notify = true): boolean {
  const raw = JSON.stringify(value);
  let saved = true;
  try {
    localStorage.setItem(key, raw);
    unsaved.delete(key);
  } catch {
    saved = false;
    unsaved.add(key);
    // 저장 공간 부족 · 시크릿 모드 등 — 화면은 메모리 캐시로 계속 동작하고, 안내만 띄운다
    errorListeners.forEach((l) => l());
  }
  cache.set(key, { raw, value });
  if (notify) emit();
  return saved;
}

export function remove(key: Key): void {
  try {
    localStorage.removeItem(key);
  } catch {
    /* noop */
  }
  cache.delete(key);
  unsaved.delete(key);
  emit();
}

export function clearAll(): void {
  Object.values(KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      /* noop */
    }
    cache.delete(k);
    unsaved.delete(k);
  });
  emit();
}

/* ---------- 형식 검증 ---------- */
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function isInventory(v: unknown): v is InventoryLot[] {
  return Array.isArray(v) && v.every((l) => isObj(l) && isStr(l.id) && isStr(l.ingredientId) && isNum(l.quantityBase)
    && isStr(l.displayLabel) && isStr(l.expiresAt) && isStr(l.purchasedAt) && isStr(l.storage) && typeof l.expiryUserSet === 'boolean');
}
export function isProfile(v: unknown): v is Profile {
  return isObj(v) && isNum(v.weeklyHomeMeals) && Array.isArray(v.allergies) && Array.isArray(v.dislikes) && isObj(v.portionOverrides);
}
export function isLogs(v: unknown): v is ConsumptionLog[] {
  return Array.isArray(v) && v.every((l) => isObj(l) && isStr(l.ingredientId) && isNum(l.amountBase) && isStr(l.date));
}
export function isDemo(v: unknown): v is DemoSettings {
  return isObj(v) && typeof v.failureEnabled === 'boolean' && ['timeout', 'parse', 'unknown_ingredient', 'server'].includes(v.failureType as string);
}

/* ---------- 시연용 로그인 (REQ-139 · add-demo-login design D1) ---------- */
export interface Member {
  /** 값이 있으면 로그인 상태. 이전 버전의 시연용 가입일도 그대로 쓴다 */
  joinedAt: string | null;
  /** 로그아웃한 적이 있는 기기 — 다시 로그인할 때 sign_up을 보내지 않는다 */
  loggedOut?: true;
  /** 예시 데이터를 넣었거나 이전 재고와 합친 기기 — 다시 넣지 않는다 (REQ-167 · REQ-169) */
  seeded?: true;
  /** 이전 버전에서 내 냉장고 모드를 쓰던 기기 — 저장된 재고를 유지한다 (REQ-169) */
  own?: true;
}
const isMemberValue = (v: unknown): v is Member => isObj(v) && (v.joinedAt === null || isStr(v.joinedAt));
const GUEST: Member = { joinedAt: null };
export const getMember = () => read(KEYS.member, isMemberValue, () => GUEST);
export const setMember = (v: Member) => write(KEYS.member, v);
export const isMember = (): boolean => getMember().joinedAt !== null;

export interface BackupMeta {
  lastExportAt?: string;
  lastImportAt?: string;
  persist?: 'granted' | 'denied' | 'unsupported';
}
const isMeta = (v: unknown): v is BackupMeta => isObj(v);
const EMPTY_META: BackupMeta = {};
export const getBackupMeta = () => read(KEYS.backupMeta, isMeta, () => EMPTY_META);
export const setBackupMeta = (v: BackupMeta) => write(KEYS.backupMeta, v);

/* ---------- 도메인별 접근자 — 로그인하지 않으면 재고와 이력이 없다 (REQ-168 · design D1) ---------- */
const NO_LOTS: InventoryLot[] = [];
const NO_LOGS: ConsumptionLog[] = [];
export const getInventory = () => (isMember() ? read(KEYS.inventory, isInventory, () => NO_LOTS, true) : NO_LOTS);
export const setInventory = (v: InventoryLot[]) => write(KEYS.inventory, v);
export const getLogs = () => (isMember() ? read(KEYS.consumptionLog, isLogs, () => NO_LOGS, true) : NO_LOGS);
export const setLogs = (v: ConsumptionLog[]) => write(KEYS.consumptionLog, v);
const profileKey = () => (isMember() ? KEYS.profile : KEYS.guestProfile);
export const getProfile = () => read(profileKey(), isProfile, () => seedProfile(), true);
export const setProfile = (v: Profile) => write(profileKey(), v);
export const DEFAULT_DEMO: DemoSettings = { failureEnabled: false, failureType: 'timeout' };
export const getDemo = () => read(KEYS.demo, isDemo, () => ({ ...DEFAULT_DEMO }));
export const setDemo = (v: DemoSettings) => write(KEYS.demo, v);

/** 저장값을 구독하는 훅 */
export function useStored<T>(getter: () => T): T {
  return useSyncExternalStore(subscribe, getter, getter);
}
