import { patchWorldLegacy } from "@micropet/shared";
import type { MemoryStore } from "./store";

export function getWorldForOwner(store: MemoryStore, account_id: string) {
  const world_id = store.ownerToWorldId.get(account_id);
  if (!world_id) {
    return null;
  }
  const world = store.worlds.get(world_id);
  if (!world) {
    return null;
  }
  const patched = patchWorldLegacy(world);
  if (patched !== world) {
    store.worlds.set(world_id, patched);
  }
  return { world_id, world: patched };
}

export function markDeviceOnline(
  store: MemoryStore,
  device_id: string,
  online: boolean,
): void {
  const owner_id = store.deviceTokens.get(device_id);
  if (!owner_id) {
    return;
  }
  const pack = getWorldForOwner(store, owner_id);
  if (!pack) {
    return;
  }
  const now = new Date().toISOString();
  store.worlds.set(pack.world_id, {
    ...pack.world,
    device_online: online,
    last_device_seen_at: online ? now : pack.world.last_device_seen_at,
  });
}