import type {
  DizzinessTier,
  MotionDisplayState,
  MotionSample,
  Pet,
} from "./schema";

const INTENSITY_ON = 0.22;

const ACCUM_FOR: Record<Exclude<DizzinessTier, "none">, number> = {
  mild: 2.5,
  moderate: 6,
  severe: 12,
};

export interface MotionApplyResult {
  pet: Pet;
  motion: MotionDisplayState;
  shake_accum_sec: number;
}

// 持续摇晃 -> 累加晕厥，静止则指数衰减
export function applyShakeMotion(
  pet: Pet,
  sample: MotionSample,
  shake_accum_sec: number,
): MotionApplyResult {
  if (pet.status === "dead") {
    return {
      pet,
      motion: displayForTier("none", 0),
      shake_accum_sec: 0,
    };
  }

  const windowSec = Math.max(0.1, Math.min(30, sample.window_sec));
  let accum = shake_accum_sec;

  if (sample.shaking && sample.intensity >= INTENSITY_ON) {
    accum += windowSec * (0.5 + sample.intensity);
  } else {
    accum = Math.max(0, accum - windowSec * 1.4);
  }

  const tier = tierFromAccum(accum, sample.intensity);
  const stagger = staggerFor(tier, sample.intensity);
  const motion = displayForTier(tier, stagger);

  const moodPenalty =
    tier === "severe" ? 6 : tier === "moderate" ? 3 : tier === "mild" ? 1 : 0;

  const petNext: Pet = {
    ...pet,
    mood: Math.max(0, pet.mood - moodPenalty * (windowSec / 15)),
    flags: {
      ...pet.flags,
      dizzy_tier: tier,
      dizzy_stagger: stagger,
    },
  };

  return { pet: petNext, motion, shake_accum_sec: accum };
}

function tierFromAccum(
  accum: number,
  intensity: number,
): DizzinessTier {
  if (accum < ACCUM_FOR.mild || intensity < INTENSITY_ON * 0.8) {
    return "none";
  }
  if (accum < ACCUM_FOR.moderate) {
    return "mild";
  }
  if (accum < ACCUM_FOR.severe) {
    return "moderate";
  }
  return "severe";
}

function staggerFor(tier: DizzinessTier, intensity: number): number {
  const base =
    tier === "severe"
      ? 0.95
      : tier === "moderate"
        ? 0.65
        : tier === "mild"
          ? 0.35
          : 0;
  return Math.min(1, base + intensity * 0.15);
}

export function displayForTier(
  tier: DizzinessTier,
  stagger: number,
): MotionDisplayState {
  let sway_icon: MotionDisplayState["sway_icon"] = "none";
  let sound_cue: MotionDisplayState["sound_cue"] = "none";
  if (tier === "mild") {
    sway_icon = "dizzy_stars";
  } else if (tier === "moderate") {
    sway_icon = "dizzy_stars";
    sound_cue = "whimper";
  } else if (tier === "severe") {
    sway_icon = "collapse";
    sound_cue = "thud";
  }
  return { tier, stagger, sway_icon, sound_cue };
}

export function readMotionAccum(world: {
  device_motion: MotionDisplayState | null;
  ambient_config: Record<string, unknown>;
}): number {
  const raw = world.ambient_config.motion_shake_accum_sec;
  return typeof raw === "number" ? raw : 0;
}

export function writeMotionAccum(
  ambient_config: Record<string, unknown>,
  shake_accum_sec: number,
): Record<string, unknown> {
  return { ...ambient_config, motion_shake_accum_sec: shake_accum_sec };
}