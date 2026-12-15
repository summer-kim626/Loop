import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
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

/** 같은 경로로 다시 들어오면(예시 채우기) 입력 화면을 새로 읽는다 */
function KeyedInput() {
  const location = useLocation();
  return <SimulateInput key={location.key} />;
}

export function AppRoutes() {
  return (
    <ToastProvider>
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
            {/* /fridge/add 는 :lotId 보다 먼저 (inventory-registration design D1) */}
            <Route path="/fridge/add" element={<Register />} />
            <Route path="/fridge/:lotId" element={<FridgeDetail />} />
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
