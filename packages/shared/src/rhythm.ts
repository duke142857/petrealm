import type { Pet, PetStatus } from "./schema";

export type DayPhase = "dawn" | "day" | "evening" | "sleep";

export type BacklightMode = "off" | "dim" | "glow" | "auto";

export interface RhythmState {
  phase: DayPhase;
  /** 画面内容亮度 0–100（与背光策略配合） */
  brightness_pct: number;
  /** 背光是否点亮（白天/睡眠默认关） */
  backlight_on: boolean;
  backlight_mode: BacklightMode;
  sleep_pose_bias: number;
  sound_muted: boolean;
  /** 感光覆盖：亮房间可压暗（5.25） */
  als_dim_active?: boolean;
}

export interface RhythmInput {
  now: Date;
  offsetMin: number;
  pet: Pet | null;
  /** 可选环境光 lx；有则参与 auto */
  als_lux?: number | null;
}

// 本地小时按世界 timezone_offset_min 换算
export function localHour(now: Date, offsetMin: number): number {
  const totalMin =
    now.getUTCHours() * 60 +
    now.getUTCMinutes() +
    offsetMin;
  const normalized = ((totalMin % (24 * 60)) + 24 * 60) % (24 * 60);
  return Math.floor(normalized / 60);
}

const ALS_BRIGHT_ROOM_LUX = 80;
const ALS_DARK_ROOM_LUX = 25;

/** PRD 5.25：白天不抢光、傍晚氛围亮、睡觉熄背光；可选感光 */
export function computeRhythm(input: RhythmInput): RhythmState;
export function computeRhythm(
  now: Date,
  offsetMin: number,
  pet: Pet | null,
  als_lux?: number | null,
): RhythmState;
export function computeRhythm(
  a: RhythmInput | Date,
  offsetMin?: number,
  pet?: Pet | null,
  als_lux?: number | null,
): RhythmState {
  const input: RhythmInput =
    a instanceof Date
      ? { now: a, offsetMin: offsetMin!, pet: pet ?? null, als_lux }
      : a;
  const hour = localHour(input.now, input.offsetMin);
  let phase: DayPhase;
  if (hour >= 22 || hour < 7) {
    phase = "sleep";
  } else if (hour >= 18) {
    phase = "evening";
  } else if (hour >= 9) {
    phase = "day";
  } else {
    phase = "dawn";
  }

  let brightness_pct = 35;
  let backlight_on = false;
  let backlight_mode: BacklightMode = "off";
  let sleep_pose_bias = 0;
  let sound_muted = false;

  switch (phase) {
    case "day":
      brightness_pct = 30;
      backlight_on = false;
      backlight_mode = "off";
      sleep_pose_bias = 0.05;
      break;
    case "evening":
      brightness_pct = 78;
      backlight_on = true;
      backlight_mode = "glow";
      sleep_pose_bias = 0.15;
      break;
    case "sleep":
      brightness_pct = 8;
      backlight_on = false;
      backlight_mode = "off";
      sleep_pose_bias = 0.85;
      sound_muted = true;
      break;
    case "dawn":
      brightness_pct = 45;
      backlight_on = false;
      backlight_mode = "dim";
      sleep_pose_bias = 0.35;
      break;
  }

  if (input.pet && severeBlocksSleep(input.pet.status)) {
    sleep_pose_bias = Math.min(sleep_pose_bias, 0.15);
  }

  let als_dim_active = false;
  if (input.als_lux != null && Number.isFinite(input.als_lux)) {
    const lux = input.als_lux;
    if (lux >= ALS_BRIGHT_ROOM_LUX && backlight_on) {
      backlight_on = false;
      backlight_mode = "auto";
      brightness_pct = Math.min(brightness_pct, 25);
      als_dim_active = true;
    } else if (
      lux <= ALS_DARK_ROOM_LUX &&
      phase === "evening" &&
      !backlight_on
    ) {
      backlight_on = true;
      backlight_mode = "auto";
      brightness_pct = Math.max(brightness_pct, 65);
    }
  }

  return {
    phase,
    brightness_pct,
    backlight_on,
    backlight_mode,
    sleep_pose_bias,
    sound_muted,
    als_dim_active: als_dim_active || undefined,
  };
}

function severeBlocksSleep(status: PetStatus): boolean {
  return status === "sick_severe" || status === "recovering";
}