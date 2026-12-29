import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { BottomSheet } from '../components/BottomSheet';
import { Header } from '../components/Header';
import { IngredientIcon } from '../components/IngredientIcon';
import { COMING_SOON, useToast } from '../components/Toast';
import { getIngredient } from '../data/ingredients';
import { STORAGE_LABEL, type InventoryLot, type Storage } from '../data/types';
import { expiryBadge } from '../domain/expiry';
import { autoExpiry, freshnessLabel, isValidEdit, lotMeals, removeLot, updateLot } from '../domain/inventory';
import { matchRecipes } from '../domain/recipes';
import { today } from '../lib/clock';
import { lotIdOf } from '../lib/detailPath';
import { baseUnitLabel } from '../lib/format';
import { eulReul } from '../lib/josa';
import { getInventory, getLogs, getProfile, setInventory, useStored } from '../lib/storage';

export const MAX_DETAIL_RECIPES = 3;

/** 'YYYY-MM-DD' → '12월 20일' */
function shortDate(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일`;
}

/** 재고 상세 (REQ-092 ~ REQ-095 · REQ-171) */
export function FridgeDetail() {
  const lotId = lotIdOf(useLocation().state);
  const navigate = useNavigate();
  const toast = useToast();
  const inventory = useStored(getInventory);
  const profile = useStored(getProfile);
  const logs = useStored(getLogs);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const lot = inventory.find((l) => l.id === lotId);
  const ing = lot ? getIngredient(lot.ingredientId) : undefined;
  const t = today();

  // 주소만으로 들어와 어떤 재고인지 모른다
  if (lotId === null) return <Navigate to="/fridge" replace />;
  if (!lot || !ing) {
    return (
      <>
        <Header title="재고 상세" back="/fridge" />
        <main className="page">
          <div className="card empty-state">
            <p className="empty-title">재료를 찾을 수 없어요</p>
            <p className="muted small">이미 냉장고에서 뺀 재료예요.</p>
            <button type="button" className="btn btn-secondary btn-block" onClick={() => navigate('/fridge')}>
              냉장고로 돌아가기
            </button>
          </div>
        </main>
      </>
    );
  }

  const badge = expiryBadge(lot.expiresAt, t);
  const expired = badge.dday < 0;
  const recipes = expired ? [] : matchRecipes(lot.ingredientId, lot.quantityBase, inventory, profile, t).ready.slice(0, MAX_DETAIL_RECIPES);
  const target = `${ing.name} ${lot.displayLabel}`;

  return (
    <>
      <Header title={ing.name} back="/fridge" />
      <main className="page fridge-detail">
        <section className="card" aria-labelledby="lot-title">
          <div className="row lot-head">
            <IngredientIcon ingredientId={lot.ingredientId} name={ing.name} size="lg" />
            <div>
              <h1 id="lot-title" className="lot-title">{ing.name}</h1>
              <span className="muted small">{ing.category}</span>
            </div>
          </div>
          <p className="lot-amount"><b>{lot.displayLabel}</b> <span className="muted">· 남은 양 {lotMeals(lot, profile, logs, t)}끼</span></p>
          <dl className="facts">
            <div>
              <dt>신선도</dt>
              <dd className="row">
                {/* 기한 지남은 글자와 배지가 같아 배지 하나만 보인다 */}
                {expired ? <span className={`badge badge-${badge.tone}`}>{badge.text}</span> : (
                  <><span>{freshnessLabel(badge.dday)}</span><span className={`badge badge-${badge.tone}`}>{badge.text}</span></>
                )}
              </dd>
            </div>
            <div><dt>보관 방법</dt><dd>{STORAGE_LABEL[lot.storage]}</dd></div>
            <div><dt>구매일</dt><dd>{shortDate(lot.purchasedAt)}</dd></div>
            <div>
              <dt>소비기한</dt>
              <dd className="row">
                <span>{shortDate(lot.expiresAt)}</span>
                {!lot.expiryUserSet && <span className="badge badge-muted">예상</span>}
              </dd>
            </div>
          </dl>
          {!lot.expiryUserSet && <p className="field-hint">보관 방법별 평균 기한으로 계산했어요</p>}
        </section>

        {expired ? (
          <p className="notice notice-danger" role="note">소비기한이 지났어요. 상태를 확인하고 정리해 주세요</p>
        ) : (
          <section className="stack" aria-labelledby="lot-recipes">
            <h2 id="lot-recipes" className="section-title">바로 만들 수 있는 레시피</h2>
            <div className="card">
              {recipes.length === 0 ? (
                <p className="empty">지금 재고로 바로 만들 수 있는 레시피가 없어요</p>
              ) : (
                <ul className="list">
                  {recipes.map((r) => (
                    <li key={r.recipeId}>
                      <button type="button" className="list-item lot-row" onClick={() => toast(COMING_SOON)}>
                        <span className="lot-body"><b>{r.name}</b></span>
                        <span className="muted small">{r.minutes}분</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        )}

        <div className="lot-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setEditOpen(true)}>수정</button>
          <button type="button" className="btn btn-danger-text" onClick={() => setDeleteOpen(true)}>삭제</button>
        </div>
      </main>

      {editOpen && (
        <EditSheet lot={lot} unit={baseUnitLabel(ing.baseUnit)} onClose={() => setEditOpen(false)}
          onSave={(edit) => {
            setInventory(updateLot(getInventory(), lot.id, edit));
            setEditOpen(false);
            toast('저장했어요');
          }} />
      )}
      {deleteOpen && (
        <BottomSheet title="냉장고에서 빼기" onClose={() => setDeleteOpen(false)}>
          <p className="sheet-text">{eulReul(target)} 냉장고에서 뺄까요?</p>
          <div className="lot-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setDeleteOpen(false)}>취소</button>
            <button type="button" className="btn btn-danger" onClick={() => {
              setInventory(removeLot(getInventory(), lot.id));
              navigate('/fridge', { replace: true });
              toast('냉장고에서 뺐어요');
            }}>빼기</button>
          </div>
        </BottomSheet>
      )}
    </>
  );
}

/** 재고 수정 시트 (REQ-093 · design D5) */
function EditSheet({ lot, unit, onClose, onSave }: {
  lot: InventoryLot; unit: string; onClose: () => void;
  onSave: (edit: { quantityBase: number; storage: Storage; expiresAt: string; expiryEdited: boolean }) => void;
}) {
  const [q, setQ] = useState(String(lot.quantityBase));
  const [st, setSt] = useState<Storage>(lot.storage);
  const [exp, setExp] = useState(lot.expiresAt);
  const [expEdited, setExpEdited] = useState(false);
  const [noGuide, setNoGuide] = useState(false);
  const quantity = q === '' ? Number.NaN : Number(q);
  const valid = isValidEdit({ quantityBase: quantity, expiresAt: exp }, lot.purchasedAt);

  const changeStorage = (s: Storage) => {
    setSt(s);
    if (lot.expiryUserSet || expEdited) return;
    const auto = autoExpiry(lot.ingredientId, s, lot.purchasedAt);
    if (auto) setExp(auto);
    setNoGuide(auto === null);
  };

  return (
    <BottomSheet title="재고 수정" onClose={onClose}>
      <div className="field">
        <label className="field-label" htmlFor="e-qty">양 ({unit})</label>
        <input id="e-qty" className="input" inputMode="decimal" value={q} aria-invalid={quantity === 0}
          onChange={(e) => setQ(e.target.value.replace(/[^\d.]/g, ''))} />
        {quantity === 0 && <p className="field-error">다 먹었다면 [삭제]를 눌러 주세요</p>}
      </div>
      <div className="field">
        <span className="field-label" id="e-storage">보관 방법</span>
        <div className="chips" role="group" aria-labelledby="e-storage">
          {(['fridge', 'freezer', 'room'] as Storage[]).map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={st === s} onClick={() => changeStorage(s)}>{STORAGE_LABEL[s]}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <label className="field-label" htmlFor="e-exp">소비기한</label>
        <input id="e-exp" className="input" type="date" value={exp} min={lot.purchasedAt}
          onChange={(e) => { setExp(e.target.value); setExpEdited(true); setNoGuide(false); }} />
        {noGuide && <p className="field-hint">이 보관 방법의 평균 기한 정보가 없어요. 소비기한을 직접 확인해 주세요</p>}
      </div>
      <button type="button" className="btn btn-primary btn-block" aria-disabled={!valid} disabled={!valid}
        onClick={() => onSave({ quantityBase: quantity, storage: st, expiresAt: exp, expiryEdited: expEdited })}>저장</button>
    </BottomSheet>
  );
}
