import type { Pet, RealAge, Species } from "./schema";
import type { RemoteGameConfig } from "./schema";

const AGE_THRESHOLDS: Record<RealAge, number> = {
  juvenile: 0,
  young: 90,
  adult: 365,
  senior: 2555,
  geriatric: 4380,
};

export function defaultLifespanCap(species: Species, _breed: string): number {
  const baseYears = species === "cat" ? 16 : 14;
  return Math.floor((baseYears * 365) / 12);
}

export function petDaysPerRealDay(life_scale: number): number {
  return life_scale;
}

export function advancePetAge(pet: Pet, life_scale: number): Pet {
  if (pet.status === "dead") {
    return pet;
  }
  const age_days = pet.age_days + petDaysPerRealDay(life_scale);
  const real_age = stageForAgeDays(age_days);
  return { ...pet, age_days, real_age };
}

export function stageForAgeDays(age_days: number): RealAge {
  if (age_days >= AGE_THRESHOLDS.geriatric) {
    return "geriatric";
  }
  if (age_days >= AGE_THRESHOLDS.senior) {
    return "senior";
  }
  if (age_days >= AGE_THRESHOLDS.adult) {
    return "adult";
  }
  if (age_days >= AGE_THRESHOLDS.young) {
    return "young";
  }
  return "juvenile";
}

export function tickNaturalAging(pet: Pet, _config: RemoteGameConfig): Pet {
  if (pet.status === "dead") {
    return pet;
  }
  if (pet.age_days < pet.lifespan_cap_days * 0.85) {
    return pet;
  }
  let next = { ...pet };
  if (pet.age_days >= pet.lifespan_cap_days * 0.92) {
    next = {
      ...next,
      flags: { ...next.flags, natural_farewell: true },
      pending_death_cause: "natural_aging",
    };
  }
  if (pet.age_days >= pet.lifespan_cap_days) {
    next = {
      ...next,
      status: "dead",
      died_at: new Date().toISOString(),
      pending_death_cause: "natural_aging",
    };
  }
  if (next.real_age === "senior" || next.real_age === "geriatric") {
  }
  return next;
}

export function bumpCareScore(pet: Pet, delta: number): Pet {
  return {
    ...pet,
    care_score: Math.max(0, Math.min(100, pet.care_score + delta)),
  };
}