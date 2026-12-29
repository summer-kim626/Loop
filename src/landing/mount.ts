import { today } from '../lib/clock';
import { euroRo } from '../lib/josa';
import { getIngredient } from '../data/ingredients';
import { RECIPE_ICONS } from '../data/recipeIcons';
import { STORAGE_LABEL } from '../data/types';
import { MAX_RESULT_RECIPES, recipePortion, type RecipeMatch } from '../domain/recipes';
import type { SimulationResult } from '../domain/simulate';
import { formatBase } from '../lib/format';
import { SCENARIOS, type ScenarioId } from '../data/scenarios';
import {
  QUANTITY_RULES, SCENARIO_HINT, clampQuantity, getScenarioById, runSimulation, stepQuantity, type LandingOutcome,
} from './simulate';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  return e;
}

const amountOf = (ingredientId: string, amount: number) => formatBase(amount, getIngredient(ingredientId)?.baseUnit ?? 'ea');

/** 앱의 AlertIcon과 같은 그림 */
function alertIcon(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  for (const [k, v] of Object.entries({
    viewBox: '0 0 24 24', width: '20', height: '20', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  })) svg.setAttribute(k, v);
  for (const d of ['M12 3l10 18H2z', 'M12 10v4M12 17h.01']) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/** 앱의 ResultRecipeCard와 같은 내용. 랜딩에서는 누를 수 없다 (REQ-133) */
function recipeCard(m: RecipeMatch, r: SimulationResult): HTMLLIElement {
  const ready = m.missing.length === 0;
  const card = el('li', ready ? 'sim-recipe ready' : 'sim-recipe');
  const tile = el('span', 'sim-recipe-icon');
  tile.setAttribute('aria-hidden', 'true');
  const src = RECIPE_ICONS[m.recipeId];
  if (src) {
    const img = el('img');
    img.src = src;
    img.alt = '';
    tile.append(img);
  } else tile.textContent = m.name.slice(0, 1);
  card.append(tile, el('b', undefined, m.name), el('span', 'sim-recipe-sub', `${m.minutes}분`));
  if (!ready) {
    const chips = el('span', 'sim-missing');
    for (const x of m.missing) {
      const chip = el('span', undefined, `${x.name} ${amountOf(x.ingredientId, x.amountBase)}`);
      chip.append(el('span', 'sr-only', ' 필요'));
      chips.append(chip);
    }
    card.append(chips);
  }
  const portion = recipePortion(m.recipeId, r.ingredientId);
  const foot = el('span', 'sim-recipe-foot');
  if (portion !== undefined) foot.append(el('span', 'sim-recipe-sub', `1끼에 ${r.ingredientName} ${amountOf(r.ingredientId, portion)}`));
  if (ready) foot.append(el('strong', undefined, `최대 ${Math.min(m.servings, r.calc.meals_total)}끼`));
  card.append(foot);
  return card;
}

function recipeSection(title: string, meals: string | null, list: RecipeMatch[], r: SimulationResult): HTMLElement {
  const box = el('div', 'sim-recipes');
  const head = el('h4', 'sim-recipes-title');
  head.append(el('span', undefined, title));
  if (meals) head.append(document.createTextNode(' '), el('span', undefined, meals));
  const ul = el('ul');
  ul.append(...list.slice(0, MAX_RESULT_RECIPES).map((m) => recipeCard(m, r)));
  box.append(head, ul);
  // 양을 바꿀 때마다 카드를 모두 읽지 않도록 결과 영역의 aria-live에서 뺀다
  box.setAttribute('aria-live', 'off');
  return box;
}

const qtyText = (q: number, unit: string) => `${q}${unit}`;

/** 랜딩 시뮬레이터 화면 (REQ-133). #simulator가 없으면 아무것도 하지 않는다. */
export function mountSimulator(root: HTMLElement | null = document.getElementById('simulator')): void {
  if (!root) return;
  const chipsBox = root.querySelector<HTMLElement>('[data-sim="chips"]');
  const minus = root.querySelector<HTMLButtonElement>('[data-sim="minus"]');
  const plus = root.querySelector<HTMLButtonElement>('[data-sim="plus"]');
  const qtyOut = root.querySelector<HTMLElement>('[data-sim="qty"]');
  const fridge = root.querySelector<HTMLElement>('[data-sim="fridge"]');
  const basis = root.querySelector<HTMLElement>('[data-sim="basis"]');
  const result = root.querySelector<HTMLElement>('[data-sim="result"]');
  if (!chipsBox || !minus || !plus || !qtyOut || !fridge || !basis || !result) return;

  const t = today();
  let id: ScenarioId = SCENARIOS[0].id;
  let quantity = QUANTITY_RULES[id].initial;

  const chips = new Map<ScenarioId, HTMLButtonElement>();
  for (const s of SCENARIOS) {
    const b = el('button', 'sim-chip');
    b.type = 'button';
    b.append(el('b', undefined, s.draft.name), el('span', undefined, SCENARIO_HINT[s.id]));
    b.addEventListener('click', () => {
      id = s.id;
      quantity = QUANTITY_RULES[id].initial;
      render();
    });
    chips.set(s.id, b);
    chipsBox.append(b);
  }
  minus.addEventListener('click', () => { quantity = stepQuantity(id, quantity, -1); render(); });
  plus.addEventListener('click', () => { quantity = stepQuantity(id, quantity, 1); render(); });

  function renderResult(o: LandingOutcome) {
    result!.replaceChildren();
    if (!o.ok) {
      const p = el('p', 'sim-error', '계산하지 못했어요. 앱에서 다시 해 보세요');
      const a = el('a', 'cta sm', '앱 열기');
      a.href = '/';
      a.dataset.cta = 'simulator_error';
      result!.append(p, a);
      return;
    }
    const r = o.result;
    const meals = el('div', 'sim-meals');
    meals.append(
      el('b', undefined, `${r.calc.meals_total}끼`),
      el('span', undefined, `${euroRo(`${r.ingredientName} ${r.quantityLabel}`)} 만들 수 있어요`),
    );

    result!.append(meals);
    if (r.calc.meals_total === 0) result!.append(el('p', 'sim-sub', '한 끼 분량보다 적은 양이에요'));
    result!.append(el('p', 'sim-expiry', `${STORAGE_LABEL[r.storage]} ${r.calc.expiry_days}일 안에 드세요`));
    if (r.freezeDays !== null) result!.append(el('p', 'sim-sub', `나눠서 냉동하면 ${r.freezeDays}일까지 보관할 수 있어요`));
    if (r.calc.meals_in_stock > 0) {
      const stock = el('p', 'sim-stock');
      stock.append(alertIcon(), el('span', undefined, `집에 이미 ${amountOf(r.ingredientId, r.calc.stock_base)} 있어요`));
      result!.append(stock);
    }

    const { ready, needsMore } = o.recipes;
    const now = r.calc.meals_now ?? 0;
    const rest = r.calc.meals_total - now;
    if (ready.length > 0) result!.append(recipeSection('바로 만들 수 있어요', `${now}끼`, ready, r));
    if (needsMore.length > 0) {
      result!.append(recipeSection(rest > 0 ? `나머지 ${rest}끼는 이렇게` : '재료가 더 필요해요', null, needsMore, r));
    }

    const note = el('p', 'sim-note', '끼니 수와 소비기한은 추정값이에요');
    const cta = el('a', 'cta sm', '내 재고로 계산하기');
    cta.href = '/';
    cta.dataset.cta = 'simulator_result';
    const arrow = el('span', 'arrow', '→');
    arrow.setAttribute('aria-hidden', 'true');
    cta.append(document.createTextNode(' '), arrow);
    result!.append(note, cta);
  }

  function render() {
    const rule = QUANTITY_RULES[id];
    quantity = clampQuantity(id, quantity);
    for (const [cid, b] of chips) b.setAttribute('aria-pressed', String(cid === id));
    qtyOut!.textContent = qtyText(quantity, rule.unit);
    minus!.disabled = quantity <= rule.min;
    plus!.disabled = quantity >= rule.max;

    const o = runSimulation(id, quantity, t);
    const name = getScenarioById(id).draft.name;
    fridge!.textContent = o.ok && o.stockLabel ? `내 냉장고(시연): ${name} ${o.stockLabel}` : `내 냉장고(시연): ${name} 재고가 없어요`;
    basis!.textContent = o.ok
      ? (o.result.basis.averageBased ? '1인 가구 평균 사용량 기준' : '내 소비 기록 기준')
      : '';
    renderResult(o);
  }

  render();
  root.hidden = false;
}

mountSimulator();
