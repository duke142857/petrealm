import {
  PET_FOOD_CATALOG,
  SCHEMA_VERSION,
  appendAdminAudit,
  foodSummaryZh,
  mergeFoodSku,
  mergeShopSku,
  normalizePlatformConfig,
  shopFoodRows,
  shopGeneralSkus,
  type AdminRole,
  type AdminUserRecord,
  type PlatformConfig,
  type SkuOverride,
  BASE_SHOP_CATALOG,
} from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  adminSecret,
  authenticateAdminLogin,
  issueAdminToken,
  rememberAdminSession,
  requireAdmin,
  sanitizeAdminUser,
} from "../adminAuth";
import { recordAdminAudit } from "../adminAudit";
import { hashAdminSecret } from "../adminHash";
import type { AppContext } from "../context";
import { extraListedPartnerFoods } from "../foodPartners";
import { grantSku } from "../inventoryStore";
import { listGrantable } from "../shopCatalog";

function resolveAdminDir(): string {
  const candidates = [
    join(__dirname, "../admin"),
    join(process.cwd(), "src/admin"),
    join(process.cwd(), "server/src/admin"),
  ];
  for (const dir of candidates) {
    if (existsSync(join(dir, "index.html"))) {
      return dir;
    }
  }
  return candidates[0];
}

const adminDir = resolveAdminDir();

function adminHtml(name: string): string {
  return readFileSync(join(adminDir, name), "utf8");
}

function withAudit(
  actor: { actor_id: string; role: AdminRole },
  next: PlatformConfig,
  action: string,
  detail: Record<string, unknown> = {},
): PlatformConfig {
  return appendAdminAudit(next, {
    at: new Date().toISOString(),
    actor_id: actor.actor_id,
    actor_role: actor.role,
    action,
    detail,
  });
}

