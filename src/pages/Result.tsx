import { useEffect, useState } from 'react';
import { euroRo } from '../lib/josa';
import { Navigate, useNavigate } from 'react-router-dom';
import { isFirstView, track, type Choice } from '../analytics/events';
import { stockParams } from '../analytics/ingredient';
import { Header } from '../components/Header';
import { BottomSheet } from '../components/BottomSheet';
import { ExpiryLine } from '../components/ExpiryLine';
import { InfoIcon } from '../components/Icons';
import { KEEP_TEXT, LoginNotice } from '../components/LoginNotice';
import { LoginSheet } from '../components/LoginSheet';
import { COMING_SOON, useToast } from '../components/Toast';
import { getIngredient } from '../data/ingredients';
import { RECIPES } from '../data/recipes';
import { STORAGE_LABEL, type InventoryLot, type Storage } from '../data/types';
import { QUESTIONS } from '../domain/answers';
import { matchRecipes } from '../domain/recipes';
import { simulate, type SimulationInput } from '../domain/simulate';
import { mealsNowCalculator } from '../domain/recipes';
import { addDays, today } from '../lib/clock';
import { baseUnitLabel, formatBase, won } from '../lib/format';
import { newId } from '../lib/ids';
import { recordDecision } from '../services/decisions';
import { clearDraft } from '../services/draft';
import { isFirstLogin, isMember, joinAndAdd } from '../services/membership';
import { session, type ShownResult } from '../services/session';
import { getInventory, getLogs, getProfile, setInventory, setProfile, useStored } from '../lib/storage';

function recalc(input: SimulationInput) {
  const inventory = getInventory();
  const profile = getProfile();
  const t = today();
  return simulate(input, { inventory, profile, logs: getLogs(), today: t, mealsNow: mealsNowCalculator(inventory, profile, t) });
}

