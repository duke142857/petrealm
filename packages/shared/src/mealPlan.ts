import type { Pet, RealAge } from "./schema";

export interface MealPlan {
  max_meals_per_day: number;
  min_hours_between_meals: number;
  portion_hunger_delta: number;
  /** 高于此且非饥饿告警 → 拒喂（5.11.3） */
  satiety_reject_above: number;
}

export class FeedRejectedError extends Error {
  code: string;

  constructor(code: string) {
    super(code);
    this.name = "FeedRejectedError";
    this.code = code;
  }
}

/** PRD 5.11.3：幼少多餐，成年约两餐+合理份量 */
export function mealPlanForAge(real_age: RealAge): MealPlan {
  if (real_age === "juvenile" || real_age === "young") {
    return {
      max_meals_per_day: 4,
      min_hours_between_meals: 2,
      portion_hunger_delta: 18,
      satiety_reject_above: 88,
    };
  }
  return {
    max_meals_per_day: 2,
    min_hours_between_meals: 4.5,
    portion_hunger_delta: 25,
    satiety_reject_above: 85,
  };
}

export function ymdForOffset(now: Date, timezone_offset_min: number): string {
  const shifted = new Date(now.getTime() + timezone_offset_min * 60_000);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function hoursSince(iso: string | undefined, now: Date): number {
  if (!iso) {
    return Number.POSITIVE_INFINITY;
  }
  return (now.getTime() - new Date(iso).getTime()) / 3_600_000;
}

export function assessFeed(
  pet: Pet,
  now: Date,
  timezone_offset_min = 480,
): { plan: MealPlan; hunger_delta: number; snack_override: boolean } {
  const plan = mealPlanForAge(pet.real_age);
  const day = ymdForOffset(now, timezone_offset_min);
  const flags = { ...pet.flags };
  if (flags.meal_day !== day) {
    flags.meal_day = day;
    flags.meals_today = 0;
  }
  const meals_today = flags.meals_today ?? 0;

  if (pet.feed_count === 0) {
    return { plan, hunger_delta: plan.portion_hunger_delta, snack_override: false };
  }

  const hungry = pet.hunger < 25 || pet.flags.hunger_alert === true;
  if (pet.hunger >= plan.satiety_reject_above && !hungry) {
    throw new FeedRejectedError("pet_already_full");
  }

  if (meals_today >= plan.max_meals_per_day) {
    if (!hungry) {
      throw new FeedRejectedError("meal_daily_limit");
    }
  }

  const since = hoursSince(flags.last_meal_at, now);
  if (since < plan.min_hours_between_meals) {
    if (!hungry) {
      throw new FeedRejectedError("meal_too_soon");
    }
  }

  const snack_override =
    hungry &&
    (meals_today >= plan.max_meals_per_day ||
      since < plan.min_hours_between_meals);
  const hunger_delta = snack_override
    ? Math.min(plan.portion_hunger_delta, 12)
    : plan.portion_hunger_delta;

  return { plan, hunger_delta, snack_override };
}

export interface MealStatusCard {
  meals_today: number;
  max_meals_per_day: number;
  next_meal_hint_at: string | null;
  summary_zh: string;
}

export function buildMealStatusCard(
  pet: Pet,
  now: Date,
  timezone_offset_min = 480,
): MealStatusCard {
  const plan = mealPlanForAge(pet.real_age);
  const day = ymdForOffset(now, timezone_offset_min);
  const flags = { ...pet.flags };
  if (flags.meal_day !== day) {
    flags.meals_today = 0;
  }
  const meals_today = flags.meals_today ?? 0;
  let next_meal_hint_at: string | null = null;
  if (flags.last_meal_at && meals_today < plan.max_meals_per_day) {
    const nextMs =
      new Date(flags.last_meal_at).getTime() +
      plan.min_hours_between_meals * 3_600_000;
    if (nextMs > now.getTime()) {
      next_meal_hint_at = new Date(nextMs).toISOString();
    }
  }
  let summary_zh = `今日 ${meals_today}/${plan.max_meals_per_day} 餐`;
  if (next_meal_hint_at) {
    const hint = formatLocalTime(next_meal_hint_at, timezone_offset_min);
    summary_zh += ` · 下一餐约 ${hint}`;
  } else if (meals_today >= plan.max_meals_per_day) {
    summary_zh += " · 正餐已满";
  } else if (pet.hunger >= plan.satiety_reject_above) {
    summary_zh += " · 现在挺饱";
  }
  return {
    meals_today,
    max_meals_per_day: plan.max_meals_per_day,
    next_meal_hint_at,
    summary_zh,
  };
}

function formatLocalTime(iso: string, offset_min: number): string {
  const d = new Date(new Date(iso).getTime() + offset_min * 60_000);
  const h = String(d.getUTCHours()).padStart(2, "0");
  const m = String(d.getUTCMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

export function mealFlagsAfterFeed(
  pet: Pet,
  now: Date,
  timezone_offset_min: number,
): Pet["flags"] {
  const day = ymdForOffset(now, timezone_offset_min);
  const flags = { ...pet.flags };
  if (flags.meal_day !== day) {
    flags.meal_day = day;
    flags.meals_today = 0;
  }
  flags.meals_today = (flags.meals_today ?? 0) + 1;
  flags.last_meal_at = now.toISOString();
  return flags;
}