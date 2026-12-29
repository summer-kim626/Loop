import { useState } from 'react';
import { Header } from '../components/Header';
import { RecipeIcon } from '../components/RecipeIcon';
import { COMING_SOON, useToast } from '../components/Toast';
import { getIngredient } from '../data/ingredients';
import { filterIngredients, filterRecipes, listRecipes } from '../domain/recipes';
import { today } from '../lib/clock';
import { getInventory, getProfile, useStored } from '../lib/storage';

export const DETAIL_SOON = '상세 화면 개발 중';

const nameOf = (id: string) => getIngredient(id)?.name ?? id;

/** 레시피 목록과 재료 필터 (REQ-159 ~ REQ-162). 고른 재료는 저장하거나 이용 기록으로 보내지 않는다 */
export function Recipes() {
  const toast = useToast();
  const inventory = useStored(getInventory);
  const profile = useStored(getProfile);
  const [picked, setPicked] = useState<string[]>([]);
  const [matchAll, setMatchAll] = useState(false);
  const all = listRecipes(inventory, profile, today());
  const visible = filterRecipes(all, picked, matchAll);
  const readyCount = visible.filter((r) => r.ready).length;

  // null은 [전체]. 칩을 앞뒤 절반으로 나눠 두 줄에 놓는다
  const chips = [null, ...filterIngredients(all)];
  const half = Math.ceil(chips.length / 2);
  const toggle = (id: string | null) =>
    setPicked((p) => (id === null ? [] : p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <>
      <Header onBell={() => toast(COMING_SOON)} />
      <main className="page recipes">
        <section className="row between fridge-head">
          <h1>레시피</h1>
          <span className="muted">바로 가능 {readyCount}개</span>
        </section>
        {all.length === 0 ? (
          <div className="card"><p className="empty">보여 줄 레시피가 없어요</p></div>
        ) : (
          <>
            <section className="recipe-filter">
              <div className="row between">
                <h2 id="recipe-filter-title" className="field-label">재료 필터</h2>
                <label className="check">
                  <input type="checkbox" checked={matchAll} onChange={(e) => setMatchAll(e.target.checked)} />
                  모든 재료 포함
                </label>
              </div>
              <div className="chip-lines" role="group" aria-labelledby="recipe-filter-title">
                {[chips.slice(0, half), chips.slice(half)].map((line, i) => (
                  <div key={i} className="chip-line">
                    {line.map((id) => (
                      <button key={id ?? 'all'} type="button" className="chip"
                        aria-pressed={id === null ? picked.length === 0 : picked.includes(id)} onClick={() => toggle(id)}>
                        {id === null ? '전체' : nameOf(id)}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </section>
            {visible.length === 0 ? (
              <div className="card"><p className="empty">고른 재료가 모두 들어간 레시피가 없어요</p></div>
            ) : (
              <ul className="recipe-grid" aria-label="레시피 목록">
                {visible.map(({ recipe, ready }) => (
                  <li key={recipe.id}>
                    <button type="button" className={ready ? 'lot-card recipe-card ready' : 'lot-card recipe-card'}
                      onClick={() => toast(DETAIL_SOON)}>
                      <RecipeIcon recipeId={recipe.id} name={recipe.name} />
                      <b className="lot-card-name">{recipe.name}</b>
                      <span className="recipe-card-ings small">{recipe.ingredients.map((i) => nameOf(i.ingredientId)).join(' · ')}</span>
                      {ready && <span className="recipe-card-foot"><span className="badge badge-success">바로 가능</span></span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>
    </>
  );
}
