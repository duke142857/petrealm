import type { Pet, PetStatus } from "./schema";

// 5.1.2 优先级，取更高严重度
const RANK: Record<PetStatus, number> = {
  dead: 100,
  sick_severe: 90,
  sick_moderate: 80,
  sick_mild: 70,
  recovering: 60,
  cold: 50,
  hot: 50,
  healthy: 0,
};

export function statusPriority(status: PetStatus): number {
  return RANK[status] ?? 0;
}

export function pickHigherStatus(a: PetStatus, b: PetStatus): PetStatus {
  return statusPriority(a) >= statusPriority(b) ? a : b;
}

// 用药 -> recovering
export function applyMedicine(pet: Pet): Pet {
  if (pet.status === "dead") {
    return pet;
  }
  if (
    pet.status === "sick_mild" ||
    pet.status === "sick_moderate" ||
    pet.status === "sick_severe"
  ) {
    return {
      ...pet,
      status: "recovering",
      severe_unmed_days: 0,
      status_streak_days: 0,
      health: Math.min(100, pet.health + 15),
    };
  }
  return pet;
}

// severe 有效用药日 -> sick_days 减 1 不低于 0
export function applyEffectiveMedicineDay(pet: Pet): Pet {
  return {
    ...pet,
    severe_unmed_days: 0,
    sick_days: Math.max(0, pet.sick_days - 1),
  };
}

export function advanceRecovering(pet: Pet): Pet {
  if (pet.status !== "recovering") {
    return pet;
  }
  if (pet.status_streak_days >= 2) {
    return {
      ...pet,
      status: "healthy",
      status_streak_days: 0,
      sick_days: 0,
    };
  }
  return {
    ...pet,
    status_streak_days: pet.status_streak_days + 1,
  };
}

export function escalateSick(pet: Pet): Pet {
  if (pet.status === "sick_mild" && pet.status_streak_days >= 2) {
    return {
      ...pet,
      status: "sick_moderate",
      status_streak_days: 0,
    };
  }
  if (pet.status === "sick_moderate" && pet.status_streak_days >= 2) {
    return {
      ...pet,
      status: "sick_severe",
      status_streak_days: 0,
      severe_unmed_days: 0,
    };
  }
  return {
    ...pet,
    status_streak_days: pet.status_streak_days + 1,
  };
}

export function tickSevereNeglect(pet: Pet): Pet {
  if (pet.status !== "sick_severe") {
    return pet;
  }
  const severe_unmed_days = pet.severe_unmed_days + 1;
  if (severe_unmed_days >= 7) {
    return {
      ...pet,
      status: "dead",
      pending_death_cause: "neglect" as const,
      died_at: new Date().toISOString(),
      severe_unmed_days,
    };
  }
  return { ...pet, severe_unmed_days };
}

export function enterSickMild(pet: Pet): Pet {
  if (pet.status === "dead") {
    return pet;
  }
  const status = pickHigherStatus(pet.status, "sick_mild");
  return {
    ...pet,
    status,
    status_streak_days: status === "sick_mild" ? 0 : pet.status_streak_days,
  };
}

export function applyWeatherBody(
  pet: Pet,
  feel: "cold" | "hot" | "ok",
): Pet {
  if (pet.status === "dead") {
    return pet;
  }
  if (feel === "ok") {
    if (pet.status === "cold" || pet.status === "hot") {
      return { ...pet, status: "healthy" };
    }
    return pet;
  }
  const next =
    feel === "cold"
      ? pickHigherStatus(pet.status, "cold")
      : pickHigherStatus(pet.status, "hot");
  if (next === "cold" || next === "hot") {
    return { ...pet, status: next };
  }
  return pet;
}