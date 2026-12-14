import { INGREDIENTS, getIngredient, normalizeName } from '../data/ingredients';

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)] as number[]);
  for (let j = 1; j <= b.length; j += 1) dp[0][j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

export interface Candidate {
  ingredientId: string;
  name: string;
}

/** 비슷한 이름 후보 최대 3개 (simulation-fallback design D2) */
export function suggestCandidates(name: string, forcedIngredientId?: string | null): Candidate[] {
  const forced = getIngredient(forcedIngredientId);
  if (forced) {
    // 시연 주입: 같은 분류 재료 3개 (입력 재료 포함)
    const same = INGREDIENTS.filter((i) => i.category === forced.category && i.id !== forced.id).slice(0, 2);
    return [forced, ...same].map((i) => ({ ingredientId: i.id, name: i.name }));
  }
  const n = normalizeName(name);
  if (!n) return [];
  return INGREDIENTS
    .map((i) => {
      const names = [i.name, ...i.aliases].map(normalizeName);
      const dist = Math.min(...names.map((x) => levenshtein(n, x)));
      const partial = names.some((x) => x.includes(n) || n.includes(x));
      return { i, score: partial ? Math.min(dist, 1) : dist };
    })
    .filter((x) => x.score <= 2 && x.score < Math.max(2, n.length))
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map(({ i }) => ({ ingredientId: i.id, name: i.name }));
}
