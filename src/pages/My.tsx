import { useRef } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { COMING_SOON, useToast } from '../components/Toast';
import { freshKinds } from '../domain/inventory';
import { today } from '../lib/clock';
import { getInventory, isMember, useStored } from '../lib/storage';
import { getDecisions } from '../services/decisions';
import { DEMO_ACCOUNT, logout } from '../services/membership';

/** 마이페이지 (REQ-157). 로그아웃 상태로 열면 홈에서 로그인 팝업을 띄운다 (REQ-158) */
export function My() {
  const navigate = useNavigate();
  const toast = useToast();
  const member = useStored(isMember);
  const inventory = useStored(getInventory);
  const decisions = useStored(getDecisions);
  /** 로그아웃해서 나가는 중에는 로그인 팝업을 부르지 않는다 (REQ-156) */
  const leaving = useRef(false);

  if (!member) return leaving.current ? null : <Navigate to="/" replace state={{ login: true }} />;

  const onLogout = () => {
    leaving.current = true;
    // 저장하지 못하면 공통 저장 실패 안내가 대신 보인다
    if (logout()) toast('로그아웃했어요. 다시 로그인하면 내 냉장고가 돌아와요');
    navigate('/', { replace: true });
  };

  return (
    <>
      <Header onBell={() => toast(COMING_SOON)} />
      <main className="page narrow">
        <section className="page-intro"><h1>마이페이지</h1></section>

        <section className="card" aria-labelledby="my-id">
          <h2 id="my-id" className="card-title">ID</h2>
          <p className="my-id">{DEMO_ACCOUNT.id}</p>
        </section>

        <section className="stack" aria-labelledby="my-summary">
          <h2 id="my-summary" className="section-title">요약</h2>
          <div className="metrics two">
            <button type="button" className="metric" onClick={() => navigate('/fridge')}>
              <b>{freshKinds(inventory, today())}</b><span>냉장고 재료</span>
            </button>
            <div className="metric static">
              <b>{decisions.length}회</b><span>사기 전 확인 (누적)</span>
            </div>
          </div>
        </section>

        <button type="button" className="btn btn-ghost btn-block" onClick={onLogout}>로그아웃</button>
      </main>
    </>
  );
}
