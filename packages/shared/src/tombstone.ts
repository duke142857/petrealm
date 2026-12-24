import type { DeathCause, Pet, Tombstone } from "./schema";

export function createTombstone(pet: Pet, cause: DeathCause): Tombstone {
  const survived_days = pet.age_days;
  return {
    tombstone_id: `tmb_${pet.pet_id}`,
    pet_id: pet.pet_id,
    owner_id: pet.owner_id,
    survived_days,
    feed_count: pet.feed_count,
    cognition_peak: pet.cognition_peak,
    cause_of_death: cause,
    portrait_source: pet.portrait_url ? "uploaded" : "default",
    portrait_snapshot: pet.portrait_url,
    memorial_eligible: cause === "natural_aging",
    created_at: new Date().toISOString(),
  };
}