import { today } from '../lib/clock';
import { euroRo } from '../lib/josa';
import { STORAGE_LABEL } from '../data/types';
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
    if (r.calc.meals_in_stock > 0) result!.append(el('p', 'sim-stock', `집에 이미 ${r.calc.meals_in_stock}끼 있어요`));

    if (o.recipes.length > 0) {
      const box = el('div', 'sim-recipes');
      box.append(el('p', 'sim-recipes-title', '바로 만들 수 있는 레시피'));
      const list = el('ul');
      for (const name of o.recipes) list.append(el('li', undefined, name));
      box.append(list);
      result!.append(box);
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
