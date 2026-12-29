import { useState } from 'react';
import { track } from '../analytics/events';
import { isFirstLogin, signIn } from '../services/membership';
import { LoginSheet } from './LoginSheet';

interface Props {
  label?: string;
  className?: string;
  /** 로그인한 뒤 이어서 할 일. 없으면 보던 화면에 그대로 있다 */
  onDone?: () => void;
}

/** 로그인 전 홈 · 냉장고에서 로그인 팝업을 여는 버튼 (REQ-170) */
export function ViewFridgeLogin({ label = '로그인하고 내 냉장고 보기', className = 'btn btn-primary btn-block', onDone }: Props) {
  const [open, setOpen] = useState(false);
  const onLogin = () => {
    const first = isFirstLogin();
    setOpen(false);
    if (!signIn()) return;
    if (first) track('sign_up', { method: 'demo', sign_up_source: 'empty_fridge' });
    onDone?.();
  };
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{label}</button>
      {open && <LoginSheet onClose={() => setOpen(false)} onSuccess={onLogin} />}
    </>
  );
}
