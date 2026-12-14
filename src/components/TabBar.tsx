import { useLocation, useNavigate } from 'react-router-dom';
import { CheckCartIcon, FridgeIcon, HomeIcon, RecipeIcon, UserIcon } from './Icons';
import { COMING_SOON, useToast } from './Toast';

const TABS = [
  { label: '홈', path: '/', Icon: HomeIcon },
  { label: '냉장고', path: '/fridge', Icon: FridgeIcon },
  { label: '사기 전 확인', path: '/simulate', Icon: CheckCartIcon },
  { label: '레시피', path: null, Icon: RecipeIcon },
  { label: '마이', path: null, Icon: UserIcon },
] as const;

/** 하단 탭 5개 — 화면이 없는 탭은 준비 중 안내 (REQ-005 · 냉장고 탭은 REQ-095) */
export function TabBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  return (
    <nav className="tabbar" aria-label="하단 메뉴">
      {TABS.map(({ label, path, Icon }) => {
        const active = path === '/' ? pathname === '/' : path !== null && pathname.startsWith(path);
        return (
          <button key={label} type="button" className="tab" aria-current={active ? 'page' : undefined}
            onClick={() => (path ? navigate(path) : toast(COMING_SOON))}>
            <Icon />
            {label}
          </button>
        );
      })}
    </nav>
  );
}