export function registerAdminRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/admin", async (_req, reply) => {
    return reply.type("text/html; charset=utf-8").send(adminHtml("index.html"));
  });
  app.get("/admin/admin.css", async (_req, reply) => {
    return reply.type("text/css; charset=utf-8").send(adminHtml("admin.css"));
  });
  app.get("/admin/admin.js", async (_req, reply) => {
    return reply.type("text/javascript; charset=utf-8").send(adminHtml("admin.js"));
  });

  app.post<{ Body: { secret?: string; username?: string } }>(
    "/api/v1/admin/login",
    async (req, reply) => {
      const secret = req.body?.secret ?? "";
      const username = req.body?.username;
      const actor = authenticateAdminLogin(ctx, username, secret);
      if (!actor) {
        return reply.code(403).send({ error: "admin_login_failed" });
      }
      const token = issueAdminToken();
      rememberAdminSession(ctx, token, actor);
      ctx.store.platformConfig = recordAdminAudit(
        ctx.store.platformConfig,
        actor,
        "admin.login",
        { user_id: actor.actor_id },
      );
      ctx.persist();
      return {
        token,
        actor,
        schema_version: SCHEMA_VERSION,
      };
    },
  );

  app.get("/api/v1/admin/me", async (req, reply) => {
    const actor = requireAdmin(ctx, req, reply, "catalog:read");
    if (!actor) {
      return;
    }
    return { actor, schema_version: SCHEMA_VERSION };
  });

  app.get("/api/v1/admin/overview", async (req, reply) => {
    const actor = requireAdmin(ctx, req, reply, "catalog:read");
    if (!actor) {
      return;
    }
    return {
      counts: {
        accounts: ctx.store.accounts.size,
        worlds: ctx.store.worlds.size,
        pets: ctx.store.pets.size,
        orders: ctx.store.orders.size,
        inventory_rows: ctx.store.inventory.size,
      },
      platform: {
        ...ctx.store.platformConfig,
        admin_users: ctx.store.platformConfig.admin_users.map(sanitizeAdminUser),
      },
      actor,
      schema_version: SCHEMA_VERSION,
    };
  });

  app.get("/api/v1/admin/worlds", async (req, reply) => {
    const actor = requireAdmin(ctx, req, reply, "worlds:read");
    if (!actor) {
      return;
    }
    const limit = Math.min(
      200,
      Number((req.query as { limit?: string }).limit ?? 50),
    );
    const rows = [...ctx.store.worlds.values()]
      .slice(0, limit)
      .map((w) => ({
        realm_id: w.realm_id,
        world_id: w.world_id,
        host_mode: w.host_mode,
        owner_id: w.owner_id,
        device_id: w.device_id,
        device_online: w.device_online,
        active_pet_id: w.active_pet_id,
        gps_city: w.gps_city,
        updated_at: w.updated_at,
      }));
    return { worlds: rows, schema_version: SCHEMA_VERSION };
  });

  app.get("/api/v1/admin/catalog", async (req, reply) => {
    const actor = requireAdmin(ctx, req, reply, "catalog:read");
    if (!actor) {
      return;
    }
    const cfg = ctx.store.platformConfig;
    const env = extraListedPartnerFoods();
    const listed = new Set([
      ...cfg.partner_food_listed,
      ...env,
    ]);
    const foods = PET_FOOD_CATALOG.map((f) => {
      const merged = mergeFoodSku(f, cfg.sku_overrides[f.sku]);
      return {
        ...merged,
        benefit_zh: foodSummaryZh(merged),
        listed_on_shelf:
          f.own_brand ||
          listed.has(f.sku) ||
          cfg.sku_overrides[f.sku]?.partner_listed === true,
        override: cfg.sku_overrides[f.sku] ?? null,
      };
    });
    const hardware_skus = BASE_SHOP_CATALOG.map((s) => {
      const merged = mergeShopSku(s, cfg.sku_overrides[s.sku]);
      return {
        ...merged,
        override: cfg.sku_overrides[s.sku] ?? null,
        visible: cfg.sku_overrides[s.sku]?.shop_hidden !== true,
      };
    });
    return {
      hardware_skus,
      shop_general: shopGeneralSkus(cfg),
      foods,
      grantable: listGrantable(cfg),
      shop_preview: shopFoodRows(cfg, env).map((f) => ({
        sku: f.sku,
        name: `${f.brand_zh} ${f.product_zh}`,
        price_cents: f.price_cents,
        benefit_zh: foodSummaryZh(f),
      })),
      schema_version: SCHEMA_VERSION,
    };
  });

  app.get("/api/v1/admin/audit", async (req, reply) => {
    const actor = requireAdmin(ctx, req, reply, "audit:read");
    if (!actor) {
      return;
    }
    const limit = Math.min(
      500,
      Number((req.query as { limit?: string }).limit ?? 100),
    );
    const rows = ctx.store.platformConfig.admin_audit.slice(-limit).reverse();
    return { audit: rows, schema_version: SCHEMA_VERSION };
  });

  app.post<{ Body: { sku_overrides?: Record<string, SkuOverride> } }>(
    "/api/v1/admin/sku-overrides",
    async (req, reply) => {
      const actor = requireAdmin(ctx, req, reply, "platform:write");
      if (!actor) {
        return;
      }
      const patch = req.body?.sku_overrides;
      if (!patch || typeof patch !== "object") {
        return reply.code(400).send({ error: "invalid_body" });
      }
      const merged = { ...ctx.store.platformConfig.sku_overrides };
      for (const [sku, ov] of Object.entries(patch)) {
        merged[sku] = { ...merged[sku], ...ov };
      }
      const next = normalizePlatformConfig({
        ...ctx.store.platformConfig,
        sku_overrides: merged,
        updated_at: new Date().toISOString(),
      });
      ctx.store.platformConfig = withAudit(actor, next, "sku_overrides.update", {
        keys: Object.keys(patch),
      });
      ctx.persist();
      return { platform: ctx.store.platformConfig, schema_version: SCHEMA_VERSION };
    },
  );

  app.patch<{ Body: Partial<PlatformConfig> }>(
    "/api/v1/admin/platform-config",
    async (req, reply) => {
      const actor = requireAdmin(ctx, req, reply, "platform:write");
      if (!actor) {
        return;
      }
      const prev = ctx.store.platformConfig;
      const body = req.body ?? {};
      const next = normalizePlatformConfig({
        ...prev,
        ...body,
        partner_food_listed:
          body.partner_food_listed ?? prev.partner_food_listed,
        sku_overrides: body.sku_overrides ?? prev.sku_overrides,
        updated_at: new Date().toISOString(),
      });
      ctx.store.platformConfig = withAudit(actor, next, "platform_config.patch");
      ctx.persist();
      return { platform: next, schema_version: SCHEMA_VERSION };
    },
  );

  app.post<{
    Body: { partner_food_listed: string[] };
  }>("/api/v1/admin/partner-foods", async (req, reply) => {
    const actor = requireAdmin(ctx, req, reply, "partner:write");
    if (!actor) {
      return;
    }
    const list = req.body?.partner_food_listed;
    if (!Array.isArray(list)) {
      return reply.code(400).send({ error: "invalid_body" });
    }
    const next = normalizePlatformConfig({
      ...ctx.store.platformConfig,
      partner_food_listed: list.filter((s) => typeof s === "string"),
      updated_at: new Date().toISOString(),
    });
    ctx.store.platformConfig = withAudit(actor, next, "partner_food_listed.set", {
      count: next.partner_food_listed.length,
    });
    ctx.persist();
    return { platform: next, schema_version: SCHEMA_VERSION };
  });

  app.post<{
    Body: {
      owner_id: string;
      item_sku: string;
      item_type?: string;
      quantity: number;
    };
  }>("/api/v1/admin/inventory/grant", async (req, reply) => {
    const actor = requireAdmin(ctx, req, reply, "inventory:grant");
    if (!actor) {
      return;
    }
    const { owner_id, item_sku, quantity } = req.body ?? {};
    if (!owner_id || !item_sku || !quantity || quantity < 1) {
      return reply.code(400).send({ error: "invalid_body" });
    }
    if (!ctx.store.accounts.has(owner_id)) {
      return reply.code(404).send({ error: "account_not_found" });
    }
    const item_type = (req.body?.item_type ?? "food") as
      | "food"
      | "medicine"
      | "training_snack"
      | "litter";
    grantSku(ctx.store, owner_id, item_sku, item_type, quantity);
    ctx.store.platformConfig = recordAdminAudit(
      ctx.store.platformConfig,
      actor,
      "inventory.grant",
      { owner_id, item_sku, quantity, item_type },
    );
    ctx.persist();
    return { ok: true, schema_version: SCHEMA_VERSION };
  });

  app.get("/api/v1/admin/users", async (req, reply) => {
    const actor = requireAdmin(ctx, req, reply, "users:write");
    if (!actor) {
      return;
    }
    return {
      users: ctx.store.platformConfig.admin_users.map(sanitizeAdminUser),
      bootstrap_secret_hint:
        "未传 username 时用 ADMIN_SECRET 登录为 super",
      schema_version: SCHEMA_VERSION,
    };
  });

  app.post<{
    Body: {
      user_id: string;
      display_name: string;
      role: AdminUserRecord["role"];
      password: string;
    };
  }>("/api/v1/admin/users", async (req, reply) => {
    const actor = requireAdmin(ctx, req, reply, "users:write");
    if (!actor) {
      return;
    }
    const { user_id, display_name, role, password } = req.body ?? {};
    if (!user_id || !display_name || !role || !password) {
      return reply.code(400).send({ error: "invalid_body" });
    }
    if (ctx.store.platformConfig.admin_users.some((u) => u.user_id === user_id)) {
      return reply.code(409).send({ error: "user_exists" });
    }
    const user: AdminUserRecord = {
      user_id,
      display_name,
      role,
      secret_sha256: hashAdminSecret(password),
      created_at: new Date().toISOString(),
    };
    const next = normalizePlatformConfig({
      ...ctx.store.platformConfig,
      admin_users: [...ctx.store.platformConfig.admin_users, user],
    });
    ctx.store.platformConfig = withAudit(actor, next, "admin_user.create", {
      user_id,
    });
    ctx.persist();
    return { user: sanitizeAdminUser(user), schema_version: SCHEMA_VERSION };
  });

  app.patch<{
    Body: {
      disabled?: boolean;
      role?: AdminUserRecord["role"];
      password?: string;
    };
  }>("/api/v1/admin/users/:user_id", async (req, reply) => {
    const actor = requireAdmin(ctx, req, reply, "users:write");
    if (!actor) {
      return;
    }
    const user_id = (req.params as { user_id: string }).user_id;
    const users = ctx.store.platformConfig.admin_users;
    const idx = users.findIndex((u) => u.user_id === user_id);
    if (idx < 0) {
      return reply.code(404).send({ error: "user_not_found" });
    }
    const body = req.body ?? {};
    const updated = { ...users[idx] };
    if (typeof body.disabled === "boolean") {
      updated.disabled = body.disabled;
    }
    if (body.role) {
      updated.role = body.role;
    }
    if (body.password) {
      updated.secret_sha256 = hashAdminSecret(body.password);
    }
    const nextUsers = [...users];
    nextUsers[idx] = updated;
    const next = normalizePlatformConfig({
      ...ctx.store.platformConfig,
      admin_users: nextUsers,
    });
    ctx.store.platformConfig = withAudit(actor, next, "admin_user.update", {
      user_id,
    });
    ctx.persist();
    return { user: sanitizeAdminUser(updated), schema_version: SCHEMA_VERSION };
  });
}