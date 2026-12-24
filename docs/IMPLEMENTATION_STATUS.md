# PRD 实现对照 (微宠 V3.3.7)

真源: `../微宠 · 小宠界 产品需求文档（PRD）.md`

| 域 | 章节 | 代码位置 | 状态 |
|----|------|----------|------|
| 数据模型 | 4.x | `packages/shared/src/schema.ts` | 主字段已建模，合育 P3 占位 |
| 生病状态机 | 5.1 | `packages/shared/src/sickness.ts` `simulate.ts` | 已实现主路径 |
| 喂食饮水 | 5.11–5.13 | `packages/shared/src/feed.ts` | 已实现 |
| 卫生 | 5.21 | `packages/shared/src/clean.ts` `hygiene.ts` | 已实现基础 + 排泄 tick |
| 死亡墓碑 | 5.5 | `packages/shared/src/tombstone.ts` | neglect 链已实现 |
| 天气体感 | 5.4 | `packages/shared/src/weatherFeel.ts` `server/src/weather.ts` | 缓存 + cold/hot |
| 主机 SKU | 5.19–5.20 | `packages/shared/src/world.ts` | 已实现 |
| 设备同步 | 6.5 | `packages/shared/src/mergeSync.ts` `server/src/routes/device.ts` | 已实现 |
| 口令按钮 | 5.3 | `packages/shared/src/commands.ts` | 已实现 |
| 遛弯 | 5.15 | `server/src/routes/walk.ts` | 简化 API |
| 串门 | 5.6 | `server/src/routes/visit.ts` | 骨架状态机 |
| 支付商城 | 10.x | `server/src/routes/shop.ts` | 模拟下单 |
| 推送 | A-06 | `server/src/notify.ts` | 队列占位 |
| 固件 | 6.x | `firmware/device-simulator` | 模拟器 |
| 合育/鱼/PIR | P3 | — | 未实现 (PRD Cut/P3) |

本表随提交更新，**未列 Must 的条目以附录 B 用例为准逐步补齐**