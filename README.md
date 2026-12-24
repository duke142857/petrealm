# 宠·境

**宠** 与 **境** 同等重要：透明方块里既有生命，也有可居住的小世界。  
中文 **宠·境** · 英文 **Pet · Square-Inch**（境在英文主标里蕴含于 Square-Inch）· 工程 **petrealm**  
全栈：微信小程序 + HTTP API + 共享领域层 + 设备模拟器

**主张：** 方寸之间，各有一界 · **Slogan：** 一宠一界

**版权：** 广州盛益昌科技有限公司，专有软件。详见 [LICENSE](./LICENSE)。

**Git：** 仓库目标名 **`petrealm`**（[GitHub 将 `micropet` 改名为 `petrealm`](https://github.com/duke142857/micropet/settings) 后执行  
`git remote set-url origin https://github.com/duke142857/petrealm.git`）。

产品真源 [docs/PRD.md](./docs/PRD.md)（**V3.6.1**）· 对外文案 [docs/BRAND_COPY.md](./docs/BRAND_COPY.md)· 实现对照 [docs/IMPLEMENTATION_STATUS.md](./docs/IMPLEMENTATION_STATUS.md) · 上架价格 [docs/PRICE_LIST.md](./docs/PRICE_LIST.md) · 硬件采购 [docs/HARDWARE_BOM_DEV.md](./docs/HARDWARE_BOM_DEV.md)

## 目录

| 路径 | 说明 |
|------|------|
| `packages/shared` | PRD 第 4–5 章领域类型与喂食/清洁/仿真 tick |
| `server` | HTTP API，Postgres 持久化 |
| `miniprogram` | 微信开发者工具导入 `project.config.json` |
| `firmware/device-simulator` | 无硬件时心跳模拟 |

## 本地开发

```bash
cd petrealm
npm install
npm run build:shared
npm run dev
```

`npm run dev` 会启动 Docker 里的 **Postgres 16**，再启动 API。默认连接：

`postgres://petrealm:petrealm@127.0.0.1:5432/petrealm`（可用 `.env` 覆盖；从旧库名需重建容器卷或手动迁库）

**数据只落 Postgres**（`kv_json` / 索引表 / 幂等集合表），不再使用 `server/data/store.json`。若存在旧 JSON，**首次启动会自动迁入**并重命名为 `store.json.migrated`。

默认 API `http://127.0.0.1:3780`

微信登录：`WECHAT_APP_ID` / `WECHAT_APP_SECRET`（未配置时 `wechat-login` 走开发回退）

小程序 `miniprogram/env.js` 里把 `apiBaseUrl` 指向本机；开发阶段可在开发者工具勾选不校验合法域名

## 注释规范

见 [CODE_STYLE.md](./CODE_STYLE.md)