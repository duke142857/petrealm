import {
  addInventory,
  consumeInventory,
  consumeInventoryById,
} from "@petrealm/shared";
import type { InventoryItemType } from "@petrealm/shared";
import type { MemoryStore } from "./store";

export function listInventory(store: MemoryStore, owner_id: string) {
  return [...store.inventory.values()].filter((i) => i.owner_id === owner_id);
}

function replaceOwnerRows(
  store: MemoryStore,
  owner_id: string,
  ownerRows: ReturnType<typeof listInventory>,
): void {
  for (const row of [...store.inventory.values()]) {
    if (row.owner_id === owner_id) {
      store.inventory.delete(row.inventory_id);
    }
  }
  for (const row of ownerRows) {
    store.inventory.set(row.inventory_id, row);
  }
}

export function grantSku(
  store: MemoryStore,
  owner_id: string,
  item_sku: string,
  item_type: InventoryItemType,
  quantity: number,
): void {
  const merged = addInventory(listInventory(store, owner_id), {
    owner_id,
    item_type,
    item_sku,
    quantity,
  });
  replaceOwnerRows(store, owner_id, merged);
}

export function tryConsumeSku(
  store: MemoryStore,
  owner_id: string,
  item_sku: string,
  qty: number,
): boolean {
  const { items, ok } = consumeInventory(
    listInventory(store, owner_id),
    owner_id,
    item_sku,
    qty,
  );
  if (!ok) {
    return false;
  }
  replaceOwnerRows(store, owner_id, items);
  return true;
}

export function tryConsumeInventoryId(
  store: MemoryStore,
  owner_id: string,
  inventory_id: string,
  qty: number,
) {
  const { items, ok, row } = consumeInventoryById(
    listInventory(store, owner_id),
    owner_id,
    inventory_id,
    qty,
  );
  if (!ok || !row) {
    return null;
  }
  replaceOwnerRows(store, owner_id, items);
  return row;
}

export function grantInventoryItem(
  store: MemoryStore,
  owner_id: string,
  item_type: InventoryItemType,
  item_sku: string,
  quantity: number,
): void {
  grantSku(store, owner_id, item_sku, item_type, quantity);
}