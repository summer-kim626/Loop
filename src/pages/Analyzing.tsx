import { useEffect, useRef, useState } from 'react';
import { eulReul } from '../lib/josa';
import { Navigate, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { CheckIcon } from '../components/Icons';
import { RECIPES } from '../data/recipes';
import { getIngredient, findIngredientByName } from '../data/ingredients';
import { STORAGE_LABEL } from '../data/types';
import { resolvePortion } from '../domain/portion';
import { stockStorage } from '../domain/inventory';
import { expiryDaysOf, freshStock, type SimulationInput } from '../domain/simulate';
import { today } from '../lib/clock';
import { formatBase } from '../lib/format';
import { newId } from '../lib/ids';
import { getInventory, getLogs, getProfile } from '../lib/storage';
import { STEP_LABELS, analyze, isAbortError } from '../services/analyze';
import { session } from '../services/session';

function daysText(d: number): string {
  return d >= 7 && d % 7 === 0 ? `${d / 7}주` : `${d}일`;
}

/** 단계별 중간 결과 한 줄 (REQ-040 · D-10). 사전에 없는 재료는 빈 줄 */
export function stepDetails(input: SimulationInput): (string | null)[] {
  const ing = getIngredient(input.ingredientId) ?? findIngredientByName(input.name);
  if (!ing) return [null, null, null, null];
  const t = today();
  const basis = resolvePortion(ing, getProfile(), getLogs(), t);
  const portion = formatBase(Math.round(basis.portionBase), ing.baseUnit);
  const portionText = basis.portionOverridden ? `내가 정한 ${portion}` : basis.averageBased ? `1인 가구 평균 ${portion}` : `최근 기록 기준 ${portion}`;
  const inventory = getInventory();
  const partners = new Set<string>();
  for (const r of RECIPES) {
    if (!r.ingredients.some((ri) => ri.ingredientId === ing.id)) continue;
    for (const ri of r.ingredients) {
      if (ri.ingredientId !== ing.id && freshStock(inventory, ri.ingredientId, t) > 0) partners.add(ri.ingredientId);
    }
  }
  const names = [...partners].map((id) => getIngredient(id)?.name ?? id);
  const recipeText = names.length === 0 ? '냉장고 재료 확인 중'
    : names.length <= 2 ? `${names.join(', ')} 확인 중`
      : `${names.slice(0, 2).join(', ')} 외 ${names.length - 2}개 재료 확인 중`;
  return [`${STORAGE_LABEL[stockStorage(ing)]} 보관 시 평균 ${daysText(expiryDaysOf(ing))}`, portionText, recipeText, null];
}

/** SIM-02 분석 중 (REQ-040) */
export function Analyzing() {
  const navigate = useNavigate();
  const [done, setDone] = useState(0);
  const pending = useRef(session.pending);
  const ctrl = useRef<AbortController | null>(null);
  const [details] = useState(() => (pending.current ? stepDetails(pending.current.input) : []));

  useEffect(() => {
    const req = pending.current;
    if (!req) return;
    const controller = new AbortController();
    ctrl.current = controller;
    analyze(req.input, { signal: controller.signal, onStep: setDone })
      .then((out) => {
        session.pending = null;
        session.lastInput = req.input;
        session.lastKind = req.kind;
        if (out.ok) {
          session.error = null;
          session.shown = {
            resultId: newId('res'), input: req.input, result: out.result, answer: out.answer,
            question: req.input.question, lowConfidence: out.lowConfidence, kind: req.kind,
          };
          navigate('/simulate/result', { replace: true });
        } else if (out.error === 'unit_unsupported') {
          navigate('/simulate', { replace: true, state: { unitError: out.unitLabel } });
        } else {
          session.error = out;
          navigate('/simulate/error', { replace: true });
        }
      })
      .catch((e) => { if (!isAbortError(e)) throw e; });
    return () => controller.abort();
  }, [navigate]);

  if (!pending.current) return <Navigate to="/simulate" replace />;

  const cancel = () => {
    ctrl.current?.abort();
    session.pending = null;
    navigate('/simulate', { replace: true });
  };

  const { name, quantity, unit, question } = pending.current.input;
  return (
    <>
      <Header title="사기 전 확인" hideBack />
      <main className="page narrow">
        <section className="analyzing-head" aria-live="polite">
          <span className="spinner spinner-lg" aria-hidden="true" />
          <h1 className="verdict-title">{eulReul(`${name} ${quantity}${unit}`)} 분석하고 있어요</h1>
          <p className="muted small" style={{ margin: 0 }}>보통 5초 안에 끝나요</p>
          {question && <p className="muted small" style={{ margin: 0 }}>질문: {question}</p>}
        </section>
        <section className="card">
          <ol className="steps" aria-label="분석 단계">
            {STEP_LABELS.map((label, i) => {
              const state = i < done ? 'done' : i === done ? 'active' : '';
              const detail = i < done ? details[i] : null;
              return (
                <li key={label} className={`step ${state}`}>
                  <span className="step-dot">{i < done ? <CheckIcon width={16} height={16} /> : i === done ? <span className="spinner" /> : i + 1}</span>
                  <span>
                    {label}
                    {detail && <span className="step-detail">{detail}</span>}
                  </span>
                  <span className="sr-only">{i < done ? ' 완료' : i === done ? ' 진행 중' : ' 대기'}</span>
                </li>
              );
            })}
          </ol>
        </section>
        <section className="card skeleton" aria-hidden="true">
          <span /><span /><span />
        </section>
        <button type="button" className="btn btn-ghost btn-block" onClick={cancel}>취소</button>
      </main>
    </>
  );
}
