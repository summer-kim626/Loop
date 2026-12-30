import { act, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { login, renderApp, renderDetail } from '../test/render';
import { setNow } from '../lib/clock';
import { KEYS, clearAll, getBackupMeta, getDemo, getInventory, getLogs, isMember, setBackupMeta, setDemo, setInventory, setProfile } from '../lib/storage';
import { buildBackup } from '../services/backup';
import { getDecisions, recordDecision, setDecisions } from '../services/decisions';
import { session } from '../services/session';
import { STORAGE_ERROR_TEXT } from '../components/StorageErrorNotice';
import { TIMEOUT_MS } from '../services/analyze';
import { loadDraft, saveDraft, EMPTY_DRAFT } from '../services/draft';
import { formatBase } from '../lib/format';
import { getScenario } from '../data/scenarios';
import { logout, signIn } from '../services/membership';
import { applyScenario } from '../services/scenario';
import { lot, profile, TODAY } from '../test/fixtures';
import { addDays } from '../lib/clock';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

beforeEach(() => { vi.useFakeTimers({ shouldAdvanceTime: true }); setNow(Date.parse(`${TODAY}T03:00:00Z`)); signIn(); });
afterEach(() => { vi.useRealTimers(); setNow(null); });

const flush = () => act(async () => { await vi.advanceTimersByTimeAsync(TIMEOUT_MS + 500); });
const fillScenario = (id: 'onion' | 'chicken' | 'egg') => applyScenario(id, { overwriteData: true });

describe('셸 (REQ-001, REQ-005)', () => {
  it('반응형 레이아웃 규칙: 440px 고정 없음 · 768 레일 · 1024 사이드바 (REQ-001 · REQ-110 · REQ-111)', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8')
      + readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect(css).not.toMatch(/max-width:\s*440px|--app-max/);
    expect(css).toMatch(/\.app \{[^}]*grid-template-columns: var\(--nav-w\)/);
    expect(css).toMatch(/@media \(min-width: 768px\) \{\s*:root \{ --nav-w: 88px/);
    expect(css).toMatch(/@media \(min-width: 1024px\) \{\s*:root \{ --nav-w: 232px; --content-max: 1120px/);
  });
  it('주 메뉴는 nav 하나이고 본문보다 앞에 온다 (REQ-111 · design D2)', () => {
    renderApp('/');
    const navs = screen.getAllByRole('navigation');
    expect(navs).toHaveLength(1);
    expect(navs[0].compareDocumentPosition(screen.getByRole('main')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it('사기 전 확인 탭 → 입력 화면, 탭 강조', async () => {
    const { user } = renderApp('/');
    await user.click(within(screen.getByRole('navigation', { name: '주 메뉴' })).getByRole('button', { name: /사기 전 확인/ }));
    expect(screen.getByLabelText('재료')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /사기 전 확인/, current: 'page' })).toBeInTheDocument();
  });
  it('홈의 로고(헤더 · 내비게이션)는 랜딩 페이지로 가는 링크', () => {
    renderApp('/');
    const links = screen.getAllByRole('link', { name: '살까말까 소개 페이지로 이동' });
    expect(links).toHaveLength(2);
    links.forEach((a) => expect(a).toHaveAttribute('href', '/landing.html'));
  });
  it.each(['/simulate', '/fridge', '/fridge/add'])('%s: 내비게이션 로고만 랜딩 링크, 헤더 로고는 글자', (path) => {
    renderApp(path);
    const link = screen.getByRole('link', { name: '살까말까 소개 페이지로 이동' });
    expect(link).toHaveAttribute('href', '/landing.html');
    expect(screen.getByRole('navigation', { name: '주 메뉴' })).toContainElement(link);
  });
  it('하위 화면 헤더: 뒤로가기 · 살까말까 · 제목, 로그인 없음', () => {
    renderApp('/simulate');
    expect(screen.getByRole('button', { name: '뒤로가기' })).toBeInTheDocument();
    expect(screen.getByText('살까말까')).toBeInTheDocument();
    expect(screen.getByText('사기 전 확인', { selector: '.header-title' })).toBeInTheDocument();
    expect(screen.queryByText(/로그인/)).toBeNull();
  });
});

describe('발표용 도구 (REQ-003, REQ-004)', () => {
  it('예시 데이터 채우기: 덮어쓰기 안내 후 ② 입력 · 재고가 채워짐', async () => {
    setInventory([lot('onion', 100, 2)]);
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: '설정' }));
    await user.click(screen.getByRole('button', { name: /② 닭다리살 2kg/ }));
    expect(screen.getByText(/직접 넣은 재고도 지워지고 되돌릴 수 없어요/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '예시로 채우기' }));
    expect(screen.getByLabelText('재료')).toHaveValue('닭다리살');
    expect(screen.getByRole('button', { name: '2kg · 15,900원' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('수량')).toHaveValue('2');
    expect(screen.getByLabelText('단위')).toHaveValue('kg');
    expect(screen.getByRole('switch', { name: '소포장과 비교' })).toHaveAttribute('aria-checked', 'true');
    expect(getInventory().some((l) => l.id === 'seed-egg')).toBe(true);
  });
  it('오류 체험 토글 · 체험 중 표시 · 저장 유지 · 초기화', async () => {
    setInventory([lot('onion', 100, 2)]);
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: '설정' }));
    await user.click(screen.getByRole('radio', { name: '서버 오류' }));
    await user.click(screen.getByRole('switch', { name: /오류 Fallback 체험/ }));
    expect(screen.getByText('오류 체험 중: 서버 오류')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(KEYS.demo)!)).toEqual({ failureEnabled: true, failureType: 'server' });
    await user.click(screen.getByRole('button', { name: '처음 상태로 되돌리기' }));
    await user.click(screen.getByRole('button', { name: '되돌리기' }));
    expect(getDemo().failureEnabled).toBe(false);
    expect(isMember()).toBe(false);
    expect(screen.getByRole('button', { name: '로그인하고 내 냉장고 보기' })).toBeInTheDocument();
    signIn();
    expect(getInventory()).toHaveLength(8);
  });
  it('로그인 전 예시 채우기: 로그인을 취소하면 그대로, 로그인하면 채운다', async () => {
    clearAll();
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: '설정' }));
    await user.click(screen.getByRole('button', { name: /② 닭다리살 2kg/ }));
    await user.click(screen.getByRole('button', { name: '로그인하고 예시로 채우기' }));
    await user.click(screen.getByRole('button', { name: '취소' }));
    expect(isMember()).toBe(false);
    expect(getInventory()).toEqual([]);
    await user.click(screen.getByRole('button', { name: '로그인하고 예시로 채우기' }));
    await login(user);
    expect(getInventory()).toHaveLength(8);
    expect(screen.getByLabelText('재료')).toHaveValue('닭다리살');
  });
});

