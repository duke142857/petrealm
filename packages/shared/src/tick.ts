import { HUNGER_PER_HOUR, SIM_TICK_MINUTES } from "./constants";
import type { Pet } from "./schema";

/** 每 tick 饥饿下降，断网设备本地也应执行同一函数 */
export function applyHungerTick(pet: Pet, ticks = 1): Pet {
  if (pet.status === "dead") {
    return pet;
  }

  const hungerDrop =
    (HUNGER_PER_HOUR * SIM_TICK_MINUTES * ticks) / 60;
  const hunger = clamp(pet.hunger - hungerDrop, 0, 100);

  const flags = { ...pet.flags };
  if (hunger < 20) {
    flags.hunger_alert = true;
  }

  return { ...pet, hunger, flags };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}