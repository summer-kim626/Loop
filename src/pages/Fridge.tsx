import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { IngredientIcon } from '../components/IngredientIcon';
import { COMING_SOON, useToast } from '../components/Toast';
import { getIngredient } from '../data/ingredients';
import { STORAGE_LABEL } from '../data/types';
import { filterCounts, freshKinds, matchesFilter, remainingRatio, sortedLots, type InventoryFilter } from '../domain/inventory';
import { today } from '../lib/clock';
import { getInventory, useStored } from '../lib/storage';

const FILTERS: { id: InventoryFilter; label: string; empty: string }[] = [
  { id: 'all', label: '전체', empty: '' },
  { id: 'urgent', label: '기한 임박', empty: '기한이 3일 안에 오는 재료가 없어요' },
  { id: 'expired', label: '기한 지남', empty: '기한이 지난 재료가 없어요' },
];

/** 냉장고 재고 목록 (REQ-090 · REQ-091) */
export function Fridge() {
  const navigate = useNavigate();
  const toast = useToast();
  const inventory = useStored(getInventory);
  const [filter, setFilter] = useState<InventoryFilter>('all');
  const t = today();
  const rows = sortedLots(inventory, t);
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
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/fridge/add')}>+ 재료 담기</button>
          </span>
        </section>

        {inventory.length === 0 ? (
          <div className="card empty-state">
            <p className="empty-title">냉장고가 비어 있어요</p>
            <p className="muted small">사기 전 확인 후 [샀어요, 냉장고에 담기]를 누르면 여기에 모여요.</p>
            <button type="button" className="btn btn-primary btn-block" onClick={() => navigate('/fridge/add')}>
              재료 직접 담기
            </button>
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
                {visible.map(({ lot, badge }) => {
                  const name = getIngredient(lot.ingredientId)?.name ?? lot.ingredientId;
                  const pct = Math.round(remainingRatio(lot, t) * 100);
                  return (
                    <li key={lot.id}>
                      <button type="button" className="lot-card" onClick={() => navigate(`/fridge/${lot.id}`)}>
                        <IngredientIcon ingredientId={lot.ingredientId} name={name} />
                        <b className="lot-card-name">{name}</b>
                        <span className="small muted">{lot.displayLabel} · {STORAGE_LABEL[lot.storage]}</span>
                        <span className="lot-card-foot">
                          <span className={`shelf-bar shelf-${badge.tone}`} aria-hidden="true" data-pct={pct}>
                            <span style={{ width: `${pct}%` }} />
                          </span>
                          <span className={`badge badge-${badge.tone}`}>{badge.text}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}
      </main>
    </>
  );
}
