import { useEffect, useRef, useState } from 'react';
import { onStorageError } from '../lib/storage';

export const STORAGE_ERROR_TEXT = '저장하지 못했어요. 백업 파일을 내려받아 두세요';
const THROTTLE_MS = 10_000;
const VISIBLE_MS = 8_000;

/**
 * 저장 실패 안내 (REQ-104 · data-backup design D6)
 * 뒤이어 뜨는 성공 토스트에 가려지지 않도록 토스트와 따로 띄운다. 10초에 한 번.
 */
export function StorageErrorNotice() {
  const [open, setOpen] = useState(false);
  const last = useRef(-Infinity);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    const off = onStorageError(() => {
      const t = Date.now();
      if (t - last.current < THROTTLE_MS) return;
      last.current = t;
      setOpen(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setOpen(false), VISIBLE_MS);
    });
    return () => { off(); clearTimeout(timer.current); };
  }, []);
  if (!open) return null;
  return (
    <div className="notice notice-danger storage-alert" role="alert">
      <span>{STORAGE_ERROR_TEXT}</span>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>닫기</button>
    </div>
  );
}
