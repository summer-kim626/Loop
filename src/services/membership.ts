import { today } from '../lib/clock';
import { getInventory, getMember, isRealMode, setInventory, setMember } from '../lib/storage';
import type { InventoryLot } from '../data/types';
import { requestPersist, startEmpty } from './backup';
import { isDraftEmpty, loadDraft, saveDraft } from './draft';
import { loadRegisterDraft, saveRegisterDraft } from './registerDraft';

/** 로그인 폼에 그대로 보여 주는 시연 계정. 공개된 값이라 비밀값이 아니다 (REQ-155) */
export const DEMO_ACCOUNT = { id: 'demo', password: 'demo1234' } as const;

export const isDemoAccount = (id: string, password: string): boolean =>
  id === DEMO_ACCOUNT.id && password === DEMO_ACCOUNT.password;

/** 이 기기에서 처음 하는 로그인인지. sign_up은 이때만 보낸다 (REQ-139) */
export const isFirstLogin = (): boolean => {
  const m = getMember();
  return m.joinedAt === null && !m.loggedOut;
};

/** 로그아웃. 재고 · 기록 · 모드는 그대로 둔다 (REQ-156) */
export const logout = (): boolean => setMember({ joinedAt: null, loggedOut: true });

/** 시연용 로그인 (REQ-139 · REQ-140). 로그인 여부만 이 기기에 저장한다 */
export const isMember = (): boolean => getMember().joinedAt !== null;

/** 로그인 상태로 바꾼다. 저장하지 못하면 되돌리고 false */
export function join(): boolean {
  const before = getMember();
  if (setMember({ joinedAt: today() })) return true;
  setMember(before);
  return false;
}

/**
 * 로그인하면서 재고 추가 (design D2). 시연 모드면 예시 데이터를 비우고 내 냉장고 모드로 바꾼다.
 * 결정 기록도 비우므로 recordDecision은 이 함수가 성공한 뒤에 부른다.
 */
export function joinAndAdd(lots: InventoryLot[]): boolean {
  const memberBefore = getMember();
  if (!join()) return false;
  if (!isRealMode()) {
    startEmpty();
    void requestPersist();
  }
  const before = getInventory();
  if (setInventory([...before, ...lots])) return true;
  setInventory(before);
  setMember(memberBefore);
  return false;
}

/**
 * 재고를 더하지 않고 로그인만 한다 (REQ-158). 시연 모드면 예시 데이터를 비우고 내 냉장고 모드로 바꾼다.
 * startEmpty가 함께 지우는 작성 중 입력은 되돌려 놓는다.
 */
export function loginOnly(): boolean {
  const draft = loadDraft();
  const registering = loadRegisterDraft(today());
  if (!join()) return false;
  if (!isRealMode()) {
    startEmpty();
    void requestPersist();
    if (!isDraftEmpty(draft)) saveDraft(draft);
    if (registering.items.length > 0) saveRegisterDraft(registering);
  }
  return true;
}
