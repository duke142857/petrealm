import type { Pet } from "./schema";
import { defaultLifespanCap } from "./aging";
import { defaultNutritionCare } from "./nutrition";

export function patchPetLegacy(pet: Pet): Pet {
  const next = { ...pet };
  if (next.transfer_count === undefined) {
    next.transfer_count = 0;
  }
  if (next.cooldown_until === undefined) {
    next.cooldown_until = null;
  }
  if (next.lifespan_cap_days === undefined) {
    next.lifespan_cap_days = defaultLifespanCap(next.species, next.breed);
  }
  if (next.care_score === undefined) {
    next.care_score = 70;
  }
  if (next.portrait_url === undefined) {
    next.portrait_url = null;
  }
  if (!next.nutrition_care) {
    next.nutrition_care = defaultNutritionCare();
  }
  return next;
}