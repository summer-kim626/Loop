// 재료 아이콘 — Microsoft Fluent Emoji Flat (MIT, src/assets/ingredients/LICENSE-fluentui-emoji.txt)
// 앱에 번들된 파일만 쓴다 (REQ-096 · fridge-inventory design D11)
import bacon from '../assets/ingredients/bacon.svg';
import cannedFood from '../assets/ingredients/canned_food.svg';
import carrot from '../assets/ingredients/carrot.svg';
import cheese from '../assets/ingredients/cheese.svg';
import chickenThigh from '../assets/ingredients/chicken_thigh.svg';
import cucumber from '../assets/ingredients/cucumber.svg';
import egg from '../assets/ingredients/egg.svg';
import garlic from '../assets/ingredients/garlic.svg';
import leafyGreen from '../assets/ingredients/leafy_green.svg';
import meat from '../assets/ingredients/meat.svg';
import milk from '../assets/ingredients/milk.svg';
import mushroom from '../assets/ingredients/mushroom.svg';
import onion from '../assets/ingredients/onion.svg';
import potato from '../assets/ingredients/potato.svg';
import shrimp from '../assets/ingredients/shrimp.svg';

/** ingredientId → 아이콘 URL. 맞는 그림이 없는 재료(대파 · 두부 · 김치 · 애호박 · 콩나물)는 넣지 않는다 */
export const INGREDIENT_ICONS: Record<string, string> = {
  onion,
  chicken_thigh: chickenThigh,
  egg,
  potato,
  milk,
  pork: meat,
  beef: meat,
  spinach: leafyGreen,
  cabbage: leafyGreen,
  carrot,
  enoki: mushroom,
  garlic,
  shrimp,
  cheese,
  tuna: cannedFood,
  bacon,
  cucumber,
};

export function ingredientIcon(ingredientId: string): string | undefined {
  return INGREDIENT_ICONS[ingredientId];
}
