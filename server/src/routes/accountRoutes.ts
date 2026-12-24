import { SCHEMA_VERSION } from "@micropet/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import { defaultSettings } from "../defaultSettings";

export function registerAccountRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/api/v1/account/settings", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    let settings = ctx.store.settings.get(account_id);
    if (!settings) {
      settings = defaultSettings(account_id);
      ctx.store.settings.set(account_id, settings);
    }
    return { settings, schema_version: SCHEMA_VERSION };
  });

  app.patch<{
    Body: Partial<{
      push_enabled: boolean;
      sound_muted_night: boolean;
      privacy_portrait_days: number;
      memorial_mode_enabled: boolean;
    }>;
  }>("/api/v1/account/settings", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const prev =
      ctx.store.settings.get(account_id) ?? defaultSettings(account_id);
    const next = { ...prev, ...req.body };
    ctx.store.settings.set(account_id, next);
    ctx.persist();
    return { settings: next, schema_version: SCHEMA_VERSION };
  });

  app.post("/api/v1/account/logout", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
    if (token) {
      ctx.store.sessions.delete(token);
    }
    ctx.persist();
    return { ok: true, schema_version: SCHEMA_VERSION };
  });

  app.post("/api/v1/account/delete", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const acc = ctx.store.accounts.get(account_id);
    if (acc) {
      ctx.store.accounts.set(account_id, {
        ...acc,
        deleted_at: new Date().toISOString(),
      });
    }
    for (const [tok, session] of ctx.store.sessions.entries()) {
      if (session.account_id === account_id) {
        ctx.store.sessions.delete(tok);
      }
    }
    ctx.persist();
    return { ok: true, schema_version: SCHEMA_VERSION };
  });

  app.post("/api/v1/device/unbind", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const world_id = ctx.store.ownerToWorldId.get(account_id);
    if (!world_id) {
      return reply.code(404).send({ error: "world_not_found" });
    }
    const world = ctx.store.worlds.get(world_id)!;
    if (world.device_id) {
      ctx.store.deviceTokens.delete(world.device_id);
    }
    ctx.store.worlds.set(world_id, {
      ...world,
      device_id: null,
      device_online: false,
      updated_at: new Date().toISOString(),
    });
    ctx.persist();
    return { ok: true, schema_version: SCHEMA_VERSION };
  });
}