import type { PlatformConfig, SkuOverride } from "./platformConfig";
import type { PetFoodSku } from "./petFoodCatalog";
import {
  PET_FOOD_CATALOG,
  foodSummaryZh,
  getPetFoodSku,
  resolveFoodSku,
} from "./petFoodCatalog";
import {
  BASE_SHOP_CATALOG,
  mergeShopSku,
  type ShopCatalogSku,
} from "./shopCatalogBase";

export function mergeFoodSku(
  base: PetFoodSku,
  override?: SkuOverride,
): PetFoodSku {
  if (!override) {
    return base;
  }
  return {
    ...base,
    price_cents:
      typeof override.price_cents === "number"
        ? override.price_cents
        : base.price_cents,
    partner_listed:
      typeof override.partner_listed === "boolean"
        ? override.partner_listed
        : base.partner_listed,
  };
}

export function isFoodShopHidden(
  sku: string,
  config: PlatformConfig,
): boolean {
  const ov = config.sku_overrides[resolveFoodSku(sku)];
  return ov?.shop_hidden === true;
}

/** 合作 + 后台点亮 + env 并集 */
export function effectivePartnerListedSkus(
  config: PlatformConfig,
  envListed: string[] = [],
): string[] {
  const set = new Set<string>([
    ...config.partner_food_listed.map(resolveFoodSku),
    ...envListed.map(resolveFoodSku),
  ]);
  for (const def of PET_FOOD_CATALOG) {
    const ov = config.sku_overrides[def.sku];
    if (ov?.partner_listed === true) {
      set.add(def.sku);
    }
    if (ov?.partner_listed === false) {
      set.delete(def.sku);
    }
  }
  return [...set];
}

export function shopFoodRows(
  config: PlatformConfig,
  envListed: string[] = [],
): PetFoodSku[] {
  const listed = new Set(effectivePartnerListedSkus(config, envListed));
  return PET_FOOD_CATALOG.filter((f) => f.deliver_qty > 0)
    .map((f) => mergeFoodSku(f, config.sku_overrides[f.sku]))
    .filter((f) => !isFoodShopHidden(f.sku, config))
    .filter((f) => f.own_brand || listed.has(f.sku));
}

export function isFoodSkuPurchasable(
  sku: string,
  config: PlatformConfig,
  envListed: string[] = [],
): boolean {
  const id = resolveFoodSku(sku);
  const base = getPetFoodSku(id);
  if (!base) {
    return false;
  }
  const def = mergeFoodSku(base, config.sku_overrides[id]);
  if (isFoodShopHidden(id, config)) {
    return false;
  }
  if (def.own_brand) {
    return true;
  }
  const listed = effectivePartnerListedSkus(config, envListed);
  return listed.includes(id) || def.partner_listed;
}

export function shopGeneralSkus(config: PlatformConfig): ShopCatalogSku[] {
  return BASE_SHOP_CATALOG.map((s) =>
    mergeShopSku(s, config.sku_overrides[s.sku]),
  ).filter(
    (s) =>
      config.sku_overrides[s.sku]?.shop_hidden !== true &&
      s.catalog_listed !== false,
  );
}

export function foodToShopCatalogSku(
  def: PetFoodSku,
  config: PlatformConfig,
): ShopCatalogSku {
  const merged = mergeFoodSku(def, config.sku_overrides[def.sku]);
  return {
    sku: merged.sku,
    name: `${merged.brand_zh} ${merged.product_zh}`,
    price_cents: merged.price_cents,
    item_type: "food",
    deliver_qty: merged.deliver_qty,
    benefit_zh: foodSummaryZh(merged),
    own_brand: merged.own_brand,
    partner_ad: Boolean(merged.ad_slot_id),
    catalog_listed: true,
  };
}

export function allGrantableSkus(
  config: PlatformConfig,
  envListed: string[] = [],
): ShopCatalogSku[] {
  const foods = shopFoodRows(config, envListed)
    .filter((f) => !f.own_brand || f.deliver_qty > 0)
    .map((f) => foodToShopCatalogSku(f, config));
  const general = BASE_SHOP_CATALOG.map((s) =>
    mergeShopSku(s, config.sku_overrides[s.sku]),
  );
  return [...general, ...foods];
}

export function resolveCatalogSku(
  sku: string,
  config: PlatformConfig,
  envListed: string[] = [],
): ShopCatalogSku | undefined {
  const id = resolveFoodSku(sku);
  const food = getPetFoodSku(id);
  if (food && food.deliver_qty > 0) {
    if (!isFoodSkuPurchasable(id, config, envListed)) {
      return undefined;
    }
    return foodToShopCatalogSku(
      mergeFoodSku(food, config.sku_overrides[id]),
      config,
    );
  }
  const base = BASE_SHOP_CATALOG.find((s) => s.sku === sku);
  if (!base) {
    return undefined;
  }
  const merged = mergeShopSku(base, config.sku_overrides[sku]);
  if (config.sku_overrides[sku]?.shop_hidden || merged.catalog_listed === false) {
    return undefined;
  }
  return merged;
}