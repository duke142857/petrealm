import type { Pet, PetStatus, WeatherCache, World } from "./schema";
import { ymdForOffset } from "./mealPlan";
import {
  latitudeForCity,
  parseLocalHm,
  solarBoundsForLocalDate,
} from "./solar";

export type DayPhase = "dawn" | "day" | "evening" | "sleep";

export type BacklightMode = "off" | "dim" | "glow" | "auto";

export type LightOverride = "auto" | "on" | "off";

export interface RhythmState {
  phase: DayPhase;
  brightness_pct: number;
  backlight_on: boolean;
  backlight_mode: BacklightMode;
  sleep_pose_bias: number;
  sound_muted: boolean;
  als_dim_active?: boolean;
  /** 供 UI / 固件展示 */
  sunrise_local?: string;
  sunset_local?: string;
  bedtime_local?: string;
  light_override: LightOverride;
}

export interface RhythmInput {
  now: Date;
  offsetMin: number;
  pet: Pet | null;
  als_lux?: number | null;
  weather?: WeatherCache | null;
  gps_city?: string | null;
  ambient_config?: Record<string, unknown>;
  /** 账号设置：傍晚/安睡时段也静音 */
  sound_muted_night?: boolean;
}

export const RHYTHM_PHASE_ZH: Record<DayPhase, string> = {
  dawn: "清晨",
  day: "白天",
  evening: "傍晚",
  sleep: "安睡",
};

export const PET_STATUS_ZH: Record<string, string> = {
  healthy: "精神不错",
  hungry: "有点饿",
  dirty: "该洗澡了",
  sad: "闷闷的",
  sick_mild: "有点不舒服",
  sick_severe: "病得厉害",
  recovering: "慢慢恢复中",
  dead: "已离世",
  dizzy: "晕乎乎的",
};

export function rhythmSummaryZh(
  rhythm: Pick<RhythmState, "sunrise_local" | "sunset_local" | "bedtime_local">,
): string {
  const sr = rhythm.sunrise_local ?? "06:00";
  const ss = rhythm.sunset_local ?? "18:00";
  const bed = rhythm.bedtime_local ?? "22:00";
  return `白天 ${sr}–${ss} 背光关 · 日落至 ${bed} 柔光 · ${bed} 后熄灯`;
}

export function rhythmNowLine(
  rhythm: Pick<
    RhythmState,
    "phase" | "backlight_on" | "light_override" | "als_dim_active"
  >,
): string {
  const phase = RHYTHM_PHASE_ZH[rhythm.phase] ?? rhythm.phase;
  const lamp = rhythm.backlight_on ? "背光亮" : "背光灭";
  const extra =
    rhythm.light_override !== "auto"
      ? rhythm.light_override === "on"
        ? " · 手动开着"
        : " · 手动关着"
      : rhythm.als_dim_active
        ? " · 感光压暗"
        : "";
  return `此刻${phase} · ${lamp}${extra}`;
}

export const LIGHT_OVERRIDE_ZH: Record<LightOverride, string> = {
  auto: "自动",
  on: "开灯",
  off: "关灯",
};

const ALS_BRIGHT_ROOM_LUX = 80;
const ALS_DARK_ROOM_LUX = 25;
const DEFAULT_BEDTIME_HOUR = 22;
const DAWN_MINUTES = 30;

export function localHour(now: Date, offsetMin: number): number {
  return Math.floor(localMinutes(now, offsetMin) / 60);
}

export function localMinutes(now: Date, offsetMin: number): number {
  const totalMin =
    now.getUTCHours() * 60 + now.getUTCMinutes() + offsetMin;
  return ((totalMin % (24 * 60)) + 24 * 60) % (24 * 60);
}

function resolveSolar(
  now: Date,
  offsetMin: number,
  weather: WeatherCache | null | undefined,
  gps_city: string | null | undefined,
): { sunrise_min: number; sunset_min: number } {
  const fromWx =
    weather?.sunrise_local && weather?.sunset_local
      ? {
          sunrise_min: parseLocalHm(weather.sunrise_local)!,
          sunset_min: parseLocalHm(weather.sunset_local)!,
        }
      : null;
  if (fromWx && fromWx.sunrise_min != null && fromWx.sunset_min != null) {
    return fromWx;
  }
  const lat = latitudeForCity(gps_city);
  const ymd = ymdForOffset(now, offsetMin);
  return solarBoundsForLocalDate(ymd, lat);
}

