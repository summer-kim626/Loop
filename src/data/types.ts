export type BaseUnit = 'g' | 'ml' | 'ea';
export type InputUnit = 'g' | 'kg' | 'ml' | 'L' | '개' | '봉' | '망' | '단';
export type Storage = 'fridge' | 'freezer' | 'room';

export const INPUT_UNITS: InputUnit[] = ['g', 'kg', 'ml', 'L', '개', '봉', '망', '단'];

export const STORAGE_LABEL: Record<Storage, string> = {
  fridge: '냉장',
  freezer: '냉동',
  room: '실온',
};

export interface SalesUnit {
  label: string;
  quantity: number;
  unit: InputUnit;
  price?: number;
}

/** 소비기한 근거: docs/sources.md의 자료 ID와 그 자료의 항목 */
export interface ShelfLifeSource {
  sourceId: 'W-01' | 'W-02';
  item: string;
}

/** 재료 사전 항목 (정적) */
export interface Ingredient {
  id: string;
  name: string;
  aliases: string[];
  category: string;
  defaultStorage: Storage;
  baseUnit: BaseUnit;
  /** 봉 · 망 · 단 · (g 기준 재료의) 개 → 기본 단위 평균값 */
  unitToBase: Partial<Record<InputUnit, number>>;
  /** 1인 가구 평균 한 끼 사용량 (기본 단위) */
  avgPortionBase: number;
  /** 보관 방법별 소비기한 가이드 [최소, 최대] 일 */
  shelfLifeDays: Partial<Record<Storage, [number, number]>>;
  /** 보관 방법별 소비기한 근거 (REQ-128). 'unverified' = 공개 자료에서 찾지 못함 [확인 필요] */
  shelfLifeSource: Partial<Record<Storage, ShelfLifeSource | 'unverified'>>;
  salesUnits: SalesUnit[];
}

export interface Recipe {
  id: string;
  name: string;
  minutes: number;
  ingredients: { ingredientId: string; amountBase: number }[];
}

/** 재고 — 구매 건 단위 (P-06) */
export interface InventoryLot {
  id: string;
  ingredientId: string;
  quantityBase: number;
  displayLabel: string;
  purchasedAt: string;
  storage: Storage;
  expiresAt: string;
  expiryUserSet: boolean;
}

export interface Profile {
  /** 계산에 쓰지 않는다. 이전 저장 데이터 · 백업과 호환하려고 남긴다 (remove-purchase-verdict) */
  weeklyHomeMeals: number;
  allergies: string[];
  dislikes: string[];
  portionOverrides: Record<string, number>;
}

export interface ConsumptionLog {
  ingredientId: string;
  amountBase: number;
  date: string;
}

export type FailureType = 'timeout' | 'parse' | 'unknown_ingredient' | 'server';

export interface DemoSettings {
  failureEnabled: boolean;
  failureType: FailureType;
}

export const FAILURE_LABEL: Record<FailureType, string> = {
  timeout: '타임아웃',
  parse: '응답 해석 실패',
  unknown_ingredient: '재료 인식 실패',
  server: '서버 오류',
};
