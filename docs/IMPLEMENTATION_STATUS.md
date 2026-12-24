# PRD 代码实现对照 (宠·境 V3.6.6)

真源: [PRD.md](./PRD.md) **V3.6.6**（中文 **宠·境** / 英文 **Pet · Square-Inch** / `realm_id`）

## 已在仓库实现的代码面

| 域 | PRD | 实现 |
|----|-----|------|
| 4.x 模型 | Pet/World/Visit/Friend/Inventory/Order/Settings | `packages/shared/src/schema.ts` |
| 5.1 生病仿真 | tick + 日批 | `sickness.ts` `simulate.ts` |
| 5.18 衰老 | life_scale、`real_age`、自然终老 | `aging.ts` `gameConfig.ts` |
| 5.5 墓碑 | neglect / natural_aging | `tombstone.ts` + 纪念 `world/memorial` |
| 5.6 串门 | 云端状态机 | `visit.ts` `socialRoutes.ts` |
| 5.6.2 串门门牌 NFC | send/accept/return | `nfcVisit.ts` `POST /visit/nfc` |
| 5.11.3 分餐 | 餐次/拒喂 | `mealPlan.ts` · `meal_status` · `feed_feedback` |
| 5.11.4 品牌粮 | 合作货架 · 自有管饱 · 营养三维 | `petFoodCatalog.ts` · `catalogResolve.ts` · DB `partner_food_listed` + env |
| 5.9 陌生外声 | 狗吠/猫静默 | `externalSound.ts` · 心跳 `sound_event` |
| 常串境邻 | 默认 host | `visitPrefs.ts` · `/world/visit-default` |
| 用户文案 | FEEDBACK_COPY | `userCopy.ts` + 小程序 `utils/userCopy.js` |
| 5.25 背光/作息 | 日出–日落 · 就寝熄灯 · 手动灯 · 30min 天气缓存 · 夜间静音联动 | `solar.ts` · `rhythm.ts` · `/world/light` `/world/bedtime` · `displayCopy.js` |
| 5.3 口令训练 | 六口令 · 熟练条 · 奖零食分档 · 每日 3 免费 · NFC 玩具块 | `trainingTreat.ts` · `reward_treat` · `pages/play` |
| A-08 境邻赠宠 | transfer_count、cooldown | `transfer.ts` `gift-transfer` API |
| A-20 境邻赠礼 | send/accept/decline/cancel、限额、24h | `giftRoutes.ts` `neighborGift.ts`、商城/境邻 UI |
| 5.19 S0 | 架认领 | `shelter.ts` `shelterRoutes.ts` |
| 5.12 NFC | block_uid 表 + 喂粮 | `nfc.ts` `pet/nfc-feed` |
| 5.12.4–5 一境多块 | `NfcBlockBinding` + category | `nfc.ts` `GET /world/nfc-blocks` |
| 5.8 配置 | 灰度 life_scale | `GET /api/v1/config` |
| 5.24–5.28 | 分享/作息/节日/成就/首周 | 已有 engagement 域 |
| 10.x 商城 | SKU、下单、库存、mock/微信预下单桩 | `shopCatalog.ts` `shopRoutes.ts` |
| **运营后台** | 境列表 · 合作品牌上架 · 货架预览 · 物品发放 | [ADMIN.md](./ADMIN.md) · `/admin` · `adminRoutes.ts` · `platformConfig` |
| 画像 | 异步任务桩 + 默认 CDN | `portrait.ts` |
| 微信登录 | code2Session（无密钥则 dev 回退） | `wechat.ts` `auth/wechat-login` |
| A-10 设置 | 推送/静音/纪念开关、解绑、注销 | `accountRoutes.ts` |
| 6.5 设备 | 心跳、desired、作息/节日下发 | `deviceRoutes.ts` |
| **5.30** 摇晃晕厥 | PRD 四档 + 6.2.3 IMU | `motion.ts`；固件 P1；模拟器 `--shake=` |
| 持久化 | **仅 Postgres**（分表 `kv_json` 等）；进程内 Map 为工作集 | `server/src/db/*` `persistPg.ts` `docker-compose.yml` |

## 待实现（按 PRD 12.1 波次，非砍 scope）

| 项 | 波次 | 说明 |
|----|------|------|
| 5.17 合育全规则 | 3 | 当前 `BREEDING_ENABLED=false` 为临时开关，须实现完整状态机 |
| 5.6.1 邻境嗅边 + visit 进出动效 | 2 | Visit API 已有；`neighborGeom` / 6.2.8 侧向近场 / `visit{phase}` 未接固件 |
| 5.22 水族 | 3 | 规格见 PRD 5.22 |
| 5.31 墙面投影 | 2 | 小程序投屏 + P-Project 契约 |
| 10.6 活动/聚会模式 | 2–3 | 活动页、mDNS 发现 |
| F-10 公开买卖 | 3 | marketplace 路由 + 9.3 风控 |
| ESP32 量产固件 | 1–2 | 当前仅 `firmware/device-simulator` |
| 微信商户真实扣款 | 1 | 替换 `wechatPrepayStub` |
| 订阅消息推送 | 2 | 接微信模板消息 |
| 真 Canvas 海报 | 2 | 5.24 |
| 附录 B E2E | 1+ | 逐波次补自动化 |

## 本地命令

```bash
npm install
npm run build:shared
npm run dev:server
# 运营后台: http://localhost:3780/admin （密钥见 docs/ADMIN.md）
# 可选: docker compose up -d && DATABASE_URL=postgres://petrealm:petrealm@127.0.0.1:5432/petrealm npm run dev:server
```

本表表示 **仓库内可维护的代码边界**；运营与合规流程仍以 PRD 正文为准。