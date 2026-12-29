import { useRef, useState, useSyncExternalStore, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { DATA_TEXT, NOT_SAVED_TEXT, agree, refuse } from '../analytics';
import { isCollecting, subscribeConsent } from '../analytics/consent';
import { track } from '../analytics/events';
import { BottomSheet } from './BottomSheet';
import { LoginSheet } from './LoginSheet';
import { ScenarioPicker } from './ScenarioPicker';
import { useToast } from './Toast';
import { FAILURE_LABEL, type FailureType } from '../data/types';
import { getScenario, type ScenarioId } from '../data/scenarios';
import { clearAll, getBackupMeta, getDemo, getInventory, isMember, setDemo, useStored } from '../lib/storage';
import { applyScenario } from '../services/scenario';
import { isFirstLogin, signIn } from '../services/membership';
import {
  applyBackup, BACKUP_ERROR_TEXT, daysSinceExport, downloadBackup, exportedDate, lastExportLabel, parseBackup,
  readFileText, shouldSuggestBackup, type BackupError, type BackupFile,
} from '../services/backup';

const TYPES: FailureType[] = ['timeout', 'parse', 'unknown_ingredient', 'server'];

const PERSIST_TEXT = {
  granted: '브라우저가 데이터를 지우지 않도록 요청했어요',
  denied: '브라우저가 공간이 부족하면 지울 수 있어요',
} as const;

/** 설정: 내 데이터(REQ-102 ~ REQ-104)와 발표용 도구(REQ-003 · REQ-004) */
export function DemoPanel({ onClose }: { onClose: () => void }) {
  const demo = useStored(getDemo);
  const inventory = useStored(getInventory);
  const meta = useStored(getBackupMeta);
  const member = useStored(isMember);
  const loginLabel = (label: string) => (member ? label : `로그인하고 ${label}`);
  /** 로그인한 뒤 이어서 할 일. 있으면 로그인 폼을 보여 준다 (REQ-155) */
  const [afterLogin, setAfterLogin] = useState<(() => void) | null>(null);
  const withLogin = (action: () => void) => (member ? action() : setAfterLogin(() => action));
  const collecting = useSyncExternalStore(subscribeConsent, isCollecting);
  const navigate = useNavigate();
  const toast = useToast();
  const [pending, setPending] = useState<ScenarioId | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [preview, setPreview] = useState<BackupFile | null>(null);
  const [importError, setImportError] = useState<BackupError | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const fill = () => {
    const first = isFirstLogin();
    if (!pending || (!member && !signIn())) return;
    applyScenario(pending, { overwriteData: true });
    toast(`${getScenario(pending).label} 예시를 채웠어요`);
    if (first) track('sign_up', { method: 'demo', sign_up_source: 'demo_tool' });
    onClose();
    navigate('/simulate');
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPreview(null);
    const parsed = parseBackup(await readFileText(file), file.size);
    if (parsed.ok) {
      setImportError(null);
      setPreview(parsed.backup);
    } else {
      setImportError(parsed.error);
    }
  };

  const confirmImport = () => {
    const first = isFirstLogin();
    if (!preview || (!member && !signIn({ seed: false }))) return;
    applyBackup(preview);
    setPreview(null);
    toast('백업을 불러왔어요');
    if (first) track('sign_up', { method: 'demo', sign_up_source: 'backup_import' });
  };

  const days = daysSinceExport(meta);
  const suggest = shouldSuggestBackup(member, inventory.length, days);

  if (afterLogin) {
    return <LoginSheet onClose={() => setAfterLogin(null)} onSuccess={() => { setAfterLogin(null); afterLogin(); }} />;
  }

  return (
    <BottomSheet title="설정" onClose={onClose}>
      <section className="stack" aria-labelledby="data-title">
        <h3 id="data-title" className="card-title" style={{ margin: 0 }}>내 데이터</h3>
        {member && <p className="small muted" style={{ margin: 0 }}>재고 {inventory.length}건 · 마지막 백업: {lastExportLabel(days)}</p>}
        {suggest && (
          <div className="notice notice-warning" role="note">마지막 백업이 오래됐어요. 파일로 내려받아 두면 브라우저 데이터가 지워져도 되살릴 수 있어요.</div>
        )}
        {member && (
          <button type="button" className="btn btn-primary btn-block"
            onClick={() => { downloadBackup(); toast('백업 파일을 내려받았어요'); }}>백업 파일 내려받기</button>
        )}
        <button type="button" className="btn btn-secondary btn-block"
          onClick={() => { setImportError(null); fileRef.current?.click(); }}>백업 파일 불러오기</button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="visually-hidden"
          aria-label="백업 파일 선택" tabIndex={-1} onChange={onFile} />
        {importError && <div className="notice notice-danger" role="alert">{BACKUP_ERROR_TEXT[importError]}</div>}
        {preview && (
          <div className="stack">
            <div className="notice notice-danger">
              {exportedDate(preview)}에 내보낸 파일이에요. 재고 {preview.data.inventory.length}건 · 소비 이력 {preview.data.consumptionLog.length}건 · 결정 기록 {preview.data.decisions.length}건.
              지금 데이터를 이 파일 내용으로 바꿀까요?
            </div>
            <div className="row">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPreview(null)}>취소</button>
              <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => withLogin(confirmImport)}>{loginLabel('파일 내용으로 바꾸기')}</button>
            </div>
          </div>
        )}
        {member && meta.persist && meta.persist !== 'unsupported' && (
          <p className="field-hint" style={{ margin: 0 }}>{PERSIST_TEXT[meta.persist]}</p>
        )}
        <div className="toggle">
          <span className="field-label" id="consent-label">이용 기록 수집</span>
          <button type="button" role="switch" className="switch" aria-checked={collecting} aria-labelledby="consent-label"
            onClick={() => { if (!collecting) agree(); else if (!refuse()) toast(NOT_SAVED_TEXT); }} />
        </div>
        <p className="field-hint" style={{ margin: 0 }}>{DATA_TEXT}</p>
      </section>

      <div>
        <h3 className="section-title">발표용 도구</h3>
        <p className="muted small" style={{ margin: 0 }}>발표 시연을 위한 기능이에요. 실제 사용자 기능이 아니에요.</p>
      </div>

      <section className="stack" aria-labelledby="demo-fill">
        <h3 id="demo-fill" className="card-title" style={{ margin: 0 }}>예시 데이터 채우기</h3>
        {pending ? (
          <div className="stack">
            <div className="notice notice-warning">지금 재고와 기록이 예시 데이터로 바뀌어요. 직접 넣은 재고도 지워지고 되돌릴 수 없어요. {getScenario(pending).label} 시나리오로 채울까요?</div>
            <div className="row">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPending(null)}>취소</button>
              <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => withLogin(fill)}>{loginLabel('예시로 채우기')}</button>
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
            <div className="notice notice-danger">재고 · 기록 · 로그인 · 발표 설정을 모두 지우고 처음 상태로 돌아가요. 직접 넣은 재고도 지워지고 되돌릴 수 없어요.</div>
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
