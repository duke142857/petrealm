import assert from "node:assert/strict";
import {
  canAffordRewardTreat,
  consumeFreeTreatSlot,
  deltasForTrainReward,
  freeTreatsRemaining,
  readTrainingTreatState,
} from "./trainingTreat";

const now = new Date("2026-06-15T04:00:00.000Z");
const tz = 480;
assert.equal(canAffordRewardTreat(0, {}, now, tz), true);

const slot = consumeFreeTreatSlot({}, now, tz);
assert.equal(slot.ok, true);
assert.equal(freeTreatsRemaining(readTrainingTreatState(slot.ambient, now, tz)), 2);

const d = deltasForTrainReward("great", "snack", 10, false);
assert.ok(d.proficiency >= 8);

console.log("trainingTreat.test ok");