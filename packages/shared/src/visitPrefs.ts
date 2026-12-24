import type { Friendship, World } from "./schema";
import { canVisit } from "./friendship";

const AMBIENT_KEY = "default_visit_host_realm_id";

export function getDefaultVisitHostRealmId(
  world: World,
): string | null {
  const v = world.ambient_config[AMBIENT_KEY];
  return typeof v === "string" && v.length > 0 ? v : null;
}

export function setDefaultVisitHostRealmId(
  ambient_config: Record<string, unknown>,
  realm_id: string | null,
): Record<string, unknown> {
  if (!realm_id) {
    const next = { ...ambient_config };
    delete next[AMBIENT_KEY];
    return next;
  }
  return { ...ambient_config, [AMBIENT_KEY]: realm_id };
}

export function rememberVisitHost(
  ambient_config: Record<string, unknown>,
  host_realm_id: string,
): Record<string, unknown> {
  return setDefaultVisitHostRealmId(ambient_config, host_realm_id);
}

export function resolveVisitHostRealmId(
  world: World,
  explicit: string | null | undefined,
  friendships: Friendship[],
  realmIdToWorldId: Map<string, string>,
): string | null {
  if (explicit?.trim()) {
    return explicit.trim();
  }
  const saved = getDefaultVisitHostRealmId(world);
  if (!saved) {
    return null;
  }
  const host_world_id = realmIdToWorldId.get(saved);
  if (!host_world_id) {
    return null;
  }
  const friendship = friendships.find(
    (f) =>
      (f.world_id_a === world.world_id && f.world_id_b === host_world_id) ||
      (f.world_id_b === world.world_id && f.world_id_a === host_world_id),
  );
  if (!canVisit(friendship, host_world_id, world.world_id)) {
    return null;
  }
  return saved;
}