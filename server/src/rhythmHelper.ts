import { computeRhythmForWorld, type Pet, type World } from "@petrealm/shared";
import type { MemoryStore } from "./store";
import { defaultSettings } from "./defaultSettings";

export function soundMutedNightForAccount(
  store: MemoryStore,
  account_id: string,
): boolean {
  const s = store.settings.get(account_id) ?? defaultSettings(account_id);
  return s.sound_muted_night;
}

export function computeRhythmForAccount(
  store: MemoryStore,
  account_id: string,
  world: Pick<
    World,
    "timezone_offset_min" | "ambient_config" | "weather_cache" | "gps_city"
  >,
  pet: Pet | null,
  als_lux?: number | null,
  now = new Date(),
) {
  return computeRhythmForWorld(now, world, pet, als_lux, {
    sound_muted_night: soundMutedNightForAccount(store, account_id),
  });
}