import {
  NFC_BLOCKS,
  SCHEMA_VERSION,
  buildMealStatusCard,
  canVisit,
  friendshipPairKey,
  getDefaultVisitHostRealmId,
  mockWeatherForCity,
  patchPetLegacy,
  setDefaultVisitHostRealmId,
  applyLightOverride,
  applyBedtimeHour,
  isWeatherCacheFresh,
  readTrainingTreatState,
  freeTreatsRemaining,
  snackQuantityInInventory,
  type LightOverride,
} from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import { getWorldForOwner } from "../worldHelpers";
import { listInventory } from "../inventoryStore";
import { computeRhythmForAccount } from "../rhythmHelper";

function requireWorldPack(
  ctx: AppContext,
  account_id: string,
  reply: { code: (n: number) => { send: (b: unknown) => unknown } },
) {
  const world_id = ctx.store.ownerToWorldId.get(account_id);
  if (!world_id) {
    reply.code(404).send({ error: "world_not_found" });
    return null;
  }
  return getWorldForOwner(ctx.store, account_id);
}

export function registerWorldRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/api/v1/world/me", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const world_id = ctx.store.ownerToWorldId.get(account_id);
    if (!world_id) {
      return reply.code(404).send({ error: "world_not_found" });
    }
    const pack = getWorldForOwner(ctx.store, account_id)!;
    const rawPet = pack.world.active_pet_id
      ? ctx.store.pets.get(pack.world.active_pet_id)
      : null;
    const pet = rawPet ? patchPetLegacy(rawPet) : null;
    const family = pack.world.family_pet_ids
      .map((id) => ctx.store.pets.get(id))
      .filter(Boolean)
      .map((p) => patchPetLegacy(p!));
    const tombstones = [...ctx.store.tombstones.values()].filter(
      (t) => t.owner_id === account_id,
    );
    const meal_status = pet
      ? buildMealStatusCard(
          pet,
          new Date(),
          pack.world.timezone_offset_min,
        )
      : null;
    const default_visit_host_realm_id = getDefaultVisitHostRealmId(pack.world);
    const rhythm = computeRhythmForAccount(
      ctx.store,
      account_id,
      pack.world,
      pet,
    );
    const inv = listInventory(ctx.store, account_id);
    const now = new Date();
    const treatState = readTrainingTreatState(
      pack.world.ambient_config,
      now,
      pack.world.timezone_offset_min,
    );
    const training_treat = {
      snack_qty: snackQuantityInInventory(inv),
      free_remaining: freeTreatsRemaining(treatState),
    };
    return {
      world: pack.world,
      pet,
      family_pets: family,
      inventory: listInventory(ctx.store, account_id),
      tombstones,
      meal_status,
      rhythm,
      training_treat,
      default_visit_host_realm_id,
      schema_version: SCHEMA_VERSION,
    };
  });

  app.post<{ Body: { mode: LightOverride } }>(
    "/api/v1/world/light",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const mode = req.body?.mode;
      if (mode !== "auto" && mode !== "on" && mode !== "off") {
        return reply.code(400).send({ error: "invalid_mode" });
      }
      const pack = requireWorldPack(ctx, account_id, reply);
      if (!pack) {
        return;
      }
      const pet = pack.world.active_pet_id
        ? ctx.store.pets.get(pack.world.active_pet_id)
        : null;
      const next = {
        ...pack.world,
        ambient_config: applyLightOverride(pack.world.ambient_config, mode),
        sync_version: pack.world.sync_version + 1,
        updated_at: new Date().toISOString(),
      };
      ctx.store.worlds.set(pack.world_id, next);
      ctx.persist();
      const rhythm = computeRhythmForAccount(
        ctx.store,
        account_id,
        next,
        pet ?? null,
      );
      return { world: next, rhythm, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{ Body: { bedtime_hour: number } }>(
    "/api/v1/world/bedtime",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const hour = req.body?.bedtime_hour;
      if (typeof hour !== "number" || hour < 20 || hour > 23) {
        return reply.code(400).send({ error: "invalid_bedtime_hour" });
      }
      const pack = requireWorldPack(ctx, account_id, reply);
      if (!pack) {
        return;
      }
      const pet = pack.world.active_pet_id
        ? ctx.store.pets.get(pack.world.active_pet_id)
        : null;
      const next = {
        ...pack.world,
        ambient_config: applyBedtimeHour(pack.world.ambient_config, hour),
        sync_version: pack.world.sync_version + 1,
        updated_at: new Date().toISOString(),
      };
      ctx.store.worlds.set(pack.world_id, next);
      ctx.persist();
      const rhythm = computeRhythmForAccount(
        ctx.store,
        account_id,
        next,
        pet ?? null,
      );
      return { world: next, rhythm, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{ Body: { realm_id?: string | null } }>(
    "/api/v1/world/visit-default",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const pack = getWorldForOwner(ctx.store, account_id)!;
      const realm_id = req.body?.realm_id?.trim() || null;
      if (!realm_id) {
        const next = {
          ...pack.world,
          ambient_config: setDefaultVisitHostRealmId(
            pack.world.ambient_config,
            null,
          ),
          sync_version: pack.world.sync_version + 1,
          updated_at: new Date().toISOString(),
        };
        ctx.store.worlds.set(pack.world_id, next);
        ctx.persist();
        return {
          default_visit_host_realm_id: null,
          schema_version: SCHEMA_VERSION,
        };
      }
      const host_world_id = ctx.store.realmIdToWorldId.get(realm_id);
      if (!host_world_id) {
        return reply.code(404).send({ error: "host_not_found" });
      }
      const frId = ctx.store.friendshipPairIndex.get(
        friendshipPairKey(host_world_id, pack.world_id),
      );
      const friendship = frId
        ? ctx.store.friendships.get(frId)
        : undefined;
      if (!canVisit(friendship, host_world_id, pack.world_id)) {
        return reply.code(403).send({ error: "friendship_required" });
      }
      const next = {
        ...pack.world,
        ambient_config: setDefaultVisitHostRealmId(
          pack.world.ambient_config,
          realm_id,
        ),
        sync_version: pack.world.sync_version + 1,
        updated_at: new Date().toISOString(),
      };
      ctx.store.worlds.set(pack.world_id, next);
      ctx.persist();
      return {
        default_visit_host_realm_id: realm_id,
        schema_version: SCHEMA_VERSION,
      };
    },
  );

  app.get("/api/v1/world/nfc-blocks", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const pack = getWorldForOwner(ctx.store, account_id)!;
    const bound = [...ctx.store.nfcBlockBindings.values()].filter(
      (b) => b.world_id === pack.world_id,
    );
    return {
      bindings: bound,
      catalog: NFC_BLOCKS,
      schema_version: SCHEMA_VERSION,
    };
  });

  app.post<{ Body: { city?: string; force?: boolean } }>(
    "/api/v1/world/weather",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const pack = requireWorldPack(ctx, account_id, reply);
      if (!pack) {
        return;
      }
      const world = pack.world;
      const city =
        req.body?.city?.trim() || world.gps_city?.trim() || "Shanghai";
      const pet = world.active_pet_id
        ? ctx.store.pets.get(world.active_pet_id)
        : null;
      const now = new Date();
      let nextWorld = world;
      if (
        req.body?.force ||
        !isWeatherCacheFresh(world.weather_cache, now) ||
        world.gps_city !== city
      ) {
        const weather_cache = mockWeatherForCity(
          city,
          world.timezone_offset_min,
        );
        nextWorld = {
          ...world,
          gps_city: city,
          weather_cache,
          sync_version: world.sync_version + 1,
          updated_at: now.toISOString(),
        };
        ctx.store.worlds.set(pack.world_id, nextWorld);
        ctx.persist();
      }
      const rhythm = computeRhythmForAccount(
        ctx.store,
        account_id,
        nextWorld,
        pet ?? null,
      );
      return {
        world: nextWorld,
        rhythm,
        weather_cached: nextWorld === world,
        schema_version: SCHEMA_VERSION,
      };
    },
  );

  app.post<{ Body: { pet_id: string } }>(
    "/api/v1/world/active-pet",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const pet_id = req.body?.pet_id;
      const pack = getWorldForOwner(ctx.store, account_id)!;
      if (!pack.world.family_pet_ids.includes(pet_id!)) {
        return reply.code(400).send({ error: "not_in_family" });
      }
      const next = {
        ...pack.world,
        active_pet_id: pet_id!,
        display_mode: "pet" as const,
        sync_version: pack.world.sync_version + 1,
        updated_at: new Date().toISOString(),
      };
      ctx.store.worlds.set(pack.world_id, next);
      ctx.persist();
      return { world: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{ Body: { display_mode: "pet" | "ambient" } }>(
    "/api/v1/world/display-mode",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const pack = getWorldForOwner(ctx.store, account_id)!;
      if (
        pack.world.host_mode === "bare_host" &&
        req.body?.display_mode === "pet"
      ) {
        return reply.code(403).send({ error: "bare_host_locked_ambient" });
      }
      const next = {
        ...pack.world,
        display_mode: req.body?.display_mode ?? pack.world.display_mode,
        sync_version: pack.world.sync_version + 1,
        updated_at: new Date().toISOString(),
      };
      ctx.store.worlds.set(pack.world_id, next);
      ctx.persist();
      return { world: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{ Body: { pet_id: string | null } }>(
    "/api/v1/world/memorial",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const pack = getWorldForOwner(ctx.store, account_id)!;
      const pet_id = req.body?.pet_id ?? null;
      if (pet_id) {
        const stone = [...ctx.store.tombstones.values()].find(
          (t) => t.pet_id === pet_id && t.memorial_eligible,
        );
        if (!stone) {
          return reply.code(400).send({ error: "not_memorial_eligible" });
        }
      }
      const next = {
        ...pack.world,
        memorial_pet_id: pet_id,
        display_mode: pet_id ? ("ambient" as const) : pack.world.display_mode,
        sync_version: pack.world.sync_version + 1,
        updated_at: new Date().toISOString(),
      };
      ctx.store.worlds.set(pack.world_id, next);
      ctx.persist();
      return { world: next, schema_version: SCHEMA_VERSION };
    },
  );
}