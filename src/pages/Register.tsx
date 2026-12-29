import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { track } from '../analytics/events';
import { lotsParams } from '../analytics/ingredient';
import { BottomSheet } from '../components/BottomSheet';
import { ExpiryLine } from '../components/ExpiryLine';
import { Header } from '../components/Header';
import { CheckIcon, SmallSearchIcon } from '../components/Icons';
import { IngredientIcon } from '../components/IngredientIcon';
import { KEEP_TEXT, LoginNotice } from '../components/LoginNotice';
import { LoginSheet } from '../components/LoginSheet';
import { useToast } from '../components/Toast';
import { findExactIngredient, getIngredient } from '../data/ingredients';
import {
  FREQUENT, QUANTITY_ERROR_TEXT, addOrBump, autoStock, canDecrease, invalidCount, isValidItem, removeItem,
  setPurchasedAt, setQuantity, stepQuantity, toLots, updateItem,
  type DraftItem, type RegisterDraft,
} from '../domain/registration';
import { today } from '../lib/clock';
import { newId } from '../lib/ids';
import { eulReul } from '../lib/josa';
import { getInventory, getMode, setInventory, useStored } from '../lib/storage';
import { isFirstLogin, isMember, joinAndAdd } from '../services/membership';
import { clearRegisterDraft, loadRegisterDraft, saveRegisterDraft } from '../services/registerDraft';
import { suggest } from './SimulateInput';

const nameOf = (id: string) => getIngredient(id)?.name ?? id;

function monthDay(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  return `${m}월 ${d}일`;
}

