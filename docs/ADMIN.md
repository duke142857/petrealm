# 宠·境运营后台

> 管理 **方寸境**、**79 合作品牌粮**（40 犬 + 39 猫）、**硬件/虚拟 SKU**、**RBAC**、**审计**。

## 访问

1. `npm run dev:server`（默认 **3780**）
2. **http://localhost:3780/admin**
3. **超管**：仅填 `ADMIN_SECRET`（开发默认 `petrealm-admin-dev`）
4. **子账号**：`user_id` + 密码（由 super 在「账号 RBAC」创建）

## 能力

| 模块 | 说明 |
|------|------|
| 概览 | 计数 + 货架预览 |
| 合作品牌 | 犬/猫筛选；勾选 → `partner_food_listed`；未合作默认不上架 |
| 商城 SKU | 全量粮 + 硬件（H0/H1/B1…）调价 / 隐藏 / 备注 → `sku_overrides` |
| 方寸境 | realm 列表 |
| 发放 | 下拉选可发放 SKU |
| 审计 | 最近 2000 条操作 |
| RBAC | `super` / `ops` / `partner` / `support` / `readonly` |

合作上架与 `FOOD_PARTNERS_LISTED` 环境变量 **并集**。

## API

- `POST /api/v1/admin/login` `{ secret, username? }`
- `GET /api/v1/admin/me` · `overview` · `catalog` · `worlds` · `audit` · `users`
- `POST /api/v1/admin/partner-foods` · `sku-overrides` · `inventory/grant`
- `POST /api/v1/admin/users` · `PATCH /api/v1/admin/users/:id`

## 安全

生产务必改 `ADMIN_SECRET`；勿公网暴露 `/admin` 而无 HTTPS/强密钥。