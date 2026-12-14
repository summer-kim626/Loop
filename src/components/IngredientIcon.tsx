import { ingredientIcon } from '../data/ingredientIcons';

/** 재료 아이콘 타일 — 그림이 없으면 첫 글자. 재료명이 옆에 있으므로 장식 처리 (REQ-096) */
export function IngredientIcon({ ingredientId, name, size = 'md' }: { ingredientId: string; name: string; size?: 'md' | 'lg' }) {
  const src = ingredientIcon(ingredientId);
  return (
    <span className={`ing-tile ing-tile-${size}`} aria-hidden="true" data-ingredient-icon={src ? 'image' : 'letter'}>
      {src ? <img src={src} alt="" /> : name.slice(0, 1)}
    </span>
  );
}
