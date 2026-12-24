# PRD 代码实现对照 (微宠 V3.3.8)

真源: [PRD.md](./PRD.md) **V3.3.8**（含 **5.30** 摇晃晕厥、**6.2.3** IMU）

## 已在仓库实现的代码面

| 域 | PRD | 实现 |
|----|-----|------|
| 4.x 模型 | Pet/World/Visit/Friend/Inventory/Order/Settings | `packages/shared/src/schema.ts` |
| 5.1 生病仿真 | tick + 日批 | `sickness.ts` `simulate.ts` |
| 5.18 衰老 | life_scale、`real_age`、自然终老 | `aging.ts` `gameConfig.ts` |
| 5.5 墓碑 | neglect / natural_aging | `tombstone.ts` + 纪念 `world/memorial` |
| 5.6 串门 | 云端状态机 | `visit.ts` `socialRoutes.ts` |
| A-08 好友赠送 | transfer_count、cooldown | `transfer.ts` `gift-transfer` API |
| 5.19 S0 | 架认领 | `shelter.ts` `shelterRoutes.ts` |
| 5.12 NFC | block_uid 表 + 喂粮 | `nfc.ts` `pet/nfc-feed` |
| 5.8 配置 | 灰度 life_scale | `GET /api/v1/config` |
| 5.24–5.28 | 分享/作息/节日/成就/首周 | 已有 engagement 域 |
| 10.x 商城 | SKU、下单、库存、mock/微信预下单桩 | `shopCatalog.ts` `shopRoutes.ts` |
| 画像 | 异步任务桩 + 默认 CDN | `portrait.ts` |
| 微信登录 | code2Session（无密钥则 dev 回退） | `wechat.ts` `auth/wechat-login` |
| A-10 设置 | 推送/静音/纪念开关、解绑、注销 | `accountRoutes.ts` |
| 6.5 设备 | 心跳、desired、作息/节日下发 | `deviceRoutes.ts` |
| **5.30** 摇晃晕厥 | PRD 四档 + 6.2.3 IMU | `motion.ts`；固件 P1；模拟器 `--shake=` |
| 持久化 | **仅 Postgres**（分表 `kv_json` 等）；进程内 Map 为工作集 | `server/src/db/*` `persistPg.ts` `docker-compose.yml` |

## 故意保留为非代码或 P3（需硬件/外部账号/立项）

| 项 | 说明 |
|----|------|
| 5.17 合育全规则 | `BREEDING_ENABLED=false`，API 返回阶段说明 |
| 5.22 水族 | 无子 PRD 实现 |
| ESP32 量产固件 | 仅 `firmware/device-simulator` |
| 微信商户真实扣款 | `wechatPrepayStub` + `orders/confirm` 桩 |
| 订阅消息推送 | 站内 `notify` 队列，非微信模板消息 |
| 真 Canvas 海报 | 小程序复制文案，未画 Canvas |
| 附录 B 全用例自动化 | 仅 `feed.test.js`，未建 E2E 套件 |
| 公开买卖 P3 | 无 marketplace 路由 |

## 本地命令

```bash
npm install
npm run build:shared
npm run dev:server
# 可选: docker compose up -d && DATABASE_URL=postgres://micropet:micropet@127.0.0.1:5432/micropet npm run dev:server
```

本表表示 **仓库内可维护的代码边界**；运营与合规流程仍以 PRD 正文为准。