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
import { clearAll, getBackupMeta, getDemo, getInventory, getMode, setDemo, setMode, useStored } from '../lib/storage';
import { applyScenario } from '../services/scenario';
import { isFirstLogin, isMember, join, logout } from '../services/membership';
import {
  applyBackup, BACKUP_ERROR_TEXT, daysSinceExport, downloadBackup, exportedDate, lastExportLabel, parseBackup,
  readFileText, requestPersist, shouldSuggestBackup, startEmpty, type BackupError, type BackupFile,
} from '../services/backup';

const TYPES: FailureType[] = ['timeout', 'parse', 'unknown_ingredient', 'server'];

const PERSIST_TEXT = {
  granted: '브라우저가 데이터를 지우지 않도록 요청했어요',
  denied: '브라우저가 공간이 부족하면 지울 수 있어요',
} as const;

/** 시연 패널 · 설정 (REQ-003 · REQ-004, REQ-100 ~ REQ-104) */
export function DemoPanel({ onClose }: { onClose: () => void }) {
  const demo = useStored(getDemo);
  const mode = useStored(getMode);
  const inventory = useStored(getInventory);
  const meta = useStored(getBackupMeta);
  const real = mode === 'real';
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
  const [confirmMode, setConfirmMode] = useState(false);
  const [preview, setPreview] = useState<BackupFile | null>(null);
  const [importError, setImportError] = useState<BackupError | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const fill = () => {
    if (!pending) return;
    applyScenario(pending, { overwriteData: true });
    toast(`${getScenario(pending).label} 예시를 채웠어요`);
    onClose();
    navigate('/simulate');
  };

  const toReal = (empty: boolean) => {
    const first = isFirstLogin();
    // 로그인 전에는 시연 모드만 쓴다. 로그인을 저장하지 못하면 바꾸지 않는다 (REQ-100)
    if (!member && !join()) return;
    if (empty) startEmpty();
    else setMode('real');
    setConfirmMode(false);
    void requestPersist();
    toast('내 냉장고 모드로 바꿨어요');
    if (first) track('sign_up', { method: 'demo', sign_up_source: 'mode_switch' });
  };

  const toDemo = () => {
    setMode('demo');
    setConfirmMode(false);
    toast('시연 모드로 바꿨어요');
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
    if (!preview || (!member && !join())) return;
    applyBackup(preview);
    setPreview(null);
    void requestPersist();
    toast('백업을 불러왔어요');
    if (first) track('sign_up', { method: 'demo', sign_up_source: 'backup_import' });
  };

  const days = daysSinceExport(meta);
  const suggest = shouldSuggestBackup(real, inventory.length, days);

  if (afterLogin) {
    return <LoginSheet onClose={() => setAfterLogin(null)} onSuccess={() => { setAfterLogin(null); afterLogin(); }} />;
  }

  return (
    <BottomSheet title={real ? '설정' : '시연용 도구'} onClose={onClose} dashed={!real}>
      <section className="stack" aria-labelledby="mode-title">
        <h3 id="mode-title" className="card-title" style={{ margin: 0 }}>사용 모드</h3>
        <p className="small" style={{ margin: 0 }}>지금: <b>{real ? '내 냉장고 모드' : '시연 모드'}</b></p>
        {confirmMode ? (
          real ? (
            <div className="stack">
              <div className="notice notice-warning">시연 도구가 내 데이터를 바꿀 수 있어요. 먼저 백업해 두세요.</div>
              <div className="row">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmMode(false)}>취소</button>
                <button type="button" className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={toDemo}>시연 모드로 바꾸기</button>
              </div>
            </div>
          ) : (
            <div className="stack">
              <div className="notice notice-warning">내 냉장고로 쓰면 예시 데이터를 채우지 않아요. 어떻게 시작할까요?</div>
              <button type="button" className="btn btn-primary btn-block" onClick={() => withLogin(() => toReal(true))}>{loginLabel('빈 냉장고로 시작')}</button>
              <button type="button" className="btn btn-secondary btn-block" onClick={() => withLogin(() => toReal(false))}>{loginLabel('지금 데이터 그대로 쓰기')}</button>
              <button type="button" className="btn btn-ghost btn-block" onClick={() => setConfirmMode(false)}>취소</button>
            </div>
          )
        ) : (
          <button type="button" className="btn btn-secondary btn-block" onClick={() => setConfirmMode(true)}>
            {real ? '시연 모드로 바꾸기' : '내 냉장고로 쓰기'}
          </button>
        )}
      </section>

      {!real && (
        <>
          <p className="muted small" style={{ margin: 0 }}>아래는 발표 시연을 위한 기능이에요. 실제 사용자 기능이 아니에요.</p>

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
        </>
      )}

      <section className="stack" aria-labelledby="data-title">
        <h3 id="data-title" className="card-title" style={{ margin: 0 }}>내 데이터</h3>
        <p className="small muted" style={{ margin: 0 }}>재고 {inventory.length}건 · 마지막 백업: {lastExportLabel(days)}</p>
        {suggest && (
          <div className="notice notice-warning" role="note">마지막 백업이 오래됐어요. 파일로 내려받아 두면 브라우저 데이터가 지워져도 되살릴 수 있어요.</div>
        )}
        <button type="button" className="btn btn-primary btn-block"
          onClick={() => { downloadBackup(); toast('백업 파일을 내려받았어요'); }}>백업 파일 내려받기</button>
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
        {real && meta.persist && meta.persist !== 'unsupported' && (
          <p className="field-hint" style={{ margin: 0 }}>{PERSIST_TEXT[meta.persist]}</p>
        )}
        <div className="toggle">
          <span className="field-label" id="consent-label">이용 기록 수집</span>
          <button type="button" role="switch" className="switch" aria-checked={collecting} aria-labelledby="consent-label"
            onClick={() => { if (!collecting) agree(); else if (!refuse()) toast(NOT_SAVED_TEXT); }} />
        </div>
        <p className="field-hint" style={{ margin: 0 }}>{DATA_TEXT}</p>
        {member && (
          <button type="button" className="btn btn-ghost btn-block"
            onClick={() => { if (logout()) toast('로그아웃했어요. 재고와 기록은 이 기기에 남아 있어요'); }}>로그아웃</button>
        )}
      </section>
    </BottomSheet>
  );
}
