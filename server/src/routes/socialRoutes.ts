import {
  SCHEMA_VERSION,
  acceptFriendship,
  acceptVisit,
  applyVisitToWorlds,
  beginReturn,
  canVisit,
  canNeighborGiftNow,
  completeVisit,
  createFriendRequest,
  patchFriendshipLegacy,
  createVisitInvite,
  failVisit,
  friendshipPairKey,
  revokeFriendship,
  visitShouldAutoReturn,
  VisitError,
  FriendshipError,
  bindOrAssertNfcBlock,
  lookupBlock,
  findPendingInviteForHost,
  findGuestInProgressVisit,
  resolveVisitNfcAction,
  NfcBlockBindError,
  resolveVisitHostRealmId,
  rememberVisitHost,
  applyGiftTransfer,
  resolveGameConfig,
  patchPetLegacy,
  TransferError,
} from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import { enqueueNotify } from "../notify";
import { getWorldForOwner } from "../worldHelpers";
import { realmIdFromBody } from "../realmIdBody";

function friendshipsForWorld(
  ctx: AppContext,
  world_id: string,
): import("@petrealm/shared").Friendship[] {
  return [...ctx.store.friendships.values()].filter(
    (f) =>
      (f.world_id_a === world_id || f.world_id_b === world_id) &&
      f.relation_status !== "revoked",
  );
}

