import type { FastifyInstance } from "fastify";
import { devLogin } from "../auth";
import type { AppContext } from "../context";
import { SCHEMA_VERSION } from "@petrealm/shared";
import { registerPetRoutes } from "./petRoutes";
import { registerWorldRoutes } from "./worldRoutes";
import { registerDeviceRoutes } from "./deviceRoutes";
import { registerShopRoutes } from "./shopRoutes";
import { registerSocialRoutes } from "./socialRoutes";
import { registerGiftRoutes } from "./giftRoutes";
import { registerEngagementRoutes } from "./engagementRoutes";
import { registerScheduleRoutes } from "./scheduleRoutes";
import { registerAccountRoutes } from "./accountRoutes";
import { registerConfigRoutes } from "./configRoutes";
import { registerShelterRoutes } from "./shelterRoutes";
import { registerAdminRoutes } from "./adminRoutes";
import { codeToOpenId } from "../wechat";

export function registerRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/health", async () => ({
    ok: true,
    schema_version: SCHEMA_VERSION,
  }));

  app.post<{ Body: { code: string } }>(
    "/api/v1/auth/wechat-login",
    async (req, reply) => {
      const code = req.body?.code?.trim();
      if (!code) {
        return reply.code(400).send({ error: "code_required" });
      }
      try {
        const open_id = await codeToOpenId(code);
        const token = devLogin(ctx.store, open_id);
        ctx.persist();
        return { token, schema_version: SCHEMA_VERSION };
      } catch {
        return reply.code(502).send({ error: "wechat_login_failed" });
      }
    },
  );

  app.post<{ Body: { open_id: string } }>(
    "/api/v1/auth/dev-login",
    async (req, reply) => {
      const open_id = req.body?.open_id?.trim();
      if (!open_id) {
        return reply.code(400).send({ error: "open_id_required" });
      }
      const token = devLogin(ctx.store, open_id);
      ctx.persist();
      return { token, schema_version: SCHEMA_VERSION };
    },
  );

  registerWorldRoutes(app, ctx);
  registerPetRoutes(app, ctx);
  registerDeviceRoutes(app, ctx);
  registerShopRoutes(app, ctx);
  registerSocialRoutes(app, ctx);
  registerGiftRoutes(app, ctx);
  registerEngagementRoutes(app, ctx);
  registerScheduleRoutes(app, ctx);
  registerAccountRoutes(app, ctx);
  registerConfigRoutes(app, ctx);
  registerShelterRoutes(app, ctx);
  registerAdminRoutes(app, ctx);
}