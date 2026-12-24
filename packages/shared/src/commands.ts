import type { Pet } from "./schema";

/** PRD 5.3 口令 id（语音 / 按钮 / 训练块统一） */
export type CommandId = "come" | "sit" | "shake" | "down" | "roll" | "fetch";

export interface CommandDef {
  id: CommandId;
  label_zh: string;
  cognition_min: number;
  requires?: { command: CommandId; proficiency_min: number }[];
}

/** 解锁顺序：唤回 → 坐 → 握手/趴下 → 翻滚/捡回 */
export const COMMAND_CATALOG: CommandDef[] = [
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

const PROFICIENCY_MAX = 100;
const COGNITION_PER_SUCCESS = 0.5;

export function commandDef(id: string): CommandDef | undefined {
  return COMMAND_CATALOG.find((c) => c.id === id);
}

export function proficiencyOf(pet: Pet, id: CommandId): number {
  const v = pet.command_proficiency[id] ?? 0;
  return Math.min(PROFICIENCY_MAX, Math.max(0, v));
}

export function isCommandUnlocked(pet: Pet, def: CommandDef): boolean {
  if (pet.name_cognition < def.cognition_min) {
    return false;
  }
  if (def.requires) {
    for (const r of def.requires) {
      if (proficiencyOf(pet, r.command) < r.proficiency_min) {
        return false;
      }
    }
  }
  return true;
}

function labelOf(id: CommandId): string {
  return commandDef(id)?.label_zh ?? id;
}

export function unlockHintZh(pet: Pet, def: CommandDef): string {
  if (pet.name_cognition < def.cognition_min) {
    return `熟悉度 ${Math.floor(pet.name_cognition)}%，需 ${def.cognition_min}%`;
  }
  if (def.requires) {
    for (const r of def.requires) {
      const have = proficiencyOf(pet, r.command);
      if (have < r.proficiency_min) {
        return `先把「${labelOf(r.command)}」练到 ${r.proficiency_min}%（当前 ${Math.floor(have)}%）`;
      }
    }
  }
  return "";
}

export interface CommandCard {
  id: CommandId;
  label_zh: string;
  proficiency: number;
  unlocked: boolean;
  hint_zh: string;
  mastered: boolean;
}

export function buildCommandCards(pet: Pet): CommandCard[] {
  return COMMAND_CATALOG.map((def) => {
    const proficiency = proficiencyOf(pet, def.id);
    const unlocked = isCommandUnlocked(pet, def);
    return {
      id: def.id,
      label_zh: def.label_zh,
      proficiency,
      unlocked,
      hint_zh: unlocked ? "" : unlockHintZh(pet, def),
      mastered: proficiency >= PROFICIENCY_MAX,
    };
  });
}

export function listUnlockedCommands(pet: Pet): CommandId[] {
  return COMMAND_CATALOG.filter((d) => isCommandUnlocked(pet, d)).map(
    (d) => d.id,
  );
}

function petUnresponsive(pet: Pet): boolean {
  const dizzy = pet.flags.dizzy_tier;
  if (dizzy === "severe" || dizzy === "moderate") {
    return true;
  }
  if (pet.status === "sick_severe" || pet.status === "dead") {
    return true;
  }
  return false;
}

function proficiencyGain(pet: Pet, current: number): number {
  if (current >= 95) {
    return 1;
  }
  if (
    pet.status === "sick_mild" ||
    pet.status === "sick_severe" ||
    pet.status === "recovering"
  ) {
    return 2;
  }
  return 4;
}

export type CommandOutcome = "success" | "locked" | "unresponsive" | "unknown";

export function runCommand(
  pet: Pet,
  command: string,
  opts?: { training_boost?: boolean },
): { pet: Pet; outcome: CommandOutcome } {
  const def = commandDef(command);
  if (!def) {
    return { pet, outcome: "unknown" };
  }
  if (petUnresponsive(pet)) {
    return { pet, outcome: "unresponsive" };
  }
  if (!isCommandUnlocked(pet, def)) {
    return { pet, outcome: "locked" };
  }
  const command_proficiency = { ...pet.command_proficiency };
  const prev = proficiencyOf(pet, def.id);
  let delta = proficiencyGain(pet, prev);
  if (opts?.training_boost) {
    delta = Math.min(PROFICIENCY_MAX - prev, delta + 2);
  }
  command_proficiency[def.id] = Math.min(PROFICIENCY_MAX, prev + delta);
  const mood = Math.min(100, pet.mood + 2);
  const name_cognition = Math.min(100, pet.name_cognition + COGNITION_PER_SUCCESS);
  const cognition_peak = Math.max(pet.cognition_peak, name_cognition);
  return {
    pet: {
      ...pet,
      command_proficiency,
      mood,
      name_cognition,
      cognition_peak,
    },
    outcome: "success",
  };
}