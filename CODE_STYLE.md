# 代码与注释规范 (宠·境 / ChongJing)

## 注释

- 说明因果或流程时使用箭头 `->`，例如 `// 绑机成功 -> host_mode 仍为 bare_host 直到 B1 核销`
- 注释单行也写完整，不省略主语
- 不使用 HTML 标签，不用书名号式括号标点
- 注释行末尾不加句号

## 结构

- 领域规则放在 `packages/shared`，服务端与固件模拟共用
- 小程序只做展示与 RPC，不复制 5.1 阈值
- API 路径前缀 `/api/v1`，请求体带 `schema_version`

## PRD 真源

`docs/PRD.md`（与仓库同步；工作区若在 monorepo 外可对照上级 `微宠 · 小宠界 产品需求文档（PRD）.md`）