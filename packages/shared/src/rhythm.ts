import type { Pet, PetStatus } from "./schema";

export type DayPhase = "day" | "night" | "dawn";

export interface RhythmState {
  phase: DayPhase;
  brightness_pct: number;
  sleep_pose_bias: number;
  sound_muted: boolean;
}

// 本地小时按世界 timezone_offset_min 换算
export function localHour(now: Date, offsetMin: number): number {
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60_000;
  const localMs = utcMs + offsetMin * 60_000;
  return new Date(localMs).getUTCHours();
}

export function computeRhythm(
  now: Date,
  offsetMin: number,
  pet: Pet | null,
): RhythmState {
  const hour = localHour(now, offsetMin);
  let phase: DayPhase = "day";
  if (hour >= 22 || hour < 7) {
    phase = "night";
  } else if (hour >= 7 && hour < 9) {
    phase = "dawn";
  }

  let brightness_pct = 100;
  let sleep_pose_bias = 0;
  let sound_muted = false;

  if (phase === "night") {
    brightness_pct = 70;
    sleep_pose_bias = 0.75;
    sound_muted = true;
  } else if (phase === "dawn") {
    sleep_pose_bias = 0.2;
  }

  if (pet && severeBlocksSleep(pet.status)) {
    sleep_pose_bias = 0.1;
  }

  return { phase, brightness_pct, sleep_pose_bias, sound_muted };
}

function severeBlocksSleep(status: PetStatus): boolean {
  return status === "sick_severe" || status === "recovering";
}