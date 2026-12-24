import type { LightOverride } from "./rhythm";

const DEFAULT_OVERRIDE_TTL_MS = 8 * 60 * 60 * 1000;

export function applyLightOverride(
  ambient_config: Record<string, unknown>,
  mode: LightOverride,
  now: Date = new Date(),
): Record<string, unknown> {
  const next: Record<string, unknown> = {
    ...ambient_config,
    light_override: mode,
  };
  if (mode === "on" || mode === "off") {
    next.light_override_until = new Date(
      now.getTime() + DEFAULT_OVERRIDE_TTL_MS,
    ).toISOString();
  } else {
    delete next.light_override_until;
  }
  return next;
}

export function applyBedtimeHour(
  ambient_config: Record<string, unknown>,
  bedtime_hour: number,
): Record<string, unknown> {
  return { ...ambient_config, bedtime_hour };
}