import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { track } from '../analytics/events';
import { inputParams } from '../analytics/ingredient';
import { onSeen } from '../analytics/seen';
import { Header } from '../components/Header';
import { BottomSheet } from '../components/BottomSheet';
import { ScenarioPicker } from '../components/ScenarioPicker';
import { INGREDIENTS, findIngredientByName, getIngredient, normalizeName } from '../data/ingredients';
import { INPUT_UNITS, STORAGE_LABEL, type InputUnit, type SalesUnit } from '../data/types';
import { QUESTIONS } from '../domain/answers';
import { stockStorage } from '../domain/inventory';
import { expiryBadge } from '../domain/expiry';
import { freshStock } from '../domain/simulate';
import { supportedUnits, toBase } from '../domain/units';
import { today } from '../lib/clock';
import { formatBase, won } from '../lib/format';
import { useKeyboardInset } from '../lib/useKeyboardInset';
import { getInventory, useStored } from '../lib/storage';
import { isDraftEmpty, loadDraft, saveDraft, withIngredient, type PurchaseDraft } from '../services/draft';
import { applyScenario } from '../services/scenario';
import { session } from '../services/session';
import { draftToInput, validateDraft } from '../services/validation';
import type { ScenarioId } from '../data/scenarios';

export function suggest(query: string) {
  const q = normalizeName(query);
  if (!q) return [];
  const scored = INGREDIENTS.map((i) => {
    const names = [i.name, ...i.aliases].map(normalizeName);
    if (names.some((n) => n.startsWith(q))) return { i, score: 0 };
    if (names.some((n) => n.includes(q))) return { i, score: 1 };
    return null;
  }).filter((x): x is { i: (typeof INGREDIENTS)[number]; score: number } => x !== null);
  return scored.sort((a, b) => a.score - b.score).slice(0, 5).map((x) => x.i);
}

function unitPriceText(d: PurchaseDraft): string | null {
  const ing = getIngredient(d.ingredientId) ?? findIngredientByName(d.name);
  const q = Number(d.quantity);
  const p = Number(d.price);
  if (!ing || !d.unit || !(q > 0) || d.price === '' || !(p > 0)) return null;
  const c = toBase(ing, q, d.unit);
  if (!c.ok || c.quantityBase <= 0) return null;
  if (ing.baseUnit === 'ea') return `1개당 ${won(Math.round(p / c.quantityBase))}`;
  return `100${ing.baseUnit}당 ${won(Math.round((p / c.quantityBase) * 100))}`;
}

function draftBase(d: PurchaseDraft) {
  const ing = getIngredient(d.ingredientId);
  const q = Number(d.quantity);
  if (!ing || !d.unit || !(q > 0)) return null;
  const c = toBase(ing, q, d.unit);
  return c.ok ? c.quantityBase : null;
}

/** 소포장 비교 설명 — 입력 양보다 작은 판매 단위 중 가격 있는 것 우선, 그중 가장 큰 것 (REQ-032 · D-07) */
export function smallPackText(d: PurchaseDraft): string {
  const ing = getIngredient(d.ingredientId);
  const base = draftBase(d);
  if (!ing || base === null) return '더 작은 단위의 한 끼당 가격을 비교해요';
  const smaller = ing.salesUnits
    .map((u) => ({ u, c: toBase(ing, u.quantity, u.unit) }))
    .filter((x) => x.c.ok && x.c.quantityBase < base)
    // 엔진은 가격이 있는 단위만 비교하므로 가격 있는 단위를 먼저, 그다음 큰 단위 순
    .sort((a, b) => (Number(!!b.u.price) - Number(!!a.u.price))
      || ((b.c.ok ? b.c.quantityBase : 0) - (a.c.ok ? a.c.quantityBase : 0)))[0];
  if (!smaller) return '더 작은 단위의 한 끼당 가격을 비교해요';
  return `${ing.name} ${smaller.u.label}${smaller.u.price ? ` · ${won(smaller.u.price)}` : ''}과 한 끼당 가격을 비교해요`;
}

