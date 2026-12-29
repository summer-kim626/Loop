import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { track } from '../analytics/events';
import { isFirstLogin, isMember, loginOnly } from '../services/membership';
import { useStored } from '../lib/storage';
import { CheckCartIcon, FridgeIcon, HomeIcon, RecipeIcon, UserIcon } from './Icons';
import { LoginNotice } from './LoginNotice';
import { LoginSheet } from './LoginSheet';
import { LogoLink } from './LogoLink';
import { COMING_SOON, useToast } from './Toast';

const MY_PATH = '/my';
const TABS = [
  { label: '홈', path: '/', Icon: HomeIcon },
  { label: '냉장고', path: '/fridge', Icon: FridgeIcon },
  { label: '사기 전 확인', path: '/simulate', Icon: CheckCartIcon },
  { label: '레시피', path: null, Icon: RecipeIcon },
  { label: '마이', path: MY_PATH, Icon: UserIcon },
] as const;

/** 주 메뉴 5개 — 모바일은 하단 탭, 768px 이상은 왼쪽 내비게이션 (REQ-005 · REQ-111). 화면이 없는 메뉴는 준비 중 안내, 냉장고는 REQ-095, 마이는 REQ-157 · REQ-158 */
export function TabBar() {
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const member = useStored(isMember);
  const [loginOpen, setLoginOpen] = useState(false);

  // 로그아웃 상태로 /my를 열면 홈으로 보내며 팝업을 부탁한다. 새로고침해도 다시 열리지 않게 값을 지운다
  const loginAsked = (state as { login?: boolean } | null)?.login === true;
  useEffect(() => {
    if (!loginAsked) return;
    setLoginOpen(true);
    navigate(pathname, { replace: true });
  }, [loginAsked, navigate, pathname]);

  const onTab = (path: string | null) => {
    if (path === null) toast(COMING_SOON);
    else if (path === MY_PATH && !member) setLoginOpen(true);
    else navigate(path);
  };

  const onLogin = () => {
    const first = isFirstLogin();
    setLoginOpen(false);
    if (!loginOnly()) return;
    if (first) track('sign_up', { method: 'demo', sign_up_source: 'my_page' });
    navigate(MY_PATH);
  };

  return (
    <>
    <nav className="tabbar" aria-label="주 메뉴">
      <LogoLink className="nav-logo"><span>살까</span><span>말까</span></LogoLink>
      {TABS.map(({ label, path, Icon }) => {
        const active = path === '/' ? pathname === '/' : path !== null && pathname.startsWith(path);
        return (
          <button key={label} type="button" className="tab" aria-current={active ? 'page' : undefined}
            onClick={() => onTab(path)}>
            <Icon />
            <span className="tab-label">{label}</span>
          </button>
        );
      })}
    </nav>
    {loginOpen && <LoginSheet notice={<LoginNotice />} onClose={() => setLoginOpen(false)} onSuccess={onLogin} />}
    </>
  );
}
