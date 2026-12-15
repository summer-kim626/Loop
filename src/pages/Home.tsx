import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { SmallSearchIcon } from '../components/Icons';
import { COMING_SOON, useToast } from '../components/Toast';
import { getIngredient } from '../data/ingredients';
import type { InventoryLot, Profile, ConsumptionLog } from '../data/types';
import { expiringLots } from '../domain/expiry';
import { freshKinds, lotMeals } from '../domain/inventory';
import { matchRecipes } from '../domain/recipes';
import { diffDays, today } from '../lib/clock';
import { getInventory, getLogs, getProfile, useStored } from '../lib/storage';
import { countThisWeek, getDecisions } from '../services/decisions';
import { won } from '../lib/format';

/** 아낀 금액 — 계산 근거가 원본에 없어 예시 값 [확인 필요] */
export const SAVED_AMOUNT_EXAMPLE = 12400;

/** 임박 재료 보조 줄: 남은 양 n끼 · 추천 레시피 (REQ-021 · D-04) */
export function lotHint(lot: InventoryLot, inventory: InventoryLot[], profile: Profile, logs: ConsumptionLog[], t: string): string {
  if (!getIngredient(lot.ingredientId)) return '';
  const meals = lotMeals(lot, profile, logs, t);
  // 기한 지난 재고로는 레시피를 추천하지 않는다 (REQ-061 · P-05)
  const recipe = diffDays(t, lot.expiresAt) < 0 ? undefined
    : matchRecipes(lot.ingredientId, lot.quantityBase, inventory, profile, t).ready[0];
  return recipe ? `남은 양 ${meals}끼 · ${recipe.name}에 쓰기 좋아요` : `남은 양 ${meals}끼`;
}

/** HOME-01 (REQ-020 ~ REQ-022) */
export function Home() {
  const navigate = useNavigate();
  const toast = useToast();
  const inventory = useStored(getInventory);
  const decisions = useStored(getDecisions);
  const profile = useStored(getProfile);
  const logs = useStored(getLogs);
  const t = today();
  const expiring = expiringLots(inventory, t);
  const kinds = freshKinds(inventory, t);
  const goSimulate = () => navigate('/simulate', { state: { focusName: true } });

  return (
    <>
      <Header onBell={() => toast(COMING_SOON)} />
      <main className="page home">
        <div className="home-main">
        <section className="greeting">
          <h1>오늘 장 보러 가세요?</h1>
          <p className="muted">사기 전에 몇 끼가 되는지 먼저 확인해 보세요.</p>
        </section>

        {/* 카드 어디를 눌러도 이동. 키보드는 안쪽 입력란 버튼으로 (REQ-020) */}
        <div className="hero-card" role="group" aria-labelledby="hero-title" onClick={goSimulate}>
          <span className="small hero-label">사기 전 확인</span>
          <h2 id="hero-title">이거 사면, 상하기 전에<br />다 먹을 수 있을까?</h2>
          <button type="button" className="hero-search" onClick={(e) => { e.stopPropagation(); goSimulate(); }}>
            <SmallSearchIcon aria-hidden="true" />
            <span>사려는 재료와 양 (예: 양파 1kg)</span>
          </button>
        </div>

        <section aria-labelledby="metrics-title" className="stack">
          <h2 id="metrics-title" className="section-title">이번 주 요약</h2>
          <div className="metrics">
            <button type="button" className="metric" onClick={() => navigate('/fridge')}>
              <b>{kinds}</b><span>냉장고 재료</span>
            </button>
            <button type="button" className="metric" onClick={() => toast(COMING_SOON)}>
              <b>{countThisWeek(decisions, t)}회</b><span>사기 전 확인</span>
            </button>
            <button type="button" className="metric" onClick={() => toast(COMING_SOON)}>
              <b>{won(SAVED_AMOUNT_EXAMPLE)}</b><span>아낀 금액 (예시)</span>
            </button>
          </div>
        </section>
        </div>

        <section aria-labelledby="expiring-title" className="stack home-side">
          <div className="row between">
            <h2 id="expiring-title" className="section-title">기한이 얼마 안 남았어요</h2>
            <button type="button" className="link-btn" onClick={() => navigate('/fridge')}>냉장고 전체 보기</button>
          </div>
          <div className="card">
            {expiring.length === 0 ? (
              <p className="empty">이번 주는 여유 있어요</p>
            ) : (
              <ul className="list">
                {expiring.map(({ lot, badge }) => {
                  const name = getIngredient(lot.ingredientId)?.name ?? lot.ingredientId;
                  return (
                    <li key={lot.id}>
                      <button type="button" className="list-item lot-row" onClick={() => navigate(`/fridge/${lot.id}`)}>
                      <span className="lot-avatar" aria-hidden="true">{name.slice(0, 1)}</span>
                      <span className="lot-body">
                        <b>{name}</b>
                        <span className="muted small"> · {lot.displayLabel}</span>
                        <span className="lot-hint small muted">{lotHint(lot, inventory, profile, logs, t)}</span>
                      </span>
                      <span className={`badge badge-${badge.tone}`}>{badge.text}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