describe('데이터 백업 (REQ-102 ~ REQ-104)', () => {
  const openPanel = async (user: ReturnType<typeof renderApp>['user'], name = '설정') =>
    user.click(screen.getByRole('button', { name }));
  const backupFile = (v: unknown, name = 'loop-backup.json') => new File([JSON.stringify(v)], name, { type: 'application/json' });

  it('로그인 전: 내려받기와 권유가 없고 모드 구역도 없다', async () => {
    logout();
    const { user } = renderApp('/');
    await openPanel(user);
    expect(screen.queryByRole('button', { name: '백업 파일 내려받기' })).toBeNull();
    expect(screen.getByRole('button', { name: '백업 파일 불러오기' })).toBeInTheDocument();
    expect(screen.queryByText(/마지막 백업|시연 모드|내 냉장고 모드|내 냉장고로 쓰기/)).toBeNull();
    expect(screen.getByRole('switch', { name: /오류 Fallback 체험/ })).toBeInTheDocument();
  });

  it('내려받기: 파일 이름 · 내용 · 마지막 백업 오늘', async () => {
    setInventory([lot('egg', 10, 3), lot('milk', 1000, 2)]);
    recordDecision('r1', 'egg', 'skip');
    const blobs: Blob[] = [];
    URL.createObjectURL = vi.fn((b: Blob) => { blobs.push(b); return 'blob:test'; });
    URL.revokeObjectURL = vi.fn();
    const clicks: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { clicks.push(this.download); });
    const { user } = renderApp('/');
    await openPanel(user);
    expect(screen.getByText(/마지막 백업: 아직 없어요/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '백업 파일 내려받기' }));
    expect(clicks).toEqual([`loop-backup-${TODAY}.json`]);
    const file = JSON.parse(await blobs[0].text());
    expect(file.schemaVersion).toBe(1);
    expect(file.data.inventory).toHaveLength(2);
    expect(file.data.decisions).toHaveLength(1);
    expect(screen.getByText(/마지막 백업: 오늘/)).toBeInTheDocument();
    expect(screen.getByText('백업 파일을 내려받았어요')).toBeInTheDocument();
  });

  it('불러오기: 미리보기 → 취소 · 확인', async () => {
    setInventory([lot('egg', 10, 3), lot('milk', 1000, 2), lot('tofu', 1, 1)]);
    const backup = buildBackup();
    setInventory(Array.from({ length: 8 }, (_, i) => ({ ...lot('onion', 100, i), id: `o${i}` })));
    const { user } = renderApp('/');
    await openPanel(user);
    const input = screen.getByLabelText('백업 파일 선택');
    await user.upload(input, backupFile(backup));
    expect(await screen.findByText(/재고 3건 · 소비 이력 \d+건 · 결정 기록 0건/)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: '취소' }).at(-1)!);
    expect(getInventory()).toHaveLength(8);
    await user.upload(input, backupFile(backup));
    await user.click(await screen.findByRole('button', { name: '파일 내용으로 바꾸기' }));
    expect(getInventory()).toHaveLength(3);
    expect(screen.getByText('백업을 불러왔어요')).toBeInTheDocument();
  });

  it('불러오기 오류: 다른 파일 · 손상 · 새 버전 → 데이터 그대로', async () => {
    setInventory([lot('egg', 10, 3)]);
    const good = buildBackup();
    const { user } = renderApp('/');
    await openPanel(user);
    const input = screen.getByLabelText('백업 파일 선택');
    await user.upload(input, backupFile({ hello: 'world' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('살까말까 백업 파일이 아니에요');
    const broken = { ...good, data: { ...good.data, inventory: [{ ...good.data.inventory[0], quantityBase: undefined }] } };
    await user.upload(input, backupFile(broken));
    expect(await screen.findByText('파일 내용이 손상됐어요')).toBeInTheDocument();
    await user.upload(input, backupFile({ ...good, schemaVersion: 2 }));
    expect(await screen.findByText('더 새 버전의 살까말까에서 만든 파일이에요')).toBeInTheDocument();
    expect(getInventory()).toHaveLength(1);
  });

  it('백업 권유 · 보관 요청 결과', async () => {
    setInventory([lot('egg', 10, 3)]);
    setBackupMeta({ lastExportAt: new Date(Date.parse(`${TODAY}T03:00:00Z`) - 8 * 86_400_000).toISOString(), persist: 'granted' });
    const { user } = renderApp('/');
    await openPanel(user, '설정');
    expect(screen.getByText(/마지막 백업이 오래됐어요/)).toBeInTheDocument();
    expect(screen.getByText(/마지막 백업: 8일 전/)).toBeInTheDocument();
    expect(screen.getByText('브라우저가 데이터를 지우지 않도록 요청했어요')).toBeInTheDocument();
  });

  it('보관 요청: 처음 로그인할 때 한 번만 부른다', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    Object.defineProperty(navigator, 'storage', { value: { persist }, configurable: true });
    clearAll();
    await act(async () => { signIn(); logout(); signIn(); });
    expect(persist).toHaveBeenCalledTimes(1);
    expect(getBackupMeta().persist).toBe('granted');
    Object.defineProperty(navigator, 'storage', { value: undefined, configurable: true });
  });

  it('저장 실패 안내', async () => {
    const { user } = renderDetail('seed-egg');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
    await user.click(screen.getByRole('button', { name: '삭제' }));
    await user.click(screen.getByRole('button', { name: '빼기' }));
    expect(await screen.findByText('저장하지 못했어요. 백업 파일을 내려받아 두세요')).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});

describe('홈 (REQ-020)', () => {
  it('진입 카드 → 입력 화면', async () => {
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: /사려는 재료와 양/ }));
    expect(screen.getByLabelText('재료')).toBeInTheDocument();
  });
});

