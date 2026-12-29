import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BackIcon, BellIcon } from './Icons';
import { DemoPanel } from './DemoPanel';
import { LogoLink } from './LogoLink';
import { FAILURE_LABEL } from '../data/types';
import { getDemo, getMode, useStored } from '../lib/storage';

interface Props {
  title?: string;
  /** 뒤로가기 대상 경로. 없으면 홈 헤더 */
  back?: string;
  onBack?: () => void;
  /** 분석 중처럼 뒤로가기를 숨기는 하위 화면 (REQ-040 · D-10) */
  hideBack?: boolean;
  /** 홈 헤더 알림 아이콘 (REQ-020 · D-01) */
  onBell?: () => void;
}

/** 공통 헤더 (REQ-005) + 시연 패널 · 설정 진입 (REQ-003 · REQ-004 · REQ-100 · REQ-101) */
export function Header({ title, back, onBack, hideBack, onBell }: Props) {
  const navigate = useNavigate();
  const atHome = useLocation().pathname === '/';
  const [demoOpen, setDemoOpen] = useState(false);
  const demo = useStored(getDemo);
  const real = useStored(getMode) === 'real';
  return (
    <>
      <header className="header">
        {hideBack ? (
          <>
            <span className="header-logo home">살까말까</span>
            {title && <span className="header-title">{title}</span>}
          </>
        ) : back !== undefined || onBack ? (
          <>
            <button type="button" className="header-back" aria-label="뒤로가기" onClick={() => (onBack ? onBack() : navigate(back!))}>
              <BackIcon />
            </button>
            <span className="header-logo">살까말까</span>
            {title && <span className="header-title">{title}</span>}
          </>
        ) : (
          <>
            {atHome
              ? <LogoLink className="header-logo home">살까말까</LogoLink>
              : <span className="header-logo home">살까말까</span>}
            {onBell && (
              <button type="button" className="icon-btn" aria-label="알림" onClick={onBell}><BellIcon /></button>
            )}
          </>
        )}
        <span className="header-spacer" />
        <button type="button" className={real ? 'demo-btn settings-btn' : 'demo-btn'} onClick={() => setDemoOpen(true)}>
          {real ? '설정' : '시연'}
        </button>
      </header>
      {demo.failureEnabled && !real && (
        <div className="demo-banner" role="status">오류 체험 중: {FAILURE_LABEL[demo.failureType]}</div>
      )}
      {demoOpen && <DemoPanel onClose={() => setDemoOpen(false)} />}
    </>
  );
}