/** 재고 등록 (REQ-120 ~ REQ-127, Figma F-01 9:173) */
export function Register() {
  const navigate = useNavigate();
  const toast = useToast();
  const real = useStored(getMode) === 'real';
  const member = useStored(isMember);
  const t = today();
  const [draft, setDraft] = useState<RegisterDraft>(() => loadRegisterDraft(t));
  const [query, setQuery] = useState('');
  const [listOpen, setListOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [sheet, setSheet] = useState<null | 'date' | 'leave' | 'join' | 'login'>(null);
  const listId = useId();

  /** 바뀔 때마다 작성 중 목록을 저장한다 (REQ-127 · design D7) */
  const apply = (fn: (d: RegisterDraft) => RegisterDraft) => {
    setDraft((d) => {
      const next = fn(d);
      saveRegisterDraft(next);
      return next;
    });
  };

  const pick = (ingredientId: string) => {
    apply((d) => addOrBump(d, ingredientId, newId('item')));
    setQuery('');
    setActiveIdx(-1);
    setListOpen(false);
  };

  const suggestions = suggest(query);
  const notFound = query.trim() !== '' && suggestions.length === 0;
  const invalid = invalidCount(draft);
  const count = draft.items.length;
  const canSave = count > 0 && invalid === 0;
  const hint = count === 0 ? '담을 재료를 골라 주세요' : invalid > 0 ? `확인이 필요한 재료가 ${invalid}개 있어요` : null;
  const inList = new Set(draft.items.map((i) => i.ingredientId));

  const leave = () => {
    if (count > 0) setSheet('leave');
    else navigate('/fridge');
  };

  /** 로그인하지 않았으면 저장하기 전에 로그인을 거친다 (REQ-141) */
  const save = () => {
    if (!member) { setSheet('join'); return; }
    const lots = toLots(draft, () => newId('lot'));
    if (!lots) return;
    const before = getInventory();
    if (!setInventory([...before, ...lots])) {
      // 저장 실패: 메모리 재고를 되돌리고 목록을 지우지 않는다 — 안내는 공통 경고 띠(REQ-104)
      setInventory(before);
      return;
    }
    track('inventory_add', { add_source: 'register', ...lotsParams(lots) });
    finish(lots.length);
  };

  const loginAndSave = () => {
    // 저장에 실패하면 이전 시트가 보이게 먼저 돌려 둔다
    setSheet('join');
    const first = isFirstLogin();
    const lots = toLots(draft, () => newId('lot'));
    if (!lots || !joinAndAdd(lots)) return;
    track('inventory_add', { add_source: 'register', ...lotsParams(lots) });
    if (first) track('sign_up', { method: 'demo', sign_up_source: 'register' });
    finish(lots.length);
  };

  const finish = (n: number) => {
    clearRegisterDraft();
    navigate('/fridge');
    toast(`${n}개를 냉장고에 담았어요`);
  };

  return (
    <>
      <Header title="재고 등록" onBack={leave} />
      <main className="page with-cta narrow register">
        <section className="page-intro">
          <h1>냉장고에 담을 재료를 확인해 주세요</h1>
          <p className="muted">소비기한은 자동으로 넣어요. 담은 뒤 재료를 눌러 고칠 수 있어요.</p>
        </section>

        <div className="field">
          <label className="sr-only" htmlFor="reg-search">재료 찾기</label>
          <div className="input-wrap search-wrap">
            <SmallSearchIcon />
            <input id="reg-search" className="input search-input" role="combobox" autoComplete="off"
              aria-expanded={listOpen && suggestions.length > 0} aria-controls={listId} aria-autocomplete="list"
              aria-activedescendant={activeIdx >= 0 ? `${listId}-${activeIdx}` : undefined}
              placeholder="재료 이름으로 찾기 (예: 계란, 대파)" value={query}
              onChange={(e) => { setQuery(e.target.value); setListOpen(true); setActiveIdx(-1); }}
              onFocus={() => setListOpen(true)}
              onBlur={() => setTimeout(() => setListOpen(false), 120)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown' && suggestions.length) { e.preventDefault(); setActiveIdx((i) => Math.min(suggestions.length - 1, i + 1)); }
                if (e.key === 'ArrowUp' && suggestions.length) { e.preventDefault(); setActiveIdx((i) => Math.max(0, i - 1)); }
                if (e.key === 'Enter') {
                  e.preventDefault();
                  const target = activeIdx >= 0 ? suggestions[activeIdx] : findExactIngredient(query);
                  if (target) pick(target.id);
                }
              }} />
          </div>
          {listOpen && suggestions.length > 0 && (
            <ul id={listId} role="listbox" className="listbox" aria-label="재료 제안">
              {suggestions.map((s, i) => (
                <li key={s.id} id={`${listId}-${i}`} role="option" className="option" aria-selected={i === activeIdx}
                  onMouseDown={(e) => { e.preventDefault(); pick(s.id); }}>
                  <span>{s.name}</span><span className="muted small">{s.category}</span>
                </li>
              ))}
            </ul>
          )}
          {notFound && (
            <p className="field-error" role="alert">
              '{query.trim()}'은(는) 아직 등록할 수 없는 재료예요. 재료 이름을 다시 확인해 주세요.
            </p>
          )}
        </div>

        <section className="stack" aria-labelledby="reg-list-title">
          <div className="row between">
            <h2 id="reg-list-title" className="section-title">
              <button type="button" className="date-btn" aria-label={`구매일 ${monthDay(draft.purchasedAt)}, 바꾸기`}
                onClick={() => setSheet('date')}>
                이번 장보기 · {monthDay(draft.purchasedAt)} <span aria-hidden="true">▾</span>
              </button>
            </h2>
            <span className="count-label">{count}개</span>
          </div>
          <div className="card">
            {count === 0 ? (
              <div className="stack reg-empty">
                <p className="empty">아직 담은 재료가 없어요. 위에서 검색하거나 자주 사는 재료를 눌러 담아 보세요.</p>
                {!real && (
                  <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: 'center' }}
                    onClick={() => apply((d) => addOrBump(addOrBump(d, 'onion', newId('item')), 'potato', newId('item')))}>
                    예시 채우기
                  </button>
                )}
              </div>
            ) : (
              <ul className="reg-list" aria-label="담을 재료">
                {draft.items.map((item) => (
                  <ItemRow key={item.key} item={item} purchasedAt={draft.purchasedAt}
                    onStep={(dir) => apply((d) => updateItem(d, item.key, (i) => stepQuantity(i, dir)))}
                    onQuantity={(text) => apply((d) => setQuantity(d, item.key, text))}
                    onRemove={() => {
                      apply((d) => removeItem(d, item.key));
                      toast(`${eulReul(nameOf(item.ingredientId))} 뺐어요`);
                    }} />
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="stack" aria-labelledby="reg-freq-title">
          <div className="row between">
            <h2 id="reg-freq-title" className="section-title">자주 사는 재료</h2>
            <span className="muted small">눌러서 한 번에 담기</span>
          </div>
          <div className="freq-grid" role="group" aria-labelledby="reg-freq-title">
            {FREQUENT.map((f) => {
              const on = inList.has(f.ingredientId);
              return (
                <button key={f.ingredientId} type="button" className="freq-cell" aria-pressed={on} onClick={() => pick(f.ingredientId)}>
                  {on ? <span className="freq-check" aria-hidden="true"><CheckIcon width={18} height={18} /></span>
                    : <IngredientIcon ingredientId={f.ingredientId} name={f.label} />}
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <div className="cta-bar">
        {hint && <p className={invalid > 0 ? 'field-error' : 'field-hint'} style={{ textAlign: 'center', margin: 0 }}>{hint}</p>}
        <button type="button" className="btn btn-primary btn-block" aria-disabled={!canSave} disabled={!canSave} onClick={save}>
          냉장고에 담기 ({count}개)
        </button>
      </div>

      {sheet === 'date' && (
        <BottomSheet title="구매일" onClose={() => setSheet(null)}>
          <div className="field">
            <label className="field-label" htmlFor="reg-date">구매일</label>
            <input id="reg-date" className="input" type="date" max={t} value={draft.purchasedAt}
              onChange={(e) => { if (e.target.value && e.target.value <= t) apply((d) => setPurchasedAt(d, e.target.value)); }} />
            <p className="field-hint">오늘이나 그 이전 날짜만 고를 수 있어요.</p>
          </div>
          <button type="button" className="btn btn-primary btn-block" onClick={() => setSheet(null)}>확인</button>
        </BottomSheet>
      )}
      {sheet === 'join' && (
        <BottomSheet title="로그인하고 냉장고에 담을까요?" onClose={() => setSheet(null)}>
          <p className="sheet-text">{KEEP_TEXT}</p>
          <LoginNotice />
          <div className="lot-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setSheet(null)}>취소</button>
            <button type="button" className="btn btn-primary" onClick={() => setSheet('login')}>로그인하고 담기</button>
          </div>
        </BottomSheet>
      )}
      {sheet === 'login' && <LoginSheet onClose={() => setSheet('join')} onSuccess={loginAndSave} />}
      {sheet === 'leave' && (
        <BottomSheet title="담지 않고 나갈까요?" onClose={() => setSheet(null)}>
          <p className="sheet-text">고른 재료 {count}개는 냉장고에 담기지 않아요.</p>
          <div className="lot-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setSheet(null)}>계속 담기</button>
            <button type="button" className="btn btn-secondary" onClick={() => { clearRegisterDraft(); navigate('/fridge'); }}>나가기</button>
          </div>
        </BottomSheet>
      )}
    </>
  );
}

/** 담을 목록 한 줄 (REQ-123 · REQ-124) */
function ItemRow({ item, purchasedAt, onStep, onQuantity, onRemove }: {
  item: DraftItem; purchasedAt: string;
  onStep: (dir: 1 | -1) => void; onQuantity: (text: string) => void;
  onRemove: () => void;
}) {
  const name = nameOf(item.ingredientId);
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? (Number.isFinite(item.quantity) ? String(item.quantity) : '');
  const invalid = !isValidItem(item);
  const auto = autoStock(item.ingredientId, purchasedAt);
  const errId = useId();
  return (
    <li className="reg-item">
      <div className="reg-top">
        <IngredientIcon ingredientId={item.ingredientId} name={name} />
        <div className="reg-body">
          <b>{name}</b>
          <span className="reg-meta small">
            <button type="button" className="text-btn underline" aria-label={`${name} 빼기`} onClick={onRemove}>빼기</button>
          </span>
        </div>
        <div className="stepper">
          <button type="button" className="step-btn" aria-label={`${name} 수량 줄이기`} disabled={!canDecrease(item)} onClick={() => { setText(null); onStep(-1); }}>−</button>
          <label className="qty">
            <input className="qty-input" inputMode="decimal" aria-label={`${name} 수량`} value={shown}
              aria-invalid={invalid ? true : undefined} aria-describedby={invalid ? errId : undefined}
              onChange={(e) => { const v = e.target.value.replace(/[^\d.-]/g, ''); setText(v); onQuantity(v); }}
              onBlur={() => setText(null)} />
            <span className="qty-unit">{item.unit}</span>
          </label>
          <button type="button" className="step-btn" aria-label={`${name} 수량 늘리기`} onClick={() => { setText(null); onStep(1); }}>+</button>
        </div>
      </div>
      {auto && <ExpiryLine storage={auto.storage} expiresAt={auto.expiresAt} purchasedAt={purchasedAt} />}
      {invalid && <p className="field-error" id={errId}>{QUANTITY_ERROR_TEXT}</p>}
    </li>
  );
}
