import { getConsent } from './consent';
import { pushData } from './gtm';
import { cleanLocation, cleanPath } from './pages';

/** 보내도 되는 값 (REQ-149). 재료 이름 · 정확한 양 · 가격은 어디에도 넣지 않는다 */
const VALUES = {
  cta_id: ['hero', 'closing', 'simulator_result', 'simulator_error'],
  view_location: ['landing', 'app'],
  form_id: ['purchase_form'],
  submit_source: ['cta', 'question_chip', 'retry'],
  result_type: ['initial', 'recalculated'],
  recalc_type: ['basis_edit', 'question_chip'],
  choice: ['buy', 'skip'],
  cancel_type: ['cancel_button', 'close'],
  ingredient_category: ['vegetable', 'meat', 'dairy_egg', 'processed', 'side_dish', 'seafood', 'multiple', 'unknown'],
  quantity_range: ['small', 'medium', 'large', 'multiple', 'unknown'],
  add_source: ['result', 'register'],
  method: ['demo'],
  sign_up_source: ['result', 'register', 'mode_switch', 'backup_import'],
} as const;

/** 이벤트마다 함께 보내는 값 (REQ-148, 이벤트 텍소노미 v1) */
const EVENTS = {
  cta_click: ['cta_id'],
  simulator_view: ['view_location'],
  form_start: ['form_id'],
  simulation_submit: ['submit_source', 'ingredient_category', 'quantity_range'],
  simulation_complete: ['result_type', 'ingredient_category', 'quantity_range'],
  simulation_recalculate: ['recalc_type', 'ingredient_category', 'quantity_range'],
  decision_start: ['choice', 'ingredient_category', 'quantity_range'],
  decision_cancel: ['choice', 'cancel_type'],
  decision_complete: ['choice', 'ingredient_category', 'quantity_range'],
  inventory_add: ['add_source', 'item_count', 'ingredient_category', 'quantity_range'],
  sign_up: ['method', 'sign_up_source'],
} as const;

type Values = { [K in keyof typeof VALUES]: (typeof VALUES)[K][number] } & { item_count: number };
export type EventName = keyof typeof EVENTS;
export type EventParams<E extends EventName> = Pick<Values, (typeof EVENTS)[E][number]>;
export type Choice = Values['choice'];
export type ResultType = Values['result_type'];
export type IngredientParams = Pick<Values, 'ingredient_category' | 'quantity_range'>;

const EMPTY = Object.fromEntries([...Object.keys(VALUES), 'item_count'].map((k) => [k, undefined]));

function isAllowed(name: string, params: Record<string, unknown>): boolean {
  const keys: readonly string[] | undefined = Object.hasOwn(EVENTS, name) ? EVENTS[name as EventName] : undefined;
  if (!keys || Object.keys(params).length !== keys.length) return false;
  return keys.every((k) => {
    const v = params[k];
    if (k === 'item_count') return Number.isInteger(v) && (v as number) >= 1;
    return (VALUES[k as keyof typeof VALUES] as readonly unknown[]).includes(v);
  });
}

/** 이벤트를 보내는 유일한 길 (design D1). 실패해도 화면 동작에 영향을 주지 않는다 */
export function track<E extends EventName>(name: E, params: EventParams<E>): void {
  try {
    if (getConsent() !== 'granted' || !isAllowed(name, params)) return;
    // GTM은 이전 값을 기억하므로 쓰지 않는 값은 비운다
    pushData({ event: name, ...EMPTY, ...params });
  } catch { /* noop */ }
}

let currentPath: string | null = null;

/** 지금 화면을 기록하고, 동의한 상태면 page_view를 보낸다 (REQ-150) */
export function enterPage(pathname: string): void {
  currentPath = pathname;
  sendPageView();
}

export function sendPageView(): void {
  try {
    if (currentPath === null || getConsent() !== 'granted' || cleanPath(currentPath) === null) return;
    pushData({ event: 'page_view', ...EMPTY, page_location: cleanLocation(currentPath) });
  } catch { /* noop */ }
}

const seenResults = new Set<string>();
/** 결과 하나에 한 번만 true. 동의하기 전에 본 결과도 본 것으로 친다 (REQ-146 · REQ-148) */
export function isFirstView(resultId: string): boolean {
  if (seenResults.has(resultId)) return false;
  seenResults.add(resultId);
  return true;
}