describe('입력 (REQ-030 ~ REQ-033)', () => {
  it('빈 상태 → 예시 채우기 → 안내 사라짐', async () => {
    const { user } = renderApp('/simulate');
    expect(screen.getByText(/기한 안에 다 쓸 수 있는지 알려 드려요/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '예시 채우기' }));
    await user.click(screen.getByRole('button', { name: /① 양파 1kg/ }));
    expect(screen.getByLabelText('재료')).toHaveValue('양파');
    expect(screen.queryByText(/기한 안에 다 쓸 수 있는지 알려 드려요/)).toBeNull();
  });
  it('입력 없이 분석하기 → 안내, 이동 없음', async () => {
    const { user } = renderApp('/simulate');
    const btn = screen.getByRole('button', { name: '분석하기' });
    expect(btn).toHaveAttribute('aria-disabled', 'true');
    await user.click(btn);
    expect(screen.getByRole('alert')).toHaveTextContent('재료와 양을 먼저 넣어 주세요');
  });
  it('자동완성 햇양 → 양파, 분류 · 보관, 판매 단위 칩', async () => {
    const { user } = renderApp('/simulate');
    await user.type(screen.getByLabelText('재료'), '햇양');
    await user.click(screen.getByRole('option', { name: /양파/ }));
    expect(screen.getByText('채소 · 냉장 보관')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '직접 입력' })).toBeNull();
    await user.click(screen.getByRole('button', { name: /^1망/ }));
    expect(screen.getByRole('button', { name: /^1망/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByLabelText('수량')).toHaveValue('1');
    expect(screen.getByLabelText('단위')).toHaveValue('망');
    await user.clear(screen.getByLabelText('수량'));
    await user.type(screen.getByLabelText('수량'), '2');
    expect(screen.getByRole('button', { name: /^1망/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText('단위')).toHaveValue('망');
  });
  const unitTexts = () => within(screen.getByLabelText('단위')).getAllByRole('option').map((o) => o.textContent);
  it('재료 선택 → 기본 단위 자동 입력, 가능한 단위만, 수량만 넣으면 분석 가능 (REQ-153)', async () => {
    const { user } = renderApp('/simulate');
    await user.type(screen.getByLabelText('재료'), '흰우');
    await user.click(screen.getByRole('option', { name: /우유/ }));
    expect(screen.getByLabelText('단위')).toHaveValue('ml');
    expect(unitTexts()).toEqual(['ml', 'L']);
    await user.type(screen.getByLabelText('수량'), '500');
    expect(screen.getByRole('button', { name: /^500ml/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '분석하기' })).toHaveAttribute('aria-disabled', 'false');
  });
  it('수량을 넣은 뒤 단위가 맞지 않는 재료로 바꾸면 수량을 비운다 (REQ-153)', async () => {
    saveDraft({ ...EMPTY_DRAFT, name: '양파', ingredientId: 'onion', quantity: '500', unit: 'g' });
    const { user } = renderApp('/simulate');
    await user.clear(screen.getByLabelText('재료'));
    expect(screen.getByLabelText('수량')).toHaveValue('500');
    await user.type(screen.getByLabelText('재료'), '계란');
    expect(screen.getByLabelText('단위')).toHaveValue('개');
    expect(screen.getByLabelText('수량')).toHaveValue('');
  });
  it('정식 이름만 자동 선택, 별칭은 목록에서 고른다 (REQ-031)', async () => {
    const { user } = renderApp('/simulate');
    const name = screen.getByLabelText('재료');
    await user.type(name, '파');
    expect(screen.getAllByRole('option', { name: /채소/ }).map((o) => o.textContent)).toEqual(['대파채소', '양파채소']);
    expect(screen.getByLabelText('단위')).toHaveValue('');
    await user.clear(name);
    await user.type(name, '대파');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByLabelText('단위')).toHaveValue('g');
  });
  it('고르지 않고 벗어나면 이유 안내, 입력 중에는 없음 (REQ-154)', async () => {
    const { user } = renderApp('/simulate');
    const name = screen.getByLabelText('재료');
    const leave = async () => { await user.click(screen.getByLabelText('수량')); await act(async () => { await vi.advanceTimersByTimeAsync(200); }); };
    await user.type(name, '용과');
    expect(screen.queryByText('아직 계산할 수 없는 재료예요')).toBeNull();
    await leave();
    expect(name).toHaveAccessibleDescription('아직 계산할 수 없는 재료예요');
    expect(unitTexts()).toHaveLength(9);
    await user.clear(name);
    await user.type(name, '파');
    expect(screen.queryByText('목록에서 재료를 골라 주세요')).toBeNull();
    await leave();
    expect(name).toHaveAccessibleDescription('목록에서 재료를 골라 주세요');
    await user.click(name);
    await user.click(screen.getByRole('option', { name: /대파/ }));
    await leave();
    expect(name).not.toHaveAccessibleDescription();
  });
  it('별칭을 고르지 않고 분석 → 재료 인식 실패 화면의 후보 (REQ-031)', async () => {
    saveDraft({ ...EMPTY_DRAFT, name: '파', quantity: '1', unit: '단' });
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByRole('button', { name: '대파' })).toBeInTheDocument();
  });
  it('사전에 없는 이름도 분석 가능, 범위 밖 값 안내', async () => {
    const { user } = renderApp('/simulate');
    await user.type(screen.getByLabelText('재료'), '용과');
    await user.type(screen.getByLabelText('수량'), '0');
    await user.selectOptions(screen.getByLabelText('단위'), '개');
    expect(screen.getByText('0보다 큰 수를 넣어 주세요')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('수량'));
    await user.type(screen.getByLabelText('수량'), '1');
    expect(screen.getByRole('button', { name: '분석하기' })).toHaveAttribute('aria-disabled', 'false');
  });
  it('가격 입력 → 100g당 795원 · 소포장 비교 켬, 가격 없으면 비활성', async () => {
    fillScenario('chicken');
    saveDraft({ ...EMPTY_DRAFT, ...getScenario('chicken').draft, price: '', compareSmallPack: false });
    const { user } = renderApp('/simulate');
    expect(screen.getByRole('switch', { name: '소포장과 비교' })).toBeDisabled();
    await user.type(screen.getByLabelText(/가격/), '15900');
    expect(screen.getByText('100g당 795원')).toBeInTheDocument();
    expect(screen.getByRole('switch', { name: '소포장과 비교' })).toHaveAttribute('aria-checked', 'true');
  });
  it('냉장고 보유 재료 안내', () => {
    fillScenario('egg');
    renderApp('/simulate');
    expect(screen.getByRole('note')).toHaveTextContent('냉장고에 계란 18개 있어요 (D-5)');
  });
  it('하루 분석 횟수 제한 없음: 남은 횟수 표시 · 한도 시트 없음', () => {
    renderApp('/simulate');
    expect(screen.queryByText(/남은 분석/)).toBeNull();
  });

});

