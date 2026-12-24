import type { Pet, PetStatus, WeatherCache, World } from "./schema";
import {
  latitudeForCity,
  parseLocalHm,
  solarBoundsForDate,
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
}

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
  return solarBoundsForDate(now, lat);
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
  const solar = resolveSolar(input.now, input.weather, input.gps_city);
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
): RhythmState {
  return computeRhythm({
    now,
    offsetMin: world.timezone_offset_min,
    pet,
    als_lux,
    weather: world.weather_cache,
    gps_city: world.gps_city,
    ambient_config: world.ambient_config,
  });
}

function severeBlocksSleep(status: PetStatus): boolean {
  return status === "sick_severe" || status === "recovering";
}