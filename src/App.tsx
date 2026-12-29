import { useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { enterPage } from './analytics/events';
import { DETAIL_PATH } from './lib/detailPath';
import { TabBar } from './components/TabBar';
import { ToastProvider } from './components/Toast';
import { StorageErrorNotice } from './components/StorageErrorNotice';
import { Home } from './pages/Home';
import { SimulateInput } from './pages/SimulateInput';
import { Analyzing } from './pages/Analyzing';
import { Result } from './pages/Result';
import { ErrorPage } from './pages/ErrorPage';
import { Fridge } from './pages/Fridge';
import { FridgeDetail } from './pages/FridgeDetail';
import { Register } from './pages/Register';
import { My } from './pages/My';
import { Recipes } from './pages/Recipes';

/** 같은 경로로 다시 들어오면(예시 채우기) 입력 화면을 새로 읽는다 */
function KeyedInput() {
  const location = useLocation();
  return <SimulateInput key={location.key} />;
}

/** 화면이 바뀔 때마다 page_view 1회 (REQ-150). 화면 이벤트보다 먼저 가도록 Routes 앞에 둔다 */
function PageViews() {
  const { pathname } = useLocation();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    enterPage(pathname);
  }, [pathname]);
  return null;
}

export function AppRoutes() {
  return (
    <ToastProvider>
      <PageViews />
      <StorageErrorNotice />
      <div className="app">
        <TabBar />
        <div className="app-frame">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/simulate" element={<KeyedInput />} />
            <Route path="/simulate/analyzing" element={<Analyzing />} />
            <Route path="/simulate/result" element={<Result />} />
            <Route path="/simulate/error" element={<ErrorPage />} />
            <Route path="/fridge" element={<Fridge />} />
            <Route path="/fridge/add" element={<Register />} />
            <Route path={DETAIL_PATH} element={<FridgeDetail />} />
            <Route path="/fridge/*" element={<Navigate to="/fridge" replace />} />
            <Route path="/recipes" element={<Recipes />} />
            <Route path="/my" element={<My />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </ToastProvider>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
