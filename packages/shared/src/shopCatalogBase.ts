import type { SkuOverride } from "./platformConfig";

export type ShopItemType =
  | "food"
  | "medicine"
  | "litter"
  | "training_snack"
  | "prop_block"
  | "outfit"
  | "hardware";

export interface ShopCatalogSku {
  sku: string;
  name: string;
  price_cents: number;
  item_type: ShopItemType;
  deliver_qty: number;
  benefit_zh?: string;
  own_brand?: boolean;
  partner_ad?: boolean;
  /** 硬件 / 虚拟物默认上架 */
  catalog_listed?: boolean;
}

/** 非品牌粮：硬件、装扮、消耗品（品牌粮见 petFoodCatalog） */
export const BASE_SHOP_CATALOG: ShopCatalogSku[] = [
  {
    sku: "H0",
    name: "裸机 H0",
    price_cents: 36900,
    item_type: "hardware",
    deliver_qty: 0,
    catalog_listed: true,
  },
  {
    sku: "H1_pro",
    name: "方寸境 Pro H1（带氛围灯）",
    price_cents: 42900,
    item_type: "hardware",
    deliver_qty: 0,
    catalog_listed: true,
  },
  {
    sku: "B1_corgi",
    name: "柯基启动包 B1",
    price_cents: 9900,
    item_type: "outfit",
    deliver_qty: 0,
    catalog_listed: true,
  },
  {
    sku: "S0_adopt",
    name: "架认领 S0",
    price_cents: 2900,
    item_type: "outfit",
    deliver_qty: 0,
    catalog_listed: true,
  },
  {
    sku: "prop_block_nfc",
    name: "NFC 玩具积木",
    price_cents: 4900,
    item_type: "prop_block",
    deliver_qty: 1,
    catalog_listed: true,
  },
  {
    sku: "litter_bag",
    name: "数字猫砂包",
    price_cents: 1200,
    item_type: "litter",
    deliver_qty: 5,
    catalog_listed: true,
  },
  {
    sku: "medicine_pack",
    name: "药品包",
    price_cents: 2500,
    item_type: "medicine",
    deliver_qty: 3,
    catalog_listed: true,
  },
  {
    sku: "training_snack",
    name: "训练零食",
    price_cents: 800,
    item_type: "training_snack",
    deliver_qty: 5,
    catalog_listed: true,
  },
];

export function mergeShopSku(
  base: ShopCatalogSku,
  override?: SkuOverride,
): ShopCatalogSku {
  if (!override) {
    return base;
  }
  return {
    ...base,
    price_cents:
      typeof override.price_cents === "number"
        ? override.price_cents
        : base.price_cents,
    catalog_listed:
      override.shop_hidden === true
        ? false
        : typeof override.partner_listed === "boolean"
          ? override.partner_listed
          : base.catalog_listed,
  };
}

export function isShopSkuHidden(
  sku: string,
  overrides: Record<string, SkuOverride>,
): boolean {
  return overrides[sku]?.shop_hidden === true;
}