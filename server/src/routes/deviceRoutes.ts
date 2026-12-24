import { mergePetState, SCHEMA_VERSION } from "@micropet/shared";
import type { FastifyInstance } from "fastify";
import type { AppContext } from "../context";
import type { Pet } from "@micropet/shared";

export function registerDeviceRoutes(app: FastifyInstance, ctx: AppContext) {
  app.post<{
    Body: {
      device_id: string;
      device_token?: string;
      pet: Partial<Pet>;
    };
  }>("/api/v1/device/heartbeat", async (req, reply) => {
    const device_id = req.body?.device_id?.trim();
    if (!device_id) {
      return reply.code(400).send({ error: "device_id_required" });
    }
    const owner_id = ctx.store.deviceTokens.get(device_id);
    if (!owner_id) {
      return reply.code(403).send({ error: "device_unbound" });
    }
    const world_id = ctx.store.ownerToWorldId.get(owner_id);
    if (!world_id) {
      return reply.code(404).send({ error: "world_not_found" });
    }
    const world = ctx.store.worlds.get(world_id)!;
    if (!world.active_pet_id) {
      return {
        world,
        pet: null,
        schema_version: SCHEMA_VERSION,
      };
    }
    const cloudPet = ctx.store.pets.get(world.active_pet_id)!;
    const devicePet = { ...cloudPet, ...req.body.pet } as Pet;
    const merged = mergePetState(devicePet, cloudPet);
    ctx.store.pets.set(merged.pet_id, merged);
    ctx.persist();
    return {
      world,
      pet: merged,
      target_state: merged.status,
      schema_version: SCHEMA_VERSION,
    };
  });

  app.get<{ Querystring: { device_id: string } }>(
    "/api/v1/device/desired",
    async (req, reply) => {
      const device_id = req.query.device_id;
      const owner_id = ctx.store.deviceTokens.get(device_id);
      if (!owner_id) {
        return reply.code(403).send({ error: "device_unbound" });
      }
      const world_id = ctx.store.ownerToWorldId.get(owner_id)!;
      const world = ctx.store.worlds.get(world_id)!;
      const pet = world.active_pet_id
        ? ctx.store.pets.get(world.active_pet_id)
        : null;
      return {
        host_mode: world.host_mode,
        display_mode: world.display_mode,
        weather: world.weather_cache,
        pet,
        schema_version: SCHEMA_VERSION,
      };
    },
  );
}