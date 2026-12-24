import type { InventoryItem, InventoryItemType } from "./schema";

export function addInventory(
  items: InventoryItem[],
  input: {
    owner_id: string;
    item_type: InventoryItemType;
    item_sku: string;
    quantity: number;
  },
): InventoryItem[] {
  const existing = items.find(
    (i) => i.owner_id === input.owner_id && i.item_sku === input.item_sku,
  );
  if (existing) {
    return items.map((i) =>
      i.inventory_id === existing.inventory_id
        ? { ...i, quantity: i.quantity + input.quantity }
        : i,
    );
  }
  const row: InventoryItem = {
    inventory_id: `inv_${Math.random().toString(36).slice(2, 10)}`,
    owner_id: input.owner_id,
    item_type: input.item_type,
    item_sku: input.item_sku,
    quantity: input.quantity,
    acquired_at: new Date().toISOString(),
    expires_at: null,
  };
  return [...items, row];
}

export function consumeInventory(
  items: InventoryItem[],
  owner_id: string,
  item_sku: string,
  qty: number,
): { items: InventoryItem[]; ok: boolean } {
  const row = items.find(
    (i) => i.owner_id === owner_id && i.item_sku === item_sku,
  );
  if (!row || row.quantity < qty) {
    return { items, ok: false };
  }
  const nextQty = row.quantity - qty;
  if (nextQty === 0) {
    return {
      items: items.filter((i) => i.inventory_id !== row.inventory_id),
      ok: true,
    };
  }
  return {
    items: items.map((i) =>
      i.inventory_id === row.inventory_id
        ? { ...i, quantity: nextQty }
        : i,
    ),
    ok: true,
  };
}