// 요리 아이콘 — Microsoft Fluent Emoji Flat (MIT, src/assets/recipes/LICENSE-fluentui-emoji.txt)
// 앱에 번들된 파일만 쓴다 (REQ-161 · add-recipe-page design D3)
import chickenThigh from '../assets/ingredients/chicken_thigh.svg';
import meat from '../assets/ingredients/meat.svg';
import bowl from '../assets/recipes/bowl_with_spoon.svg';
import cooking from '../assets/recipes/cooking.svg';
import curry from '../assets/recipes/curry_rice.svg';
import pan from '../assets/recipes/shallow_pan_of_food.svg';
import pot from '../assets/recipes/pot_of_food.svg';
import rice from '../assets/recipes/cooked_rice.svg';

/** recipeId → 아이콘 URL */
export const RECIPE_ICONS: Record<string, string> = {
  'r-onion-egg': cooking,
  'r-egg-roll': cooking,
  'r-egg-tofu': cooking,
  'r-egg-spinach': cooking,
  'r-onion-potato': pan,
  'r-jeyuk': pan,
  'r-chicken-cabbage': pan,
  'r-dakbokkeum': pot,
  'r-kimchi-stew': pot,
  'r-zucchini-stew': pot,
  'r-chicken-onion': rice,
  'r-shrimp-egg': rice,
  'r-onion-curry': curry,
  'r-onion-soup': bowl,
  'r-chicken-grill': chickenThigh,
  'r-bulgogi': meat,
  'r-tuna-kimchi-rice': rice,
  'r-tuna-cucumber-rice': rice,
  'r-sprout-soup': pot,
  'r-sprout-pork': pan,
  'r-enoki-egg': cooking,
  'r-enoki-bacon': pan,
  'r-beef-enoki': pan,
  'r-bacon-cabbage': pan,
  'r-bacon-potato': pan,
  'r-cucumber-salad': bowl,
  'r-shrimp-zucchini': pan,
  'r-spinach-soup': pot,
  'r-steamed-egg': cooking,
  'r-potato-cheese': cooking,
};
