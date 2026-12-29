import { RecipeIcon } from './RecipeIcon';
import { useToast } from './Toast';
import { getIngredient } from '../data/ingredients';
import { RECIPES } from '../data/recipes';
import type { Ingredient } from '../data/types';
import type { RecipeListItem, RecipeMatch } from '../domain/recipes';
import { formatBase } from '../lib/format';

export const DETAIL_SOON = '상세 화면 개발 중';

/** 레시피 카드 — 레시피 화면과 홈이 함께 쓴다 (REQ-159 · REQ-160 · REQ-164) */
export function RecipeCard({ recipe, ready }: RecipeListItem) {
  const toast = useToast();
  return (
    <button type="button" className={ready ? 'lot-card recipe-card ready' : 'lot-card recipe-card'} onClick={() => toast(DETAIL_SOON)}>
      <RecipeIcon recipeId={recipe.id} name={recipe.name} />
      <b className="lot-card-name">{recipe.name}</b>
      <span className="recipe-card-ings small">
        {recipe.ingredients.map((i) => getIngredient(i.ingredientId)?.name ?? i.ingredientId).join(' · ')}
      </span>
      {ready && <span className="recipe-card-foot"><span className="badge badge-success">바로 가능</span></span>}
    </button>
  );
}

interface ResultRecipeCardProps {
  match: RecipeMatch;
  /** 사기 전 확인에 넣은 재료 */
  ingredient: Ingredient;
}

/** 분석 결과의 레시피 카드 — 확인한 재료의 1끼 사용량과 모자란 재료 (REQ-062) */
export function ResultRecipeCard({ match, ingredient }: ResultRecipeCardProps) {
  const toast = useToast();
  const portion = RECIPES.find((r) => r.id === match.recipeId)?.ingredients.find((i) => i.ingredientId === ingredient.id)?.amountBase;
  return (
    <button type="button" className={match.missing.length === 0 ? 'lot-card recipe-card ready' : 'lot-card recipe-card'} onClick={() => toast(DETAIL_SOON)}>
      <RecipeIcon recipeId={match.recipeId} name={match.name} />
      <b className="lot-card-name">{match.name}</b>
      <span className="recipe-card-ings small">{match.minutes}분</span>
      {match.missing.length > 0 && (
        <span>
          {match.missing.map((x) => (
            <span key={x.ingredientId} className="missing-chip">
              {x.name} {formatBase(x.amountBase, getIngredient(x.ingredientId)?.baseUnit ?? 'ea')}<span className="sr-only"> 필요</span>
            </span>
          ))}
        </span>
      )}
      <span className="recipe-card-foot">
        {portion !== undefined && <span className="recipe-card-ings small">1끼에 {ingredient.name} {formatBase(portion, ingredient.baseUnit)}</span>}
      </span>
    </button>
  );
}
