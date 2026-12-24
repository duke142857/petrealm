import type { NfcBlockDef } from "./schema";

export const NFC_BLOCKS: NfcBlockDef[] = [
  {
    block_uid: "BLK_FOOD_STD",
    item_sku: "virtual_food",
    feed_bonus: 0,
    label: "标准粮块",
    block_category: "food_deluxe",
    role_hint: "仪式喂·日常",
  },
  {
    block_uid: "BLK_FOOD_LUX",
    item_sku: "virtual_food_lux",
    feed_bonus: 8,
    label: "豪华粮块",
    block_category: "food_deluxe",
    role_hint: "仪式喂·加成",
  },
  {
    block_uid: "BLK_MED",
    item_sku: "medicine_pack",
    feed_bonus: 0,
    label: "药盒块",
    block_category: "medicine",
    role_hint: "照护·用药",
  },
  {
    block_uid: "BLK_TOY",
    item_sku: "training_snack",
    feed_bonus: 3,
    label: "零食玩具块",
    block_category: "toy",
    role_hint: "玩耍·心情",
  },
];

export function lookupBlock(block_uid: string): NfcBlockDef | null {
  return NFC_BLOCKS.find((b) => b.block_uid === block_uid) ?? null;
}