describe('분석 → 결과 (REQ-040 ~ REQ-046, REQ-062)', () => {
  it('취소하면 입력 화면에 값이 그대로', async () => {
    fillScenario('chicken');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    expect(screen.getByRole('list', { name: '분석 단계' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '취소' }));
    expect(screen.getByLabelText('재료')).toHaveValue('닭다리살');
    expect(screen.getByLabelText(/가격/)).toHaveValue('15900');
  });
  it('② 결과: 끼니 · 소비기한 · 냉동 안내 · 가격 비교 · 레시피 · 결정 기록, 판정 없음', async () => {
    fillScenario('chicken');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByRole('heading', { level: 1, name: /12끼.*만들 수 있어요/ })).toBeInTheDocument();
    expect(screen.getByText('냉장 1일 안에 드세요')).toBeInTheDocument();
    expect(screen.getByText('나눠서 냉동하면 90일까지 보관할 수 있어요')).toBeInTheDocument();
    expect(screen.queryByText(/그대로 사|줄여서|사지 않|기한에 남는 양|추천$|집밥|집에 이미/)).toBeNull();
    expect(screen.queryByRole('button', { name: /많아요|양 줄여서/ })).toBeNull();
    expect(screen.getByText('끼니 수와 소비기한은 추정값이에요')).toBeInTheDocument();
    expect(screen.getByText('1인 가구 평균 기준')).toBeInTheDocument();
    expect(screen.getAllByText('1,325원', { selector: 'b' }).at(-1)!.parentElement).toHaveTextContent('한 끼가 더 싸요');
    expect(screen.getByText('1,833원', { selector: 'b' }).parentElement).not.toHaveTextContent('더 싸요');
    expect(screen.getByText('바로 만들 수 있어요')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /장바구니|구매하기/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /그대로 살게요|줄여서 살게요/ })).toBeNull();
  });
  it('③ 결과: 15끼 · 집에 이미 18개, 적게 담아도 샀어요로 기록 (REQ-042 · REQ-136)', async () => {
    fillScenario('egg');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByRole('heading', { level: 1, name: /15끼/ })).toBeInTheDocument();
    const stock = screen.getByText('집에 이미 18개 있어요');
    expect(stock).toHaveClass('answer-stock');
    expect(stock.querySelector('svg')).not.toBeNull();
    expect(readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8')).toMatch(/\.answer-stock \{[^}]*color: var\(--color-danger\)/);
    expect(screen.queryByText(/나눠서 냉동/)).toBeNull();
    await user.click(screen.getByRole('button', { name: '샀어요' }));
    await user.clear(screen.getByLabelText('양 (개)'));
    await user.type(screen.getByLabelText('양 (개)'), '10');
    await user.click(screen.getByRole('button', { name: '추가하기' }));
    expect(JSON.parse(localStorage.getItem(KEYS.decisions)!)).toMatchObject([{ ingredientId: 'egg', choice: 'buy' }]);
  });
  it('담기 시트: 양 입력과 예상 기한 한 줄만, 새우는 냉장 기준 · 냉동 안내 (REQ-046 · REQ-129)', async () => {
    saveDraft({ ...EMPTY_DRAFT, name: '새우', ingredientId: 'shrimp', quantity: '1', unit: '봉' });
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '샀어요' }));
    const sheet = within(screen.getByRole('dialog'));
    expect(sheet.getAllByRole('textbox')).toHaveLength(1);
    expect(sheet.queryByLabelText(/소비기한|보관 방법/)).toBeNull();
    expect(sheet.getByText(/^냉장 기준 약 1일 · /)).toBeInTheDocument();
    expect(sheet.getByText('예상')).toBeInTheDocument();
    expect(sheet.getByText('냉동했다면 담은 뒤 재료를 눌러 바꿔 주세요')).toBeInTheDocument();
    await user.click(sheet.getByRole('button', { name: '추가하기' }));
    expect(getInventory().at(-1)).toMatchObject({ ingredientId: 'shrimp', storage: 'fridge', expiresAt: addDays(TODAY, 1), expiryUserSet: false });
  });
  it.each([['닭다리살', 'chicken_thigh', true], ['소고기', 'beef', true], ['양파', 'onion', false]] as const)('담기 시트 냉동 안내: %s', async (name, ingredientId, shown) => {
    saveDraft({ ...EMPTY_DRAFT, name, ingredientId, quantity: '1', unit: 'kg' });
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '샀어요' }));
    const hint = within(screen.getByRole('dialog')).queryByText('냉동했다면 담은 뒤 재료를 눌러 바꿔 주세요');
    expect(hint !== null).toBe(shown);
  });
  it('근거 수정: 1끼 200g → 5끼, 0은 저장 불가 (REQ-043)', async () => {
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '수정' }));
    expect(screen.queryByLabelText(/집밥/)).toBeNull();
    const portion = screen.getByLabelText('1끼 사용량 (g)');
    await user.clear(portion);
    await user.type(portion, '0');
    expect(screen.getByText('1 이상으로 넣어 주세요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '저장하고 다시 계산' })).toBeDisabled();
    await user.clear(portion);
    await user.type(portion, '200');
    await user.click(screen.getByRole('button', { name: '저장하고 다시 계산' }));
    expect(screen.getByRole('heading', { level: 1, name: /5끼/ })).toBeInTheDocument();
  });
  it.each([
    ['tofu', '두부', '2', '개', '0.5', /4끼/],
    ['chicken_thigh', '닭다리살', '1000', 'g', '166', /6끼/],
  ] as const)('근거 수정: %s를 그대로 저장하면 끼니가 바뀌지 않는다 (REQ-043)', async (ingredientId, name, quantity, unit, value, meals) => {
    saveDraft({ ...EMPTY_DRAFT, name, ingredientId, quantity, unit });
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByRole('heading', { level: 1, name: meals })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '수정' }));
    expect(screen.getByLabelText(`1끼 사용량 (${unit})`)).toHaveValue(value);
    await user.click(screen.getByRole('button', { name: '저장하고 다시 계산' }));
    expect(screen.getByRole('heading', { level: 1, name: meals })).toBeInTheDocument();
  });
  it('근거 수정: 개수는 0.1부터 소수 첫째 자리까지 (REQ-043)', async () => {
    saveDraft({ ...EMPTY_DRAFT, name: '두부', ingredientId: 'tofu', quantity: '3', unit: '개' });
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '수정' }));
    const portion = screen.getByLabelText('1끼 사용량 (개)');
    await user.clear(portion);
    await user.type(portion, '0');
    expect(screen.getByText('0.1 이상으로 넣어 주세요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '저장하고 다시 계산' })).toBeDisabled();
    await user.clear(portion);
    await user.type(portion, '0.25');
    await user.click(screen.getByRole('button', { name: '저장하고 다시 계산' }));
    expect(screen.getByRole('heading', { level: 1, name: /10끼/ })).toBeInTheDocument();
    expect(screen.getByText('1끼 0.3개 기준')).toBeInTheDocument();
  });
  it('한 끼보다 적은 양: 양파 50g → 0끼 안내 (REQ-041)', async () => {
    saveDraft({ ...EMPTY_DRAFT, name: '양파', ingredientId: 'onion', quantity: '50', unit: 'g' });
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText('한 끼 분량보다 적은 양이에요')).toBeInTheDocument();
  });
  it('질문 칩 → 분석 중 → 결과 위 질문과 답', async () => {
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '냉동하면 얼마나 가요?' }));
    expect(screen.getByRole('list', { name: '분석 단계' })).toBeInTheDocument();
    await flush();
    expect(screen.getByLabelText('질문과 답')).toHaveTextContent('냉동하면 약 60일까지 보관할 수 있어요');
  });
  const openResult = async () => {
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    return user;
  };
  it('결정 버튼: 하단에 안 살게요 → 샀어요 순서로 나란히 (REQ-137)', async () => {
    await openResult();
    const skip = screen.getByRole('button', { name: '안 살게요' });
    const buttons = within(skip.parentElement!).getAllByRole('button');
    expect(buttons.map((b) => b.textContent)).toEqual(['안 살게요', '샀어요']);
    expect(skip.closest('.cta-bar')).not.toBeNull();
    expect(skip).not.toHaveClass('btn-primary');
    expect(screen.queryByRole('region', { name: '내 결정' })).toBeNull();
    expect(screen.queryByText('냉장고에 담으면 산 것으로 기록돼요')).toBeNull();
  });
  it('안 살게요 팝업: 취소 · 닫기 · 바깥 · Esc는 기록 없이 결과에 그대로 (REQ-042)', async () => {
    const user = await openResult();
    const draft = localStorage.getItem(KEYS.draft);
    expect(draft).not.toBeNull();
    const closers = [
      () => user.click(screen.getByRole('button', { name: '취소' })),
      () => user.click(screen.getByRole('button', { name: '닫기' })),
      () => user.click(document.querySelector('.scrim')!),
      () => user.keyboard('{Escape}'),
    ];
    for (const close of closers) {
      await user.click(screen.getByRole('button', { name: '안 살게요' }));
      expect(screen.getByRole('dialog', { name: '양파 1kg, 안 살까요?' })).toBeInTheDocument();
      await close();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByRole('heading', { level: 1, name: /10끼/ })).toBeInTheDocument();
      expect(getDecisions()).toHaveLength(0);
      expect(localStorage.getItem(KEYS.draft)).toBe(draft);
    }
  });
  it('담기 시트를 닫고 안 사기 확인 → 기록 1건 · 안내 없음 · 빈 입력 화면 (REQ-042 · REQ-030)', async () => {
    const user = await openResult();
    const before = getInventory();
    await user.click(screen.getByRole('button', { name: '샀어요' }));
    await user.click(screen.getByRole('button', { name: '닫기' }));
    await user.click(screen.getByRole('button', { name: '안 살게요' }));
    expect(screen.getByText('안 사면 입력한 내용은 지워져요.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '네, 안 살게요' }));
    expect(getDecisions()).toMatchObject([{ ingredientId: 'onion', choice: 'skip' }]);
    expect(getInventory()).toEqual(before);
    expect(screen.queryByText(/기록했어요/)).toBeNull();
    expect(screen.getByRole('button', { name: '분석하기' })).toBeInTheDocument();
    expect(loadDraft()).toEqual(EMPTY_DRAFT);
    expect(session.shown).toBeNull();
  });
  it('안 사기 저장 실패: 안내를 보여 주고 입력 화면으로 이동 (REQ-042)', async () => {
    const user = await openResult();
    await user.click(screen.getByRole('button', { name: '안 살게요' }));
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    await user.click(screen.getByRole('button', { name: '네, 안 살게요' }));
    spy.mockRestore();
    expect(screen.getByText(STORAGE_ERROR_TEXT)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '분석하기' })).toBeInTheDocument();
    act(() => setDecisions([])); // 저장 실패 때 메모리에 남은 기록이 다음 테스트로 넘어가지 않게 비운다
  });
  it('로그인 상태: 샀어요 → 추가하기 → 재고 추가 · 냉장고 이동 / 닫기는 변화 없음', async () => {
    fillScenario('onion');
    const before = getInventory().length;
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '샀어요' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '닫기' }));
    expect(getInventory().length).toBe(before);
    await user.click(screen.getByRole('button', { name: '샀어요' }));
    await user.click(screen.getByRole('button', { name: '추가하기' }));
    expect(JSON.parse(localStorage.getItem(KEYS.decisions)!)).toMatchObject([{ choice: 'buy' }]);
    expect(JSON.parse(localStorage.getItem(KEYS.decisions)!)).toHaveLength(1);
    const added = getInventory().find((l) => l.ingredientId === 'onion')!;
    expect(added.quantityBase).toBe(1000);
    expect(added.expiresAt).toBe('2027-01-04');
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
    expect(localStorage.getItem(KEYS.draft)).toBeNull();
  });
});

