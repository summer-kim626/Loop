import type { Ingredient, ShelfLifeSource } from './types';

/** 소비기한 기준 자료 (docs/sources.md §3-1). 실행 중에 불러오지 않는다 */
export const SHELF_LIFE_SOURCES: Record<ShelfLifeSource['sourceId'], { name: string; url: string; checkedAt: string }> = {
  'W-01': { name: 'USDA FSIS FoodKeeper', url: 'https://www.fsis.usda.gov/shared/data/EN/foodkeeper.json', checkedAt: '2026-12-22' },
  'W-02': { name: 'FDA Refrigerator & Freezer Storage Chart', url: 'https://www.fda.gov/media/74435/download', checkedAt: '2026-12-22' },
};

/**
 * 재료 사전 (mock).
 * 평균 사용량은 원본에 없는 예시 값이다 [확인 필요].
 * 소비기한은 공개 자료와 대조했다: 자료보다 길면 줄이고 짧으면 유지한다 (REQ-128, docs/shelf-life-sources.md).
 */
export const INGREDIENTS: Ingredient[] = [
  {
    id: 'onion', name: '양파', aliases: ['햇양파', '양파'], category: '채소', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 개: 200, 망: 1000, 봉: 1500 }, avgPortionBase: 100,
    shelfLifeDays: { fridge: [21, 28], room: [14, 21], freezer: [60, 90] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Onions (294)' }, room: { sourceId: 'W-01', item: 'Onions (294)' }, freezer: { sourceId: 'W-01', item: 'Onions (294)' } },
    salesUnits: [
      { label: '1망', quantity: 1, unit: '망', price: 3980 },
      { label: '500g', quantity: 500, unit: 'g', price: 2480 },
      { label: '3개', quantity: 3, unit: '개' },
    ],
  },
  {
    id: 'chicken_thigh', name: '닭다리살', aliases: ['닭정육', '닭다리 정육', '닭다리살'], category: '육류', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 봉: 500 }, avgPortionBase: 166,
    shelfLifeDays: { fridge: [1, 2], freezer: [90, 180] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Chicken parts, legs or thighs (118)' }, freezer: { sourceId: 'W-02', item: 'Chicken or turkey, parts' } },
    salesUnits: [
      { label: '2kg', quantity: 2, unit: 'kg', price: 15900 },
      { label: '1kg', quantity: 1, unit: 'kg' },
      { label: '500g', quantity: 500, unit: 'g', price: 5500 },
    ],
  },
  {
    id: 'egg', name: '계란', aliases: ['달걀', '계란', '구운란'], category: '유제품·알', defaultStorage: 'fridge',
    baseUnit: 'ea', unitToBase: { 봉: 10 }, avgPortionBase: 2,
    shelfLifeDays: { fridge: [21, 35] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Eggs, in shell (21)' } },
    salesUnits: [
      { label: '30구', quantity: 30, unit: '개', price: 8980 },
      { label: '15구', quantity: 15, unit: '개', price: 4980 },
      { label: '10구', quantity: 10, unit: '개', price: 3580 },
    ],
  },
  {
    id: 'potato', name: '감자', aliases: ['햇감자'], category: '채소', defaultStorage: 'room',
    baseUnit: 'ea', unitToBase: { 봉: 6 }, avgPortionBase: 1,
    shelfLifeDays: { room: [14, 21], fridge: [7, 14] },
    shelfLifeSource: { room: { sourceId: 'W-01', item: 'Potatoes (297)' }, fridge: { sourceId: 'W-01', item: 'Potatoes (297)' } },
    salesUnits: [{ label: '1봉(6개)', quantity: 1, unit: '봉', price: 4580 }, { label: '3개', quantity: 3, unit: '개' }],
  },
  {
    id: 'green_onion', name: '대파', aliases: ['파', '쪽파'], category: '채소', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 단: 300, 개: 100 }, avgPortionBase: 30,
    shelfLifeDays: { fridge: [7, 14], freezer: [30, 60] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Scallions · leeks (295 · 289)' }, freezer: { sourceId: 'W-01', item: 'Scallions · leeks (295 · 289)' } },
    salesUnits: [{ label: '1단', quantity: 1, unit: '단', price: 2980 }],
  },
  {
    id: 'tofu', name: '두부', aliases: ['부침두부', '찌개두부'], category: '가공식품', defaultStorage: 'fridge',
    baseUnit: 'ea', unitToBase: {}, avgPortionBase: 0.5,
    shelfLifeDays: { fridge: [5, 7] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Tofu (168)' } },
    salesUnits: [{ label: '1모', quantity: 1, unit: '개', price: 1980 }],
  },
  {
    id: 'milk', name: '우유', aliases: ['흰우유'], category: '유제품·알', defaultStorage: 'fridge',
    baseUnit: 'ml', unitToBase: {}, avgPortionBase: 200,
    shelfLifeDays: { fridge: [7, 10] },
    shelfLifeSource: { fridge: 'unverified' },
    salesUnits: [{ label: '1L', quantity: 1, unit: 'L', price: 2980 }, { label: '500ml', quantity: 500, unit: 'ml', price: 1880 }],
  },
  {
    id: 'pork', name: '돼지고기 앞다리살', aliases: ['돼지고기', '앞다리살', '제육용'], category: '육류', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: {}, avgPortionBase: 200,
    shelfLifeDays: { fridge: [3, 5], freezer: [90, 180] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Pork (74)' }, freezer: { sourceId: 'W-01', item: 'Pork (74)' } },
    salesUnits: [{ label: '600g', quantity: 600, unit: 'g', price: 8900 }],
  },
  {
    id: 'spinach', name: '시금치', aliases: ['섬초'], category: '채소', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 단: 300, 봉: 200 }, avgPortionBase: 70,
    shelfLifeDays: { fridge: [3, 5] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Lettuce, leaf · spinach (291)' } },
    salesUnits: [{ label: '1단', quantity: 1, unit: '단', price: 2480 }],
  },
  {
    id: 'kimchi', name: '김치', aliases: ['배추김치', '포기김치'], category: '반찬', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 봉: 500 }, avgPortionBase: 80,
    shelfLifeDays: { fridge: [30, 60] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Kimchi (493)' } },
    salesUnits: [{ label: '1kg', quantity: 1, unit: 'kg', price: 9900 }],
  },
  {
    id: 'carrot', name: '당근', aliases: ['흙당근'], category: '채소', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 개: 200, 봉: 1000 }, avgPortionBase: 50,
    shelfLifeDays: { fridge: [14, 21] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Carrots (279)' } },
    salesUnits: [{ label: '1봉', quantity: 1, unit: '봉', price: 3480 }, { label: '1개', quantity: 1, unit: '개' }],
  },
  {
    id: 'cabbage', name: '양배추', aliases: ['양배추 반통'], category: '채소', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 개: 1500 }, avgPortionBase: 150,
    shelfLifeDays: { fridge: [7, 14] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Cabbage (278)' } },
    salesUnits: [{ label: '1통', quantity: 1, unit: '개', price: 3980 }, { label: '1/2통', quantity: 750, unit: 'g', price: 2480 }],
  },
  {
    id: 'zucchini', name: '애호박', aliases: ['호박'], category: '채소', defaultStorage: 'fridge',
    baseUnit: 'ea', unitToBase: {}, avgPortionBase: 0.5,
    shelfLifeDays: { fridge: [4, 5] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Squash, summer · zucchini (302)' } },
    salesUnits: [{ label: '1개', quantity: 1, unit: '개', price: 1480 }],
  },
  {
    id: 'enoki', name: '팽이버섯', aliases: ['버섯', '팽이'], category: '채소', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 봉: 150 }, avgPortionBase: 75,
    shelfLifeDays: { fridge: [3, 7] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Mushrooms (292)' } },
    salesUnits: [{ label: '1봉', quantity: 1, unit: '봉', price: 990 }],
  },
  {
    id: 'garlic', name: '마늘', aliases: ['깐마늘', '다진마늘'], category: '채소', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 봉: 200, 개: 5 }, avgPortionBase: 10,
    shelfLifeDays: { fridge: [3, 14], freezer: [30, 30] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Garlic (285)' }, freezer: { sourceId: 'W-01', item: 'Garlic (285)' } },
    salesUnits: [{ label: '200g', quantity: 200, unit: 'g', price: 3980 }],
  },
  {
    id: 'beef', name: '소고기 불고기용', aliases: ['소고기', '불고기'], category: '육류', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: {}, avgPortionBase: 150,
    shelfLifeDays: { fridge: [1, 2], freezer: [90, 180] },
    shelfLifeSource: { fridge: { sourceId: 'W-02', item: 'Stew meats · steaks' }, freezer: { sourceId: 'W-02', item: 'Stew meats · steaks' } },
    salesUnits: [{ label: '500g', quantity: 500, unit: 'g', price: 14900 }],
  },
  {
    id: 'bean_sprouts', name: '콩나물', aliases: ['숙주'], category: '채소', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 봉: 300 }, avgPortionBase: 100,
    shelfLifeDays: { fridge: [3, 5] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Bean sprouts (549)' } },
    salesUnits: [{ label: '1봉', quantity: 1, unit: '봉', price: 1280 }],
  },
  {
    id: 'shrimp', name: '새우', aliases: ['냉동새우', '칵테일새우'], category: '수산물', defaultStorage: 'freezer',
    baseUnit: 'g', unitToBase: { 봉: 300 }, avgPortionBase: 100,
    shelfLifeDays: { freezer: [90, 180], fridge: [1, 2] },
    shelfLifeSource: { freezer: { sourceId: 'W-02', item: 'Fresh shrimp' }, fridge: { sourceId: 'W-02', item: 'Fresh shrimp' } },
    salesUnits: [{ label: '1봉', quantity: 1, unit: '봉', price: 8980 }],
  },
  {
    id: 'cheese', name: '슬라이스 치즈', aliases: ['치즈'], category: '유제품·알', defaultStorage: 'fridge',
    baseUnit: 'ea', unitToBase: { 봉: 10 }, avgPortionBase: 1,
    shelfLifeDays: { fridge: [21, 28] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Processed cheese slices (6)' } },
    salesUnits: [{ label: '10매', quantity: 10, unit: '개', price: 3480 }],
  },
  {
    id: 'tuna', name: '참치캔', aliases: ['참치', '통조림 참치'], category: '가공식품', defaultStorage: 'room',
    baseUnit: 'ea', unitToBase: {}, avgPortionBase: 1,
    shelfLifeDays: { room: [365, 730] },
    shelfLifeSource: { room: { sourceId: 'W-01', item: 'Canned tuna (618)' } },
    salesUnits: [{ label: '4캔', quantity: 4, unit: '개', price: 7980 }],
  },
  {
    id: 'bacon', name: '베이컨', aliases: ['베이컨 슬라이스'], category: '가공식품', defaultStorage: 'fridge',
    baseUnit: 'g', unitToBase: { 봉: 250 }, avgPortionBase: 50,
    shelfLifeDays: { fridge: [7, 7], freezer: [30, 30] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Bacon (79)' }, freezer: { sourceId: 'W-01', item: 'Bacon (79)' } },
    salesUnits: [{ label: '1봉', quantity: 1, unit: '봉', price: 6480 }],
  },
  {
    id: 'cucumber', name: '오이', aliases: ['백오이', '취청오이'], category: '채소', defaultStorage: 'fridge',
    baseUnit: 'ea', unitToBase: { 봉: 3 }, avgPortionBase: 0.5,
    shelfLifeDays: { fridge: [4, 6] },
    shelfLifeSource: { fridge: { sourceId: 'W-01', item: 'Cucumbers (283)' } },
    salesUnits: [{ label: '3개', quantity: 3, unit: '개', price: 2980 }],
  },
];

const BY_ID = new Map(INGREDIENTS.map((i) => [i.id, i]));

export function getIngredient(id: string | null | undefined): Ingredient | undefined {
  return id ? BY_ID.get(id) : undefined;
}

export function normalizeName(s: string): string {
  return s.replace(/\s+/g, '').toLowerCase();
}

/** 정식 이름이 같은 재료. 별칭은 맞추지 않는다 — '파'가 대파로 정해지지 않게 (REQ-031 · 결정 I4) */
export function findIngredientByName(name: string): Ingredient | undefined {
  const n = normalizeName(name);
  return n ? INGREDIENTS.find((i) => normalizeName(i.name) === n) : undefined;
}

/** 이름 · 별칭이 정확히 같은 재료 (재고 등록 화면) */
export function findExactIngredient(name: string): Ingredient | undefined {
  const n = normalizeName(name);
  if (!n) return undefined;
  return INGREDIENTS.find((i) => normalizeName(i.name) === n || i.aliases.some((a) => normalizeName(a) === n));
}
