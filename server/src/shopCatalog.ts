export interface CatalogSku {
  sku: string;
  name: string;
  price_cents: number;
  item_type:
    | "food"
    | "medicine"
    | "litter"
    | "training_snack"
    | "prop_block"
    | "outfit"
    | "hardware";
  deliver_qty: number;
}

export const CATALOG: CatalogSku[] = [
  { sku: "H0", name: "裸机 H0", price_cents: 36900, item_type: "hardware", deliver_qty: 0 },
  { sku: "B1_corgi", name: "柯基启动包 B1", price_cents: 9900, item_type: "outfit", deliver_qty: 0 },
  { sku: "S0_adopt", name: "架认领 S0", price_cents: 2900, item_type: "outfit", deliver_qty: 0 },
  { sku: "litter_bag", name: "数字猫砂包", price_cents: 1200, item_type: "litter", deliver_qty: 5 },
  { sku: "virtual_food", name: "虚拟粮包", price_cents: 600, item_type: "food", deliver_qty: 10 },
  { sku: "virtual_food_lux", name: "豪华虚拟粮", price_cents: 1500, item_type: "food", deliver_qty: 10 },
  { sku: "medicine_pack", name: "药品包", price_cents: 2500, item_type: "medicine", deliver_qty: 3 },
  {
    sku: "training_snack",
    name: "训练零食",
    price_cents: 800,
    item_type: "training_snack",
    deliver_qty: 5,
  },
];

export function findSku(sku: string): CatalogSku | undefined {
  return CATALOG.find((s) => s.sku === sku);
}