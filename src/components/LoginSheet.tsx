import { useRef, useState, type FormEvent } from 'react';
import { BottomSheet } from './BottomSheet';
import { DEMO_ACCOUNT, isDemoAccount } from '../services/membership';

/** 재고 추가 시트의 관리 안내 (REQ-046 · REQ-141) */
export const KEEP_TEXT = '냉장고에 추가하면 소비기한과 남은 끼니를 계속 관리할 수 있어요';
export const LOGIN_TEXT = '시연용 로그인이에요. 다른 서비스에서 쓰는 비밀번호는 넣지 마세요';
export const LOGIN_ERROR_TEXT = 'ID 또는 비밀번호가 맞지 않아요';

/**
 * 로그인 폼 (REQ-155). 안내한 시연 계정만 통과한다.
 * 입력값은 이 컴포넌트의 상태에만 두고 저장하거나 보내지 않는다.
 */
export function LoginSheet({ onSuccess, onClose }: {
  onSuccess: () => void; onClose: () => void;
}) {
  const [id, setId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<null | 'blank' | 'mismatch'>(null);
  const idRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const idBlank = error === 'blank' && id.trim() === '';
  const passwordBlank = error === 'blank' && password === '';
  const mismatch = error === 'mismatch';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (id.trim() === '' || password === '') {
      setError('blank');
      (id.trim() === '' ? idRef : passwordRef).current?.focus();
    } else if (isDemoAccount(id.trim(), password)) {
      onSuccess();
    } else {
      setError('mismatch');
      setPassword('');
      passwordRef.current?.focus();
    }
  };

  return (
    <BottomSheet title="로그인" onClose={onClose}>
      <form className="stack" noValidate autoComplete="off" onSubmit={submit}>
        <div className="notice">
          <span>시연 계정: ID <b>{DEMO_ACCOUNT.id}</b> · 비밀번호 <b>{DEMO_ACCOUNT.password}</b></span>
        </div>
        <p className="field-hint">{LOGIN_TEXT}</p>
        <div className="field">
          <label className="field-label" htmlFor="login-id">ID</label>
          <input ref={idRef} id="login-id" className="input" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false}
            value={id} onChange={(e) => setId(e.target.value)}
            aria-invalid={idBlank || mismatch ? true : undefined}
            aria-describedby={idBlank ? 'login-id-error' : mismatch ? 'login-error' : undefined} />
          {idBlank && <p id="login-id-error" className="field-error">ID를 넣어 주세요</p>}
        </div>
        <div className="field">
          <label className="field-label" htmlFor="login-password">비밀번호</label>
          <input ref={passwordRef} id="login-password" className="input" type="password" autoComplete="off"
            value={password} onChange={(e) => setPassword(e.target.value)}
            aria-invalid={passwordBlank || mismatch ? true : undefined}
            aria-describedby={passwordBlank ? 'login-password-error' : mismatch ? 'login-error' : undefined} />
          {passwordBlank && <p id="login-password-error" className="field-error">비밀번호를 넣어 주세요</p>}
        </div>
        {mismatch && <p id="login-error" className="field-error" role="alert">{LOGIN_ERROR_TEXT}</p>}
        <div className="lot-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>취소</button>
          <button type="submit" className="btn btn-primary">로그인</button>
        </div>
      </form>
    </BottomSheet>
  );
}
