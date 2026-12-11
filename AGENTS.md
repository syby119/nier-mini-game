# 网页版社区数据与部署

验证排行榜、留言和捐档时，使用 `wrangler.jsonc` 中的 D1 绑定 `DB`。`pnpm dev` 和 `pnpm preview` 会自动应用本地迁移。数据库结构变更应在 `migrations/` 新增 SQL 文件，保留已发布的迁移。

使用 `pnpm cf:build` 验证 Worker 构建，使用 `pnpm preview` 试玩生产版本。旧社区数据的导入命令与上线步骤见 [README](README.md)。
