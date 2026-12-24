import { defaultLifespanCap } from "./aging";
import { CAT_LITTER_STARTER } from "./constants";
import type { Pet, Species } from "./schema";

export interface CreatePetInput {
  owner_id: string;
  species: Species;
  breed: string;
  name: string;
  entitlement_ref: string;
}

export function createPetFromB1(input: CreatePetInput): Pet {
  const now = new Date().toISOString();
  const birthday_mmdd = formatMmDd(new Date());

  const base = {
    pet_id: newId("pet"),
    entitlement: "breed_sku" as const,
    entitlement_ref: input.entitlement_ref,
    name: input.name,
    aliases: [] as string[],
    real_age: "juvenile" as const,
    age_days: 0,
    health: 100,
    hunger: 50,
    thirst: 70,
    water_bowl_level: 2,
    hygiene: 90,
    litter_fill: 0,
    shed_accum: 0,
    waste_pending: 0,
    mood: 70,
    status: "healthy" as const,
    sick_days: 0,
    name_cognition: 5,
    cognition_peak: 5,
    command_proficiency: {},
    outfit: {},
    outfit_warmth: 0,
    severe_unmed_days: 0,
    status_streak_days: 0,
    hunger_low_hours: 0,
    pending_death_cause: "none" as const,
    feed_count: 0,
    owner_id: input.owner_id,
    birthday_mmdd,
    created_at: now,
    transfer_count: 0,
    cooldown_until: null,
    lifespan_cap_days: defaultLifespanCap(input.species, input.breed),
    care_score: 72,
    portrait_url: null,
    flags: {},
  };

  if (input.species === "cat") {
    return {
      ...base,
      species: "cat",
      breed: input.breed,
      litter_stock: CAT_LITTER_STARTER,
    };
  }

  return {
    ...base,
    species: "dog",
    breed: input.breed,
    litter_stock: 0,
  };
}

function formatMmDd(date: Date): string {
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${m}-${d}`;
}

function newId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rand}`;
}