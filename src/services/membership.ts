import { today } from '../lib/clock';
import { getInventory, getMember, isRealMode, setInventory, setMember } from '../lib/storage';
import type { InventoryLot } from '../data/types';
import { requestPersist, startEmpty } from './backup';

/** 시연용 가입 (REQ-139 · REQ-140). 개인정보를 받지 않고 가입 여부만 이 기기에 저장한다 */
export const isMember = (): boolean => getMember().joinedAt !== null;

/** 저장하지 못하면 미가입으로 되돌리고 false */
export function join(): boolean {
  const before = getMember();
  if (setMember({ joinedAt: today() })) return true;
  setMember(before);
  return false;
}

/**
 * 가입하면서 재고 추가 (design D2). 시연 모드면 예시 데이터를 비우고 내 냉장고 모드로 바꾼다.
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
