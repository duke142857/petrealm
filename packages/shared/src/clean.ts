import { MOOD_CLEAN_FULL_CAP } from "./constants";
import type { CleanMode, Pet, Species } from "./schema";

export function applyClean(pet: Pet, mode: CleanMode): Pet {
  const next: Pet = { ...pet, flags: { ...pet.flags } };

  if (mode === "litter") {
    if (pet.species !== "cat") {
      return pet;
    }
    next.litter_fill = 0;
    next.waste_pending = Math.max(0, next.waste_pending - 1);
    return bumpMood(next, 2);
  }

  if (mode === "shed") {
    next.shed_accum = 0;
    next.hygiene = clamp(next.hygiene + 30, 0, 100);
    return bumpMood(next, 2);
  }

  // full -> 5.21.3 全套
  next.hygiene = 100;
  next.shed_accum = 0;
  next.waste_pending = 0;
  if (next.species === "cat") {
    next.litter_fill = 0;
  }
  return bumpMood(next, MOOD_CLEAN_FULL_CAP);
}

function bumpMood(pet: Pet, delta: number): Pet {
  return { ...pet, mood: clamp(pet.mood + delta, 0, 100) };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function canClean(pet: Pet | null): boolean {
  if (!pet || pet.status === "dead") {
    return false;
  }
  return true;
}

export function litterRelevant(species: Species): boolean {
  return species === "cat";
}