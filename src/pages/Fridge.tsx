import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { LotCard } from '../components/LotCard';
import { ViewFridgeLogin } from '../components/ViewFridgeLogin';
import { COMING_SOON, useToast } from '../components/Toast';
import { filterCounts, freshKinds, matchesFilter, sortedLots, type InventoryFilter } from '../domain/inventory';
import { today } from '../lib/clock';
import { getInventory, isMember, useStored } from '../lib/storage';
import { session } from '../services/session';

const FILTERS: { id: InventoryFilter; label: string; empty: string }[] = [
  { id: 'all', label: '전체', empty: '' },
  { id: 'urgent', label: '기한 임박', empty: '기한이 3일 안에 오는 재료가 없어요' },
  { id: 'expired', label: '기한 지남', empty: '기한이 지난 재료가 없어요' },
];

/** 냉장고 재고 목록 (REQ-090 · REQ-091 · REQ-170 · REQ-173) */
export function Fridge() {
  const navigate = useNavigate();
  const toast = useToast();
  const member = useStored(isMember);
  const inventory = useStored(getInventory);
  const [filter, setFilter] = useState<InventoryFilter>('all');
  // 결과 화면에서 방금 추가한 구매 건: 이 화면에 있는 동안만 맨 앞에 두고 New를 붙인다 (REQ-173)
  const [newLotId] = useState(session.newLotId);
  useEffect(() => { session.newLotId = null; }, []);
  const t = today();
  const sorted = sortedLots(inventory, t);
  const rows = [...sorted.filter((r) => r.lot.id === newLotId), ...sorted.filter((r) => r.lot.id !== newLotId)];
  const counts = filterCounts(rows);
  const visible = rows.filter((r) => matchesFilter(r.badge.dday, filter));
  const current = FILTERS.find((f) => f.id === filter)!;

  return (
    <>
      <Header onBell={() => toast(COMING_SOON)} />
      <main className="page fridge">
        <section className="row between fridge-head">
          <h1>냉장고</h1>
          <span className="row">
            <span className="muted">재료 {freshKinds(inventory, t)}종</span>
            {member
              ? <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/fridge/add')}>+ 재료 담기</button>
              : <ViewFridgeLogin label="+ 재료 담기" className="btn btn-secondary btn-sm" onDone={() => navigate('/fridge/add')} />}
          </span>
        </section>

        {inventory.length === 0 ? (
          <div className="card empty-state">
            <p className="empty-title">냉장고가 비어 있어요</p>
            <p className="muted small">사기 전 확인 후 [샀어요, 냉장고에 담기]를 누르면 여기에 모여요.</p>
            {member ? (
              <button type="button" className="btn btn-primary btn-block" onClick={() => navigate('/fridge/add')}>
                재료 직접 담기
              </button>
            ) : (
              <>
                <p className="small">로그인하면 내 냉장고를 볼 수 있어요</p>
                <ViewFridgeLogin />
              </>
            )}
            <button type="button" className="btn btn-secondary btn-block" onClick={() => navigate('/simulate')}>
              사기 전 확인하러 가기
            </button>
          </div>
        ) : (
          <>
            <div className="chips" role="group" aria-label="재고 필터">
              {FILTERS.map((f) => (
                <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                  {f.label} {counts[f.id]}
                </button>
              ))}
            </div>
            {visible.length === 0 ? (
              <div className="card"><p className="empty">{current.empty}</p></div>
            ) : (
              <ul className="lot-grid" aria-label="재고 목록">
                {visible.map(({ lot, badge }) => <li key={lot.id}><LotCard lot={lot} badge={badge} today={t} isNew={lot.id === newLotId} /></li>)}
              </ul>
            )}
          </>
        )}
      </main>
    </>
  );
}
