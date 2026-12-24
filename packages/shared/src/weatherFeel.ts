import type { WeatherCache } from "./schema";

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

export function mockWeatherForCity(city: string): WeatherCache {
  const seed = city.length * 3;
  const temp_c = 5 + (seed % 28);
  const icon = temp_c < 10 ? "cloud" : temp_c > 26 ? "sun" : "partly";
  return {
    temp_c,
    icon,
    fetched_at: new Date().toISOString(),
  };
}