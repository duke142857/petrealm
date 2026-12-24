import assert from "node:assert/strict";
import type { Pet } from "./schema";
import {
  buildCommandCards,
  isCommandUnlocked,
  runCommand,
  COMMAND_CATALOG,
} from "./commands";

const base = {
  name_cognition: 85,
  command_proficiency: { sit: 55, come: 70 },
  mood: 50,
  cognition_peak: 85,
  flags: { dizzy_tier: "none" },
  status: "healthy",
} as unknown as Pet;

assert.equal(isCommandUnlocked(base, COMMAND_CATALOG[0]), true);
assert.equal(isCommandUnlocked(base, COMMAND_CATALOG[2]), true);

const low = { ...base, name_cognition: 40 } as Pet;
const locked = runCommand(low, "come");
assert.equal(locked.outcome, "locked");

const ok = runCommand(base, "shake");
assert.equal(ok.outcome, "success");
assert.ok((ok.pet.command_proficiency.shake ?? 0) >= 4);

const cards = buildCommandCards(base);
assert.equal(cards.length, 6);
assert.equal(cards.find((c) => c.id === "roll")?.unlocked, false);

console.log("commands.test ok");