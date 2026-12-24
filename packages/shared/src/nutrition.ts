import type { NutritionCare, Pet } from "./schema";
import type { FoodNutritionEffects } from "./petFoodCatalog";

const CARE_MAX = 100;
const CARE_MIN = 20;

export function defaultNutritionCare(): NutritionCare {
  return { coat: 45, bone: 45, muscle: 45 };
}

export function ensureNutritionCare(pet: Pet): NutritionCare {
  return pet.nutrition_care ?? defaultNutritionCare();
}

export function applyNutritionEffects(
  pet: Pet,
  effects: FoodNutritionEffects,
): Pet {
  if (!effects.coat && !effects.bone && !effects.muscle) {
    return pet;
  }
  const base = ensureNutritionCare(pet);
  const next: NutritionCare = {
    coat: clampCare(base.coat + (effects.coat ?? 0)),
    bone: clampCare(base.bone + (effects.bone ?? 0)),
    muscle: clampCare(base.muscle + (effects.muscle ?? 0)),
  };
  let health = pet.health;
  if (effects.health_bonus) {
    health = Math.min(100, health + effects.health_bonus);
  }
  return { ...pet, nutrition_care: next, health };
}

function clampCare(v: number): number {
  return Math.min(CARE_MAX, Math.max(CARE_MIN, v));
}

export function nutritionCareSummaryZh(care: NutritionCare): string {
  return `毛发 ${Math.floor(care.coat)} · 骨骼 ${Math.floor(care.bone)} · 体态 ${Math.floor(care.muscle)}`;
}

/** 日然缓降，督促持续好粮或护理 */
export function tickNutritionCare(pet: Pet, days = 1): Pet {
  const base = ensureNutritionCare(pet);
  const decay = 0.4 * days;
  return {
    ...pet,
    nutrition_care: {
      coat: clampCare(base.coat - decay),
      bone: clampCare(base.bone - decay),
      muscle: clampCare(base.muscle - decay),
    },
  };
}