import {
  BASE_SHOP_CATALOG,
  allGrantableSkus,
  resolveCatalogSku,
  type ShopCatalogSku,
} from "@petrealm/shared";
import type { PlatformConfig } from "@petrealm/shared";
import { extraListedPartnerFoods } from "./foodPartners";

export type CatalogSku = ShopCatalogSku;

export const CATALOG = BASE_SHOP_CATALOG;

export function findSku(
  sku: string,
  platform?: PlatformConfig,
): CatalogSku | undefined {
  const env = extraListedPartnerFoods();
  const config = platform ?? {
    updated_at: "",
    partner_food_listed: [],
    sku_overrides: {},
    admin_users: [],
    admin_audit: [],
  };
  return resolveCatalogSku(sku, config, env);
}

export function listGrantable(platform: PlatformConfig): CatalogSku[] {
  return allGrantableSkus(platform, extraListedPartnerFoods());
}