# 微宠 · 小宠界 (MicroPet)

微宠全栈工程：微信小程序 + HTTP API + 共享领域层 + 设备模拟器

实现进度见 [docs/IMPLEMENTATION_STATUS.md](./docs/IMPLEMENTATION_STATUS.md)

PRD 中 P3/Cut 项(合育、真微信支付、ESP32 量产固件等)仍以文档为准分批落地

## 目录

| 路径 | 说明 |
|------|------|
| `packages/shared` | PRD 第 4–5 章领域类型与喂食/清洁/仿真 tick |
| `server` | HTTP API，JSON 持久化 |
| `miniprogram` | 微信开发者工具导入 `project.config.json` |
| `firmware/device-simulator` | 无硬件时心跳模拟 |

## 本地开发

```bash
cd micropet
npm install
npm run build:shared
npm run dev:server
```

默认 API `http://127.0.0.1:3780`

可选 Postgres：`docker compose up -d` 后执行 `server/sql/001_snapshot.sql`，设置 `DATABASE_URL=postgres://micropet:micropet@127.0.0.1:5432/micropet`

微信登录配置：`WECHAT_APP_ID` / `WECHAT_APP_SECRET`（未配置时 `wechat-login` 用 code 派生开发 open_id）

小程序 `miniprogram/env.js` 里把 `apiBaseUrl` 指向本机；开发阶段可在开发者工具勾选不校验合法域名

## 注释规范

见 [CODE_STYLE.md](./CODE_STYLE.md)