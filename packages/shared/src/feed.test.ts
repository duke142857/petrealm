import assert from "node:assert/strict";
import { applyFeed, FeedRejectedError } from "./feed";
import { assessFeed, ymdForOffset } from "./mealPlan";
import type { Pet } from "./schema";

const base: Pet = {
  pet_id: "pet_test",
  species: "dog",
  breed: "corgi",
  entitlement: "breed_sku",
  entitlement_ref: "ord_1",
  name: "豆豆",
  aliases: [],
  real_age: "juvenile",
  age_days: 0,
  health: 100,
  hunger: 40,
  thirst: 50,
  water_bowl_level: 1,
  hygiene: 80,
  litter_fill: 0,
  litter_stock: 0,
  shed_accum: 0,
  waste_pending: 0,
  mood: 70,
  status: "healthy",
  sick_days: 0,
  name_cognition: 5,
  cognition_peak: 5,
  command_proficiency: {},
  outfit: {},
  outfit_warmth: 0,
  severe_unmed_days: 0,
  status_streak_days: 0,
  hunger_low_hours: 0,
  pending_death_cause: "none",
  feed_count: 0,
  owner_id: "acc_1",
  birthday_mmdd: "01-01",
  created_at: new Date().toISOString(),
  transfer_count: 0,
  cooldown_until: null,
  lifespan_cap_days: 420,
  care_score: 70,
  portrait_url: null,
  flags: {},
};

const result = applyFeed(base, "app");
assert.ok(result.pet.hunger > base.hunger);
assert.ok(result.pet.thirst >= 80);
assert.equal(result.auto_drink, true);

const adult: Pet = { ...base, real_age: "adult", feed_count: 2, hunger: 90 };
assert.throws(() => assessFeed(adult, new Date()), FeedRejectedError);

const now = new Date();
const adultFedOnce: Pet = {
  ...base,
  real_age: "adult",
  feed_count: 1,
  hunger: 50,
  flags: {
    meal_day: ymdForOffset(now, 480),
    meals_today: 1,
    last_meal_at: now.toISOString(),
  },
};
assert.throws(() => assessFeed(adultFedOnce, now), (e: unknown) => {
  return e instanceof FeedRejectedError && e.code === "meal_too_soon";
});

console.log("feed.test ok");