import {
  SCHEMA_VERSION,
  applyClean,
  applyFeed,
  applyMedicine,
  assertPetEnabled,
  attachPetToWorld,
  bindDevice,
  createPetFromB1,
  createTombstone,
  PetGameplayLockedError,
  runCommand,
  simulatePet,
  recomputeAchievements,
  recordFeedDay,
  type CleanMode,
  type FeedSource,
} from "@micropet/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import {
  ensureProgress,
  ymdLocal,
} from "../progress";
function bumpWorld(ctx: AppContext, world_id: string) {
  const world = ctx.store.worlds.get(world_id);
  if (!world) {
    return;
  }
  ctx.store.worlds.set(world_id, {
    ...world,
    sync_version: world.sync_version + 1,
    updated_at: new Date().toISOString(),
  });
}

export function registerPetRoutes(app: FastifyInstance, ctx: AppContext) {
  app.post<{ Body: { device_id: string } }>(
    "/api/v1/device/bind",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const device_id = req.body?.device_id?.trim();
      if (!device_id) {
        return reply.code(400).send({ error: "device_id_required" });
      }
      const world_id = ctx.store.ownerToWorldId.get(account_id)!;
      const world = ctx.store.worlds.get(world_id)!;
      const next = bindDevice(world, device_id);
      ctx.store.worlds.set(world_id, next);
      ctx.store.deviceTokens.set(device_id, account_id);
      ctx.store.worlds.set(world_id, {
        ...next,
        device_online: true,
        last_device_seen_at: new Date().toISOString(),
      });
      ctx.persist();
      return { world: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{
    Body: {
      species: "cat" | "dog";
      breed: string;
      name: string;
      order_ref?: string;
    };
  }>("/api/v1/entitlement/activate-b1", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const { species, breed, name, order_ref } = req.body ?? {};
    if (!species || !breed || !name) {
      return reply.code(400).send({ error: "invalid_body" });
    }
    const world_id = ctx.store.ownerToWorldId.get(account_id)!;
    const world = ctx.store.worlds.get(world_id)!;
    const pet = createPetFromB1({
      owner_id: account_id,
      species,
      breed,
      name,
      entitlement_ref: order_ref ?? `mock_order_${Date.now()}`,
    });
    ctx.store.pets.set(pet.pet_id, pet);
    const nextWorld = attachPetToWorld(world, pet.pet_id);
    ctx.store.worlds.set(world_id, nextWorld);
    ctx.persist();
    return { world: nextWorld, pet, schema_version: SCHEMA_VERSION };
  });

  app.post<{
    Body: {
      event_id: string;
      pet_id: string;
      feed_source?: FeedSource;
    };
  }>("/api/v1/pet/feed", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const { event_id, pet_id, feed_source = "app" } = req.body ?? {};
    if (!event_id || !pet_id) {
      return reply.code(400).send({ error: "invalid_body" });
    }
    const world_id = ctx.store.ownerToWorldId.get(account_id)!;
    const world = ctx.store.worlds.get(world_id)!;
    try {
      assertPetEnabled(world.host_mode);
    } catch (e) {
      if (e instanceof PetGameplayLockedError) {
        return reply.code(403).send({ error: "bare_host_no_feed" });
      }
      throw e;
    }
    if (ctx.store.feedEvents.has(event_id)) {
      const pet = ctx.store.pets.get(pet_id);
      return { pet, duplicate: true, schema_version: SCHEMA_VERSION };
    }
    let pet = ctx.store.pets.get(pet_id);
    if (!pet || pet.owner_id !== account_id) {
      return reply.code(404).send({ error: "pet_not_found" });
    }
    const fed = applyFeed(pet, feed_source);
    pet = simulatePet(fed.pet, world, { afterFeed: true });
    ctx.store.pets.set(pet_id, pet);
    ctx.store.feedEvents.add(event_id);
    let progress = ensureProgress(ctx.store, account_id);
    progress = recordFeedDay(
      progress,
      ymdLocal(new Date(), world.timezone_offset_min),
    );
    progress = {
      ...progress,
      onboarding_flags: {
        ...progress.onboarding_flags,
        onboard_d1_feed: true,
      },
    };
    ctx.store.playerProgress.set(
      account_id,
      recomputeAchievements(progress, pet),
    );
    bumpWorld(ctx, world_id);
    if (pet.status === "dead") {
      const t = createTombstone(pet, "neglect");
      ctx.store.tombstones.set(t.tombstone_id, t);
    }
    ctx.persist();
    return {
      pet,
      auto_drink: fed.auto_drink,
      schema_version: SCHEMA_VERSION,
    };
  });

  app.post<{
    Body: { pet_id: string; mode?: CleanMode };
  }>("/api/v1/pet/clean", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const { pet_id, mode = "full" } = req.body ?? {};
    if (!pet_id) {
      return reply.code(400).send({ error: "invalid_body" });
    }
    const world_id = ctx.store.ownerToWorldId.get(account_id)!;
    const world = ctx.store.worlds.get(world_id)!;
    try {
      assertPetEnabled(world.host_mode);
    } catch (e) {
      if (e instanceof PetGameplayLockedError) {
        return reply.code(403).send({ error: "bare_host_no_clean" });
      }
      throw e;
    }
    const pet = ctx.store.pets.get(pet_id);
    if (!pet || pet.owner_id !== account_id) {
      return reply.code(404).send({ error: "pet_not_found" });
    }
    const next = applyClean(pet, mode);
    ctx.store.pets.set(pet_id, next);
    const progress = ensureProgress(ctx.store, account_id);
    ctx.store.playerProgress.set(account_id, {
      ...recomputeAchievements(
        {
          ...progress,
          clean_count: progress.clean_count + 1,
          onboarding_flags: {
            ...progress.onboarding_flags,
            onboard_d5_clean: true,
          },
        },
        next,
      ),
    });
    bumpWorld(ctx, world_id);
    ctx.persist();
    return { pet: next, schema_version: SCHEMA_VERSION };
  });

  app.post<{ Body: { pet_id: string } }>(
    "/api/v1/pet/medicine",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const pet_id = req.body?.pet_id;
      if (!pet_id) {
        return reply.code(400).send({ error: "invalid_body" });
      }
      const pet = ctx.store.pets.get(pet_id);
      if (!pet || pet.owner_id !== account_id) {
        return reply.code(404).send({ error: "pet_not_found" });
      }
      const next = applyMedicine(pet);
      ctx.store.pets.set(pet_id, next);
      const progress = ensureProgress(ctx.store, account_id);
      ctx.store.playerProgress.set(account_id, {
        ...recomputeAchievements(
          {
            ...progress,
            medicine_count: progress.medicine_count + 1,
          },
          next,
        ),
      });
      ctx.persist();
      return { pet: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{ Body: { pet_id: string; command: string } }>(
    "/api/v1/pet/command",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const { pet_id, command } = req.body ?? {};
      if (!pet_id || !command) {
        return reply.code(400).send({ error: "invalid_body" });
      }
      const pet = ctx.store.pets.get(pet_id);
      if (!pet || pet.owner_id !== account_id) {
        return reply.code(404).send({ error: "pet_not_found" });
      }
      const next = runCommand(pet, command);
      ctx.store.pets.set(pet_id, next);
      ctx.persist();
      return { pet: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{ Body: { pet_id: string; minutes?: number } }>(
    "/api/v1/pet/walk",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const { pet_id, minutes = 10 } = req.body ?? {};
      if (!pet_id) {
        return reply.code(400).send({ error: "invalid_body" });
      }
      const pet = ctx.store.pets.get(pet_id);
      if (!pet || pet.owner_id !== account_id) {
        return reply.code(404).send({ error: "pet_not_found" });
      }
      const flags = {
        ...pet.flags,
        walk_done_today: true,
        outdoor_potty_credit: minutes >= 5,
      };
      const next = {
        ...pet,
        flags,
        mood: Math.min(100, pet.mood + 8),
      };
      ctx.store.pets.set(pet_id, next);
      ctx.persist();
      return { pet: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{ Body: { pet_id: string } }>(
    "/api/v1/pet/stroke",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const pet_id = req.body?.pet_id;
      const pet = ctx.store.pets.get(pet_id!);
      if (!pet || pet.owner_id !== account_id) {
        return reply.code(404).send({ error: "pet_not_found" });
      }
      const next = {
        ...pet,
        mood: Math.min(100, pet.mood + 4),
      };
      ctx.store.pets.set(pet_id!, next);
      const progress = ensureProgress(ctx.store, account_id);
      ctx.store.playerProgress.set(account_id, {
        ...progress,
        onboarding_flags: {
          ...progress.onboarding_flags,
          onboard_d1_stroke: true,
        },
      });
      ctx.persist();
      return { pet: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{ Body: { pet_id: string; outfit_warmth?: number } }>(
    "/api/v1/pet/outfit",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const { pet_id, outfit_warmth = 10 } = req.body ?? {};
      const pet = ctx.store.pets.get(pet_id!);
      if (!pet || pet.owner_id !== account_id) {
        return reply.code(404).send({ error: "pet_not_found" });
      }
      const next = { ...pet, outfit_warmth };
      ctx.store.pets.set(pet_id!, next);
      const progress = ensureProgress(ctx.store, account_id);
      ctx.store.playerProgress.set(account_id, {
        ...progress,
        onboarding_flags: {
          ...progress.onboarding_flags,
          onboard_d3_outfit: true,
        },
      });
      ctx.persist();
      return { pet: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{ Body: { pet_id: string } }>(
    "/api/v1/pet/simulate-day",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const pet_id = req.body?.pet_id;
      const world_id = ctx.store.ownerToWorldId.get(account_id)!;
      const world = ctx.store.worlds.get(world_id)!;
      let pet = ctx.store.pets.get(pet_id!);
      if (!pet) {
        return reply.code(404).send({ error: "pet_not_found" });
      }
      pet = simulatePet(pet, world, { ticks: 96, newDay: true });
      pet = { ...pet, age_days: pet.age_days + 1 };
      ctx.store.pets.set(pet.pet_id, pet);
      if (pet.status === "dead") {
        const t = createTombstone(pet, pet.pending_death_cause === "neglect" ? "neglect" : "other");
        ctx.store.tombstones.set(t.tombstone_id, t);
      }
      ctx.persist();
      return { pet, schema_version: SCHEMA_VERSION };
    },
  );
}