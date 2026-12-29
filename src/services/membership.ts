import { seedConsumptionLog, seedInventory, seedProfile } from '../data/scenarios';
import type { InventoryLot } from '../data/types';
import { today } from '../lib/clock';
import {
  DEFAULT_DEMO, KEYS, getInventory, getMember, getProfile, isMember, remove, setDemo, setInventory, setLogs, setMember, setProfile,
  type Member,
} from '../lib/storage';
import { requestPersist } from './backup';
import { getDecisions, setDecisions } from './decisions';
import { session } from './session';

/** 로그인 폼에 그대로 보여 주는 시연 계정. 공개된 값이라 비밀값이 아니다 (REQ-155) */
export const DEMO_ACCOUNT = { id: 'demo', password: 'demo1234' } as const;

export const isDemoAccount = (id: string, password: string): boolean =>
  id === DEMO_ACCOUNT.id && password === DEMO_ACCOUNT.password;

/** 이 기기에서 처음 하는 로그인인지. sign_up은 이때만 보낸다 (REQ-139) */
export const isFirstLogin = (): boolean => {
  const m = getMember();
  return m.joinedAt === null && !m.loggedOut;
};

/** 로그아웃. 계정 데이터는 지우지 않고, 보고 있던 결과만 비운다 (REQ-156) */
export function logout(): boolean {
  if (!setMember({ ...getMember(), joinedAt: null, loggedOut: true })) return false;
  session.pending = null;
  session.shown = null;
  return true;
}

/** 이전 버전에서 직접 쓰던 재고가 있을 수 있는 기기인지 (REQ-169) */
const hasOwnData = (m: Member): boolean => m.own === true || m.joinedAt !== null || m.loggedOut === true;

/**
 * demo 계정의 데이터를 기기마다 한 번 준비한다 (design D3). 로그인 상태에서 부른다.
 * 쓰던 기기는 재고에 예시만 더하고, 그 밖에는 예시 재고 · 이력 · 프로필로 시작한다.
 */
function prepareAccount(own: boolean): boolean {
  const t = today();
  const seeds = seedInventory(t);
  if (own) {
    const mine = getInventory();
    const ids = new Set(mine.map((l) => l.id));
    if (!setInventory([...mine, ...seeds.filter((l) => !ids.has(l.id))])) return false;
  } else if (!setInventory(seeds) || !setLogs(seedConsumptionLog(t)) || !setProfile(seedProfile())) {
    return false;
  }
  return setMember({ ...getMember(), seeded: true });
}

/** 로그인 전에 남긴 결정 기록과 고친 한 끼 양을 계정으로 옮긴다 (REQ-168) */
function moveGuestData(records: ReturnType<typeof getDecisions>, portions: Record<string, number>): void {
  if (records.length === 0 || setDecisions([...getDecisions(), ...records])) remove(KEYS.guestDecisions);
  const profile = getProfile();
  if (Object.keys(portions).length === 0
    || setProfile({ ...profile, portionOverrides: { ...profile.portionOverrides, ...portions } })) remove(KEYS.guestProfile);
}

/**
 * 시연용 로그인 (REQ-139 · REQ-140 · REQ-158). lots가 있으면 계정 재고에 더한다.
 * 저장하지 못하면 로그아웃 상태로 되돌리고 false.
 * 결정 기록은 이 함수가 성공한 뒤에 남긴다.
 */
export function signIn({ lots = [], seed = true }: { lots?: InventoryLot[]; seed?: boolean } = {}): boolean {
  const before = getMember();
  const records = getDecisions();
  const portions = getProfile().portionOverrides;
  const { loggedOut: _, ...rest } = before;
  if (!setMember({ ...rest, joinedAt: today() })) {
    setMember(before);
    return false;
  }
  if (seed && !before.seeded && !prepareAccount(hasOwnData(before))) {
    setMember(before);
    return false;
  }
  if (lots.length > 0) {
    const stock = getInventory();
    if (!setInventory([...stock, ...lots])) {
      setInventory(stock);
      setMember({ ...before, seeded: true });
      return false;
    }
  }
  moveGuestData(records, portions);
  if (!before.seeded) void requestPersist();
  return true;
}

/** 앱을 열 때 이전 버전의 데이터를 새 방식으로 맞춘다 (REQ-169 · design D3) */
export function migrateModes(): void {
  let mode: string | null = null;
  try { mode = localStorage.getItem(KEYS.mode); } catch { /* 저장소를 쓸 수 없는 기기 */ }
  if (mode !== null) {
    const own = mode === '"real"' ? { own: true as const } : {};
    if (setMember({ ...getMember(), ...own })) {
      // 예전에 켜 둔 오류 체험이 갑자기 적용되지 않게 끈다
      setDemo({ ...DEFAULT_DEMO });
      remove(KEYS.mode);
    }
  }
  if (isMember() && !getMember().seeded && prepareAccount(true)) void requestPersist();
}
