import { useNavigate } from 'react-router-dom';
import { IngredientIcon } from './IngredientIcon';
import { getIngredient } from '../data/ingredients';
import { STORAGE_LABEL, type InventoryLot } from '../data/types';
import type { ExpiryBadge } from '../domain/expiry';
import { remainingRatio } from '../domain/inventory';
import { DETAIL_PATH, type DetailState } from '../lib/detailPath';

/** 재고 카드 — 냉장고 화면과 홈이 함께 쓴다. 누르면 재고 상세로. isNew면 이름 옆에 New (REQ-090 · REQ-163 · REQ-173) */
export function LotCard({ lot, badge, today, isNew = false }: { lot: InventoryLot; badge: ExpiryBadge; today: string; isNew?: boolean }) {
  const navigate = useNavigate();
  const name = getIngredient(lot.ingredientId)?.name ?? lot.ingredientId;
  const pct = Math.round(remainingRatio(lot, today) * 100);
  return (
    <button type="button" className="lot-card" onClick={() => navigate(DETAIL_PATH, { state: { lotId: lot.id } satisfies DetailState })}>
      <IngredientIcon ingredientId={lot.ingredientId} name={name} />
      {isNew
        ? <span className="lot-card-title"><b className="lot-card-name">{name}</b> <span className="badge-new">New</span></span>
        : <b className="lot-card-name">{name}</b>}
      <span className="small muted">{lot.displayLabel} · {STORAGE_LABEL[lot.storage]}</span>
      <span className="lot-card-foot">
        <span className={`shelf-bar shelf-${badge.tone}`} aria-hidden="true" data-pct={pct}>
          <span style={{ width: `${pct}%` }} />
        </span>
        <span className={`badge badge-${badge.tone}`}>{badge.text}</span>
      </span>
    </button>
  );
}
