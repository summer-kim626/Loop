import { useState } from 'react';
import { euroRo } from '../lib/josa';
import { Navigate, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { BottomSheet } from '../components/BottomSheet';
import { CheckIcon, InfoIcon } from '../components/Icons';
import { COMING_SOON, useToast } from '../components/Toast';
import { getIngredient } from '../data/ingredients';
import { RECIPES } from '../data/recipes';
import { STORAGE_LABEL, type Storage } from '../data/types';
import { QUESTIONS } from '../domain/answers';
import { matchRecipes } from '../domain/recipes';
import { simulate, type SimulationInput } from '../domain/simulate';
import { mealsNowCalculator } from '../domain/recipes';
import { VERDICT_LABEL, type Verdict } from '../domain/verdict';
import { addDays, today } from '../lib/clock';
import { baseUnitLabel, formatBase, won } from '../lib/format';
import { newId } from '../lib/ids';
import { getDecisions, recordDecision, removeDecision } from '../services/decisions';
import { clearDraft } from '../services/draft';
import { session, type ShownResult } from '../services/session';
import { getInventory, getLogs, getProfile, setInventory, setProfile, useStored } from '../lib/storage';

const TONE: Record<Verdict, string> = { buy: 'success', reduce: 'warning', skip: 'danger' };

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
  const decisions = useStored(getDecisions);
  const inventory = useStored(getInventory);
  const profile = useStored(getProfile);
  const [editOpen, setEditOpen] = useState(false);
  const [storeOpen, setStoreOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!shown) return <Navigate to="/simulate" replace />;
  const { result: r, input } = shown;
  const c = r.calc;
  const ing = getIngredient(r.ingredientId)!;
  const unit = baseUnitLabel(ing.baseUnit);
  const choice = decisions.find((d) => d.resultId === shown.resultId)?.choice;
  const recipes = matchRecipes(r.ingredientId, r.quantityBase, inventory, profile, today());

  const restMeals = c.meals_total - (c.meals_now ?? 0);
  /** 재료를 채웠을 때 이 레시피로 쓰는 끼니 수: 사려는 양 ÷ 레시피 1회 사용량, 남은 끼니 수 이하 */
  const recipeMeals = (recipeId: string) => {
    const need = RECIPES.find((x) => x.id === recipeId)?.ingredients.find((ri) => ri.ingredientId === r.ingredientId)?.amountBase;
    const cap = restMeals > 0 ? restMeals : c.meals_total;
    return need ? Math.max(1, Math.min(cap, Math.floor(r.quantityBase / need + 1e-6))) : 1;
  };
  const replace = (next: ShownResult) => { session.shown = next; setShown(next); };

  const applyBasis = (portion: number, weekly: number) => {
    const prev = getProfile();
    setProfile({ ...prev, weeklyHomeMeals: weekly, portionOverrides: { ...prev.portionOverrides, [r.ingredientId]: portion } });
    const out = recalc(shown.reducedView && r.recommended ? { ...input, quantity: r.quantityBase, unit: unitInput(ing.baseUnit) } : input);
    if (out.ok) {
      replace({ ...shown, resultId: newId('res'), result: out.result, answer: undefined, question: undefined, lowConfidence: false });
      setNotice(out.result.verdict !== r.verdict ? `판정이 ${euroRo(`'${VERDICT_LABEL[out.result.verdict]}'`)} 바뀌었어요` : '새 기준으로 다시 계산했어요');
    }
    setEditOpen(false);
  };

  const showReduced = () => {
    if (!r.recommended) return;
    const out = recalc({ ...input, quantity: r.recommended.quantityBase, unit: unitInput(ing.baseUnit), price: undefined, compareSmallPack: false });
    if (out.ok) {
      replace({ ...shown, resultId: newId('res'), result: out.result, reducedView: true, originalQuantityBase: shown.originalQuantityBase ?? r.quantityBase, answer: undefined, question: undefined, lowConfidence: false });
      setNotice(`권장량 ${r.recommended.label} 기준으로 다시 계산했어요`);
    }
  };

  const ask = (q: string) => {
    session.pending = { input: { ...input, question: q } };
    navigate('/simulate/analyzing');
  };

  return (
    <>
      <Header title="분석 결과" back="/simulate" />
      <main className="page with-cta result">
        <div className="result-main">
        {shown.lowConfidence && (
          <div className="notice notice-warning" role="status"><InfoIcon /> 간단한 결과만 보여 드려요. 판정과 숫자는 계산값이에요.</div>
        )}
        {notice && <div className="notice" role="status">{notice}</div>}
        {shown.question && shown.answer && (
          <section className="card qa" aria-label="질문과 답">
            <p className="small muted" style={{ margin: 0 }}>Q. {shown.question}</p>
            <p style={{ margin: '4px 0 0', fontWeight: 700 }}>{shown.answer}</p>
          </section>
        )}

        {/* ② 답 — 판정 패널 (design D10) */}
        <section className={`answer answer-${r.verdict}`} aria-labelledby="verdict-title">
          <div className="row between">
            <span className={`badge badge-${TONE[r.verdict]}`}>{VERDICT_LABEL[r.verdict]}</span>
            <span className="answer-item">{r.ingredientName} {r.quantityLabel}</span>
          </div>
          <h1 id="verdict-title" className="verdict-title">
            {r.verdict === 'buy' && '그대로 사도 좋아요'}
            {r.verdict === 'reduce' && (r.recommended ? `${r.recommended.label}만 사는 게 좋아요` : '양을 줄이는 게 좋아요')}
            {r.verdict === 'skip' && '이번엔 사지 않아도 돼요'}
          </h1>
          <div className="meals-hero">
            <b>{c.meals_total}끼</b>
            <span>{euroRo(`${r.ingredientName} ${r.quantityLabel}`)} 만들 수 있어요</span>
          </div>
          {c.meals_now !== null && c.meals_total > 0 && <MealBlocks now={c.meals_now} total={c.meals_total} />}
          <ul className="reasons">{r.reasons.map((s) => <li key={s}>{s}</li>)}</ul>
          <p className="estimate"><InfoIcon /> 끼니 수와 소비기한은 추정값이에요</p>
        </section>

        {/* 결정 — 산 경우는 담기 확인이 결정, 안 사는 경우만 버튼 (REQ-042, design D11) */}
        <section className="decide" aria-label="내 결정">
          <button type="button" className="skip-btn" aria-pressed={choice === 'skip'}
            onClick={() => {
              if (choice === 'skip') { removeDecision(shown.resultId); toast('기록을 지웠어요'); }
              else { recordDecision(shown.resultId, r.ingredientId, r.verdict, 'skip'); toast('안 사기로 기록했어요'); }
            }}>
            {choice === 'skip' && <CheckIcon width={18} height={18} aria-hidden />}
            이번엔 안 살게요
          </button>
          {choice === 'skip' && <p className="decide-done" role="status">안 사기로 기록했어요. 다시 누르면 지워져요</p>}
          <p className="small muted decide-note">냉장고에 담으면 산 것으로 기록돼요</p>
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
            <div><dt>소비기한 ({STORAGE_LABEL[ing.defaultStorage]})</dt><dd>{c.expiry_days}일</dd></div>
            <div><dt>기한에 남는 양</dt><dd>{formatBase(c.leftover, ing.baseUnit)}</dd></div>
            {c.cost_per_meal !== null && <div><dt>실제 한 끼당 가격</dt><dd><b>{won(c.cost_per_meal)}</b></dd></div>}
          </dl>
          {r.basis.averageWeightUnit && <p className="field-hint" style={{ marginTop: 8 }}>{r.quantityLabel}은 평균 무게 기준이에요</p>}
          <div className="basis-row">
            <span>주 {r.basis.weeklyHomeMeals}회 집밥 · 1끼 {formatBase(r.basis.portionBase, ing.baseUnit)} 기준</span>
            <button type="button" className="link-btn" onClick={() => setEditOpen(true)}>수정</button>
          </div>
          {c.small_pack && c.cost_per_meal !== null && (
            <div className="sub-block" aria-labelledby="sp-title">
              <h3 id="sp-title" className="sub-title">한 끼당 가격 비교</h3>
              <div className="compare">
                <div className={`compare-item${!c.small_pack.recommended ? ' best' : ''}`}>
                  <span className="small muted">{r.quantityLabel}</span>
                  <b style={{ display: 'block' }}>{won(c.cost_per_meal)}</b>
                  {!c.small_pack.recommended && <span className="badge badge-success">추천</span>}
                </div>
                <div className={`compare-item${c.small_pack.recommended ? ' best' : ''}`}>
                  <span className="small muted">{c.small_pack.label} 소포장</span>
                  <b style={{ display: 'block' }}>{won(c.small_pack.costPerMeal)}</b>
                  {c.small_pack.recommended && <span className="badge badge-success">추천</span>}
                </div>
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
            {[QUESTIONS.amount, QUESTIONS.freeze, ...(input.price ? [QUESTIONS.smallPack] : [])].map((q) => (
              <button key={q} type="button" className="chip chip-question" onClick={() => ask(q)}>{q}</button>
            ))}
          </div>
        </section>
        </div>
      </main>

      {/* ⑦ 하단 CTA — 구매 · 장바구니 버튼 없음 (REQ-046) */}
      <div className="cta-bar" style={{ flexDirection: 'row' }}>
        {r.verdict === 'reduce' && r.recommended && (
          <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={showReduced}>양 줄여서 보기</button>
        )}
        <button type="button" className="btn btn-primary" style={{ flex: 1.4 }} onClick={() => setStoreOpen(true)}>샀어요, 냉장고에 담기</button>
      </div>

      {editOpen && (
        <BasisSheet unit={unit} portion={Math.round(r.basis.portionBase)} weekly={r.basis.weeklyHomeMeals}
          onClose={() => setEditOpen(false)} onSave={applyBasis} />
      )}
      {storeOpen && (
        <StoreSheet unit={unit} quantity={r.quantityBase} storage={ing.defaultStorage} expiryDays={c.expiry_days}
          onClose={() => setStoreOpen(false)}
          onConfirm={(q, storage, expiresAt, userSet) => {
            setInventory([...getInventory(), {
              id: newId('lot'), ingredientId: r.ingredientId, quantityBase: q, displayLabel: formatBase(q, ing.baseUnit),
              purchasedAt: today(), storage, expiresAt, expiryUserSet: userSet,
            }]);
            const original = shown.originalQuantityBase ?? r.quantityBase;
            recordDecision(shown.resultId, r.ingredientId, r.verdict, q < original ? 'reduce' : 'buy');
            clearDraft();
            session.shown = null;
            toast('냉장고에 담았어요');
            navigate('/');
          }} />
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

function unitInput(base: 'g' | 'ml' | 'ea') {
  return base === 'ea' ? ('개' as const) : base;
}

function BasisSheet({ unit, portion, weekly, onClose, onSave }: {
  unit: string; portion: number; weekly: number; onClose: () => void; onSave: (portion: number, weekly: number) => void;
}) {
  const [p, setP] = useState(String(portion));
  const [w, setW] = useState(String(weekly));
  const pn = Number(p);
  const wn = Number(w);
  const pErr = !(pn >= 1) ? '1 이상으로 넣어 주세요' : null;
  const wErr = !(Number.isInteger(wn) && wn >= 1 && wn <= 21) ? '1 ~ 21회로 넣어 주세요' : null;
  return (
    <BottomSheet title="계산 기준 수정" onClose={onClose}>
      <div className="field">
        <label className="field-label" htmlFor="b-portion">1끼 사용량 ({unit})</label>
        <input id="b-portion" className="input" inputMode="decimal" value={p} aria-invalid={pErr ? true : undefined}
          onChange={(e) => setP(e.target.value.replace(/[^\d.]/g, ''))} />
        {pErr && <p className="field-error">{pErr}</p>}
      </div>
      <div className="field">
        <label className="field-label" htmlFor="b-weekly">주간 집밥 횟수 (회)</label>
        <input id="b-weekly" className="input" inputMode="numeric" value={w} aria-invalid={wErr ? true : undefined}
          onChange={(e) => setW(e.target.value.replace(/[^\d]/g, ''))} />
        {wErr && <p className="field-error">{wErr}</p>}
      </div>
      <button type="button" className="btn btn-primary btn-block" disabled={!!pErr || !!wErr}
        aria-disabled={!!pErr || !!wErr} onClick={() => onSave(pn, wn)}>저장하고 다시 계산</button>
    </BottomSheet>
  );
}

function StoreSheet({ unit, quantity, storage, expiryDays, onClose, onConfirm }: {
  unit: string; quantity: number; storage: Storage; expiryDays: number; onClose: () => void;
  onConfirm: (q: number, storage: Storage, expiresAt: string, userSet: boolean) => void;
}) {
  const [q, setQ] = useState(String(quantity));
  const [st, setSt] = useState<Storage>(storage);
  const defaultExpiry = addDays(today(), expiryDays);
  const [exp, setExp] = useState(defaultExpiry);
  const valid = Number(q) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(exp);
  return (
    <BottomSheet title="냉장고에 담기" onClose={onClose}>
      <div className="field">
        <label className="field-label" htmlFor="s-qty">양 ({unit})</label>
        <input id="s-qty" className="input" inputMode="decimal" value={q} onChange={(e) => setQ(e.target.value.replace(/[^\d.]/g, ''))} />
      </div>
      <div className="field">
        <span className="field-label" id="s-storage">보관 방법</span>
        <div className="chips" role="group" aria-labelledby="s-storage">
          {(['fridge', 'freezer', 'room'] as Storage[]).map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={st === s} onClick={() => setSt(s)}>{STORAGE_LABEL[s]}</button>
          ))}
        </div>
      </div>
      <div className="field">
        <label className="field-label" htmlFor="s-exp">소비기한</label>
        <input id="s-exp" className="input" type="date" value={exp} onChange={(e) => setExp(e.target.value)} />
      </div>
      <button type="button" className="btn btn-primary btn-block" aria-disabled={!valid} disabled={!valid}
        onClick={() => onConfirm(Number(q), st, exp, exp !== defaultExpiry)}>확인</button>
    </BottomSheet>
  );
}
