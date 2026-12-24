import type { WeatherCache } from "./schema";
import { ymdForOffset } from "./mealPlan";
import {
  formatLocalHm,
  latitudeForCity,
  solarBoundsForLocalDate,
} from "./solar";

export const WEATHER_CACHE_TTL_MS = 30 * 60 * 1000;

export function isWeatherCacheFresh(
  cache: WeatherCache | null | undefined,
  now = new Date(),
): boolean {
  if (!cache?.fetched_at) {
    return false;
  }
  const t = new Date(cache.fetched_at).getTime();
  if (!Number.isFinite(t)) {
    return false;
  }
  return now.getTime() - t < WEATHER_CACHE_TTL_MS;
}

// 温差与着装简化，完整表在 PRD 5.4
export function feelFromWeather(
  cache: WeatherCache | null,
  outfit_warmth: number,
): "cold" | "hot" | "ok" {
  if (!cache) {
    return "ok";
  }
  const temp = cache.temp_c;
  const effective = temp + outfit_warmth * 0.5;
  if (effective < 12) {
    return "cold";
  }
  if (effective > 30) {
    return "hot";
  }
  return "ok";
}

export function mockWeatherForCity(
  city: string,
  timezone_offset_min = 480,
): WeatherCache {
  const seed = city.length * 3;
  const temp_c = 5 + (seed % 28);
  const icon = temp_c < 10 ? "cloud" : temp_c > 26 ? "sun" : "partly";
  const lat = latitudeForCity(city);
  const now = new Date();
  const solar = solarBoundsForLocalDate(
    ymdForOffset(now, timezone_offset_min),
    lat,
  );
  return {
    temp_c,
    icon,
    fetched_at: new Date().toISOString(),
    sunrise_local: formatLocalHm(solar.sunrise_min),
    sunset_local: formatLocalHm(solar.sunset_min),
  };
}