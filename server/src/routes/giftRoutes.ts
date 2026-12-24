import {
  SCHEMA_VERSION,
  assertNeighborGiftLimits,
  canVisit,
  createNeighborGift,
  friendshipPairKey,
  NeighborGiftError,
  patchFriendshipLegacy,
} from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import { tryConsumeInventoryId } from "../inventoryStore";
import {
  finalizeAccept,
  finalizeReturn,
  listGiftsForOwner,
} from "../neighborGiftService";
import { enqueueNotify } from "../notify";
import { getWorldForOwner } from "../worldHelpers";

export function registerGiftRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/api/v1/neighbor-gifts", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const gifts = listGiftsForOwner(ctx, account_id);
    return { gifts, schema_version: SCHEMA_VERSION };
  });

  app.post<{
    Body: {
      inventory_id: string;
      quantity: number;
      to_owner_id: string;
      idempotency_key: string;
    };
  }>("/api/v1/neighbor-gifts/send", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const { inventory_id, quantity, to_owner_id, idempotency_key } =
      req.body ?? {};
    if (!inventory_id || !to_owner_id || !idempotency_key || !quantity) {
      return reply.code(400).send({ error: "invalid_body" });
    }
    if (ctx.store.neighborGiftKeys.has(idempotency_key)) {
      const existing = [...ctx.store.neighborGifts.values()].find(
        (g) => g.idempotency_key === idempotency_key,
      );
      return { gift: existing, duplicate: true, schema_version: SCHEMA_VERSION };
    }
    const pack = getWorldForOwner(ctx.store, account_id)!;
    const targetWorldId = ctx.store.ownerToWorldId.get(to_owner_id);
    if (!targetWorldId) {
      return reply.code(404).send({ error: "neighbor_not_found" });
    }
    const frId = ctx.store.friendshipPairIndex.get(
      friendshipPairKey(pack.world_id, targetWorldId),
    );
    const friendship = frId
      ? patchFriendshipLegacy(ctx.store.friendships.get(frId)!)
      : undefined;
    if (!friendship || !canVisit(friendship, pack.world_id, targetWorldId)) {
      return reply.code(403).send({ error: "active_neighbor_required" });
    }
    const row = [...ctx.store.inventory.values()].find(
      (i) => i.inventory_id === inventory_id && i.owner_id === account_id,
    );
    if (!row) {
      return reply.code(404).send({ error: "inventory_not_found" });
    }
    try {
      assertNeighborGiftLimits(
        ctx.store.neighborGifts.values(),
        friendship,
        row.item_sku,
        quantity,
      );
      const giftDraft = createNeighborGift({
        friendship,
        from_owner_id: account_id,
        to_owner_id,
        from_world_id: pack.world_id,
        to_world_id: targetWorldId,
        item_sku: row.item_sku,
        item_type: row.item_type,
        quantity,
        idempotency_key,
      });
      const consumed = tryConsumeInventoryId(
        ctx.store,
        account_id,
        inventory_id,
        quantity,
      );
      if (!consumed) {
        return reply.code(400).send({ error: "insufficient_quantity" });
      }
      ctx.store.neighborGifts.set(giftDraft.gift_id, giftDraft);
      ctx.store.neighborGiftKeys.add(idempotency_key);
      enqueueNotify(
        ctx.store,
        to_owner_id,
        "neighbor_gift",
        "境邻赠礼",
        `收到 ${row.item_sku} ×${quantity}，请在 24 小时内确认`,
      );
      ctx.persist();
      return { gift: giftDraft, schema_version: SCHEMA_VERSION };
    } catch (e) {
      if (e instanceof NeighborGiftError) {
        return reply.code(400).send({ error: e.code });
      }
      throw e;
    }
  });

  app.post<{ Body: { gift_id: string } }>(
    "/api/v1/neighbor-gifts/accept",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const gift_id = req.body?.gift_id;
      const gift = ctx.store.neighborGifts.get(gift_id!);
      if (!gift || gift.to_owner_id !== account_id) {
        return reply.code(404).send({ error: "gift_not_found" });
      }
      try {
        const next = finalizeAccept(ctx, gift_id!);
        ctx.persist();
        return { gift: next, schema_version: SCHEMA_VERSION };
      } catch (e) {
        if (e instanceof NeighborGiftError) {
          return reply.code(400).send({ error: e.code });
        }
        throw e;
      }
    },
  );

  app.post<{ Body: { gift_id: string } }>(
    "/api/v1/neighbor-gifts/decline",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const gift_id = req.body?.gift_id;
      const gift = ctx.store.neighborGifts.get(gift_id!);
      if (!gift || gift.to_owner_id !== account_id) {
        return reply.code(404).send({ error: "gift_not_found" });
      }
      try {
        const next = finalizeReturn(ctx, gift_id!, "declined");
        enqueueNotify(
          ctx.store,
          gift.from_owner_id,
          "neighbor_gift",
          "赠礼被拒收",
          `${gift.item_sku} 已退回你的库存`,
        );
        ctx.persist();
        return { gift: next, schema_version: SCHEMA_VERSION };
      } catch (e) {
        if (e instanceof NeighborGiftError) {
          return reply.code(400).send({ error: e.code });
        }
        throw e;
      }
    },
  );

  app.post<{ Body: { gift_id: string } }>(
    "/api/v1/neighbor-gifts/cancel",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const gift_id = req.body?.gift_id;
      const gift = ctx.store.neighborGifts.get(gift_id!);
      if (!gift || gift.from_owner_id !== account_id) {
        return reply.code(404).send({ error: "gift_not_found" });
      }
      try {
        const next = finalizeReturn(ctx, gift_id!, "cancelled");
        ctx.persist();
        return { gift: next, schema_version: SCHEMA_VERSION };
      } catch (e) {
        if (e instanceof NeighborGiftError) {
          return reply.code(400).send({ error: e.code });
        }
        throw e;
      }
    },
  );
}