import {
  SCHEMA_VERSION,
  shopFoodRows,
  shopGeneralSkus,
  foodSummaryZh,
} from "@petrealm/shared";
import type { FastifyInstance } from "fastify";
import { requireAccount } from "../authMiddleware";
import type { AppContext } from "../context";
import { grantSku, listInventory } from "../inventoryStore";
import { findSku } from "../shopCatalog";
import { extraListedPartnerFoods } from "../foodPartners";
import { wechatPrepayStub } from "../wechat";

function deliverOrder(ctx: AppContext, owner_id: string, sku: string): void {
  const cat = findSku(sku, ctx.store.platformConfig);
  if (!cat || cat.deliver_qty <= 0) {
    return;
  }
  grantSku(
    ctx.store,
    owner_id,
    cat.sku,
    cat.item_type === "hardware" ? "food" : cat.item_type,
    cat.deliver_qty,
  );
}

export function registerShopRoutes(app: FastifyInstance, ctx: AppContext) {
  app.get("/api/v1/shop/skus", async () => {
    const extra = extraListedPartnerFoods();
    const cfg = ctx.store.platformConfig;
    const food_shelf = shopFoodRows(cfg, extra).map((f) => ({
      sku: f.sku,
      brand_zh: f.brand_zh,
      product_zh: f.product_zh,
      name: `${f.brand_zh} ${f.product_zh}`,
      price_cents: f.price_cents,
      price_yuan: (f.price_cents / 100).toFixed(2),
      deliver_qty: f.deliver_qty,
      own_brand: f.own_brand ?? false,
      partner_ad: Boolean(f.ad_slot_id),
      benefit_zh: foodSummaryZh(f),
      species: f.species,
    }));
    const skus = shopGeneralSkus(cfg).map((s) => ({
      ...s,
      price_yuan: (s.price_cents / 100).toFixed(2),
    }));
    return {
      skus,
      food_shelf,
      partner_listing_note:
        cfg.partner_food_listed.length > 0 || extra.length > 0
          ? "合作品牌已上架"
          : "未合作品牌暂不在货架；家园喂食为宠·境主粮（仅饱腹）",
      schema_version: SCHEMA_VERSION,
    };
  });

  app.get("/api/v1/shop/inventory", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    return {
      inventory: listInventory(ctx.store, account_id),
      schema_version: SCHEMA_VERSION,
    };
  });

  app.post<{
    Body: { sku: string; idempotency_key: string; pay_channel?: "mock" | "wechat" };
  }>("/api/v1/shop/orders", async (req, reply) => {
    const account_id = requireAccount(ctx, req, reply);
    if (!account_id) {
      return;
    }
    const { sku, idempotency_key, pay_channel = "mock" } = req.body ?? {};
    if (!sku || !idempotency_key) {
      return reply.code(400).send({ error: "invalid_body" });
    }
    if (ctx.store.orderKeys.has(idempotency_key)) {
      const order = [...ctx.store.orders.values()].find(
        (o) => o.idempotency_key === idempotency_key,
      );
      return { order, duplicate: true, schema_version: SCHEMA_VERSION };
    }
    const cat = findSku(sku, ctx.store.platformConfig);
    if (!cat) {
      return reply.code(404).send({ error: "sku_not_found" });
    }
    const order_id = `ord_${Date.now()}`;
    const prepay =
      pay_channel === "wechat" ? wechatPrepayStub(order_id) : null;
    const order = {
      order_id,
      owner_id: account_id,
      sku,
      amount_cents: cat.price_cents,
      status: pay_channel === "mock" ? ("paid" as const) : ("pending" as const),
      idempotency_key,
      wechat_prepay_id: prepay?.prepay_id ?? null,
      created_at: new Date().toISOString(),
      paid_at: pay_channel === "mock" ? new Date().toISOString() : null,
    };
    ctx.store.orders.set(order_id, order);
    ctx.store.orderKeys.add(idempotency_key);
    if (order.status === "paid") {
      deliverOrder(ctx, account_id, sku);
      ctx.store.orders.set(order_id, { ...order, status: "delivered" });
    }
    ctx.persist();
    return {
      order: ctx.store.orders.get(order_id),
      wechat: prepay?.mock_pay_params ?? null,
      schema_version: SCHEMA_VERSION,
    };
  });

  app.post<{ Body: { order_id: string } }>(
    "/api/v1/shop/orders/confirm",
    async (req, reply) => {
      const account_id = requireAccount(ctx, req, reply);
      if (!account_id) {
        return;
      }
      const order = ctx.store.orders.get(req.body?.order_id!);
      if (!order || order.owner_id !== account_id) {
        return reply.code(404).send({ error: "order_not_found" });
      }
      if (order.status !== "pending") {
        return { order, schema_version: SCHEMA_VERSION };
      }
      const paid = {
        ...order,
        status: "paid" as const,
        paid_at: new Date().toISOString(),
      };
      ctx.store.orders.set(order.order_id, paid);
      deliverOrder(ctx, account_id, order.sku);
      const delivered = { ...paid, status: "delivered" as const };
      ctx.store.orders.set(order.order_id, delivered);
      ctx.persist();
      return { order: delivered, schema_version: SCHEMA_VERSION };
    },
  );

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
      const key = `mock_${sku}_${Date.now()}`;
      const cat = findSku(sku, ctx.store.platformConfig);
      if (!cat) {
        return reply.code(404).send({ error: "sku_not_found" });
      }
      deliverOrder(ctx, account_id, sku);
      ctx.persist();
      return {
        paid: true,
        sku,
        order_id: key,
        schema_version: SCHEMA_VERSION,
      };
    },
  );
}