/** SIM-01 입력 (REQ-030 ~ REQ-033) */
export function SimulateInput() {
  const navigate = useNavigate();
  const kbInset = useKeyboardInset();
  const location = useLocation();
  const navState = location.state as { unitError?: string; focusName?: boolean } | null;
  const unitError = navState?.unitError;
  const [draft, setDraft] = useState<PurchaseDraft>(() => loadDraft());
  const [listOpen, setListOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [hint, setHint] = useState<string | null>(null);
  const [exampleOpen, setExampleOpen] = useState(false);
  const [unitErrShown, setUnitErrShown] = useState<string | undefined>(unitError);
  const inventory = useStored(getInventory);
  const listId = useId();
  const [nameFocused, setNameFocused] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // 입력 초안 저장 (디바운스 300ms) — 화면을 떠날 때도 저장
  useEffect(() => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveDraft(draft), 300);
    return () => clearTimeout(saveTimer.current);
  }, [draft]);
  const latest = useRef(draft);
  latest.current = draft;
  useEffect(() => () => saveDraft(latest.current), []);

  // 이용 이벤트 (REQ-148): 계산기 노출 · 입력 시작은 화면에 들어올 때마다 1회
  const card = useRef<HTMLElement>(null);
  const started = useRef(false);
  useEffect(() => (card.current ? onSeen(card.current, () => track('simulator_view', { view_location: 'app' })) : undefined), []);
  const markStart = () => {
    if (started.current) return;
    started.current = true;
    track('form_start', { form_id: 'purchase_form' });
  };

  const { errors, complete } = validateDraft(draft);
  const ingredient = getIngredient(draft.ingredientId);
  const suggestions = useMemo(() => (ingredient ? [] : suggest(draft.name)), [draft.name, ingredient]);
  // 고르지 않고 입력란을 벗어나면 이유를 알린다 (REQ-154)
  const nameHint = ingredient || nameFocused || errors.name || !draft.name.trim() ? null
    : suggestions.length > 0 ? '목록에서 재료를 골라 주세요' : '아직 계산할 수 없는 재료예요';
  const empty = isDraftEmpty(draft);

  const update = (patch: Partial<PurchaseDraft>) => {
    markStart();
    setHint(null);
    setDraft((d) => {
      const next = { ...d, ...patch };
      // 가격을 넣으면 소포장 비교를 켠다 — 사용자가 직접 끈 뒤에는 유지 (REQ-032)
      if ('price' in patch && !next.smallPackTouched) next.compareSmallPack = next.price !== '';
      return next;
    });
  };

  const setName = (name: string, ing = findIngredientByName(name)) => {
    markStart();
    setHint(null);
    setUnitErrShown(undefined);
    setDraft((d) => withIngredient(d, name, ing));
  };

  const pickIngredient = (id: string) => {
    const ing = getIngredient(id)!;
    setName(ing.name, ing);
    setListOpen(false);
    setActiveIdx(-1);
  };

  const pickChip = (u: SalesUnit) => {
    setUnitErrShown(undefined);
    update({ quantity: String(u.quantity), unit: u.unit, ...(u.price ? { price: String(u.price) } : {}) });
  };

  const start = (question?: string) => {
    if (!complete) {
      setHint('재료와 양을 먼저 넣어 주세요');
      return;
    }
    saveDraft(draft);
    const input = draftToInput(draft, question);
    session.pending = { input };
    track('simulation_submit', { submit_source: question ? 'question_chip' : 'cta', ...inputParams(input) });
    navigate('/simulate/analyzing');
  };

  const fillExample = (id: ScenarioId) => {
    markStart();
    applyScenario(id, { overwriteData: false });
    setDraft(loadDraft());
    setExampleOpen(false);
  };

  const stock = ingredient ? freshStock(inventory, ingredient.id, today()) : 0;
  const nearest = ingredient
    ? inventory.filter((l) => l.ingredientId === ingredient.id && expiryBadge(l.expiresAt, today()).dday >= 0)
      .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))[0]
    : undefined;
  const perUnit = unitPriceText(draft);
  const units = ingredient?.salesUnits ?? [];
  const activeChip = units.find((u) => u.unit === draft.unit && String(u.quantity) === draft.quantity)?.label ?? null;
  // 계산할 수 없는 단위가 이미 들어 있으면 바꿀 때까지 목록에 남긴다 (REQ-153)
  const unitOptions = ingredient
    ? INPUT_UNITS.filter((u) => u === draft.unit || supportedUnits(ingredient).includes(u)) : INPUT_UNITS;

  return (
    <>
      <Header title="사기 전 확인" back="/" />
      <main className="page with-cta narrow">
        <section className="page-intro">
          <h1>무엇을 살지 고민 중인가요?</h1>
          <p className="muted">재료와 양을 넣으면 내 한 끼 사용량과 냉장고 재료로 몇 끼가 되는지 계산해요.</p>
        </section>

        {empty && (
          <section className="notice" aria-label="입력 안내">
            <div className="stack" style={{ gap: 8 }}>
              <span>사려는 재료와 양을 넣으면 기한 안에 다 쓸 수 있는지 알려 드려요</span>
              <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}
                onClick={() => setExampleOpen(true)}>예시 채우기</button>
            </div>
          </section>
        )}

        <section ref={card} className="card stack" aria-label="사려는 재료">
          <div className="field">
            <label className="field-label" htmlFor="ing-name">재료</label>
            <div className="input-wrap">
            <input id="ing-name" className={`input${ingredient ? ' has-suffix' : ''}`} role="combobox" autoFocus={!!navState?.focusName} aria-expanded={listOpen && suggestions.length > 0}
              aria-controls={listId} aria-autocomplete="list" autoComplete="off" placeholder="예: 양파"
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={nameHint ? `${listId}-hint` : undefined}
              aria-activedescendant={activeIdx >= 0 ? `${listId}-${activeIdx}` : undefined}
              value={draft.name}
              onChange={(e) => {
                setName(e.target.value);
                setListOpen(true);
                setActiveIdx(-1);
              }}
              onFocus={() => { clearTimeout(blurTimer.current); setNameFocused(true); setListOpen(true); }}
              onBlur={() => { blurTimer.current = setTimeout(() => { setListOpen(false); setNameFocused(false); }, 120); }}
              onKeyDown={(e) => {
                if (!suggestions.length) return;
                if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx((i) => Math.min(suggestions.length - 1, i + 1)); }
                if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx((i) => Math.max(0, i - 1)); }
                if (e.key === 'Enter' && activeIdx >= 0) { e.preventDefault(); pickIngredient(suggestions[activeIdx].id); }
              }}
            />
            {ingredient && (
              <span className="input-suffix">{ingredient.category} · {STORAGE_LABEL[stockStorage(ingredient)]} 보관</span>
            )}
            </div>
            {listOpen && suggestions.length > 0 && (
              <ul id={listId} role="listbox" className="listbox" aria-label="재료 제안">
                {suggestions.map((s, i) => (
                  <li key={s.id} id={`${listId}-${i}`} role="option" className="option" aria-selected={i === activeIdx}
                    onMouseDown={(e) => { e.preventDefault(); pickIngredient(s.id); }}>
                    <span>{s.name}</span><span className="muted small">{s.category}</span>
                  </li>
                ))}
              </ul>
            )}
            {errors.name && <p className="field-error">{errors.name}</p>}
            {nameHint && <p id={`${listId}-hint`} className="field-hint">{nameHint}</p>}
            {ingredient && stock > 0 && nearest && (
              <div className="notice" role="note">
                냉장고에 {ingredient.name} {formatBase(stock, ingredient.baseUnit)} 있어요 ({expiryBadge(nearest.expiresAt, today()).text})
              </div>
            )}
          </div>

          <div className="field">
            <span className="field-label" id="qty-label">양</span>
            {units.length > 0 && (
              <div className="chips" role="group" aria-labelledby="qty-label">
                {units.map((u) => (
                  <button key={u.label} type="button" className="chip" aria-pressed={activeChip === u.label} onClick={() => pickChip(u)}>
                    {u.label}{u.price ? ` · ${won(u.price)}` : ''}
                  </button>
                ))}
              </div>
            )}
            <div className="input-row">
              <input className="input" inputMode="decimal" aria-label="수량" placeholder="수량"
                aria-invalid={errors.quantity ? true : undefined} value={draft.quantity}
                onChange={(e) => update({ quantity: e.target.value.replace(/[^\d.]/g, '') })} />
              <select className="input select" aria-label="단위" value={draft.unit ?? ''}
                aria-invalid={unitErrShown ? true : undefined}
                onChange={(e) => { setUnitErrShown(undefined); update({ unit: (e.target.value || null) as InputUnit | null }); }}>
                {(!ingredient || draft.unit === null) && <option value="">단위</option>}
                {unitOptions.map((u) => <option key={u} value={u}>{u}</option>)}
              </select>
            </div>
            {errors.quantity && <p className="field-error">{errors.quantity}</p>}
            {unitErrShown && <p className="field-error">이 재료는 '{unitErrShown}' 단위를 계산할 수 없어요</p>}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="price">가격<span className="opt">선택</span></label>
            <input id="price" className="input" inputMode="numeric" placeholder="예: 15900" aria-invalid={errors.price ? true : undefined}
              value={draft.price} onChange={(e) => update({ price: e.target.value.replace(/[^\d]/g, '') })} />
            {errors.price && <p className="field-error">{errors.price}</p>}
            {perUnit && !errors.price && <p className="field-hint">{perUnit}</p>}
          </div>

          <div className="toggle">
            <div>
              <span className="field-label" id="sp-label">소포장과 비교</span>
              <p className="field-hint">{draft.price === '' ? '가격을 넣으면 비교할 수 있어요' : smallPackText(draft)}</p>
            </div>
            <button type="button" role="switch" className="switch" aria-labelledby="sp-label" disabled={draft.price === ''}
              aria-checked={draft.price !== '' && draft.compareSmallPack}
              onClick={() => update({ compareSmallPack: !draft.compareSmallPack, smallPackTouched: true })} />
          </div>
        </section>

        <section className="stack" aria-labelledby="q-label">
          <h2 id="q-label" className="section-title">이게 궁금하다면</h2>
          <div className="chips">
            {[QUESTIONS.freeze, ...(draft.price !== '' ? [QUESTIONS.smallPack] : [])].map((q) => (
              <button key={q} type="button" className="chip chip-question" aria-disabled={!complete} onClick={() => start(q)}>{q}</button>
            ))}
          </div>
        </section>
      </main>

      {/* 키보드가 열리면 버튼을 키보드 바로 위로 올린다 */}
      <div className="cta-bar" style={kbInset > 0 ? { bottom: kbInset } : undefined}>
        {hint && <p className="field-error" role="alert" style={{ textAlign: 'center' }}>{hint}</p>}
        <button type="button" className="btn btn-primary btn-block" aria-disabled={!complete} onClick={() => start()}>분석하기</button>
      </div>

      {exampleOpen && (
        <BottomSheet title="예시 채우기" onClose={() => setExampleOpen(false)}>
          <ScenarioPicker onPick={fillExample} />
        </BottomSheet>
      )}
    </>
  );
}
