import { NFC_BLOCKS, resolveGameConfig, SCHEMA_VERSION } from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";

export function registerConfigRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/api/v1/config", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const config = resolveGameConfig(account_id);
    return {
      config,
      nfc_blocks: NFC_BLOCKS,
      schema_version: SCHEMA_VERSION,
    };
  });

  app.get("/api/v1/config/public", async () => ({
    config_etag: "cfg_v1",
    schema_version: SCHEMA_VERSION,
  }));
}