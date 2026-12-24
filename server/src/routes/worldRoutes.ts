import {
  NFC_BLOCKS,
  SCHEMA_VERSION,
  mockWeatherForCity,
  patchPetLegacy,
} from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import { getWorldForOwner } from "../worldHelpers";
import { listInventory } from "../inventoryStore";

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
    return {
      world: pack.world,
      pet,
      family_pets: family,
      inventory: listInventory(ctx.store, account_id),
      tombstones,
      schema_version: SCHEMA_VERSION,
    };
  });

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

  app.post<{ Body: { city?: string } }>(
    "/api/v1/world/weather",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const world_id = ctx.store.ownerToWorldId.get(account_id)!;
      const world = ctx.store.worlds.get(world_id)!;
      const city = req.body?.city?.trim() || "Shanghai";
      const weather_cache = mockWeatherForCity(city);
      const next = {
        ...world,
        gps_city: city,
        weather_cache,
        sync_version: world.sync_version + 1,
        updated_at: new Date().toISOString(),
      };
      ctx.store.worlds.set(world_id, next);
      ctx.persist();
      return { world: next, schema_version: SCHEMA_VERSION };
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