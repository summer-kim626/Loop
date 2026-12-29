import { RecipeIcon } from './RecipeIcon';
import { useToast } from './Toast';
import { getIngredient } from '../data/ingredients';
import type { RecipeListItem } from '../domain/recipes';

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
