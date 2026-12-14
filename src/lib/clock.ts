/** 날짜는 모두 한국 시간(KST) 기준 'YYYY-MM-DD' 문자열로 다룬다. */
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

let fixedNow: number | null = null;

/** 테스트에서 "지금"을 고정한다. null이면 실제 시각. */
export function setNow(ms: number | null): void {
  fixedNow = ms;
}

export function now(): number {
  return fixedNow ?? Date.now();
}

export function today(): string {
  return new Date(now() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

function toUtcMs(date: string): number {
  return Date.parse(`${date}T00:00:00Z`);
}

export function addDays(date: string, days: number): string {
  return new Date(toUtcMs(date) + days * DAY_MS).toISOString().slice(0, 10);
}

/** b - a (일) */
export function diffDays(a: string, b: string): number {
  return Math.round((toUtcMs(b) - toUtcMs(a)) / DAY_MS);
}

/** 이번 주 월요일 */
export function startOfWeek(date: string): string {
  const day = new Date(toUtcMs(date)).getUTCDay(); // 0 일 ~ 6 토
  const back = day === 0 ? 6 : day - 1;
  return addDays(date, -back);
}
