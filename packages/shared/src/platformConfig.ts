import type { AdminAuditEntry, AdminUserRecord } from "./adminRbac";

/** 运营后台真源：合作品牌、虚拟/硬件 SKU 上架与调价 */

export interface SkuOverride {
  price_cents?: number;
  partner_listed?: boolean;
  /** 商城完全隐藏 */
  shop_hidden?: boolean;
  admin_note?: string;
}

export interface PlatformConfig {
  updated_at: string;
  /** 已点亮的合作品牌粮 SKU */
  partner_food_listed: string[];
  sku_overrides: Record<string, SkuOverride>;
  admin_users: AdminUserRecord[];
  admin_audit: AdminAuditEntry[];
}

const MAX_AUDIT = 2000;

export function defaultPlatformConfig(now = new Date()): PlatformConfig {
  return {
    updated_at: now.toISOString(),
    partner_food_listed: [],
    sku_overrides: {},
    admin_users: [],
    admin_audit: [],
  };
}

export function normalizePlatformConfig(
  raw: PlatformConfig | null | undefined,
): PlatformConfig {
  if (!raw || typeof raw !== "object") {
    return defaultPlatformConfig();
  }
  const audit = Array.isArray(raw.admin_audit)
    ? (raw.admin_audit as AdminAuditEntry[]).slice(-MAX_AUDIT)
    : [];
  return {
    updated_at:
      typeof raw.updated_at === "string"
        ? raw.updated_at
        : new Date().toISOString(),
    partner_food_listed: Array.isArray(raw.partner_food_listed)
      ? raw.partner_food_listed.filter((s) => typeof s === "string")
      : [],
    sku_overrides:
      raw.sku_overrides && typeof raw.sku_overrides === "object"
        ? raw.sku_overrides
        : {},
    admin_users: Array.isArray(raw.admin_users)
      ? (raw.admin_users as AdminUserRecord[]).filter(
          (u) => u && typeof u.user_id === "string",
        )
      : [],
    admin_audit: audit,
  };
}

export function appendAdminAudit(
  config: PlatformConfig,
  entry: Omit<AdminAuditEntry, "id"> & { id?: string },
): PlatformConfig {
  const id =
    entry.id ??
    `aud_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  const next = [...config.admin_audit, { ...entry, id } as AdminAuditEntry];
  return {
    ...config,
    admin_audit: next.slice(-MAX_AUDIT),
    updated_at: new Date().toISOString(),
  };
}