import assert from "node:assert/strict";
import { computeRhythm } from "./rhythm";
import type { Pet } from "./schema";

const pet = { status: "healthy" } as Pet;
const solar = {
  sunrise_local: "06:00",
  sunset_local: "18:00",
};

const noon = computeRhythm({
  now: new Date("2026-06-15T04:00:00.000Z"),
  offsetMin: 480,
  pet,
  weather: { temp_c: 20, icon: "sun", fetched_at: "", ...solar },
});
assert.equal(noon.phase, "day");
assert.equal(noon.backlight_on, false);

const eve = computeRhythm({
  now: new Date("2026-06-15T12:00:00.000Z"),
  offsetMin: 480,
  pet,
  weather: { temp_c: 20, icon: "sun", fetched_at: "", ...solar },
});
assert.equal(eve.phase, "evening");
assert.equal(eve.backlight_on, true);

const late = computeRhythm({
  now: new Date("2026-06-15T14:30:00.000Z"),
  offsetMin: 480,
  pet,
  weather: { temp_c: 20, icon: "sun", fetched_at: "", ...solar },
});
assert.equal(late.phase, "sleep");
assert.equal(late.backlight_on, false);

const manual = computeRhythm({
  now: new Date("2026-06-15T04:00:00.000Z"),
  offsetMin: 480,
  pet,
  weather: { temp_c: 20, icon: "sun", fetched_at: "", ...solar },
  ambient_config: {
    light_override: "on",
    light_override_until: "2099-01-01T00:00:00.000Z",
  },
});
assert.equal(manual.backlight_on, true);

console.log("rhythm.test ok");