# 微宠 · 小宠界 (MicroPet)

微宠全栈工程：微信小程序 + HTTP API + 共享领域层 + 设备模拟器

**版权：** 广州盛益昌科技有限公司，专有软件。详见 [LICENSE](./LICENSE)。

产品真源 [docs/PRD.md](./docs/PRD.md)（当前 **V3.3.8**）· 实现对照 [docs/IMPLEMENTATION_STATUS.md](./docs/IMPLEMENTATION_STATUS.md) · 初版硬件采购 [docs/HARDWARE_BOM_DEV.md](./docs/HARDWARE_BOM_DEV.md)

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
npm run dev
```

`npm run dev` 会启动 Docker 里的 **Postgres 16**，再启动 API。默认连接：

`postgres://micropet:micropet@127.0.0.1:5432/micropet`（可用 `.env` 的 `DATABASE_URL` 覆盖）

**数据只落 Postgres**（`kv_json` / 索引表 / 幂等集合表），不再使用 `server/data/store.json`。若存在旧 JSON，**首次启动会自动迁入**并重命名为 `store.json.migrated`。

默认 API `http://127.0.0.1:3780`

微信登录：`WECHAT_APP_ID` / `WECHAT_APP_SECRET`（未配置时 `wechat-login` 走开发回退）

小程序 `miniprogram/env.js` 里把 `apiBaseUrl` 指向本机；开发阶段可在开发者工具勾选不校验合法域名

## 注释规范

见 [CODE_STYLE.md](./CODE_STYLE.md)