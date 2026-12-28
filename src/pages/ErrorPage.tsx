import { Navigate, useNavigate } from 'react-router-dom';
import { eulReul, eunNeun } from '../lib/josa';
import { useState } from 'react';
import { track } from '../analytics/events';
import { inputParams } from '../analytics/ingredient';
import { Header } from '../components/Header';
import { AlertIcon, SearchIcon } from '../components/Icons';
import { useToast } from '../components/Toast';
import { getIngredient } from '../data/ingredients';
import { SUGGEST_ALERT_AT } from '../services/failStreak';
import { loadDraft, saveDraft } from '../services/draft';
import { session } from '../services/session';
import { won } from '../lib/format';

/** 오류 코드 — mock 표시값 (REQ-050 · D-14) */
export const ERROR_CODE = { timeout: 'SIM-504', server: 'SIM-500' } as const;

/** SIM-04 분석 오류 · SIM-04-B 재료 인식 실패 (REQ-050 ~ REQ-053) */
export function ErrorPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const [alerted, setAlerted] = useState(false);
  const err = session.error;
  const input = session.lastInput;
  if (!err || !input) return <Navigate to="/simulate" replace />;

  const retry = (patch = {}) => {
    const next = { ...input, ...patch };
    session.pending = { input: next, kind: session.lastKind };
    track('simulation_submit', { submit_source: 'retry', ...inputParams(next) });
    navigate('/simulate/analyzing', { replace: true });
  };
  const edit = () => navigate('/simulate', { replace: true });

  if (err.error === 'unknown_ingredient') {
    const cands = err.candidates ?? [];
    return (
      <>
        <Header title="분석 오류" back="/simulate" />
        <main className="page narrow">
          <section className="card error-hero">
            <div className="error-icon"><SearchIcon /></div>
            <h1 className="verdict-title">재료 이름을 다시 확인해 주세요</h1>
            <p className="muted" style={{ margin: 0 }}>{eulReul(`'${input.name}'`)} 재료 사전에서 찾지 못했어요</p>
          </section>
          {cands.length > 0 && (
            <section className="card stack" aria-labelledby="cand-title">
              <h2 id="cand-title" className="card-title" style={{ margin: 0 }}>혹시 이 재료인가요?</h2>
              <div className="chips">
                {cands.map((c) => (
                  <button key={c.ingredientId} type="button" className="chip chip-question" onClick={() => {
                    saveDraft({ ...loadDraft(), name: c.name, ingredientId: c.ingredientId });
                    retry({ name: c.name, ingredientId: c.ingredientId });
                  }}>{c.name}</button>
                ))}
              </div>
            </section>
          )}
          <button type="button" className="btn btn-secondary btn-block" onClick={edit}>입력 내용 수정</button>
        </main>
      </>
    );
  }

  const ing = getIngredient(input.ingredientId);
  return (
    <>
      <Header title="분석 오류" back="/simulate" />
      <main className="page narrow">
        <section className="card error-hero">
          <div className="error-icon"><AlertIcon /></div>
          <h1 className="verdict-title">분석을 끝내지 못했어요</h1>
          <p className="muted" style={{ margin: 0 }}>
            {err.error === 'timeout' ? '분석이 오래 걸리고 있어요' : '잠시 후 다시 시도해 주세요'}.<br />입력한 내용은 그대로 남아 있어요.
          </p>
        </section>
        <section className="card input-card" aria-labelledby="input-card-title">
          <h2 id="input-card-title" className="small muted" style={{ margin: 0 }}>입력한 내용</h2>
          <dl>
            <dt>재료</dt><dd>{input.name}</dd>
            <dt>양</dt><dd>{input.quantity}{input.unit}</dd>
            {input.price ? <><dt>가격</dt><dd>{won(input.price)}{input.compareSmallPack ? ' · 소포장과 비교' : ''}</dd></> : null}
          </dl>
        </section>
        {err.error === 'server' && err.averageMeals != null && (
          <section className="card">
            <p style={{ margin: 0 }}>1인 가구 평균 기준으로 {eunNeun(`${ing?.name ?? input.name} ${input.quantity}${input.unit}`)} <b>약 {err.averageMeals}끼</b>예요</p>
            <p className="estimate">끼니 수는 추정값이에요</p>
          </section>
        )}
        {(err.failStreak ?? 0) >= SUGGEST_ALERT_AT && (
          <section className="notice notice-warning" aria-label="결과 알림 받기 제안">
            <div className="stack" style={{ gap: 8 }}>
              <span>분석이 계속 실패하고 있어요. 분석이 되면 알려 드릴까요?</span>
              <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }} disabled={alerted}
                onClick={() => { setAlerted(true); toast('알림을 신청했어요 (예시 기능)'); }}>
                {alerted ? '신청했어요' : '결과 알림 받기'}
              </button>
            </div>
          </section>
        )}
        <p className="error-code">오류 코드 {ERROR_CODE[err.error === 'timeout' ? 'timeout' : 'server']} · 계속 안 되면 마이 &gt; 문의하기로 알려 주세요</p>
        <button type="button" className="btn btn-primary btn-block" onClick={() => retry()}>다시 시도</button>
        <button type="button" className="btn btn-secondary btn-block" onClick={edit}>입력 내용 수정</button>
      </main>
    </>
  );
}