/** SIM-03 분석 결과 (REQ-041 ~ REQ-046, REQ-051, REQ-062) */
export function Result() {
  const navigate = useNavigate();
  const toast = useToast();
  const [shown, setShown] = useState<ShownResult | null>(session.shown);
  const inventory = useStored(getInventory);
  const profile = useStored(getProfile);
  const member = useStored(isMember);
  const [editOpen, setEditOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [skipOpen, setSkipOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // 결과 하나에 한 번만 (REQ-148)
  useEffect(() => {
    if (!shown || !isFirstView(shown.resultId)) return;
    track('simulation_complete', { result_type: shown.kind ?? 'initial', ...stockParams(shown.result.ingredientId, shown.result.quantityBase) });
  }, [shown]);

  if (!shown) return <Navigate to="/simulate" replace />;
  const { result: r, input } = shown;
  const c = r.calc;
  const ing = getIngredient(r.ingredientId)!;
  const unit = baseUnitLabel(ing.baseUnit);
  const recipes = matchRecipes(r.ingredientId, r.quantityBase, inventory, profile, today());

  const restMeals = c.meals_total - (c.meals_now ?? 0);
  /** 재료를 채웠을 때 이 레시피로 쓰는 끼니 수: 사려는 양 ÷ 레시피 1회 사용량, 남은 끼니 수 이하 */
  const recipeMeals = (recipeId: string) => {
    const need = RECIPES.find((x) => x.id === recipeId)?.ingredients.find((ri) => ri.ingredientId === r.ingredientId)?.amountBase;
    const cap = restMeals > 0 ? restMeals : c.meals_total;
    return need ? Math.max(1, Math.min(cap, Math.floor(r.quantityBase / need + 1e-6))) : 1;
  };
  const what = stockParams(r.ingredientId, r.quantityBase);
  const openDecision = (choice: Choice) => {
    track('decision_start', { choice, ...what });
    (choice === 'buy' ? setStoreOpen : setSkipOpen)(true);
  };
  const cancelDecision = (choice: Choice, cancel_type: 'cancel_button' | 'close') => {
    track('decision_cancel', { choice, cancel_type });
    (choice === 'buy' ? setStoreOpen : setSkipOpen)(false);
  };
  const replace = (next: ShownResult) => { session.shown = next; setShown(next); };

  const applyBasis = (portion: number) => {
    track('simulation_recalculate', { recalc_type: 'basis_edit', ...what });
    const prev = getProfile();
    setProfile({ ...prev, portionOverrides: { ...prev.portionOverrides, [r.ingredientId]: portion } });
    const out = recalc(input);
    if (out.ok) {
      replace({ ...shown, resultId: newId('res'), result: out.result, answer: undefined, question: undefined, lowConfidence: false, kind: 'recalculated' });
      setNotice('새 기준으로 다시 계산했어요');
    }
    setEditOpen(false);
  };

  const ask = (q: string) => {
    track('simulation_recalculate', { recalc_type: 'question_chip', ...what });
    session.pending = { input: { ...input, question: q }, kind: 'recalculated' };
    navigate('/simulate/analyzing');
  };

  /** 안 사기 확정: 기록 · 초안 삭제 후 입력 화면으로 (REQ-042 · REQ-030) */
  const confirmSkip = () => {
    recordDecision(shown.resultId, r.ingredientId, 'skip');
    track('decision_complete', { choice: 'skip', ...what });
    clearDraft();
    session.shown = null;
    toast('안 사기로 기록했어요');
    navigate('/simulate', { replace: true });
  };

  /** 샀어요 확정: 추가 여부와 상관없이 기록하고 홈으로 (REQ-042 · REQ-046) */
  const finishBuy = (message: string, afterRecord?: () => void) => {
    recordDecision(shown.resultId, r.ingredientId, 'buy');
    track('decision_complete', { choice: 'buy', ...what });
    afterRecord?.();
    clearDraft();
    session.shown = null;
    toast(message);
    navigate('/', { replace: true });
  };

  const addToFridge = (q: number, expiresAt: string) => {
    const lot: InventoryLot = {
      id: newId('lot'), ingredientId: r.ingredientId, quantityBase: q, displayLabel: formatBase(q, ing.baseUnit),
      purchasedAt: today(), storage: r.storage, expiresAt, expiryUserSet: false,
    };
    const added = () => track('inventory_add', { add_source: 'result', item_count: 1, ...stockParams(r.ingredientId, q) });
    const first = isFirstLogin();
    if (member) {
      const saved = setInventory([...getInventory(), lot]);
      finishBuy('냉장고에 추가했어요', saved ? added : undefined);
    } else if (joinAndAdd([lot])) {
      finishBuy('로그인하고 냉장고에 추가했어요', () => {
        added();
        if (first) track('sign_up', { method: 'demo', sign_up_source: 'result' });
      });
    }
  };

  return (
    <>
      <Header title="분석 결과" back="/simulate" />
      <main className="page with-cta result">
        <div className="result-main">
        {shown.lowConfidence && (
          <div className="notice notice-warning" role="status"><InfoIcon /> 간단한 결과만 보여 드려요. 숫자는 계산값이에요.</div>
        )}
        {notice && <div className="notice" role="status">{notice}</div>}
        {shown.question && shown.answer && (
          <section className="card qa" aria-label="질문과 답">
            <p className="small muted" style={{ margin: 0 }}>Q. {shown.question}</p>
            <p style={{ margin: '4px 0 0', fontWeight: 700 }}>{shown.answer}</p>
          </section>
        )}

        {/* ② 답 — 몇 끼 분량 · 소비기한 · 집에 있는 끼니 (REQ-041 · REQ-135 · REQ-136) */}
        <section className="answer" aria-labelledby="answer-title">
          <h1 id="answer-title" className="meals-hero">
            <b>{c.meals_total}끼</b>
            <span>{euroRo(`${r.ingredientName} ${r.quantityLabel}`)} 만들 수 있어요</span>
          </h1>
          {r.summary && <p className="answer-sub">{r.summary}</p>}
          {c.meals_total === 0 && <p className="answer-sub">한 끼 분량보다 적은 양이에요</p>}
          <p className="answer-expiry">{STORAGE_LABEL[r.storage]} {c.expiry_days}일 안에 드세요</p>
          {r.freezeDays !== null && <p className="answer-sub">나눠서 냉동하면 {r.freezeDays}일까지 보관할 수 있어요</p>}
          {c.meals_in_stock > 0 && <p className="answer-stock"><InfoIcon /> 집에 이미 {c.meals_in_stock}끼 있어요</p>}
          {c.meals_now !== null && c.meals_total > 0 && <MealBlocks now={c.meals_now} total={c.meals_total} />}
          <p className="estimate"><InfoIcon /> 끼니 수와 소비기한은 추정값이에요</p>
        </section>

        </div>

        <div className="result-side">
        {/* ③ 근거 + ④ 소포장 비교 */}
        <section className="card" aria-labelledby="basis-title">
          <div className="row between">
            <h2 id="basis-title" className="card-title" style={{ margin: 0 }}>이렇게 계산했어요</h2>
            {r.basis.averageBased && <span className="badge badge-muted">1인 가구 평균 기준</span>}
          </div>
          <dl className="facts">
            <div><dt>총 끼니 수</dt><dd>{c.meals_total}끼</dd></div>
            <div><dt>소비기한 ({STORAGE_LABEL[r.storage]})</dt><dd>{c.expiry_days}일</dd></div>
            {c.cost_per_meal !== null && <div><dt>한 끼당 가격</dt><dd><b>{won(c.cost_per_meal)}</b></dd></div>}
          </dl>
          {r.basis.averageWeightUnit && <p className="field-hint" style={{ marginTop: 8 }}>{r.quantityLabel}은 평균 무게 기준이에요</p>}
          <div className="basis-row">
            <span>1끼 {formatBase(r.basis.portionBase, ing.baseUnit)} 기준</span>
            <button type="button" className="link-btn" onClick={() => setEditOpen(true)}>수정</button>
          </div>
          {c.small_pack && c.cost_per_meal !== null && (
            <div className="sub-block" aria-labelledby="sp-title">
              <h3 id="sp-title" className="sub-title">한 끼당 가격 비교</h3>
              <div className="compare">
                {[
                  { label: r.quantityLabel, cost: c.cost_per_meal, other: c.small_pack.costPerMeal },
                  { label: `${c.small_pack.label} 소포장`, cost: c.small_pack.costPerMeal, other: c.cost_per_meal },
                ].map((x) => (
                  <div key={x.label} className={`compare-item${x.cost < x.other ? ' best' : ''}`}>
                    <span className="small muted">{x.label}</span>
                    <b style={{ display: 'block' }}>{won(x.cost)}</b>
                    {x.cost < x.other && <span className="badge badge-success">한 끼가 더 싸요</span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* ⑤ 레시피 (REQ-062) */}
        <section className="card" aria-labelledby="recipe-title">
          <h2 id="recipe-title" className="card-title">이렇게 먹을 수 있어요</h2>
          {recipes.ready.length === 0 && recipes.needsMore.length === 0 ? (
            <p className="empty">이 재료로 찾은 레시피가 없어요</p>
          ) : (
            <div className="stack">
              {recipes.ready.length > 0 && (
                <div>
                  <h3 className="small section-head"><span><span className="key on" aria-hidden />바로 만들 수 있어요</span>{c.meals_now !== null && <span>{c.meals_now}끼</span>}</h3>
                  {recipes.ready.slice(0, 3).map((m) => (
                    <button key={m.recipeId} type="button" className="recipe" onClick={() => toast(COMING_SOON)}>
                      <span><b>{m.name}</b><br /><span className="small muted">{m.minutes}분 · 바로 가능</span></span>
                      <span className="recipe-servings">{Number.isFinite(m.servings) ? Math.min(m.servings, c.meals_total) : c.meals_total}끼</span>
                    </button>
                  ))}
                </div>
              )}
              {recipes.needsMore.length > 0 && (
                <div>
                  <h3 className="small section-head section-head-start">{restMeals > 0 && <span className="key" aria-hidden />}{restMeals > 0 ? `나머지 ${restMeals}끼는 이렇게` : '재료가 더 필요해요'}</h3>
                  {recipes.needsMore.slice(0, 3).map((m) => (
                    <button key={m.recipeId} type="button" className="recipe" onClick={() => toast(COMING_SOON)}>
                      <span>
                        <b>{m.name}</b> <span className="small muted">{m.minutes}분</span><br />
                        {m.missing.map((x) => (
                          <span key={x.ingredientId} className="missing-chip">
                            {x.name} {formatBase(x.amountBase, getIngredient(x.ingredientId)?.baseUnit ?? 'ea')}
                          </span>
                        ))}
                      </span>
                      <span className="recipe-servings">{recipeMeals(m.recipeId)}끼</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* ⑥ 더 궁금한 점 */}
        <section className="stack" aria-labelledby="more-q">
          <h2 id="more-q" className="section-title">더 궁금한 점</h2>
          <div className="chips">
            {[QUESTIONS.freeze, ...(input.price ? [QUESTIONS.smallPack] : [])].map((q) => (
              <button key={q} type="button" className="chip chip-question" onClick={() => ask(q)}>{q}</button>
            ))}
          </div>
        </section>
        </div>
      </main>

      {/* ⑦ 하단 CTA — 구매 · 장바구니 버튼 없음 (REQ-046) */}
      <div className="cta-bar">
        {/* 결정 버튼: 안 살게요 3 : 샀어요 7 (REQ-137) */}
        <div className="decide-actions">
          <button type="button" className="btn btn-skip" onClick={() => openDecision('skip')}>안 살게요</button>
          <button type="button" className="btn btn-primary" onClick={() => openDecision('buy')}>샀어요</button>
        </div>
      </div>

      {editOpen && (
        <BasisSheet unit={unit} portion={Math.round(r.basis.portionBase)}
          onClose={() => setEditOpen(false)} onSave={applyBasis} />
      )}
      {skipOpen && (
        <BottomSheet title={`${r.ingredientName} ${r.quantityLabel}, 안 살까요?`} onClose={() => cancelDecision('skip', 'close')}>
          <p className="sheet-text">안 사기로 기록하고 입력한 내용은 지워요.</p>
          <div className="lot-actions">
            <button type="button" className="btn btn-ghost" onClick={() => cancelDecision('skip', 'cancel_button')}>취소</button>
            <button type="button" className="btn btn-primary" onClick={confirmSkip}>네, 안 살게요</button>
          </div>
        </BottomSheet>
      )}
      {storeOpen && (
        <StoreSheet unit={unit} quantity={r.quantityBase} storage={r.storage} expiryDays={c.expiry_days}
          onClose={() => cancelDecision('buy', 'close')}
          freezeHint={r.freezeDays !== null} member={member}
          onAdd={addToFridge} onSkipAdd={() => finishBuy('산 것으로 기록했어요')} />
      )}
    </>
  );
}

/** 끼니 블록: 한 칸 = 한 끼. 채운 칸 = 지금 재료로 바로, 빈 칸 = 재료가 더 필요 (design D10) */
function MealBlocks({ now, total }: { now: number; total: number }) {
  const filled = Math.min(now, total);
  return (
    <div className="meter">
      <div className="meter-row"><span>지금 냉장고 재료</span><b>{filled} / {total}끼</b></div>
      <div className={total <= 24 ? 'meal-blocks' : 'meter-track'} role="meter" aria-label="지금 냉장고 재료로 가능한 끼니"
        aria-valuemin={0} aria-valuemax={total} aria-valuenow={filled} aria-valuetext={`${total}끼 중 ${filled}끼`}>
        {total <= 24
          ? Array.from({ length: total }, (_, i) => <span key={i} className={i < filled ? 'on' : undefined} />)
          : <div className="meter-fill" style={{ width: `${Math.round((filled / total) * 100)}%` }} />}
      </div>
      {filled < total && <p className="meter-legend"><span className="key on" />바로 만들 수 있어요 {filled}끼<span className="key" />재료가 더 필요해요 {total - filled}끼</p>}
    </div>
  );
}

function BasisSheet({ unit, portion, onClose, onSave }: {
  unit: string; portion: number; onClose: () => void; onSave: (portion: number) => void;
}) {
  const [p, setP] = useState(String(portion));
  const pn = Number(p);
  const pErr = !(pn >= 1) ? '1 이상으로 넣어 주세요' : null;
  return (
    <BottomSheet title="계산 기준 수정" onClose={onClose}>
      <div className="field">
        <label className="field-label" htmlFor="b-portion">1끼 사용량 ({unit})</label>
        <input id="b-portion" className="input" inputMode="decimal" value={p} aria-invalid={pErr ? true : undefined}
          onChange={(e) => setP(e.target.value.replace(/[^\d.]/g, ''))} />
        {pErr && <p className="field-error">{pErr}</p>}
      </div>
      <button type="button" className="btn btn-primary btn-block" disabled={!!pErr}
        aria-disabled={!!pErr} onClick={() => onSave(pn)}>저장하고 다시 계산</button>
    </BottomSheet>
  );
}

/** 냉장고 추가 질문 시트: 양만 입력. 보관 방법 · 소비기한은 등록 화면과 같은 규칙으로 읽기 전용 (REQ-046 · REQ-129) */
function StoreSheet({ unit, quantity, storage, expiryDays, freezeHint, member, onClose, onAdd, onSkipAdd }: {
  unit: string; quantity: number; storage: Storage; expiryDays: number; freezeHint: boolean; member: boolean; onClose: () => void;
  onAdd: (q: number, expiresAt: string) => void; onSkipAdd: () => void;
}) {
  const [q, setQ] = useState(String(quantity));
  const [loginOpen, setLoginOpen] = useState(false);
  const t = today();
  const expiresAt = addDays(t, expiryDays);
  const valid = Number(q) > 0;
  const add = () => onAdd(Number(q), expiresAt);
  // 양은 이 컴포넌트가 들고 있어 로그인을 취소해도 남는다 (REQ-155)
  if (loginOpen) return <LoginSheet onClose={() => setLoginOpen(false)} onSuccess={() => { setLoginOpen(false); add(); }} />;
  return (
    <BottomSheet title="냉장고에 추가할까요?" onClose={onClose}>
      <p className="sheet-text">{KEEP_TEXT}</p>
      <div className="field">
        <label className="field-label" htmlFor="s-qty">양 ({unit})</label>
        <input id="s-qty" className="input" inputMode="decimal" value={q} onChange={(e) => setQ(e.target.value.replace(/[^\d.]/g, ''))} />
      </div>
      <div>
        <ExpiryLine storage={storage} expiresAt={expiresAt} purchasedAt={t} />
        {freezeHint && <p className="field-hint">냉동했다면 담은 뒤 재료를 눌러 바꿔 주세요</p>}
      </div>
      {!member && <LoginNotice />}
      <button type="button" className="btn btn-primary btn-block" aria-disabled={!valid} disabled={!valid}
        onClick={() => (member ? add() : setLoginOpen(true))}>{member ? '추가하기' : '로그인하고 추가하기'}</button>
      <button type="button" className="btn btn-ghost btn-block" onClick={onSkipAdd}>추가 안 할게요</button>
    </BottomSheet>
  );
}
