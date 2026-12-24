import type {
  Friendship,
  InventoryItemType,
  NeighborGift,
  NeighborGiftStatus,
} from "./schema";
import { friendshipPairKey, friendshipActiveSince } from "./friendship";

export const NEIGHBOR_GIFT_MIN_DAYS = 7;
export const NEIGHBOR_GIFT_MAX_TX_PER_PAIR_DAY = 3;
export const NEIGHBOR_GIFT_MAX_UNITS_PER_SKU_DAY = 20;
export const NEIGHBOR_GIFT_TTL_MS = 24 * 60 * 60 * 1000;

const GIFTABLE_TYPES = new Set<InventoryItemType>([
  "food",
  "medicine",
  "nutrition",
  "training_snack",
  "litter",
]);

export class NeighborGiftError extends Error {
  code: string;

  constructor(code: string) {
    super(code);
    this.name = "NeighborGiftError";
    this.code = code;
  }
}

export function isGiftableItemType(item_type: InventoryItemType): boolean {
  return GIFTABLE_TYPES.has(item_type);
}

export function canNeighborGiftNow(friendship: Friendship): boolean {
  if (friendship.relation_status !== "active") {
    return false;
  }
  const since = new Date(friendshipActiveSince(friendship)).getTime();
  const days = (Date.now() - since) / 86_400_000;
  return days >= NEIGHBOR_GIFT_MIN_DAYS;
}

function ymdUtc(d = new Date()): string {
  return d.toISOString().slice(0, 10);
}

function isCountableGift(status: NeighborGiftStatus): boolean {
  return status === "pending" || status === "accepted";
}

export function assertNeighborGiftLimits(
  gifts: Iterable<NeighborGift>,
  friendship: Friendship,
  item_sku: string,
  quantity: number,
): void {
  const pair = friendshipPairKey(
    friendship.world_id_a,
    friendship.world_id_b,
  );
  const today = ymdUtc();
  let tx = 0;
  let unitsForSku = 0;
  for (const g of gifts) {
    if (!isCountableGift(g.status)) {
      continue;
    }
    if (g.created_at.slice(0, 10) !== today) {
      continue;
    }
    const gPair = friendshipPairKey(g.from_world_id, g.to_world_id);
    if (gPair !== pair) {
      continue;
    }
    tx += 1;
    if (g.item_sku === item_sku) {
      unitsForSku += g.quantity;
    }
  }
  if (tx >= NEIGHBOR_GIFT_MAX_TX_PER_PAIR_DAY) {
    throw new NeighborGiftError("gift_daily_tx_limit");
  }
  if (unitsForSku + quantity > NEIGHBOR_GIFT_MAX_UNITS_PER_SKU_DAY) {
    throw new NeighborGiftError("gift_daily_sku_limit");
  }
}

export function createNeighborGift(input: {
  friendship: Friendship;
  from_owner_id: string;
  to_owner_id: string;
  from_world_id: string;
  to_world_id: string;
  item_sku: string;
  item_type: InventoryItemType;
  quantity: number;
  idempotency_key: string;
}): NeighborGift {
  if (!canNeighborGiftNow(input.friendship)) {
    throw new NeighborGiftError("friendship_too_new");
  }
  if (!isGiftableItemType(input.item_type)) {
    throw new NeighborGiftError("item_not_giftable");
  }
  if (input.quantity < 1) {
    throw new NeighborGiftError("invalid_quantity");
  }
  const now = new Date();
  return {
    gift_id: `gift_${Math.random().toString(36).slice(2, 12)}`,
    friendship_id: input.friendship.friendship_id,
    from_owner_id: input.from_owner_id,
    to_owner_id: input.to_owner_id,
    from_world_id: input.from_world_id,
    to_world_id: input.to_world_id,
    item_sku: input.item_sku,
    item_type: input.item_type,
    quantity: input.quantity,
    status: "pending",
    created_at: now.toISOString(),
    expires_at: new Date(now.getTime() + NEIGHBOR_GIFT_TTL_MS).toISOString(),
    resolved_at: null,
    idempotency_key: input.idempotency_key,
  };
}

export function resolveNeighborGift(
  gift: NeighborGift,
  status: Exclude<NeighborGiftStatus, "pending">,
): NeighborGift {
  if (gift.status !== "pending") {
    throw new NeighborGiftError("gift_not_pending");
  }
  return {
    ...gift,
    status,
    resolved_at: new Date().toISOString(),
  };
}