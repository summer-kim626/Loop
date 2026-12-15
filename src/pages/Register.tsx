import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet } from '../components/BottomSheet';
import { Header } from '../components/Header';
import { CheckIcon, SmallSearchIcon } from '../components/Icons';
import { IngredientIcon } from '../components/IngredientIcon';
import { useToast } from '../components/Toast';
import { findExactIngredient, getIngredient } from '../data/ingredients';
import { STORAGE_LABEL, type Storage } from '../data/types';
import {
  FREQUENT, ITEM_ERROR_TEXT, addOrBump, canDecrease, expiryText, invalidCount, itemError, removeItem, setAutoExpiry,
  setManualExpiry, setPurchasedAt, setQuantity, setStorage, stepQuantity, toLots, updateItem,
  type DraftItem, type RegisterDraft,
} from '../domain/registration';
import { today } from '../lib/clock';
import { newId } from '../lib/ids';
import { eulReul } from '../lib/josa';
import { getInventory, getMode, setInventory, useStored } from '../lib/storage';
import { clearRegisterDraft, loadRegisterDraft, saveRegisterDraft } from '../services/registerDraft';
import { suggest } from './SimulateInput';

const STORAGES: Storage[] = ['fridge', 'freezer', 'room'];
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
  const t = today();
  const [draft, setDraft] = useState<RegisterDraft>(() => loadRegisterDraft(t));
  const [query, setQuery] = useState('');
  const [listOpen, setListOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const [sheet, setSheet] = useState<null | { kind: 'storage' | 'expiry'; key: string } | { kind: 'date' | 'leave' }>(null);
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
  const sheetItem = sheet && 'key' in sheet ? draft.items.find((i) => i.key === sheet.key) : undefined;

  const leave = () => {
    if (count > 0) setSheet({ kind: 'leave' });
    else navigate('/fridge');
  };

  const save = () => {
    const lots = toLots(draft, () => newId('lot'));
    if (!lots) return;
    const before = getInventory();
    if (!setInventory([...before, ...lots])) {
      // 저장 실패: 메모리 재고를 되돌리고 목록을 지우지 않는다 — 안내는 공통 경고 띠(REQ-104)
      setInventory(before);
      return;
    }
    clearRegisterDraft();
    navigate('/fridge');
    toast(`${lots.length}개를 냉장고에 담았어요`);
  };

  return (
    <>
      <Header title="재고 등록" onBack={leave} />
      <main className="page with-cta narrow register">
        <section className="page-intro">
          <h1>냉장고에 담을 재료를 확인해 주세요</h1>
          <p className="muted">소비기한은 보관 방법에 맞춰 자동으로 넣어요.</p>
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
                onClick={() => setSheet({ kind: 'date' })}>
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
                  <ItemRow key={item.key} item={item} draft={draft}
                    onStep={(dir) => apply((d) => updateItem(d, item.key, (i) => stepQuantity(i, dir)))}
                    onQuantity={(text) => apply((d) => setQuantity(d, item.key, text))}
                    onStorage={() => setSheet({ kind: 'storage', key: item.key })}
                    onExpiry={() => setSheet({ kind: 'expiry', key: item.key })}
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

        <section className="card toggle">
          <div>
            <span className="field-label" id="auto-exp-label">소비기한 자동으로 넣기</span>
            <p className="field-hint">재료별 평균 보관 기간으로 채워요. 직접 고칠 수도 있어요.</p>
          </div>
          <button type="button" role="switch" className="switch" aria-labelledby="auto-exp-label" aria-checked={draft.autoExpiry}
            onClick={() => apply((d) => setAutoExpiry(d, !d.autoExpiry))} />
        </section>
      </main>

      <div className="cta-bar">
        {hint && <p className={invalid > 0 ? 'field-error' : 'field-hint'} style={{ textAlign: 'center', margin: 0 }}>{hint}</p>}
        <button type="button" className="btn btn-primary btn-block" aria-disabled={!canSave} disabled={!canSave} onClick={save}>
          냉장고에 담기 ({count}개)
        </button>
      </div>

      {sheet?.kind === 'storage' && sheetItem && (
        <BottomSheet title={`${nameOf(sheetItem.ingredientId)} 보관 방법`} onClose={() => setSheet(null)}>
          <div className="chips" role="group" aria-label="보관 방법">
            {STORAGES.map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={sheetItem.storage === s}
                onClick={() => { apply((d) => setStorage(d, sheetItem.key, s)); setSheet(null); }}>{STORAGE_LABEL[s]}</button>
            ))}
          </div>
        </BottomSheet>
      )}
      {sheet?.kind === 'expiry' && sheetItem && (
        <BottomSheet title={`${nameOf(sheetItem.ingredientId)} 소비기한`} onClose={() => setSheet(null)}>
          <div className="field">
            <label className="field-label" htmlFor="reg-exp">소비기한</label>
            <input id="reg-exp" className="input" type="date" min={draft.purchasedAt} value={sheetItem.expiresAt ?? ''}
              onChange={(e) => apply((d) => setManualExpiry(d, sheetItem.key, e.target.value))} />
            {itemError(sheetItem, draft) === 'expiry_before_purchase' && (
              <p className="field-error">{ITEM_ERROR_TEXT.expiry_before_purchase}</p>
            )}
          </div>
          <button type="button" className="btn btn-primary btn-block" onClick={() => setSheet(null)}>확인</button>
        </BottomSheet>
      )}
      {sheet?.kind === 'date' && (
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
      {sheet?.kind === 'leave' && (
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
function ItemRow({ item, draft, onStep, onQuantity, onStorage, onExpiry, onRemove }: {
  item: DraftItem; draft: RegisterDraft;
  onStep: (dir: 1 | -1) => void; onQuantity: (text: string) => void;
  onStorage: () => void; onExpiry: () => void; onRemove: () => void;
}) {
  const name = nameOf(item.ingredientId);
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? (Number.isFinite(item.quantity) ? String(item.quantity) : '');
  const error = itemError(item, draft);
  const errId = useId();
  return (
    <li className="reg-item">
      <div className="reg-top">
        <IngredientIcon ingredientId={item.ingredientId} name={name} />
        <div className="reg-body">
          <b>{name}</b>
          <span className="reg-meta small">
            <button type="button" className="text-btn" aria-label={`${name} 보관 방법: ${STORAGE_LABEL[item.storage]}, 바꾸기`} onClick={onStorage}>
              보관: {STORAGE_LABEL[item.storage]} ▾
            </button>
            <span aria-hidden="true">·</span>
            <button type="button" className="text-btn underline" aria-label={`${name} 빼기`} onClick={onRemove}>빼기</button>
          </span>
        </div>
        <div className="stepper">
          <button type="button" className="step-btn" aria-label={`${name} 수량 줄이기`} disabled={!canDecrease(item)} onClick={() => { setText(null); onStep(-1); }}>−</button>
          <label className="qty">
            <input className="qty-input" inputMode="decimal" aria-label={`${name} 수량`} value={shown}
              aria-invalid={error === 'quantity' ? true : undefined} aria-describedby={error ? errId : undefined}
              onChange={(e) => { const v = e.target.value.replace(/[^\d.-]/g, ''); setText(v); onQuantity(v); }}
              onBlur={() => setText(null)} />
            <span className="qty-unit">{item.unit}</span>
          </label>
          <button type="button" className="step-btn" aria-label={`${name} 수량 늘리기`} onClick={() => { setText(null); onStep(1); }}>+</button>
        </div>
      </div>
      <button type="button" className="expiry-row" onClick={onExpiry}
        aria-label={`${name} 소비기한 ${item.expiresAt ? expiryText(item.expiresAt, draft.purchasedAt) : '없음'}, 바꾸기`}>
        <span>{item.expiresAt ? expiryText(item.expiresAt, draft.purchasedAt) : '소비기한 없음'}</span>
        {item.expiresAt && (
          <span className={`badge ${item.expiryMode === 'auto' ? 'badge-auto' : 'badge-manual'}`}>{item.expiryMode === 'auto' ? '자동' : '직접'}</span>
        )}
      </button>
      {error && <p className="field-error" id={errId}>{ITEM_ERROR_TEXT[error]}</p>}
    </li>
  );
}