describe('오류 Fallback (REQ-050 ~ REQ-053)', () => {
  it('타임아웃 → 오류 화면 → 입력 내용 수정 시 입력 유지', async () => {
    setDemo({ failureEnabled: true, failureType: 'timeout' });
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByRole('heading', { name: '분석을 끝내지 못했어요' })).toBeInTheDocument();
    expect(screen.getByText(/분석이 오래 걸리고 있어요/)).toBeInTheDocument();
    expect(screen.getByText(/오류 코드 SIM-504/)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: '입력한 내용' })).toHaveTextContent('양파');
    expect(screen.getByRole('region', { name: '입력한 내용' })).toHaveTextContent('1kg');
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '입력 내용 수정' }));
    expect(screen.getByLabelText('재료')).toHaveValue('양파');
  });
  it('응답 해석 실패 → 결과 화면 + 간단한 결과 안내', async () => {
    setDemo({ failureEnabled: true, failureType: 'parse' });
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText(/간단한 결과만 보여 드려요/)).toBeInTheDocument();
    expect(screen.getByText('양파 1kg은 약 10끼 분량이에요')).toBeInTheDocument();
  });
  it('재료 인식 실패 → 후보 클릭 → 결과', async () => {
    saveDraft({ ...EMPTY_DRAFT, name: '양퍄', quantity: '1', unit: 'kg' });
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText('재료 이름을 다시 확인해 주세요')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '양파' }));
    await flush();
    expect(screen.getByText('10끼', { selector: '.meals-hero b' })).toBeInTheDocument();
  });
  it('서버 오류 → 평균 약 10끼, 3회 연속이면 알림 제안', async () => {
    setDemo({ failureEnabled: true, failureType: 'server' });
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText('약 10끼')).toBeInTheDocument();
    expect(screen.getByText(/잠시 후 다시 시도해 주세요/)).toBeInTheDocument();
    expect(screen.getByText(/오류 코드 SIM-500/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '결과 알림 받기' })).toBeNull();
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    await flush();
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    await flush();
    expect(screen.getByRole('button', { name: '결과 알림 받기' })).toBeInTheDocument();
  });
  it('계란 1단 → 입력 화면 단위 안내', async () => {
    saveDraft({ ...EMPTY_DRAFT, name: '계란', ingredientId: 'egg', quantity: '1', unit: '단' });
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText("이 재료는 '단' 단위를 계산할 수 없어요")).toBeInTheDocument();
    expect(screen.getByLabelText('단위')).toHaveValue('단');
    expect(screen.getByLabelText('수량')).toHaveValue('1');
  });
});

describe('보강 (REQ-030, REQ-032, REQ-041, REQ-044)', () => {
  it('입력 화면 질문 칩: 필수값 없으면 비활성, 누르면 질문을 붙여 분석', async () => {
    const { user, unmount } = renderApp('/simulate');
    expect(screen.getByRole('button', { name: '냉동하면 얼마나 가요?' })).toHaveAttribute('aria-disabled', 'true');
    unmount();
    fillScenario('onion');
    const r = renderApp('/simulate');
    await r.user.click(screen.getByRole('button', { name: '냉동하면 얼마나 가요?' }));
    await flush();
    expect(screen.getByLabelText('질문과 답')).toHaveTextContent('냉동하면 약 60일까지 보관할 수 있어요');
    void user;
  });
  it('재고 없음 → 냉장고 보유 안내 숨김', () => {
    setInventory([]);
    saveDraft({ ...EMPTY_DRAFT, name: '계란', ingredientId: 'egg', quantity: '30', unit: '개' });
    renderApp('/simulate');
    expect(screen.queryByRole('note')).toBeNull();
  });
  it('입력 초안은 화면을 다시 열어도 유지', async () => {
    const first = renderApp('/simulate');
    await first.user.type(screen.getByLabelText('재료'), '양파');
    await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    first.unmount();
    renderApp('/simulate');
    expect(screen.getByLabelText('재료')).toHaveValue('양파');
  });
  it.each([['onion', '10끼'], ['egg', '15끼']] as const)('시나리오 %s 결과 → %s, 가격 없으면 소포장 비교 숨김', async (id, label) => {
    fillScenario(id);
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText(label, { selector: '.meals-hero b' })).toBeInTheDocument();
    expect(screen.getByText('끼니 수와 소비기한은 추정값이에요')).toBeInTheDocument();
    expect(screen.queryByText('한 끼당 가격 비교')).toBeNull();
  });
});

