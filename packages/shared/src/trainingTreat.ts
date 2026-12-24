import { ymdForOffset } from "./mealPlan";

export const TRAINING_SNACK_SKU = "training_snack";
export const FREE_TREATS_PER_DAY = 3;

export type TreatKind = "snack" | "free" | "none";

export type TrainRewardTier = "ok" | "good" | "great";

export interface TrainingTreatState {
  day: string;
  used: number;
}

export function readTrainingTreatState(
  ambient: Record<string, unknown> | undefined,
  now: Date,
  timezone_offset_min: number,
): TrainingTreatState {
  const day = ymdForOffset(now, timezone_offset_min);
  const rawDay = ambient?.training_treat_day;
  const rawUsed = ambient?.training_treat_free_used;
  if (rawDay === day && typeof rawUsed === "number") {
    return { day, used: Math.max(0, rawUsed) };
  }
  return { day, used: 0 };
}

export function freeTreatsRemaining(state: TrainingTreatState): number {
  return Math.max(0, FREE_TREATS_PER_DAY - state.used);
}

/** 占用一次「今日免零食额度」（实物零食不够时的口头+小块奖励） */
export function consumeFreeTreatSlot(
  ambient: Record<string, unknown>,
  now: Date,
  timezone_offset_min: number,
): { ambient: Record<string, unknown>; ok: boolean } {
  const state = readTrainingTreatState(ambient, now, timezone_offset_min);
  if (freeTreatsRemaining(state) <= 0) {
    return { ambient, ok: false };
  }
  return {
    ambient: {
      ...ambient,
      training_treat_day: state.day,
      training_treat_free_used: state.used + 1,
    },
    ok: true,
  };
}

/** 照进现实：健康、心情好、练得多 → 更容易「做得好」拿大奖 */
export function rollTrainRewardTier(input: {
  mood: number;
  proficiency_before: number;
  with_treat: boolean;
}): TrainRewardTier {
  if (!input.with_treat) {
    return "ok";
  }
  let pGreat = 0.1;
  let pGood = 0.38;
  if (input.mood >= 65) {
    pGreat += 0.07;
  }
  if (input.mood >= 80) {
    pGood += 0.08;
  }
  if (input.proficiency_before >= 40) {
    pGreat += 0.06;
  }
  if (input.proficiency_before >= 70) {
    pGreat += 0.08;
    pGood += 0.1;
  }
  const r = Math.random();
  if (r < pGreat) {
    return "great";
  }
  if (r < pGreat + pGood) {
    return "good";
  }
  return "ok";
}

const PROF_WITH_TREAT: Record<TrainRewardTier, number> = {
  ok: 5,
  good: 7,
  great: 10,
};

const MOOD_WITH_TREAT: Record<TrainRewardTier, number> = {
  ok: 3,
  good: 5,
  great: 8,
};

const PROF_FREE_TREAT: Record<TrainRewardTier, number> = {
  ok: 4,
  good: 6,
  great: 7,
};

const MOOD_FREE_TREAT: Record<TrainRewardTier, number> = {
  ok: 2,
  good: 3,
  great: 4,
};

export function rewardCopyZh(tier: TrainRewardTier, kind: TreatKind): string {
  if (kind === "none") {
    return "练了一次，口头表扬";
  }
  if (tier === "great") {
    return kind === "snack" ? "做得真好！奖一大块零食" : "做得真好！今日奖励额度+1";
  }
  if (tier === "good") {
    return kind === "snack" ? "对了，奖一块零食" : "对了，奖一小口";
  }
  return kind === "snack" ? "做对了，零食+1" : "做对了，口头鼓励";
}

export function snackQuantityInInventory(
  rows: { item_sku: string; quantity: number }[],
): number {
  return rows
    .filter((r) => r.item_sku === TRAINING_SNACK_SKU)
    .reduce((sum, r) => sum + r.quantity, 0);
}

export function canAffordRewardTreat(
  snack_qty: number,
  ambient: Record<string, unknown> | undefined,
  now: Date,
  timezone_offset_min: number,
): boolean {
  if (snack_qty > 0) {
    return true;
  }
  return freeTreatsRemaining(
    readTrainingTreatState(ambient, now, timezone_offset_min),
  ) > 0;
}

export function deltasForTrainReward(
  tier: TrainRewardTier,
  kind: TreatKind,
  proficiency_before: number,
  petSick: boolean,
): { proficiency: number; mood: number; cognition: number } {
  let proficiency: number;
  let mood: number;
  if (kind === "snack") {
    proficiency = PROF_WITH_TREAT[tier];
    mood = MOOD_WITH_TREAT[tier];
  } else if (kind === "free") {
    proficiency = PROF_FREE_TREAT[tier];
    mood = MOOD_FREE_TREAT[tier];
  } else {
    proficiency = proficiency_before >= 95 ? 1 : 4;
    mood = 2;
  }
  if (proficiency_before >= 95) {
    proficiency = Math.min(proficiency, 2);
  }
  if (petSick) {
    proficiency = Math.max(2, Math.floor(proficiency / 2));
    mood = Math.max(1, Math.floor(mood / 2));
  }
  const cognition = kind === "none" ? 0.5 : tier === "great" ? 1 : 0.75;
  return { proficiency, mood, cognition };
}