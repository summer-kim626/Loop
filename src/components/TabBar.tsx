import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCartIcon, FridgeIcon, HomeIcon, RecipeIcon, UserIcon } from './Icons';
import { LogoLink } from './LogoLink';
import { COMING_SOON, useToast } from './Toast';

const TABS = [
  { label: '홈', path: '/', Icon: HomeIcon },
  { label: '냉장고', path: '/fridge', Icon: FridgeIcon },
  { label: '사기 전 확인', path: '/simulate', Icon: CheckCartIcon },
  { label: '레시피', path: null, Icon: RecipeIcon },
  { label: '마이', path: null, Icon: UserIcon },
] as const;

/** 주 메뉴 5개 — 모바일은 하단 탭, 768px 이상은 왼쪽 내비게이션 (REQ-005 · REQ-111). 화면이 없는 메뉴는 준비 중 안내, 냉장고는 REQ-095 */
export function TabBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  return (
    <nav className="tabbar" aria-label="주 메뉴">
      <LogoLink className="nav-logo"><span>살까</span><span>말까</span></LogoLink>
      {TABS.map(({ label, path, Icon }) => {
        const active = path === '/' ? pathname === '/' : path !== null && pathname.startsWith(path);
        return (
          <button key={label} type="button" className="tab" aria-current={active ? 'page' : undefined}
            onClick={() => (path ? navigate(path) : toast(COMING_SOON))}>
            <Icon />
            <span className="tab-label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