describe('Figma 반영 (D-01 · D-02 · D-04 · D-05 · D-07 · D-10 · D-11 · D-12)', () => {
  it('홈: 인사 문구 · 알림 아이콘 준비 중', async () => {
    const { user } = renderApp('/');
    expect(screen.getByRole('heading', { name: '오늘 장 보러 가세요?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '알림' }));
    expect(screen.getByText('준비 중이에요')).toBeInTheDocument();
  });
  it('홈: 진입 카드 입력란 → 입력 화면 재료 입력란 포커스', async () => {
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: /사려는 재료와 양/ }));
    expect(screen.getByLabelText('재료')).toHaveFocus();
    expect(screen.getByRole('heading', { name: '무엇을 살지 고민 중인가요?' })).toBeInTheDocument();
  });
  it('입력: 사전 밖 재료는 수량 · 단위 입력란이 바로 보임', async () => {
    const { user } = renderApp('/simulate');
    await user.type(screen.getByLabelText('재료'), '용과');
    expect(screen.getByLabelText('수량')).toBeInTheDocument();
  });
  it('입력: 소포장 설명에 비교할 더 작은 단위', () => {
    fillScenario('chicken');
    renderApp('/simulate');
    expect(screen.getByText('닭다리살 500g · 5,500원과 한 끼당 가격을 비교해요')).toBeInTheDocument();
  });
  it('분석 중: 뒤로가기 없음, 첫 단계 뒤 중간 결과', async () => {
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    expect(screen.queryByRole('button', { name: '뒤로가기' })).toBeNull();
    expect(screen.getByText('보통 5초 안에 끝나요')).toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(700); });
    expect(screen.getByText(/냉장 보관 시 평균/)).toBeInTheDocument();
    await flush();
  });
  it('결과: 큰 끼니 숫자 · 냉장고 진행 막대 · 레시피 구역 끼니 수', async () => {
    fillScenario('onion');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    expect(screen.getByText('10끼', { selector: '.meals-hero b' })).toBeInTheDocument();
    const meter = screen.getByRole('meter', { name: '지금 냉장고 재료로 가능한 끼니' });
    expect(meter).toHaveAttribute('aria-valuemax', '10');
    const now = Number(meter.getAttribute('aria-valuenow'));
    expect(screen.getByText('바로 만들 수 있어요').parentElement).toHaveTextContent(`${now}끼`);
    if (now < 10) {
      expect(screen.getByText(`나머지 ${10 - now}끼는 이렇게`)).toBeInTheDocument();
    }
  });
  const openOnion = async (setup: () => void) => {
    fillScenario('onion');
    setup();
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    return { user, section: within(screen.getByRole('region', { name: '이렇게 먹을 수 있어요' })) };
  };
  it('결과 레시피 카드: 1끼 사용량, 바로 가능한 카드만 최대 끼니, 모자란 재료, 누르면 개발 중 안내 (REQ-062)', async () => {
    const { user, section } = await openOnion(() => setInventory([lot('egg', 18, 5), lot('green_onion', 1000, 5), lot('potato', 1, 9)]));
    const [ready, more] = section.getAllByRole('list');
    const readyCards = within(ready).getAllByRole('button');
    expect(readyCards).toHaveLength(1);
    expect(readyCards[0]).toHaveTextContent(/^양파 달걀볶음10분1끼에 양파 100g최대 9끼$/);
    const moreCards = within(more).getAllByRole('button');
    expect(moreCards).toHaveLength(4);
    moreCards.forEach((c) => {
      expect(c).toHaveTextContent(/1끼에 양파 \d+g/);
      const chips = [...c.querySelectorAll('.missing-chip')];
      expect(chips.length).toBeGreaterThan(0);
      chips.forEach((x) => expect(x.querySelector('.sr-only')).toHaveTextContent('필요'));
      expect(c).not.toHaveTextContent(/최대 \d+끼/);
    });
    expect(section.getByRole('button', { name: /양파 카레/ })).toHaveTextContent('당근 50g 필요');
    expect(section.getByRole('button', { name: /양파 카레/ })).not.toHaveTextContent('감자');
    expect(section.getByText('나머지 1끼는 이렇게')).toBeInTheDocument();
    await user.click(readyCards[0]);
    expect(screen.getByText('상세 화면 개발 중')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '샀어요' })).toBeInTheDocument();
  });
  it('집에 있는 양: 여러 건을 더하고 기한 지난 것은 뺀다 (REQ-136)', async () => {
    await openOnion(() => setInventory([lot('onion', 600, 5), lot('onion', 400, 9), lot('onion', 200, -1)]));
    expect(screen.getByText('집에 이미 1kg 있어요')).toBeInTheDocument();
  });
  it('개수는 소수 첫째 자리까지, 무게는 정수로 (REQ-062 · REQ-136)', () => {
    expect([formatBase(0.5, 'ea'), formatBase(18, 'ea'), formatBase(166.4, 'g'), formatBase(1000, 'g')]).toEqual(['0.5개', '18개', '166g', '1kg']);
  });
  it('추가하면 냉장고로: 새 구매 건만 맨 앞에 New, 필터와 나갔다 오기 (REQ-046 · REQ-173)', async () => {
    const { user } = await openOnion(() => setInventory([lot('egg', 18, 5), lot('onion', 300, 9), lot('tofu', 1, 1)]));
    await user.click(screen.getByRole('button', { name: '샀어요' }));
    await user.click(screen.getByRole('button', { name: '추가하기' }));
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
    expect(screen.getByText('냉장고에 추가했어요')).toBeInTheDocument();
    const names = () => within(screen.getByRole('list', { name: '재고 목록' })).getAllByRole('listitem')
      .map((li) => li.querySelector('b')!.textContent + (li.querySelector('.badge-new') ? ' New' : ''));
    expect(names()).toEqual(['양파 New', '두부', '계란', '양파']);
    await user.click(screen.getByRole('button', { name: /^기한 임박/ }));
    expect(names()).toEqual(['두부']);
    await user.click(screen.getByRole('button', { name: /^전체/ }));
    expect(names()[0]).toBe('양파 New');
    const nav = within(screen.getByRole('navigation', { name: '주 메뉴' }));
    await user.click(nav.getByRole('button', { name: '홈' }));
    expect(document.querySelector('.badge-new')).toBeNull();
    await user.click(nav.getByRole('button', { name: '냉장고' }));
    expect(names()).toEqual(['두부', '계란', '양파', '양파']);
  });
  it('결과 레시피가 없으면 안내만 보인다 (REQ-062)', async () => {
    const { section } = await openOnion(() => setProfile(profile({ allergies: ['양파'] })));
    expect(section.getByText('이 재료로 찾은 레시피가 없어요')).toBeInTheDocument();
    expect(section.queryAllByRole('button')).toHaveLength(0);
  });
  it('결과 레시피 카드 칸 수: 2 · 768px 4 · 1024px 2 (REQ-062)', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect([...css.matchAll(/\.result-recipes \{[^}]*repeat\((\d)/g)].map((m) => Number(m[1]))).toEqual([4, 2]);
  });
  it('결과 위계(D10): 끼니 블록 칸 수 = 총 끼니 · 채운 칸 = 지금 재료, 결정 버튼은 답 패널 밖, 근거 행에 지금 재료 지표 없음', async () => {
    fillScenario('chicken');
    const { user } = renderApp('/simulate');
    await user.click(screen.getByRole('button', { name: '분석하기' }));
    await flush();
    const meter = screen.getByRole('meter', { name: '지금 냉장고 재료로 가능한 끼니' });
    const total = Number(meter.getAttribute('aria-valuemax'));
    const now = Number(meter.getAttribute('aria-valuenow'));
    expect(meter.querySelectorAll('span')).toHaveLength(total);
    expect(meter.querySelectorAll('span.on')).toHaveLength(now);
    const answer = screen.getByRole('heading', { level: 1 }).closest('section')!;
    expect(answer).toHaveClass('answer');
    expect(answer).not.toContainElement(screen.getByRole('button', { name: '안 살게요' }));
    expect(screen.queryByText('지금 재료로 바로')).toBeNull();
    expect(screen.getByText('한 끼당 가격 비교').closest('section')).toContainElement(screen.getByRole('heading', { name: '이렇게 계산했어요' }));
    // 계산 근거는 답 바로 아래, 웹 2단에서 같은 왼쪽 열 (REQ-112)
    expect(answer.nextElementSibling).toContainElement(screen.getByRole('heading', { name: '이렇게 계산했어요' }));
    expect(answer.parentElement).toHaveClass('result-main');
  });
});

describe('모바일 키보드 (add-purchase-input 3.1)', () => {
  it('키보드가 열리면 [분석하기] 바가 키보드 위로 올라감', async () => {
    const vv = Object.assign(new EventTarget(), { height: 812, offsetTop: 0 });
    Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 812, configurable: true });
    renderApp('/simulate');
    const bar = screen.getByRole('button', { name: '분석하기' }).parentElement!;
    expect(bar.style.bottom).toBe('');
    await act(async () => { vv.height = 476; vv.dispatchEvent(new Event('resize')); });
    expect(bar.style.bottom).toBe('336px');
    await act(async () => { vv.height = 812; vv.dispatchEvent(new Event('resize')); });
    expect(bar.style.bottom).toBe('');
    Object.defineProperty(window, 'visualViewport', { value: undefined, configurable: true });
  });
});