export function registerSocialRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/api/v1/friends", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const pack = getWorldForOwner(ctx.store, account_id);
    if (!pack) {
      return reply.code(404).send({ error: "world_not_found" });
    }
    const list = [...ctx.store.friendships.values()]
      .filter(
        (f) =>
          (f.world_id_a === pack.world_id || f.world_id_b === pack.world_id) &&
          f.relation_status !== "revoked",
      )
      .map((raw) => {
        const f = patchFriendshipLegacy(raw);
        const other_world_id =
          f.world_id_a === pack.world_id ? f.world_id_b : f.world_id_a;
        const other = ctx.store.worlds.get(other_world_id);
        return {
          ...f,
          other_world_id,
          other_owner_id: other?.owner_id ?? null,
          other_realm_id: other?.realm_id ?? null,
          can_neighbor_gift:
            f.relation_status === "active" && canNeighborGiftNow(f),
        };
      });
    return { friendships: list, schema_version: SCHEMA_VERSION };
  });

  app.post<{ Body: { realm_id?: string; micropet_id?: string } }>(
    "/api/v1/friends/request",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const realm_id = realmIdFromBody(req.body ?? undefined);
      if (!realm_id) {
        return reply.code(400).send({ error: "realm_id_required" });
      }
      const pack = getWorldForOwner(ctx.store, account_id)!;
      const target_world_id = ctx.store.realmIdToWorldId.get(realm_id);
      if (!target_world_id) {
        return reply.code(404).send({ error: "realm_not_found" });
      }
      const target = ctx.store.worlds.get(target_world_id)!;
      const key = friendshipPairKey(pack.world_id, target_world_id);
      const existingId = ctx.store.friendshipPairIndex.get(key);
      if (existingId) {
        return {
          friendship: ctx.store.friendships.get(existingId),
          schema_version: SCHEMA_VERSION,
        };
      }
      try {
        const friendship = createFriendRequest(pack.world, target);
        ctx.store.friendships.set(friendship.friendship_id, friendship);
        ctx.store.friendshipPairIndex.set(key, friendship.friendship_id);
        enqueueNotify(
          ctx.store,
          target.owner_id,
          "friend_request",
          "新的境邻申请",
          `${pack.world.realm_id} 想加你为好友`,
        );
        ctx.persist();
        return { friendship, schema_version: SCHEMA_VERSION };
      } catch (e) {
        if (e instanceof FriendshipError) {
          return reply.code(400).send({ error: e.code });
        }
        throw e;
      }
    },
  );

  app.post<{ Body: { friendship_id: string } }>(
    "/api/v1/friends/accept",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const friendship_id = req.body?.friendship_id;
      const friendship = ctx.store.friendships.get(friendship_id!);
      if (!friendship) {
        return reply.code(404).send({ error: "not_found" });
      }
      const pack = getWorldForOwner(ctx.store, account_id)!;
      if (
        friendship.world_id_b !== pack.world_id &&
        friendship.world_id_a !== pack.world_id
      ) {
        return reply.code(403).send({ error: "forbidden" });
      }
      try {
        const next = acceptFriendship(friendship);
        ctx.store.friendships.set(friendship_id!, next);
        ctx.persist();
        return { friendship: next, schema_version: SCHEMA_VERSION };
      } catch (e) {
        if (e instanceof FriendshipError) {
          return reply.code(400).send({ error: e.code });
        }
        throw e;
      }
    },
  );

  app.post<{ Body: { friendship_id: string } }>(
    "/api/v1/friends/revoke",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const friendship_id = req.body?.friendship_id;
      const friendship = ctx.store.friendships.get(friendship_id!);
      if (!friendship) {
        return reply.code(404).send({ error: "not_found" });
      }
      const pack = getWorldForOwner(ctx.store, account_id)!;
      if (
        friendship.world_id_a !== pack.world_id &&
        friendship.world_id_b !== pack.world_id
      ) {
        return reply.code(403).send({ error: "forbidden" });
      }
      const next = revokeFriendship(friendship);
      ctx.store.friendships.set(friendship_id!, next);
      for (const visit of ctx.store.visits.values()) {
        if (
          visit.status === "in_progress" &&
          (visit.host_world_id === pack.world_id ||
            visit.guest_owner_world_id === pack.world_id)
        ) {
          const failed = failVisit(visit, "revoked");
          ctx.store.visits.set(visit.visit_id, failed);
        }
      }
      ctx.persist();
      return { friendship: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{
    Body: {
      host_realm_id?: string;
      host_micropet_id?: string;
      guest_pet_id: string;
      planned_duration_min?: number;
      idempotency_key: string;
    };
  }>("/api/v1/visit/start", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const body = req.body ?? {};
    const guestPack = getWorldForOwner(ctx.store, account_id)!;
    let host_realm_id = realmIdFromBody(
      body,
      "host_realm_id",
      "host_micropet_id",
    );
    if (!host_realm_id) {
      host_realm_id = resolveVisitHostRealmId(
        guestPack.world,
        null,
        friendshipsForWorld(ctx, guestPack.world_id),
        ctx.store.realmIdToWorldId,
      );
    }
    const { guest_pet_id, planned_duration_min, idempotency_key } = body;
    if (!host_realm_id || !guest_pet_id || !idempotency_key) {
      return reply
        .code(400)
        .send({ error: "host_realm_and_pet_required" });
    }
    if (ctx.store.visitKeys.has(idempotency_key)) {
      const existing = [...ctx.store.visits.values()].find(
        (v) => v.idempotency_key === idempotency_key,
      );
      return { visit: existing, duplicate: true, schema_version: SCHEMA_VERSION };
    }
    const host_world_id = ctx.store.realmIdToWorldId.get(host_realm_id);
    if (!host_world_id) {
      return reply.code(404).send({ error: "host_not_found" });
    }
    const host = ctx.store.worlds.get(host_world_id)!;
    const guest_pet = ctx.store.pets.get(guest_pet_id);
    if (!guest_pet || guest_pet.owner_id !== account_id) {
      return reply.code(404).send({ error: "pet_not_found" });
    }
    const frId = ctx.store.friendshipPairIndex.get(
      friendshipPairKey(host_world_id, guestPack.world_id),
    );
    const friendship = frId ? ctx.store.friendships.get(frId) : undefined;
    if (!canVisit(friendship, host_world_id, guestPack.world_id)) {
      return reply.code(403).send({ error: "friendship_required" });
    }
    try {
      const visit = createVisitInvite({
        host_world: host,
        guest_world: guestPack.world,
        guest_pet,
        planned_duration_min,
        idempotency_key,
      });
      ctx.store.visits.set(visit.visit_id, visit);
      ctx.store.visitKeys.add(idempotency_key);
      const guestWorldNext = {
        ...guestPack.world,
        ambient_config: rememberVisitHost(
          guestPack.world.ambient_config,
          host_realm_id,
        ),
        sync_version: guestPack.world.sync_version + 1,
        updated_at: new Date().toISOString(),
      };
      ctx.store.worlds.set(guestPack.world_id, guestWorldNext);
      enqueueNotify(
        ctx.store,
        host.owner_id,
        "visit_invite",
        "有宠来做客",
        `${guest_pet.name} 想来串门`,
      );
      ctx.persist();
      return { visit, schema_version: SCHEMA_VERSION };
    } catch (e) {
      if (e instanceof VisitError) {
        return reply.code(400).send({ error: e.code });
      }
      throw e;
    }
  });

  app.post<{
    Body: {
      event_id: string;
      block_uid: string;
      host_realm_id?: string;
      host_micropet_id?: string;
      guest_pet_id?: string;
      idempotency_key?: string;
    };
  }>("/api/v1/visit/nfc", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const body = req.body ?? {};
    const { event_id, block_uid, guest_pet_id } = body;
    if (!event_id || !block_uid) {
      return reply.code(400).send({ error: "invalid_body" });
    }
    if (ctx.store.visitBlockEvents.has(event_id)) {
      return { duplicate: true, schema_version: SCHEMA_VERSION };
    }
    const block = lookupBlock(block_uid);
    if (!block || block.block_category !== "visit_gate") {
      return reply.code(400).send({ error: "not_visit_block" });
    }
    const pack = getWorldForOwner(ctx.store, account_id)!;
    const world = pack.world;
    try {
      bindOrAssertNfcBlock(
        ctx.store.nfcBlockBindings,
        block_uid,
        world.world_id,
        account_id,
        block,
      );
    } catch (e) {
      if (e instanceof NfcBlockBindError) {
        return reply.code(403).send({ error: e.code });
      }
      throw e;
    }
    const pending = findPendingInviteForHost(
      ctx.store.visits.values(),
      world.world_id,
    );
    const guestActive = findGuestInProgressVisit(
      ctx.store.visits.values(),
      world.world_id,
    );
    let action;
    try {
      action = resolveVisitNfcAction(block, {
        has_pending_invite_for_host: !!pending,
        guest_visit_in_progress: !!guestActive,
      });
    } catch {
      return reply.code(400).send({ error: "not_visit_block" });
    }

    if (action === "accept") {
      if (!pending) {
        return reply.code(404).send({ error: "no_pending_invite" });
      }
      if (pack.world_id !== pending.host_world_id) {
        return reply.code(403).send({ error: "host_only" });
      }
      try {
        const host = ctx.store.worlds.get(pending.host_world_id)!;
        const guestOwner = ctx.store.worlds.get(pending.guest_owner_world_id)!;
        let next = acceptVisit(pending);
        const worlds = applyVisitToWorlds(next, host, guestOwner, "start");
        ctx.store.worlds.set(host.world_id, worlds.host);
        ctx.store.worlds.set(guestOwner.world_id, worlds.guestOwner);
        ctx.store.visits.set(pending.visit_id, next);
        ctx.store.visitBlockEvents.add(event_id);
        ctx.persist();
        return { visit: next, action, schema_version: SCHEMA_VERSION };
      } catch (e) {
        if (e instanceof VisitError) {
          return reply.code(400).send({ error: e.code });
        }
        throw e;
      }
    }

    if (action === "return") {
      const visit = guestActive;
      if (!visit) {
        return reply.code(404).send({ error: "no_active_visit" });
      }
      const host = ctx.store.worlds.get(visit.host_world_id)!;
      const guestOwner = ctx.store.worlds.get(visit.guest_owner_world_id)!;
      const returning = beginReturn(visit, "reminder");
      const done = completeVisit(returning, "reminder");
      const worlds = applyVisitToWorlds(done, host, guestOwner, "end");
      ctx.store.worlds.set(host.world_id, worlds.host);
      ctx.store.worlds.set(guestOwner.world_id, worlds.guestOwner);
      ctx.store.visits.set(visit.visit_id, done);
      ctx.store.visitBlockEvents.add(event_id);
      ctx.persist();
      return { visit: done, action, schema_version: SCHEMA_VERSION };
    }

    let host_realm_id = realmIdFromBody(
      body,
      "host_realm_id",
      "host_micropet_id",
    );
    if (!host_realm_id) {
      host_realm_id = resolveVisitHostRealmId(
        world,
        null,
        friendshipsForWorld(ctx, world.world_id),
        ctx.store.realmIdToWorldId,
      );
    }
    const active_pet_id = guest_pet_id ?? world.active_pet_id;
    if (!host_realm_id || !active_pet_id) {
      return reply.code(400).send({ error: "host_realm_and_pet_required" });
    }
    const idempotency_key =
      body.idempotency_key ?? `nfc_visit_${event_id}`;
    if (ctx.store.visitKeys.has(idempotency_key)) {
      const existing = [...ctx.store.visits.values()].find(
        (v) => v.idempotency_key === idempotency_key,
      );
      ctx.store.visitBlockEvents.add(event_id);
      return { visit: existing, action, duplicate: true, schema_version: SCHEMA_VERSION };
    }
    const host_world_id = ctx.store.realmIdToWorldId.get(host_realm_id);
    if (!host_world_id) {
      return reply.code(404).send({ error: "host_not_found" });
    }
    const host = ctx.store.worlds.get(host_world_id)!;
    const guest_pet = ctx.store.pets.get(active_pet_id);
    if (!guest_pet || guest_pet.owner_id !== account_id) {
      return reply.code(404).send({ error: "pet_not_found" });
    }
    const frId = ctx.store.friendshipPairIndex.get(
      friendshipPairKey(host_world_id, world.world_id),
    );
    const friendship = frId ? ctx.store.friendships.get(frId) : undefined;
    if (!canVisit(friendship, host_world_id, world.world_id)) {
      return reply.code(403).send({ error: "friendship_required" });
    }
    try {
      const visit = createVisitInvite({
        host_world: host,
        guest_world: world,
        guest_pet,
        idempotency_key,
      });
      ctx.store.visits.set(visit.visit_id, visit);
      ctx.store.visitKeys.add(idempotency_key);
      ctx.store.worlds.set(world.world_id, {
        ...world,
        ambient_config: rememberVisitHost(
          world.ambient_config,
          host_realm_id,
        ),
        sync_version: world.sync_version + 1,
        updated_at: new Date().toISOString(),
      });
      enqueueNotify(
        ctx.store,
        host.owner_id,
        "visit_invite",
        "有宠来做客",
        `${guest_pet.name} 想来串门（门牌块）`,
      );
      ctx.store.visitBlockEvents.add(event_id);
      ctx.persist();
      return { visit, action, schema_version: SCHEMA_VERSION };
    } catch (e) {
      if (e instanceof VisitError) {
        return reply.code(400).send({ error: e.code });
      }
      throw e;
    }
  });

  app.post<{ Body: { visit_id: string } }>(
    "/api/v1/visit/accept",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const visit_id = req.body?.visit_id;
      const visit = ctx.store.visits.get(visit_id!);
      if (!visit) {
        return reply.code(404).send({ error: "not_found" });
      }
      const host = ctx.store.worlds.get(visit.host_world_id)!;
      const guestOwner = ctx.store.worlds.get(visit.guest_owner_world_id)!;
      const pack = getWorldForOwner(ctx.store, account_id)!;
      if (pack.world_id !== host.world_id) {
        return reply.code(403).send({ error: "host_only" });
      }
      try {
        let next = acceptVisit(visit);
        const worlds = applyVisitToWorlds(next, host, guestOwner, "start");
        ctx.store.worlds.set(host.world_id, worlds.host);
        ctx.store.worlds.set(guestOwner.world_id, worlds.guestOwner);
        ctx.store.visits.set(visit_id!, next);
        ctx.persist();
        return { visit: next, schema_version: SCHEMA_VERSION };
      } catch (e) {
        if (e instanceof VisitError) {
          return reply.code(400).send({ error: e.code });
        }
        throw e;
      }
    },
  );

  app.post<{
    Body: { visit_id: string; return_path?: "voice_call" | "reminder" };
  }>("/api/v1/visit/return", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const visit_id = req.body?.visit_id;
    const visit = ctx.store.visits.get(visit_id!);
    if (!visit) {
      return reply.code(404).send({ error: "not_found" });
    }
    const path = req.body?.return_path ?? "reminder";
    const pack = getWorldForOwner(ctx.store, account_id)!;
    if (
      pack.world_id !== visit.guest_owner_world_id &&
      pack.world_id !== visit.host_world_id
    ) {
      return reply.code(403).send({ error: "forbidden" });
    }
    const host = ctx.store.worlds.get(visit.host_world_id)!;
    const guestOwner = ctx.store.worlds.get(visit.guest_owner_world_id)!;
    const returning = beginReturn(visit, path);
    const done = completeVisit(returning, path);
    const worlds = applyVisitToWorlds(done, host, guestOwner, "end");
    ctx.store.worlds.set(host.world_id, worlds.host);
    ctx.store.worlds.set(guestOwner.world_id, worlds.guestOwner);
    ctx.store.visits.set(visit_id!, done);
    enqueueNotify(
      ctx.store,
      guestOwner.owner_id,
      "visit_return",
      "宠物回家啦",
      "串门结束，欢迎看看它的小故事",
    );
    ctx.persist();
    return { visit: done, schema_version: SCHEMA_VERSION };
  });

  app.post<{
    Body: {
      pet_id: string;
      friend_realm_id?: string;
      friend_micropet_id?: string;
    };
  }>("/api/v1/pet/gift-transfer", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const { pet_id } = req.body ?? {};
    const friend_realm_id = realmIdFromBody(
      req.body ?? undefined,
      "friend_realm_id",
      "friend_micropet_id",
    );
    let pet = ctx.store.pets.get(pet_id!);
    if (!pet || pet.owner_id !== account_id) {
      return reply.code(404).send({ error: "pet_not_found" });
    }
    pet = patchPetLegacy(pet);
    const pack = getWorldForOwner(ctx.store, account_id)!;
    if (!friend_realm_id) {
      return reply.code(400).send({ error: "realm_id_required" });
    }
    const target_world_id = ctx.store.realmIdToWorldId.get(friend_realm_id);
    if (!target_world_id) {
      return reply.code(404).send({ error: "friend_not_found" });
    }
    const target = ctx.store.worlds.get(target_world_id)!;
    const frId = ctx.store.friendshipPairIndex.get(
      friendshipPairKey(pack.world_id, target_world_id),
    );
    const friendship = frId ? ctx.store.friendships.get(frId) : undefined;
    if (!canVisit(friendship, pack.world_id, target_world_id)) {
      return reply.code(403).send({ error: "friendship_required" });
    }
    if (target.family_pet_ids.length >= 3) {
      return reply.code(400).send({ error: "friend_family_full" });
    }
    const cfg = resolveGameConfig(account_id);
    try {
      const transferred = applyGiftTransfer(pet, target.owner_id, cfg);
      ctx.store.pets.set(pet_id!, transferred);
      const world_id = pack.world_id;
      const world = ctx.store.worlds.get(world_id)!;
      const family = world.family_pet_ids.filter((id) => id !== pet_id);
      const nextWorld = {
        ...world,
        family_pet_ids: family,
        active_pet_id:
          world.active_pet_id === pet_id
            ? family[0] ?? null
            : world.active_pet_id,
        sync_version: world.sync_version + 1,
        updated_at: new Date().toISOString(),
      };
      ctx.store.worlds.set(world_id, nextWorld);
      const friendWorld = ctx.store.worlds.get(target_world_id)!;
      ctx.store.worlds.set(target_world_id, {
        ...friendWorld,
        family_pet_ids: [...friendWorld.family_pet_ids, pet_id!].slice(0, 3),
        host_mode: "pet_enabled" as const,
        sync_version: friendWorld.sync_version + 1,
        updated_at: new Date().toISOString(),
      });
      enqueueNotify(
        ctx.store,
        target.owner_id,
        "gift_transfer",
        "收到赠宠",
        `${pet.name} 来到了你的宠·境`,
      );
      ctx.persist();
      return { pet: transferred, schema_version: SCHEMA_VERSION };
    } catch (e) {
      if (e instanceof TransferError) {
        return reply.code(400).send({ error: e.code });
      }
      throw e;
    }
  });

  app.get("/api/v1/visit/active", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const pack = getWorldForOwner(ctx.store, account_id)!;
    const active = [...ctx.store.visits.values()].filter(
      (v) =>
        (v.host_world_id === pack.world_id ||
          v.guest_owner_world_id === pack.world_id) &&
        (v.status === "invited" ||
          v.status === "in_progress" ||
          v.status === "returning"),
    );
    return { visits: active, schema_version: SCHEMA_VERSION };
  });
}

export function tickVisits(ctx: AppContext): void {
  const now = Date.now();
  for (const visit of ctx.store.visits.values()) {
    if (!visitShouldAutoReturn(visit, now)) {
      continue;
    }
    const host = ctx.store.worlds.get(visit.host_world_id);
    const guestOwner = ctx.store.worlds.get(visit.guest_owner_world_id);
    if (!host || !guestOwner) {
      continue;
    }
    const done = completeVisit(visit, "timeout");
    const worlds = applyVisitToWorlds(done, host, guestOwner, "end");
    ctx.store.worlds.set(host.world_id, worlds.host);
    ctx.store.worlds.set(guestOwner.world_id, worlds.guestOwner);
    ctx.store.visits.set(visit.visit_id, done);
    enqueueNotify(
      ctx.store,
      guestOwner.owner_id,
      "visit_timeout",
      "串门时间到",
      "宠物已自动回家",
    );
  }
}