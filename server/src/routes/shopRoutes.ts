import { SCHEMA_VERSION } from "@micropet/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";

export function registerShopRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/api/v1/shop/skus", async () => ({
    skus: [
      { sku: "H0", name: "裸机", price_cents: 36900 },
      { sku: "B1_corgi", name: "柯基启动包", price_cents: 9900 },
      { sku: "litter_bag", name: "数字猫砂包", price_cents: 1200 },
      { sku: "virtual_food", name: "虚拟粮包", price_cents: 600 },
    ],
    schema_version: SCHEMA_VERSION,
  }));

  app.post<{ Body: { sku: string } }>(
    "/api/v1/shop/mock-pay",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const sku = req.body?.sku;
      if (!sku) {
        return reply.code(400).send({ error: "sku_required" });
      }
      return {
        paid: true,
        sku,
        order_id: `ord_${Date.now()}`,
        schema_version: SCHEMA_VERSION,
      };
    },
  );
}