describe('냉장고 목록 (REQ-090 · REQ-091)', () => {
  const rowNames = () => within(screen.getByRole('list', { name: '재고 목록' })).getAllByRole('button').map((b) => b.textContent);

  it('기한 순 전체 목록 · 재료 n종 · 7일 넘는 재료도 D-n', () => {
    setInventory([lot('kimchi', 1000, 30), lot('egg', 18, 5), lot('spinach', 200, -1), lot('tofu', 1, 1)]);
    renderApp('/fridge');
    expect(screen.getByText('재료 3종')).toBeInTheDocument();
    const rows = rowNames();
    expect(rows).toHaveLength(4);
    ['시금치', '두부', '계란', '김치'].forEach((n, i) => expect(rows[i]).toContain(n));
    ['기한 지남', 'D-1', 'D-5', 'D-30'].forEach((b, i) => expect(rows[i]).toContain(b));
    expect(rows[2]).toContain('냉장');
  });

  it('같은 재료 두 번 산 경우 두 줄', () => {
    setInventory([{ ...lot('egg', 30, 9), displayLabel: '30개' }, { ...lot('egg', 10, 2), displayLabel: '10개' }]);
    renderApp('/fridge');
    const rows = rowNames();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('10개');
    expect(rows[1]).toContain('30개');
  });

  it('기한 임박 · 기한 지남 필터, 결과 없음 문구', async () => {
    setInventory([lot('spinach', 200, -1), lot('tofu', 1, 1), lot('milk', 1000, 3), lot('egg', 18, 5)]);
    const { user } = renderApp('/fridge');
    await user.click(screen.getByRole('button', { name: '기한 임박 2' }));
    expect(screen.getByRole('button', { name: '기한 임박 2' })).toHaveAttribute('aria-pressed', 'true');
    let rows = rowNames();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('두부');
    expect(rows[1]).toContain('우유');
    await user.click(screen.getByRole('button', { name: '기한 지남 1' }));
    rows = rowNames();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain('시금치');

    act(() => setInventory([lot('egg', 18, 5)]));
    await user.click(screen.getByRole('button', { name: '기한 지남 0' }));
    expect(screen.getByText('기한이 지난 재료가 없어요')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '기한 임박 0' }));
    expect(screen.getByText('기한이 3일 안에 오는 재료가 없어요')).toBeInTheDocument();
  });

  it('재고 없음 → 안내 · 사기 전 확인 이동', async () => {
    setInventory([]);
    const { user } = renderApp('/fridge');
    expect(screen.getByText('냉장고가 비어 있어요')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: '재고 필터' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '사기 전 확인하러 가기' }));
    expect(screen.getByLabelText('재료')).toBeInTheDocument();
  });

  it('카드: 계란 아이콘은 장식, 두부는 첫 글자, 막대는 낭독 제외 · 비율 (REQ-090 · REQ-096)', () => {
    const egg = { ...lot('egg', 18, 4), purchasedAt: addDays(TODAY, -6) };
    setInventory([egg, lot('tofu', 1, 1), lot('spinach', 200, -1)]);
    renderApp('/fridge');
    const cards = within(screen.getByRole('list', { name: '재고 목록' })).getAllByRole('button');
    const eggCard = cards.find((c) => c.textContent?.includes('계란'))!;
    const tile = eggCard.querySelector('[data-ingredient-icon]')!;
    expect(tile).toHaveAttribute('data-ingredient-icon', 'image');
    expect(tile).toHaveAttribute('aria-hidden', 'true');
    expect(tile.querySelector('img')).toHaveAttribute('alt', '');
    expect(eggCard.querySelector('.shelf-bar')).toHaveAttribute('aria-hidden', 'true');
    expect(eggCard.querySelector('.shelf-bar')).toHaveAttribute('data-pct', '40');
    const tofuTile = cards.find((c) => c.textContent?.includes('두부'))!.querySelector('[data-ingredient-icon]')!;
    expect(tofuTile).toHaveAttribute('data-ingredient-icon', 'letter');
    expect(tofuTile).toHaveTextContent('두');
    expect(cards.find((c) => c.textContent?.includes('시금치'))!.querySelector('.shelf-bar')).toHaveAttribute('data-pct', '0');
  });

  it('상세 머리에 큰 아이콘', () => {
    setInventory([lot('egg', 18, 5)]);
    renderDetail('t-egg-5-18');
    expect(document.querySelector('.ing-tile-lg[data-ingredient-icon="image"]')).not.toBeNull();
  });

  it('줄을 누르면 상세', async () => {
    setInventory([lot('egg', 18, 5)]);
    const { user } = renderApp('/fridge');
    await user.click(screen.getByRole('button', { name: /계란/ }));
    expect(screen.getByRole('heading', { name: '계란' })).toBeInTheDocument();
  });
});

