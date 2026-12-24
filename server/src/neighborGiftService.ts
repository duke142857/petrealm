import {
  resolveNeighborGift,
  NeighborGiftError,
  type NeighborGift,
  type Transaction,
} from "@petrealm/shared";
import type { AppContext } from "./context";
import { grantInventoryItem } from "./inventoryStore";
import { enqueueNotify } from "./notify";

export function listGiftsForOwner(
  ctx: AppContext,
  owner_id: string,
): NeighborGift[] {
  expireAndAutoAccept(ctx);
  return [...ctx.store.neighborGifts.values()].filter(
    (g) => g.from_owner_id === owner_id || g.to_owner_id === owner_id,
  );
}

function expireAndAutoAccept(ctx: AppContext): void {
  const now = Date.now();
  for (const gift of ctx.store.neighborGifts.values()) {
    if (gift.status !== "pending") {
      continue;
    }
    if (new Date(gift.expires_at).getTime() > now) {
      continue;
    }
    try {
      finalizeAccept(ctx, gift.gift_id, true);
    } catch {
      // already resolved
    }
  }
}

export function finalizeAccept(
  ctx: AppContext,
  gift_id: string,
  auto = false,
): NeighborGift {
  const gift = ctx.store.neighborGifts.get(gift_id);
  if (!gift) {
    throw new NeighborGiftError("gift_not_found");
  }
  const next = resolveNeighborGift(gift, auto ? "expired" : "accepted");
  grantInventoryItem(
    ctx.store,
    gift.to_owner_id,
    gift.item_type,
    gift.item_sku,
    gift.quantity,
  );
  ctx.store.neighborGifts.set(gift_id, next);
  recordTransfer(ctx, gift);
  ctx.store.consumeLogs.push({
    log_id: `log_gift_out_${gift.gift_id}`,
    pet_id: "neighbor_gift",
    action: "gift_send",
    item_sku: gift.item_sku,
    qty: gift.quantity,
    source: "neighbor_gift",
    ts: next.resolved_at!,
  });
  ctx.store.consumeLogs.push({
    log_id: `log_gift_in_${gift.gift_id}`,
    pet_id: "neighbor_gift",
    action: "gift_recv",
    item_sku: gift.item_sku,
    qty: gift.quantity,
    source: "neighbor_gift",
    ts: next.resolved_at!,
  });
  if (!auto) {
    enqueueNotify(
      ctx.store,
      gift.from_owner_id,
      "neighbor_gift",
      "赠礼已被收下",
      `${gift.item_sku} ×${gift.quantity}`,
    );
  }
  return next;
}

export function finalizeReturn(
  ctx: AppContext,
  gift_id: string,
  status: "declined" | "cancelled",
): NeighborGift {
  const gift = ctx.store.neighborGifts.get(gift_id);
  if (!gift) {
    throw new NeighborGiftError("gift_not_found");
  }
  const next = resolveNeighborGift(gift, status);
  grantInventoryItem(
    ctx.store,
    gift.from_owner_id,
    gift.item_type,
    gift.item_sku,
    gift.quantity,
  );
  ctx.store.neighborGifts.set(gift_id, next);
  return next;
}

function recordTransfer(ctx: AppContext, gift: NeighborGift): void {
  const txn: Transaction = {
    txn_id: `txn_gift_${gift.gift_id}`,
    owner_id: gift.from_owner_id,
    type: "transfer",
    ref_id: gift.gift_id,
    amount_cents: 0,
    currency: "CNY",
    commission_rate: 0,
    commission_amount: 0,
    status: "settled",
    idempotency_key: `gift_${gift.idempotency_key}`,
    created_at: new Date().toISOString(),
    settled_at: new Date().toISOString(),
  };
  ctx.store.transactions.set(txn.txn_id, txn);
}