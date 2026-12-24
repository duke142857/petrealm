import type { Pet } from "./schema";

// 犬猫排泄 tick 简化，完整概率在 5.21
export function hygieneAfterMeal(pet: Pet): Pet {
  if (pet.status === "dead") {
    return pet;
  }
  const roll = Math.random();
  if (pet.species === "cat") {
    if (pet.litter_stock <= 0) {
      return {
        ...pet,
        waste_pending: pet.waste_pending + 1,
        hygiene: Math.max(0, pet.hygiene - 12),
        mood: Math.max(0, pet.mood - 3),
      };
    }
    if (roll < 0.55) {
      return {
        ...pet,
        litter_fill: Math.min(100, pet.litter_fill + 28),
        litter_stock: Math.max(0, pet.litter_stock - 1),
        waste_pending: pet.waste_pending + 1,
      };
    }
    return pet;
  }

  // 成犬未遛 -> 室内便概率升高
  const adult =
    pet.real_age === "adult" ||
    pet.real_age === "senior" ||
    pet.real_age === "geriatric";
  const walked = pet.flags.outdoor_potty_credit;
  let p = 0.35;
  if (adult && !walked) {
    p = 0.62;
  }
  if (adult && walked) {
    p = 0.12;
  }
  if (roll < p) {
    return {
      ...pet,
      waste_pending: pet.waste_pending + 1,
      hygiene: Math.max(0, pet.hygiene - 10),
    };
  }
  return pet;
}