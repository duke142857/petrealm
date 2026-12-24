import {
  HUNGER_FEED_DELTA,
  HUNGER_MAX,
  MOOD_FEED_BONUS,
  THIRST_AFTER_MEAL_DELTA,
  THIRST_AFTER_MEAL_MIN,
  THIRST_MAX,
  WATER_BOWL_MAX_LEVEL,
  WATER_BOWL_MEAL_DELTA,
} from "./constants";
import type { FeedSource, Pet } from "./schema";

export interface FeedResult {
  pet: Pet;
  auto_drink: boolean;
}

// 成功加粮 -> hunger 上升 -> 饭后自动喝水链 (5.13)
// 重病时饮水链可缩短，MVP 先统一双次补水逻辑
export function applyFeed(pet: Pet, _source: FeedSource): FeedResult {
  const next: Pet = { ...pet, flags: { ...pet.flags } };

  next.hunger = clamp(next.hunger + HUNGER_FEED_DELTA, 0, HUNGER_MAX);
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

  return { pet: next, auto_drink: true };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}