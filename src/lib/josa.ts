// 한국어 조사 고르기: 숫자 · 단위로 끝나는 말도 읽는 소리 기준으로 받침을 판단한다.
// 반환: 0 = 받침 없음, 1 = ㄹ 받침, 2 = 그 밖의 받침
const DIGIT: Record<string, number> = { '0': 2, '1': 1, '2': 0, '3': 2, '4': 0, '5': 0, '6': 2, '7': 1, '8': 1, '9': 0 };
const UNIT: [RegExp, number][] = [[/kg$/i, 2], [/ml$/i, 0], [/g$/, 2], [/L$/, 0]];

function finalSound(word: string): number {
  const w = word.trim().replace(/['"’)\]]+$/, '');
  for (const [re, v] of UNIT) if (re.test(w)) return v;
  const ch = w.slice(-1);
  if (ch in DIGIT) return DIGIT[ch];
  const code = ch.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return 0;
  const jong = code % 28;
  return jong === 0 ? 0 : jong === 8 ? 1 : 2;
}

/** 을/를 */
export const eulReul = (w: string) => w + (finalSound(w) === 0 ? '를' : '을');
/** 으로/로 (ㄹ 받침은 '로') */
export const euroRo = (w: string) => w + (finalSound(w) === 2 ? '으로' : '로');
/** 은/는 */
export const eunNeun = (w: string) => w + (finalSound(w) === 0 ? '는' : '은');
