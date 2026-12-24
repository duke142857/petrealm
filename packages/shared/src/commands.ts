import type { Pet } from "./schema";

const CMD_THRESHOLDS: Record<string, number> = {
  come: 50,
  sit: 80,
  shake: 80,
};

export function listUnlockedCommands(pet: Pet): string[] {
  const out: string[] = [];
  if (pet.name_cognition >= CMD_THRESHOLDS.come) {
    out.push("come");
  }
  if (pet.name_cognition >= CMD_THRESHOLDS.sit) {
    out.push("sit", "shake");
  }
  return out;
}

export function runCommand(pet: Pet, command: string): Pet {
  const dizzy = pet.flags.dizzy_tier;
  if (dizzy === "severe" || dizzy === "moderate") {
    return pet;
  }
  const unlocked = listUnlockedCommands(pet);
  if (!unlocked.includes(command)) {
    return pet;
  }
  const command_proficiency = { ...pet.command_proficiency };
  const prev = command_proficiency[command] ?? 0;
  command_proficiency[command] = Math.min(100, prev + 4);
  const mood = Math.min(100, pet.mood + 2);
  const name_cognition = Math.min(100, pet.name_cognition + 0.5);
  const cognition_peak = Math.max(pet.cognition_peak, name_cognition);
  return {
    ...pet,
    command_proficiency,
    mood,
    name_cognition,
    cognition_peak,
  };
}