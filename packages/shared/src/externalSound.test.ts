import assert from "node:assert/strict";
import { resolveExternalSoundVocal } from "./externalSound";

const evt = { kind: "external_unfamiliar" as const, confidence: 0.8 };

const dog = resolveExternalSoundVocal("dog", evt);
assert.equal(dog.vocal, "vocal_bark_alert");

const cat = resolveExternalSoundVocal("cat", evt);
assert.equal(cat.vocal, null);
assert.ok(cat.animation.includes("ears"));

console.log("externalSound.test ok");