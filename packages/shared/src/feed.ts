import {
  HUNGER_MAX,
  MOOD_FEED_BONUS,
  THIRST_AFTER_MEAL_DELTA,
  THIRST_AFTER_MEAL_MIN,
  THIRST_MAX,
  WATER_BOWL_MAX_LEVEL,
  WATER_BOWL_MEAL_DELTA,
} from "./constants";
import {
  assessFeed,
  FeedRejectedError,
  mealFlagsAfterFeed,
} from "./mealPlan";
import type { FeedSource, Pet } from "./schema";

export { FeedRejectedError } from "./mealPlan";

export interface FeedResult {
  pet: Pet;
  auto_drink: boolean;
  meal_snack_override?: boolean;
}

export interface FeedOptions {
  now?: Date;
  timezone_offset_min?: number;
}

// 成功加粮 -> hunger 上升 -> 饭后自动喝水链 (5.13)；份量与餐次见 5.11.3
export function applyFeed(
  pet: Pet,
  _source: FeedSource,
  options?: FeedOptions,
): FeedResult {
  const now = options?.now ?? new Date();
  const tz = options?.timezone_offset_min ?? 480;
  const { hunger_delta, snack_override } = assessFeed(pet, now, tz);

  const next: Pet = {
    ...pet,
    flags: mealFlagsAfterFeed(pet, now, tz),
  };

  next.hunger = clamp(next.hunger + hunger_delta, 0, HUNGER_MAX);
  next.mood = clamp(next.mood + MOOD_FEED_BONUS, 0, 100);
  next.feed_count = next.feed_count + 1;

  if (next.flags.hunger_alert && next.hunger >= 40) {
    next.flags.hunger_alert = false;
  }

  const thirstBoost = Math.max(
    THIRST_AFTER_MEAL_MIN,
    next.thirst + THIRST_AFTER_MEAL_DELTA,
  );
  next.thirst = clamp(thirstBoost, 0, THIRST_MAX);
  next.water_bowl_level = clamp(
    next.water_bowl_level + WATER_BOWL_MEAL_DELTA,
    0,
    WATER_BOWL_MAX_LEVEL,
  );

  return {
    pet: next,
    auto_drink: true,
    meal_snack_override: snack_override || undefined,
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}