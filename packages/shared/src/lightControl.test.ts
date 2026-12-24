import assert from "node:assert/strict";
import { applyLightOverride, applyBedtimeHour } from "./lightControl";

const t0 = new Date("2026-06-15T12:00:00.000Z");
const on = applyLightOverride({}, "on", t0);
assert.equal(on.light_override, "on");
assert.ok(typeof on.light_override_until === "string");

const off = applyLightOverride(on, "auto", t0);
assert.equal(off.light_override, "auto");
assert.equal(off.light_override_until, undefined);

const bed = applyBedtimeHour({}, 21);
assert.equal(bed.bedtime_hour, 21);

console.log("lightControl.test ok");