import { RECIPE_ICONS } from '../data/recipeIcons';

/** 요리 아이콘 타일 — 그림이 없으면 첫 글자. 요리 이름이 옆에 있으므로 장식 처리 (REQ-161) */
export function RecipeIcon({ recipeId, name }: { recipeId: string; name: string }) {
  const src = RECIPE_ICONS[recipeId];
  return (
    <span className="ing-tile ing-tile-md" aria-hidden="true" data-recipe-icon={src ? 'image' : 'letter'}>
      {src ? <img src={src} alt="" /> : name.slice(0, 1)}
    </span>
  );
}
