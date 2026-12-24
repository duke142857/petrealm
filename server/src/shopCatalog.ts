import {
  getPetFoodSku,
  resolveFoodSku,
  foodSummaryZh,
} from "@petrealm/shared";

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
  /** 品牌粮货架文案 */
  benefit_zh?: string;
  own_brand?: boolean;
  partner_ad?: boolean;
}

export const CATALOG: CatalogSku[] = [
  { sku: "H0", name: "裸机 H0", price_cents: 36900, item_type: "hardware", deliver_qty: 0 },
  { sku: "B1_corgi", name: "柯基启动包 B1", price_cents: 9900, item_type: "outfit", deliver_qty: 0 },
  { sku: "S0_adopt", name: "架认领 S0", price_cents: 2900, item_type: "outfit", deliver_qty: 0 },
  { sku: "litter_bag", name: "数字猫砂包", price_cents: 1200, item_type: "litter", deliver_qty: 5 },
  { sku: "medicine_pack", name: "药品包", price_cents: 2500, item_type: "medicine", deliver_qty: 3 },
  {
    sku: "training_snack",
    name: "训练零食",
    price_cents: 800,
    item_type: "training_snack",
    deliver_qty: 5,
  },
];

export function foodToCatalogSku(sku: string): CatalogSku | undefined {
  const def = getPetFoodSku(resolveFoodSku(sku));
  if (!def || def.deliver_qty <= 0) {
    return undefined;
  }
  return {
    sku: def.sku,
    name: `${def.brand_zh} ${def.product_zh}`,
    price_cents: def.price_cents,
    item_type: "food",
    deliver_qty: def.deliver_qty,
    benefit_zh: foodSummaryZh(def),
    own_brand: def.own_brand,
    partner_ad: Boolean(def.ad_slot_id),
  };
}

export function findSku(sku: string): CatalogSku | undefined {
  const food = foodToCatalogSku(sku);
  if (food) {
    return food;
  }
  return CATALOG.find((s) => s.sku === sku);
}