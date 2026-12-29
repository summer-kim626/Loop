import { today } from '../lib/clock';
import { setInventory, setLogs, setProfile } from '../lib/storage';
import { getScenario, seedConsumptionLog, seedInventory, seedProfile, type ScenarioId } from '../data/scenarios';
import { EMPTY_DRAFT, saveDraft } from './draft';

/**
 * 시나리오 적용.
 * overwriteData: 발표용 도구(REQ-003) — demo 계정의 재고 · 프로필 · 소비 이력을 시나리오로 덮어씀
 * 입력 화면 [예시 채우기](REQ-033)는 입력값만 채운다.
 */
export function applyScenario(id: ScenarioId, { overwriteData }: { overwriteData: boolean }): void {
  const s = getScenario(id);
  if (overwriteData) {
    const t = today();
    setInventory(seedInventory(t));
    setLogs(seedConsumptionLog(t));
    setProfile(seedProfile(s.weeklyHomeMeals));
  }
  saveDraft({ ...EMPTY_DRAFT, ...s.draft, selectedChip: null, smallPackTouched: false });
}
