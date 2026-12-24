/** 与 packages/shared/src/commands.ts COMMAND_CATALOG 保持同步 */
const COMMAND_CATALOG = [
  { id: "come", label_zh: "唤回", cognition_min: 50 },
  { id: "sit", label_zh: "坐下", cognition_min: 80 },
  {
    id: "shake",
    label_zh: "握手",
    cognition_min: 80,
    requires: [{ command: "sit", proficiency_min: 40 }],
  },
  {
    id: "down",
    label_zh: "趴下",
    cognition_min: 80,
    requires: [{ command: "sit", proficiency_min: 50 }],
  },
  {
    id: "roll",
    label_zh: "翻滚",
    cognition_min: 100,
    requires: [{ command: "down", proficiency_min: 60 }],
  },
  {
    id: "fetch",
    label_zh: "捡回",
    cognition_min: 100,
    requires: [{ command: "come", proficiency_min: 60 }],
  },
];

function proficiencyOf(pet, id) {
  return Math.min(100, Math.max(0, (pet.command_proficiency || {})[id] || 0));
}

function labelOf(id) {
  const hit = COMMAND_CATALOG.find((c) => c.id === id);
  return hit ? hit.label_zh : id;
}

function isUnlocked(pet, def) {
  if ((pet.name_cognition || 0) < def.cognition_min) {
    return false;
  }
  if (def.requires) {
    for (let i = 0; i < def.requires.length; i++) {
      const r = def.requires[i];
      if (proficiencyOf(pet, r.command) < r.proficiency_min) {
        return false;
      }
    }
  }
  return true;
}

function hintZh(pet, def) {
  if ((pet.name_cognition || 0) < def.cognition_min) {
    return `熟悉度 ${Math.floor(pet.name_cognition || 0)}%，需 ${def.cognition_min}%`;
  }
  if (def.requires) {
    for (let i = 0; i < def.requires.length; i++) {
      const r = def.requires[i];
      const have = proficiencyOf(pet, r.command);
      if (have < r.proficiency_min) {
        return `先把「${labelOf(r.command)}」练到 ${r.proficiency_min}%（当前 ${Math.floor(have)}%）`;
      }
    }
  }
  return "";
}

function buildCommandCards(pet) {
  if (!pet) {
    return [];
  }
  return COMMAND_CATALOG.map((def) => {
    const proficiency = proficiencyOf(pet, def.id);
    const unlocked = isUnlocked(pet, def);
    return {
      id: def.id,
      label_zh: def.label_zh,
      proficiency,
      unlocked,
      hint_zh: unlocked ? "" : hintZh(pet, def),
      mastered: proficiency >= 100,
    };
  });
}

module.exports = { buildCommandCards, COMMAND_CATALOG };