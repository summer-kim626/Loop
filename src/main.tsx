import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { initAnalytics } from './analytics';
import App from './App';
import { migrateModes } from './services/membership';
import './styles/tokens.css';
import './styles/app.css';

initAnalytics();
migrateModes();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
