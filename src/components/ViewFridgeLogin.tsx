import { useState } from 'react';
import { track } from '../analytics/events';
import { isFirstLogin, signIn } from '../services/membership';
import { LoginSheet } from './LoginSheet';

/** 로그인 전 홈 · 냉장고의 로그인 버튼. 로그인하면 보던 화면에 그대로 있다 (REQ-170) */
export function ViewFridgeLogin() {
  const [open, setOpen] = useState(false);
  const onLogin = () => {
    const first = isFirstLogin();
    setOpen(false);
    if (signIn() && first) track('sign_up', { method: 'demo', sign_up_source: 'empty_fridge' });
  };
  return (
    <>
      <button type="button" className="btn btn-primary btn-block" onClick={() => setOpen(true)}>로그인하고 내 냉장고 보기</button>
      {open && <LoginSheet onClose={() => setOpen(false)} onSuccess={onLogin} />}
    </>
  );
}
