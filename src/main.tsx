import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initAnalytics } from './analytics';
import App from './App';
import { replaceOldDetailUrl } from './lib/detailPath';
import { migrateModes } from './services/membership';
import './styles/tokens.css';
import './styles/app.css';

// 수집 도구가 예전 주소의 재고 ID를 읽지 못하게 가장 먼저 (REQ-150)
replaceOldDetailUrl();
initAnalytics();
migrateModes();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
