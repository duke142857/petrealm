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
import { applyNutritionEffects, ensureNutritionCare } from "./nutrition";
import {
  getPetFoodSku,
  isStapleFreeFeed,
  type PetFoodSku,
} from "./petFoodCatalog";
import type { FeedSource, Pet } from "./schema";

export { FeedRejectedError } from "./mealPlan";

export interface FeedResult {
  pet: Pet;
  auto_drink: boolean;
  meal_snack_override?: boolean;
  food_label_zh?: string;
  nutrition_applied?: boolean;
}

export interface FeedOptions {
  now?: Date;
  timezone_offset_min?: number;
  /** 库存扣减对应 SKU；空 = 宠·境培方主粮（仅饱腹） */
  food_sku?: string | null;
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
  const foodDef = resolveFeedFood(options?.food_sku);

  let next: Pet = {
    ...pet,
    nutrition_care: ensureNutritionCare(pet),
    flags: mealFlagsAfterFeed(pet, now, tz),
  };

  next.hunger = clamp(next.hunger + hunger_delta, 0, HUNGER_MAX);
  const moodBonus =
    MOOD_FEED_BONUS + (foodDef?.effects.mood_bonus ?? 0);
  next.mood = clamp(next.mood + moodBonus, 0, 100);

  let nutrition_applied = false;
  if (foodDef && !isStapleFreeFeed(foodDef.sku)) {
    next = applyNutritionEffects(next, foodDef.effects);
    nutrition_applied = Boolean(
      foodDef.effects.coat || foodDef.effects.bone || foodDef.effects.muscle,
    );
  }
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
    food_label_zh: foodDef
      ? `${foodDef.brand_zh} ${foodDef.product_zh}`
      : "宠·境培方主粮",
    nutrition_applied: nutrition_applied || undefined,
  };
}

function resolveFeedFood(sku?: string | null): PetFoodSku | undefined {
  if (!sku) {
    return getPetFoodSku("food_petrealm_staple");
  }
  return getPetFoodSku(sku);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}