import type { HostMode, World } from "./schema";

export function createWorldForOwner(owner_id: string): World {
  const now = new Date().toISOString();
  return {
    world_id: newId("world"),
    owner_id,
    realm_id: newRealmId(),
    device_id: null,
    host_mode: "bare_host",
    display_mode: "ambient",
    active_pet_id: null,
    family_pet_ids: [],
    visiting_pet_ids: [],
    device_online: false,
    last_device_seen_at: null,
    sync_version: 1,
    updated_at: now,
    ambient_config: {},
    weather_cache: null,
    gps_city: null,
    timezone_offset_min: 480,
    memorial_pet_id: null,
    device_motion: null,
  };
}

export function patchWorldLegacy(world: World): World {
  const raw = world as World & { micropet_id?: string };
  const base = { ...raw };
  if (!base.realm_id) {
    base.realm_id = raw.micropet_id ?? newRealmId();
  }
  if (!base.visiting_pet_ids) {
    base.visiting_pet_ids = [];
  }
  if (base.device_online === undefined) {
    base.device_online = false;
  }
  if (base.last_device_seen_at === undefined) {
    base.last_device_seen_at = null;
  }
  if (base.timezone_offset_min === undefined) {
    base.timezone_offset_min = 480;
  }
  if (base.memorial_pet_id === undefined) {
    base.memorial_pet_id = null;
  }
  if (base.device_motion === undefined) {
    base.device_motion = null;
  }
  return base;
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

export function newRealmId(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "";
  for (let i = 0; i < 8; i += 1) {
    id += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return id;
}