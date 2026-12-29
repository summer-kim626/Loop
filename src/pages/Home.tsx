import { useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { SmallSearchIcon } from '../components/Icons';
import { LotCard } from '../components/LotCard';
import { RecipeCard } from '../components/RecipeCard';
import { ViewFridgeLogin } from '../components/ViewFridgeLogin';
import { COMING_SOON, useToast } from '../components/Toast';
import { sortedLots } from '../domain/inventory';
import { listRecipes, recommendRecipes } from '../domain/recipes';
import { today } from '../lib/clock';
import { getInventory, getProfile, isMember, useStored } from '../lib/storage';

/** 가장 넓은 화면의 카드 수. 좁은 화면에서 넘치는 카드는 CSS로 숨긴다 (fill-home design D3) */
const MAX_LOTS = 8;
const MAX_RECIPES = 4;
const LOCKED_CARDS = 4;
const EMPTY_TITLE = '냉장고에 재료를 담으면 만들 수 있는 레시피를 알려 드려요';

/** HOME-01 (REQ-020 · REQ-163 ~ REQ-166 · REQ-170) */
export function Home() {
  const navigate = useNavigate();
  const toast = useToast();
  const member = useStored(isMember);
  const inventory = useStored(getInventory);
  const profile = useStored(getProfile);
  const t = today();
  const lots = sortedLots(inventory, t).slice(0, MAX_LOTS);
  const recipes = listRecipes(inventory, profile, t).filter((r) => r.ready).slice(0, MAX_RECIPES);
  const recommended = recommendRecipes(inventory, profile, t).slice(0, MAX_RECIPES);
  const goSimulate = () => navigate('/simulate', { state: { focusName: true } });

  return (
    <>
      <Header onBell={() => toast(COMING_SOON)} />
      <main className="page home">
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

        {!member ? (
          <section aria-labelledby="home-lots-title" className="stack">
            <h2 id="home-lots-title" className="section-title">냉장고 재고</h2>
            {/* 잠긴 재고: 모양만 있는 카드 위에 로그인 안내를 겹친다 (REQ-170) */}
            <div className="locked">
              <ul className="recipe-grid locked-cards" aria-hidden="true">
                {Array.from({ length: LOCKED_CARDS }, (_, i) => (
                  <li key={i}><div className="locked-card"><span /><span /><span /><span /></div></li>
                ))}
              </ul>
              <div className="locked-cover">
                <p className="empty-title">{EMPTY_TITLE}</p>
                <ViewFridgeLogin className="btn btn-primary" />
              </div>
            </div>
          </section>
        ) : lots.length === 0 ? (
          <section className="card empty-state" aria-label="냉장고 안내">
            <p className="empty-title">{EMPTY_TITLE}</p>
            <button type="button" className="btn btn-secondary btn-block" onClick={() => navigate('/fridge/add')}>재료 담기</button>
          </section>
        ) : (
          <>
            <section aria-labelledby="home-lots-title" className="stack">
              <div className="row between">
                <h2 id="home-lots-title" className="section-title">냉장고 재고</h2>
                <button type="button" className="link-btn" onClick={() => navigate('/fridge')}>냉장고 전체 보기</button>
              </div>
              <ul className="recipe-grid home-lots">
                {lots.map(({ lot, badge }) => <li key={lot.id}><LotCard lot={lot} badge={badge} today={t} /></li>)}
              </ul>
            </section>

            <section aria-labelledby="home-recipes-title" className="stack">
              <div className="row between">
                <h2 id="home-recipes-title" className="section-title">지금 만들 수 있는 레시피</h2>
                <button type="button" className="link-btn" onClick={() => navigate('/recipes')}>레시피 전체 보기</button>
              </div>
              {recipes.length === 0 ? (
                <div className="card"><p className="empty">지금 재고로 바로 만들 수 있는 레시피가 없어요</p></div>
              ) : (
                <ul className="recipe-grid home-recipes">
                  {recipes.map((r) => <li key={r.recipe.id}><RecipeCard {...r} /></li>)}
                </ul>
              )}
            </section>
          </>
        )}

        {recommended.length > 0 && (
          <section aria-labelledby="home-recommend-title" className="stack">
            <h2 id="home-recommend-title" className="section-title">추천 레시피</h2>
            <ul className="recipe-grid home-recommend">
              {recommended.map((r) => <li key={r.recipe.id}><RecipeCard {...r} /></li>)}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}
