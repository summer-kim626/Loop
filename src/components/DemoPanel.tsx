import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet } from './BottomSheet';
import { ScenarioPicker } from './ScenarioPicker';
import { useToast } from './Toast';
import { FAILURE_LABEL, type FailureType } from '../data/types';
import { getScenario, type ScenarioId } from '../data/scenarios';
import { clearAll, getDemo, setDemo, useStored } from '../lib/storage';
import { applyScenario } from '../services/scenario';

const TYPES: FailureType[] = ['timeout', 'parse', 'unknown_ingredient', 'server'];

/** 시연 패널 (REQ-003 · REQ-004, app-foundation design D7) */
export function DemoPanel({ onClose }: { onClose: () => void }) {
  const demo = useStored(getDemo);
  const navigate = useNavigate();
  const toast = useToast();
  const [pending, setPending] = useState<ScenarioId | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const fill = () => {
    if (!pending) return;
    applyScenario(pending, { overwriteData: true });
    toast(`${getScenario(pending).label} 예시를 채웠어요`);
    onClose();
    navigate('/simulate');
  };

  return (
    <BottomSheet title="시연용 도구" onClose={onClose} dashed>
      <p className="muted small" style={{ margin: 0 }}>발표 시연을 위한 기능이에요. 실제 사용자 기능이 아니에요.</p>

      <section className="stack" aria-labelledby="demo-fill">
        <h3 id="demo-fill" className="card-title" style={{ margin: 0 }}>예시 데이터 채우기</h3>
        {pending ? (
          <div className="stack">
            <div className="notice notice-warning">지금 재고가 예시 데이터로 바뀌어요. {getScenario(pending).label} 시나리오로 채울까요?</div>
            <div className="row">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPending(null)}>취소</button>
              <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={fill}>예시로 채우기</button>
            </div>
          </div>
        ) : (
          <ScenarioPicker onPick={setPending} />
        )}
      </section>

      <section className="stack" aria-labelledby="demo-fail">
        <div className="toggle">
          <div>
            <h3 id="demo-fail" className="card-title" style={{ margin: 0 }}>오류 Fallback 체험</h3>
            <p className="field-hint">켜면 다음 분석이 고른 오류로 끝나요</p>
          </div>
          <button type="button" role="switch" className="switch" aria-checked={demo.failureEnabled} aria-labelledby="demo-fail"
            onClick={() => setDemo({ ...demo, failureEnabled: !demo.failureEnabled })} />
        </div>
        <div className="chips" role="radiogroup" aria-label="오류 종류">
          {TYPES.map((t) => (
            <button key={t} type="button" role="radio" className="chip" aria-checked={demo.failureType === t}
              aria-pressed={demo.failureType === t} onClick={() => setDemo({ ...demo, failureType: t })}>
              {FAILURE_LABEL[t]}
            </button>
          ))}
        </div>
      </section>

      <section className="stack">
        {confirmReset ? (
          <div className="stack">
            <div className="notice notice-danger">재고 · 기록 · 시연 설정을 모두 지우고 처음 상태로 돌아가요.</div>
            <div className="row">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmReset(false)}>취소</button>
              <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }}
                onClick={() => { clearAll(); toast('처음 상태로 되돌렸어요'); onClose(); navigate('/'); }}>되돌리기</button>
            </div>
          </div>
        ) : (
          <button type="button" className="btn btn-ghost btn-block" onClick={() => setConfirmReset(true)}>처음 상태로 되돌리기</button>
        )}
      </section>
    </BottomSheet>
  );
}
