import type { Storage } from '../data/types';
import { expiryText } from '../domain/registration';

/** 자동으로 넣는 소비기한 한 줄 — 읽기 전용. 등록 화면과 담기 시트가 같이 쓴다 (REQ-124 · REQ-046) */
export function ExpiryLine({ storage, expiresAt, purchasedAt }: { storage: Storage; expiresAt: string; purchasedAt: string }) {
  return (
    <p className="expiry-line">
      <span>{expiryText(storage, expiresAt, purchasedAt)}</span>
      <span className="badge badge-muted">예상</span>
    </p>
  );
}
