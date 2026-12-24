import assert from "node:assert/strict";
import { computeRhythm, localHour } from "./rhythm";
import type { Pet } from "./schema";

const pet = { status: "healthy" } as Pet;

const day = new Date("2026-06-15T04:00:00.000Z");
const dayRhythm = computeRhythm(day, 480, pet);
assert.equal(dayRhythm.phase, "day");
assert.equal(dayRhythm.backlight_on, false);

const eve = new Date("2026-06-15T12:00:00.000Z");
const eveRhythm = computeRhythm(eve, 480, pet);
assert.equal(eveRhythm.phase, "evening");
assert.equal(eveRhythm.backlight_on, true);

const sleep = new Date("2026-06-15T16:00:00.000Z");
const sleepRhythm = computeRhythm(sleep, 480, pet);
assert.equal(sleepRhythm.phase, "sleep");
assert.equal(sleepRhythm.backlight_on, false);
assert.equal(sleepRhythm.sound_muted, true);

const bright = computeRhythm(eve, 480, pet, 200);
assert.equal(bright.als_dim_active, true);
assert.equal(bright.backlight_on, false);

console.log("rhythm.test ok");