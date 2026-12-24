import { SCHEMA_VERSION, mockWeatherForCity } from "@micropet/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";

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
    const world = ctx.store.worlds.get(world_id)!;
    const pet = world.active_pet_id
      ? ctx.store.pets.get(world.active_pet_id) ?? null
      : null;
    const tombstones = [...ctx.store.tombstones.values()].filter(
      (t) => t.owner_id === account_id,
    );
    return { world, pet, tombstones, schema_version: SCHEMA_VERSION };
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
}