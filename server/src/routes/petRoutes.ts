import {
  SCHEMA_VERSION,
  applyClean,
  applyFeed,
  FeedRejectedError,
  feedRejectMessage,
  writeFeedRejectFeedback,
  getPetFoodSku,
  isStapleFreeFeed,
  resolveFoodSku,
  speciesAllowsFood,
  isFoodSkuPurchasable,
  applyMedicine,
  breedingUnavailableReason,
  BREEDING_ENABLED,
  completePortraitJob,
  lookupBlock,
  bindOrAssertNfcBlock,
  NfcBlockBindError,
  patchPetLegacy,
  queuePortraitJob,
  assertPetEnabled,
  attachPetToWorld,
  bindDevice,
  createPetFromB1,
  createTombstone,
  PetGameplayLockedError,
  runCommand,
  evaluateCommand,
  consumeFreeTreatSlot,
  canAffordRewardTreat,
  snackQuantityInInventory,
  simulatePet,
  recomputeAchievements,
  recordFeedDay,
  type CleanMode,
  type FeedSource,
} from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import {
  ensureProgress,
  ymdLocal,
} from "../progress";
import { grantSku, listInventory, tryConsumeSku } from "../inventoryStore";
import { extraListedPartnerFoods } from "../foodPartners";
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
    grantSku(ctx.store, account_id, "training_snack", "training_snack", 5);
    grantSku(ctx.store, account_id, "food_petrealm_daily", "food", 3);
    ctx.persist();
    return { world: nextWorld, pet, schema_version: SCHEMA_VERSION };
  });

  app.post<{
    Body: {
      event_id: string;
      pet_id: string;
      feed_source?: FeedSource;
      item_sku?: string;
    };
  }>("/api/v1/pet/feed", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const { event_id, pet_id, feed_source = "app", item_sku } = req.body ?? {};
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
    const foodSku = item_sku ? resolveFoodSku(item_sku) : null;
  if (foodSku) {
      const def = getPetFoodSku(foodSku);
      if (!def) {
        return reply.code(400).send({ error: "unknown_food_sku" });
      }
      if (def.staple_free_feed) {
        return reply.code(400).send({ error: "use_staple_feed_without_sku" });
      }
      if (!speciesAllowsFood(def, pet.species)) {
        return reply.code(409).send({ error: "food_species_mismatch" });
      }
      if (
        !isFoodSkuPurchasable(
          foodSku,
          ctx.store.platformConfig,
          extraListedPartnerFoods(),
        )
      ) {
        return reply.code(403).send({ error: "food_not_on_shelf" });
      }
      const rows = listInventory(ctx.store, account_id);
      const row = rows.find((r) => r.item_sku === foodSku);
      if (!row || row.quantity < 1) {
        return reply.code(409).send({ error: "food_inventory_empty" });
      }
    }
    let fed;
    try {
      fed = applyFeed(pet, feed_source, {
        timezone_offset_min: world.timezone_offset_min,
        food_sku: foodSku ?? undefined,
      });
    } catch (e) {
      if (e instanceof FeedRejectedError) {
        const msg = feedRejectMessage(e.code);
        ctx.store.worlds.set(world_id, {
          ...world,
          ambient_config: writeFeedRejectFeedback(
            world.ambient_config,
            e.code,
            msg,
          ),
          sync_version: world.sync_version + 1,
          updated_at: new Date().toISOString(),
        });
        ctx.persist();
        return reply.code(409).send({ error: e.code, message_zh: msg });
      }
      throw e;
    }
    pet = simulatePet(fed.pet, world, { afterFeed: true });
    if (foodSku) {
      tryConsumeSku(ctx.store, account_id, foodSku, 1);
    }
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
      food_label_zh: fed.food_label_zh,
      nutrition_applied: fed.nutrition_applied,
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

  app.post<{
    Body: {
      pet_id: string;
      command: string;
      training_boost?: boolean;
      reward_treat?: boolean;
    };
  }>("/api/v1/pet/command", async (req, reply) => {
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
    const world_id = ctx.store.ownerToWorldId.get(account_id);
    const world = world_id ? ctx.store.worlds.get(world_id) : null;
    const reward_treat =
      req.body?.reward_treat === true || req.body?.training_boost === true;
    const now = new Date();
    if (reward_treat && world) {
      const snackQty = snackQuantityInInventory(
        listInventory(ctx.store, account_id),
      );
      if (
        !canAffordRewardTreat(
          snackQty,
          world.ambient_config,
          now,
          world.timezone_offset_min,
        )
      ) {
        return reply.code(409).send({ error: "training_snack_empty" });
      }
    } else if (reward_treat && !world) {
      return reply.code(409).send({ error: "training_snack_empty" });
    }
    const outcome = evaluateCommand(pet, command);
    if (outcome === "locked") {
      return reply.code(403).send({ error: "command_locked" });
    }
    if (outcome === "unresponsive") {
      return reply.code(409).send({ error: "pet_unresponsive" });
    }
    if (outcome === "unknown") {
      return reply.code(400).send({ error: "unknown_command" });
    }
    let treat_kind: "snack" | "free" | "none" = "none";
    if (reward_treat && world) {
      if (tryConsumeSku(ctx.store, account_id, "training_snack", 1)) {
        treat_kind = "snack";
      } else {
        const slot = consumeFreeTreatSlot(
          world.ambient_config,
          now,
          world.timezone_offset_min,
        );
        if (!slot.ok) {
          return reply.code(409).send({ error: "training_snack_empty" });
        }
        treat_kind = "free";
        ctx.store.worlds.set(world_id!, {
          ...world,
          ambient_config: slot.ambient,
          sync_version: world.sync_version + 1,
          updated_at: now.toISOString(),
        });
      }
    }
    const result = runCommand(pet, command, { treat_kind });
    ctx.store.pets.set(pet_id, result.pet);
    ctx.persist();
    return {
      pet: result.pet,
      command,
      outcome: "success",
      reward: result.reward,
      schema_version: SCHEMA_VERSION,
    };
  });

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
      ctx.store.pets.set(pet.pet_id, pet);
      if (pet.status === "dead") {
        const cause =
          pet.pending_death_cause === "neglect"
            ? "neglect"
            : pet.pending_death_cause === "natural_aging"
              ? "natural_aging"
              : "other";
        const t = createTombstone(pet, cause);
        ctx.store.tombstones.set(t.tombstone_id, t);
      }
      ctx.persist();
      return { pet, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{ Body: { pet_id: string; name: string } }>(
    "/api/v1/pet/rename",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const { pet_id, name } = req.body ?? {};
      if (!pet_id || !name?.trim()) {
        return reply.code(400).send({ error: "invalid_body" });
      }
      let pet = ctx.store.pets.get(pet_id);
      if (!pet || pet.owner_id !== account_id) {
        return reply.code(404).send({ error: "pet_not_found" });
      }
      pet = patchPetLegacy({ ...pet, name: name.trim() });
      ctx.store.pets.set(pet_id, pet);
      ctx.persist();
      return { pet, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{
    Body: {
      pet_id: string;
      block_uid: string;
      event_id: string;
      command?: string;
    };
  }>("/api/v1/pet/nfc-feed", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const { pet_id, block_uid, event_id } = req.body ?? {};
    const block = lookupBlock(block_uid ?? "");
    if (!block) {
      return reply.code(400).send({ error: "unknown_block" });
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
    if (ctx.store.feedEvents.has(event_id!)) {
      return { pet: ctx.store.pets.get(pet_id!), duplicate: true, schema_version: SCHEMA_VERSION };
    }
    let pet = ctx.store.pets.get(pet_id!);
    if (!pet || pet.owner_id !== account_id) {
      return reply.code(404).send({ error: "pet_not_found" });
    }
    try {
      bindOrAssertNfcBlock(
        ctx.store.nfcBlockBindings,
        block_uid!,
        world_id,
        account_id,
        block,
      );
    } catch (e) {
      if (e instanceof NfcBlockBindError) {
        return reply.code(403).send({ error: e.code });
      }
      throw e;
    }
    if (block.block_category === "visit_gate") {
      return reply.code(400).send({ error: "use_visit_nfc" });
    }
    if (block.block_category === "toy") {
      const command = req.body?.command ?? "sit";
      const pre = evaluateCommand(pet, command);
      if (pre === "locked") {
        return reply.code(403).send({ error: "command_locked" });
      }
      if (pre === "unresponsive") {
        return reply.code(409).send({ error: "pet_unresponsive" });
      }
      if (pre === "unknown") {
        return reply.code(400).send({ error: "unknown_command" });
      }
      if (!tryConsumeSku(ctx.store, account_id, block.item_sku, 1)) {
        return reply.code(409).send({ error: "training_snack_empty" });
      }
      const trained = runCommand(pet, command, { treat_kind: "snack" });
      ctx.store.pets.set(pet_id!, trained.pet);
      ctx.store.consumeLogs.push({
        log_id: `log_${event_id}`,
        pet_id: pet.pet_id,
        action: "train",
        item_sku: block.item_sku,
        qty: 1,
        source: "block",
        ts: new Date().toISOString(),
      });
      ctx.persist();
      return {
        pet: trained.pet,
        block,
        reward: trained.reward,
        schema_version: SCHEMA_VERSION,
      };
    }
    if (block.item_sku !== "medicine_pack") {
      tryConsumeSku(ctx.store, account_id, block.item_sku, 1);
    }
    let fed;
    try {
      fed = applyFeed(pet, "nfc_block", {
        timezone_offset_min: world.timezone_offset_min,
        food_sku: resolveFoodSku(block.item_sku),
      });
    } catch (e) {
      if (e instanceof FeedRejectedError) {
        const msg = feedRejectMessage(e.code);
        ctx.store.worlds.set(world_id, {
          ...world,
          ambient_config: writeFeedRejectFeedback(
            world.ambient_config,
            e.code,
            msg,
          ),
          sync_version: world.sync_version + 1,
          updated_at: new Date().toISOString(),
        });
        ctx.persist();
        return reply.code(409).send({ error: e.code, message_zh: msg });
      }
      throw e;
    }
    if (block.feed_bonus > 0) {
      fed = {
        ...fed,
        pet: {
          ...fed.pet,
          hunger: Math.min(100, fed.pet.hunger + block.feed_bonus),
          mood: Math.min(100, fed.pet.mood + 2),
        },
      };
    }
    pet = simulatePet(fed.pet, world, { afterFeed: true });
    ctx.store.pets.set(pet_id!, pet);
    ctx.store.feedEvents.add(event_id!);
    ctx.store.consumeLogs.push({
      log_id: `log_${event_id}`,
      pet_id: pet.pet_id,
      action: "feed",
      item_sku: block.item_sku,
      qty: 1,
      source: "block",
      ts: new Date().toISOString(),
    });
    ctx.persist();
    return { pet, block, schema_version: SCHEMA_VERSION };
  });

  app.post<{ Body: { pet_id: string; image_url?: string } }>(
    "/api/v1/pet/portrait",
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
      let job = queuePortraitJob({
        pet_id: pet.pet_id,
        owner_id: account_id,
        source_image_url: req.body?.image_url ?? null,
      });
      job = completePortraitJob(job);
      ctx.store.portraitJobs.set(job.job_id, job);
      const next = patchPetLegacy({
        ...pet,
        portrait_url: job.result_url,
      });
      ctx.store.pets.set(pet_id!, next);
      ctx.persist();
      return { job, pet: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.get("/api/v1/pet/breeding/status", async (_req, reply) => {
    if (BREEDING_ENABLED) {
      return reply.code(501).send({ error: "not_implemented" });
    }
    return {
      enabled: false,
      reason: breedingUnavailableReason(),
      schema_version: SCHEMA_VERSION,
    };
  });
}