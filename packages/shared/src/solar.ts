/** 当地日出/日落（分，0–1439），用于 5.25 背光；无经纬度时用纬度近似 */

export interface SolarBounds {
  sunrise_min: number;
  sunset_min: number;
}

const CITY_LATITUDE: Record<string, number> = {
  Shanghai: 31.23,
  Beijing: 39.9,
  Guangzhou: 23.13,
  Shenzhen: 22.55,
  Chengdu: 30.67,
  Hangzhou: 30.25,
};

export function latitudeForCity(city: string | null | undefined): number {
  if (!city) {
    return 31.2;
  }
  const hit = CITY_LATITUDE[city];
  if (hit != null) {
    return hit;
  }
  const seed = city.charCodeAt(0) + city.length;
  return 22 + (seed % 18);
}

/** 简化的太阳时角估算（足够驱动背光策略） */
export function solarBoundsForDate(
  now: Date,
  latitudeDeg: number,
): SolarBounds {
  const start = Date.UTC(now.getUTCFullYear(), 0, 0);
  const doy = Math.floor((now.getTime() - start) / 86_400_000) + 1;
  const lat = (latitudeDeg * Math.PI) / 180;
  const decl =
    (23.44 * Math.PI) / 180 *
    Math.sin((2 * Math.PI * (284 + doy)) / 365);
  const cosHour =
    -Math.tan(lat) * Math.tan(decl);
  const clamped = Math.max(-1, Math.min(1, cosHour));
  const hourAngle = Math.acos(clamped);
  const daylightHours = (2 * hourAngle * 12) / Math.PI;
  const solarNoon = 12;
  const sunriseHour = solarNoon - daylightHours / 2;
  const sunsetHour = solarNoon + daylightHours / 2;
  return {
    sunrise_min: Math.round(sunriseHour * 60),
    sunset_min: Math.round(sunsetHour * 60),
  };
}

export function formatLocalHm(totalMin: number): string {
  const m = ((totalMin % (24 * 60)) + 24 * 60) % (24 * 60);
  const h = Math.floor(m / 60);
  const min = m % 60;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

export function parseLocalHm(hm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hm.trim());
  if (!m) {
    return null;
  }
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) {
    return null;
  }
  return h * 60 + min;
}