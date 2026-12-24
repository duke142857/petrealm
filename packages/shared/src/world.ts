import type { HostMode, World } from "./schema";

export function createWorldForOwner(owner_id: string): World {
  const now = new Date().toISOString();
  return {
    world_id: newId("world"),
    owner_id,
    device_id: null,
    host_mode: "bare_host",
    display_mode: "ambient",
    active_pet_id: null,
    family_pet_ids: [],
    sync_version: 1,
    updated_at: now,
    ambient_config: {},
    weather_cache: null,
    gps_city: null,
  };
}

export function bindDevice(world: World, device_id: string): World {
  const now = new Date().toISOString();
  return {
    ...world,
    device_id,
    sync_version: world.sync_version + 1,
    updated_at: now,
  };
}

export function attachPetToWorld(world: World, pet_id: string): World {
  const now = new Date().toISOString();
  const family = world.family_pet_ids.includes(pet_id)
    ? world.family_pet_ids
    : [...world.family_pet_ids, pet_id].slice(0, 3);

  return {
    ...world,
    host_mode: "pet_enabled",
    display_mode: "pet",
    active_pet_id: pet_id,
    family_pet_ids: family,
    sync_version: world.sync_version + 1,
    updated_at: now,
  };
}

export function assertPetEnabled(host_mode: HostMode): void {
  if (host_mode === "bare_host") {
    throw new PetGameplayLockedError();
  }
}

export class PetGameplayLockedError extends Error {
  constructor() {
    super("pet_gameplay_locked");
    this.name = "PetGameplayLockedError";
  }
}

function newId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${rand}`;
}