describe('재고 상세 (REQ-092)', () => {
  it('상세 정보: 양 · 남은 끼니 · 신선도 · 예상 기한 · 보관 · 구매일', () => {
    setInventory([{ ...lot('egg', 18, 5), displayLabel: '18개' }]);
    renderDetail('t-egg-5-18');
    expect(screen.getByText('18개')).toBeInTheDocument();
    expect(screen.getByText(/남은 양 \d+끼/)).toBeInTheDocument();
    expect(screen.getByText('여유 있어요')).toBeInTheDocument();
    expect(screen.getByText('D-5')).toBeInTheDocument();
    expect(screen.getByText('예상')).toBeInTheDocument();
    expect(screen.getByText('보관 방법별 평균 기한으로 계산했어요')).toBeInTheDocument();
    expect(screen.getByText('냉장')).toBeInTheDocument();
    expect(screen.getByText('구매일')).toBeInTheDocument();
  });

  it('사용자가 정한 기한은 예상 표시 없음', () => {
    setInventory([{ ...lot('tofu', 1, 2), expiryUserSet: true }]);
    renderDetail('t-tofu-2-1');
    expect(screen.queryByText('예상')).not.toBeInTheDocument();
    expect(screen.getByText('곧 먹어야 해요')).toBeInTheDocument();
  });

  it('활용 레시피 최대 3개, 누르면 준비 중', async () => {
    setInventory([lot('egg', 18, 5), lot('onion', 1000, 10), lot('green_onion', 300, 4), lot('tofu', 1, 3), lot('kimchi', 1000, 30)]);
    const { user } = renderDetail('t-egg-5-18');
    const list = within(screen.getByRole('region', { name: '바로 만들 수 있는 레시피' })).getAllByRole('button');
    expect(list.length).toBeGreaterThan(0);
    expect(list.length).toBeLessThanOrEqual(3);
    expect(list[0].textContent).toMatch(/\d+분/);
    await user.click(list[0]);
    expect(screen.getByText('준비 중이에요')).toBeInTheDocument();
  });

  it('레시피 없음 문구 · 알레르기 재료 레시피 제외', () => {
    setInventory([lot('egg', 18, 5), lot('onion', 1000, 10), lot('green_onion', 300, 4), lot('tofu', 1, 3), lot('kimchi', 1000, 30)]);
    setProfile(profile({ allergies: ['계란'] }));
    renderDetail('t-egg-5-18');
    expect(screen.getByText('지금 재고로 바로 만들 수 있는 레시피가 없어요')).toBeInTheDocument();
  });

  it('기한 지난 재료: 레시피 대신 정리 안내, 먹어도 된다는 문구 없음 (P-05)', () => {
    setInventory([lot('spinach', 200, -1), lot('egg', 18, 5)]);
    renderDetail('t-spinach--1-200');
    expect(screen.getAllByText('기한 지남').length).toBeGreaterThan(0);
    expect(screen.getByRole('note')).toHaveTextContent('소비기한이 지났어요. 상태를 확인하고 정리해 주세요');
    expect(screen.queryByRole('region', { name: '바로 만들 수 있는 레시피' })).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/먹어도/);
  });

  it('없는 재고 → 안내 · 냉장고로 돌아가기', async () => {
    setInventory([lot('egg', 18, 5)]);
    const { user } = renderDetail('nope');
    expect(screen.getByText('재료를 찾을 수 없어요')).toBeInTheDocument();
    expect(screen.getByText('이미 냉장고에서 뺀 재료예요.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '냉장고로 돌아가기' }));
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
  });
});

describe('재고 수정 (REQ-093)', () => {
  const onion = { ...lot('onion', 1000, 20), displayLabel: '1kg' };
  const sheet = () => within(screen.getByRole('dialog', { name: '재고 수정' }));

  it('양 고치기 → 표시 · 끼니 갱신, 저장 안내', async () => {
    setInventory([onion]);
    const { user } = renderDetail(onion.id);
    const before = screen.getByText(/남은 양 \d+끼/).textContent;
    await user.click(screen.getByRole('button', { name: '수정' }));
    await user.clear(sheet().getByLabelText('양 (g)'));
    await user.type(sheet().getByLabelText('양 (g)'), '600');
    await user.click(sheet().getByRole('button', { name: '저장' }));
    expect(screen.getByText('600g')).toBeInTheDocument();
    expect(screen.getByText(/남은 양 \d+끼/).textContent).not.toBe(before);
    expect(screen.getByText('저장했어요')).toBeInTheDocument();
    expect(getInventory()[0]).toMatchObject({ quantityBase: 600, displayLabel: '600g' });
  });

  it('기한 직접 고치기 → 예상 표시 사라짐', async () => {
    setInventory([lot('tofu', 1, 1)]);
    const { user } = renderDetail('t-tofu-1-1');
    expect(screen.getByText('예상')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '수정' }));
    const date = sheet().getByLabelText('소비기한');
    await user.clear(date);
    await user.type(date, addDays(TODAY, 3));
    await user.click(sheet().getByRole('button', { name: '저장' }));
    expect(screen.queryByText('예상')).not.toBeInTheDocument();
    expect(getInventory()[0]).toMatchObject({ expiresAt: addDays(TODAY, 3), expiryUserSet: true });
  });

  it('보관 방법 바꾸기: 자동 기한은 다시 계산, 사용자 기한은 유지, 가이드 없으면 안내', async () => {
    const pork = { ...lot('pork', 400, 1), id: 'pork' };
    const tofuUser = { ...lot('tofu', 1, 2), id: 'tofu-user', expiryUserSet: true };
    const tofuAuto = { ...lot('tofu', 1, 2), id: 'tofu-auto' };
    setInventory([pork, tofuUser, tofuAuto]);
    const { user, unmount } = renderDetail('pork');
    await user.click(screen.getByRole('button', { name: '수정' }));
    await user.click(sheet().getByRole('button', { name: '냉동' }));
    expect(sheet().getByLabelText('소비기한')).toHaveValue(addDays(pork.purchasedAt, 90));
    unmount();

    const r2 = renderDetail('tofu-user');
    await r2.user.click(screen.getByRole('button', { name: '수정' }));
    await r2.user.click(sheet().getByRole('button', { name: '냉동' }));
    expect(sheet().getByLabelText('소비기한')).toHaveValue(tofuUser.expiresAt);
    expect(sheet().queryByText(/평균 기한 정보가 없어요/)).not.toBeInTheDocument();
    r2.unmount();

    const r3 = renderDetail('tofu-auto');
    await r3.user.click(screen.getByRole('button', { name: '수정' }));
    await r3.user.click(sheet().getByRole('button', { name: '냉동' }));
    expect(sheet().getByLabelText('소비기한')).toHaveValue(tofuAuto.expiresAt);
    expect(sheet().getByText('이 보관 방법의 평균 기한 정보가 없어요. 소비기한을 직접 확인해 주세요')).toBeInTheDocument();
  });

  it('잘못된 값: 비우면 저장 불가, 0이면 삭제 안내', async () => {
    setInventory([onion]);
    const { user } = renderDetail(onion.id);
    await user.click(screen.getByRole('button', { name: '수정' }));
    await user.clear(sheet().getByLabelText('양 (g)'));
    expect(sheet().getByRole('button', { name: '저장' })).toBeDisabled();
    await user.type(sheet().getByLabelText('양 (g)'), '0');
    expect(sheet().getByRole('button', { name: '저장' })).toBeDisabled();
    expect(sheet().getByText('다 먹었다면 [삭제]를 눌러 주세요')).toBeInTheDocument();
  });

  it('수정 취소: 닫으면 그대로', async () => {
    setInventory([onion]);
    const { user } = renderDetail(onion.id);
    await user.click(screen.getByRole('button', { name: '수정' }));
    await user.clear(sheet().getByLabelText('양 (g)'));
    await user.type(sheet().getByLabelText('양 (g)'), '5');
    await user.click(sheet().getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('1kg')).toBeInTheDocument();
    expect(getInventory()[0].quantityBase).toBe(1000);
  });
});

describe('재고 삭제 (REQ-094)', () => {
  const eggA = { ...lot('egg', 10, 2), displayLabel: '10개' };
  const eggB = { ...lot('egg', 30, 9), displayLabel: '30개' };

  it('삭제 → 냉장고로 이동 · 안내 · 한 줄만 남음 · 소비 이력 그대로', async () => {
    setInventory([eggA, eggB]);
    const logsBefore = getLogs().length;
    const { user } = renderDetail(eggA.id);
    await user.click(screen.getByRole('button', { name: '삭제' }));
    const dlg = within(screen.getByRole('dialog', { name: '냉장고에서 빼기' }));
    expect(dlg.getByText('계란 10개를 냉장고에서 뺄까요?')).toBeInTheDocument();
    await user.click(dlg.getByRole('button', { name: '빼기' }));
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
    expect(screen.getByText('냉장고에서 뺐어요')).toBeInTheDocument();
    const rows = within(screen.getByRole('list', { name: '재고 목록' })).getAllByRole('button');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toHaveTextContent('30개');
    expect(getLogs().length).toBe(logsBefore);
  });

  it('삭제 취소 → 그대로', async () => {
    setInventory([eggA, eggB]);
    const { user } = renderDetail(eggA.id);
    await user.click(screen.getByRole('button', { name: '삭제' }));
    await user.click(screen.getByRole('button', { name: '취소' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '계란' })).toBeInTheDocument();
    expect(getInventory()).toHaveLength(2);
  });
});

describe('냉장고 진입 경로 (REQ-095)', () => {
  const nav = () => within(screen.getByRole('navigation', { name: '주 메뉴' }));

  it('냉장고 탭 → 냉장고, 탭 강조', async () => {
    const { user } = renderApp('/');
    await user.click(nav().getByRole('button', { name: /냉장고/ }));
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
    expect(nav().getByRole('button', { name: /냉장고/ })).toHaveAttribute('aria-current', 'page');
  });

  it('홈 냉장고 전체 보기 → 냉장고', async () => {
    const { user } = renderApp('/');
    await user.click(screen.getByRole('button', { name: '냉장고 전체 보기' }));
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
  });

  it('홈 재고 카드 → 상세, 냉장고 탭 강조, 뒤로 가기 → 냉장고', async () => {
    setInventory([lot('tofu', 1, 1), lot('egg', 18, 5)]);
    const { user } = renderApp('/');
    await user.click(within(screen.getByRole('region', { name: '냉장고 재고' })).getAllByRole('button', { name: /두부/ })[0]);
    expect(screen.getByRole('heading', { name: '두부' })).toBeInTheDocument();
    expect(nav().getByRole('button', { name: /냉장고/ })).toHaveAttribute('aria-current', 'page');
    await user.click(screen.getByRole('button', { name: '뒤로가기' }));
    expect(screen.getByRole('heading', { name: '냉장고' })).toBeInTheDocument();
  });
});