function lightOverrideFrom(
  ambient: Record<string, unknown> | undefined,
  now: Date,
): LightOverride {
  const mode = ambient?.light_override;
  if (mode !== "on" && mode !== "off" && mode !== "auto") {
    return "auto";
  }
  if (mode === "auto") {
    return "auto";
  }
  const until = ambient?.light_override_until;
  if (typeof until === "string" && new Date(until).getTime() < now.getTime()) {
    return "auto";
  }
  return mode;
}

function bedtimeMin(ambient: Record<string, unknown> | undefined): number {
  const h = ambient?.bedtime_hour;
  if (typeof h === "number" && h >= 18 && h <= 24) {
    return Math.floor(h === 24 ? 0 : h) * 60;
  }
  return DEFAULT_BEDTIME_HOUR * 60;
}

function phaseFromSchedule(
  min: number,
  sunrise_min: number,
  sunset_min: number,
  bedtime_min: number,
): DayPhase {
  if (min >= sunrise_min - DAWN_MINUTES && min < sunrise_min) {
    return "dawn";
  }
  if (min >= sunrise_min && min < sunset_min) {
    return "day";
  }
  if (min >= sunset_min && min < bedtime_min) {
    return "evening";
  }
  return "sleep";
}

/** PRD 5.25：日出–日落随当地；22:00 默认熄灯；可手动开关 */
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

  const ambient = input.ambient_config ?? {};
  const solar = resolveSolar(
    input.now,
    input.offsetMin,
    input.weather,
    input.gps_city,
  );
  const min = localMinutes(input.now, input.offsetMin);
  const bed = bedtimeMin(ambient);
  const override = lightOverrideFrom(ambient, input.now);
  let phase = phaseFromSchedule(min, solar.sunrise_min, solar.sunset_min, bed);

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

  if (override === "on") {
    backlight_on = true;
    backlight_mode = "glow";
    brightness_pct = Math.max(brightness_pct, 70);
    sound_muted = false;
  } else if (override === "off") {
    backlight_on = false;
    backlight_mode = "off";
    brightness_pct = Math.min(brightness_pct, 15);
  }

  if (input.pet && severeBlocksSleep(input.pet.status)) {
    sleep_pose_bias = Math.min(sleep_pose_bias, 0.15);
  }

  if (
    input.sound_muted_night &&
    (phase === "evening" || phase === "sleep") &&
    override === "auto"
  ) {
    sound_muted = true;
  }

  let als_dim_active = false;
  if (
    override === "auto" &&
    input.als_lux != null &&
    Number.isFinite(input.als_lux)
  ) {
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

  const padHm = (total: number) => {
    const h = Math.floor(total / 60);
    const m = total % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  };

  return {
    phase,
    brightness_pct,
    backlight_on,
    backlight_mode,
    sleep_pose_bias,
    sound_muted,
    als_dim_active: als_dim_active || undefined,
    sunrise_local: padHm(solar.sunrise_min),
    sunset_local: padHm(solar.sunset_min),
    bedtime_local: padHm(bed),
    light_override: override,
  };
}

export function computeRhythmForWorld(
  now: Date,
  world: Pick<
    World,
    "timezone_offset_min" | "ambient_config" | "weather_cache" | "gps_city"
  >,
  pet: Pet | null,
  als_lux?: number | null,
  opts?: { sound_muted_night?: boolean },
): RhythmState {
  return computeRhythm({
    now,
    offsetMin: world.timezone_offset_min,
    pet,
    als_lux,
    weather: world.weather_cache,
    gps_city: world.gps_city,
    ambient_config: world.ambient_config,
    sound_muted_night: opts?.sound_muted_night,
  });
}

function severeBlocksSleep(status: PetStatus): boolean {
  return status === "sick_severe" || status === "recovering";
}