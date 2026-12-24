# PRD 实现对照 (微宠 V3.3.7)

真源: 仓库外 `../微宠 · 小宠界 产品需求文档（PRD）.md`

## 已落地 (本仓库可运行)

| 域 | 章节 | 代码 | 说明 |
|----|------|------|------|
| 数据模型 | 4.x | `packages/shared/src/schema.ts` | Pet/World/Visit/Friendship/Progress |
| 生病/仿真 | 5.1 | `sickness.ts` `simulate.ts` | 主路径 + 日推进 |
| 喂食饮水 | 5.11–5.13 | `feed.ts` | 含 schedule 源 |
| 卫生遛弯 | 5.21/5.15 | `clean.ts` `hygiene.ts` | API 简化遛弯 |
| 死亡墓碑 | 5.5 | `tombstone.ts` | neglect 链 |
| 天气体感 | 5.4 | `weatherFeel.ts` | mock 城市天气 |
| 主机 SKU | 5.19–5.20 | `world.ts` | bare_host / pet_enabled |
| 设备同步 | 6.5 | `mergeSync.ts` `deviceRoutes.ts` | 心跳 + desired 含作息/节日 |
| 口令 | 5.3 | `commands.ts` | come/sit 等 |
| **好友串门** | 5.6 A-07 | `friendship.ts` `visit.ts` `socialRoutes.ts` | 云端状态机 + 超时回家 |
| **分享/作息/节日** | 5.24–5.26 | `shareCard.ts` `rhythm.ts` `celebration.ts` | 小程序晒一下文案 + 设备 desired |
| **图鉴成就** | 5.27 | `achievements.ts` | 照料徽章轻量 |
| **首周任务** | 5.28 | `onboarding.ts` `engagementRoutes.ts` | D1–D7 领奖 |
| **定时喂** | 5.13 | `schedules.ts` `scheduleRoutes.ts` | 分钟 tick |
| **推送占位** | A-06 | `notify.ts` | 站内通知队列 |
| 商城 | 10.x | `shopRoutes.ts` | 模拟支付 |
| 固件模拟 | 6.x | `firmware/device-simulator` | 轮询 desired |

## 仍未 PRD 完备 (需后续里程碑)

- 微信正式 `code2Session`、商户支付、订阅消息真推送
- Postgres/Redis 生产拓扑、配置中心 5.8 灰度
- 合育 5.17、水族 5.22、PIR/BLE、ESP32 量产固件
- 画像 AI、公开买卖、纪念模式 P2、附录 B 全量回归用例
- 真 Canvas 分享海报、农历节日配置后台

本表随提交更新；**Must 以外以附录 B 逐步补齐**。