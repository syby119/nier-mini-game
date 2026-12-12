# NieR:Automata · [E] 结局网页版

制作人员名单滚过屏幕，Pod 042 决定抢救即将被删除的数据。你接手一架小飞机，穿过弹幕，逐行击破名单上的职称和姓名。这款浏览器射击游戏以《NieR:Automata》的 E 结局为原型，支持键鼠和手柄。

[本地运行](#本地运行) · [部署到 Cloudflare](#部署到-cloudflare) · [开发者选关](#跳到指定关卡) · [早期版本在线试玩](https://nier-mini-game.vercel.app/zh-hk)

![网页版游戏首页，白色花海上方显示 NieR:Automata 标题和「新遊戲」「繼續遊戲」两个选项](git_image/cover.webp)

## 本地运行

使用 Node.js 22.19 或更高版本，以及 `package.json` 指定的 pnpm 版本。已有源码时，在网页版仓库根目录从 `pnpm install` 开始。

```sh
git clone https://github.com/syby119/nier-mini-game.git
cd nier-mini-game
pnpm install
pnpm dev
```

打开[本地游戏首页](http://localhost:3000/zh-hk)。界面使用繁体中文。图片、模型、字体和音频都随仓库提供，位于 [public/](public/)。

Pod 042 和 Pod 153 全程使用日语原声，配繁体中文字幕。

## 开始游戏

- **「新遊戲」**　输入玩家名创建存档。制作人员名单开始滚动。在 Pod 请求中断时等待，可以看完名单。选择同意后，名单会停在当前行，随对话倒放进入射击。
- **「繼續遊戲」**　选择已有存档，点击「開始射擊」，直接从第一波 `DIRECTOR` 开始新的一局。
- **战斗中重试**　被击毁后选择继续，会从当前制作名单段落的检查点重新开打。

每个存档都保存在当前浏览器里。选档时可以查看游玩局数、通关次数、最高分、累计击破数、游玩时长和每局记录。战斗中每五秒保存一次统计，切走标签页或离开页面时也会保存，中途退出的对局同样计入历史。

| 战斗操作 | 键盘和鼠标 | 手柄 |
| --- | --- | --- |
| 移动 | W / A / S / D | 左摇杆 |
| 瞄准 | 按住鼠标左键，移动指针 | 右摇杆 |
| 连续射击 | 按住左键瞄准后，再按住右键 | 按住 RB / R1 |
| 暂停或恢复 | Esc | Start / Options |

<details>
<summary>援护与通关后的存档（含结局内容）</summary>

多次被击毁后，可以接受其他玩家的援护。乐曲从独唱转入合唱，支援机围绕本机列阵齐射。本机中弹时会损失一架支援机，随后有新的飞机补位。

战绩分别记录本体受击次数和损失的支援存档份数。本体每掉一格血扣 250 分，每损失一份支援存档扣 1,000 分，最低计 0 分。重试只记次数。

通关后可以给下一位玩家留言，也可以选择捐出这份存档。确认捐出且上传成功后，游戏会从当前浏览器移除这份存档及其游玩记录。

</details>

## 部署到 Cloudflare

OpenNext 将 Next.js 页面和游戏 API 打包到同一个 Worker。图片、字体、模型和音频随 Workers Static Assets 发布。社区数据库使用 D1，通过 `DB` 绑定访问。[部署配置](wrangler.jsonc) · [Cloudflare 的 Next.js 部署指南](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)

**本地预览**　在仓库根目录运行 `pnpm preview`，打开终端显示的地址并进入 `/zh-hk`。该命令应用本地数据库迁移、构建游戏，再用 Cloudflare 的运行时启动预览。本地数据位于 `.wrangler/state/`，开发和预览可在同一目录共享。日常改游戏仍可使用支持热更新的 `pnpm dev`。

Windows 原生环境可以运行 `pnpm dev`。如果用 WSL2 构建或预览 Worker，请在 WSL2 的项目副本里执行 `pnpm install --frozen-lockfile`，让 Wrangler 安装 Linux 运行时。

**首次上线**

1. 运行 `pnpm exec wrangler login` 登录目标 Cloudflare 账号，再运行 `pnpm exec wrangler d1 create nier-community` 创建数据库。已有数据库时可以通过 `pnpm exec wrangler d1 list` 查到它的 UUID。
2. 在 `wrangler.jsonc` 的 `d1_databases` 中，为 `DB` 填写 `"database_id": "实际的数据库 UUID"`。如果自定义 Worker 名称，需要同步修改 `name` 和 `WORKER_SELF_REFERENCE` 的 `service`。
3. 将构建环境变量 `NEXT_PUBLIC_BASE_URL` 设为游戏的正式 HTTPS 地址，供分享卡片使用。运行 `pnpm run deploy`，它会先构建，再应用远端 D1 迁移，最后发布 Worker 和静态资源。发布后访问正式域名的 `/zh-hk`。

**从 Git 自动发布**　在该 Worker 的 **Settings → Builds** 连接网页版仓库。根目录选仓库根目录，生产分支选 `main`，构建命令填 `pnpm cf:build`，部署命令填 `pnpm cf:publish`。将已绑定的数据库 UUID 提交到仓库，并在构建环境配置同一个 `NEXT_PUBLIC_BASE_URL`。部署身份需要该 Worker 的发布权限和该 D1 数据库的写权限。[Workers Builds 配置](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) · [D1 迁移](https://developers.cloudflare.com/d1/reference/migrations/)

## 开发与调试

游戏使用 Next.js、TypeScript 和 React Three Fiber。Three.js 渲染场景，Rapier 处理碰撞，Zustand 管理游戏状态。

### 跳到指定关卡

用 `pnpm dev` 启动后，按 **F2** 或点击右下角的「選關」即可按制作人员名称或关卡编号选择起点。也可以收藏下列本地地址，直接复现对应场景。

| 场景 | 本地入口 |
| --- | --- |
| 第一波，导演字幕 | [DIRECTOR](http://localhost:3000/zh-hk?stage=0) |
| 概念美术段落 | [CONCEPT ART](http://localhost:3000/zh-hk?stage=10_1) |
| 最终战，带支援编队和合唱 | [Yosuke Matsuda](http://localhost:3000/zh-hk?stage=final&support=1) |
| 通关后的成绩画面 | [结算](http://localhost:3000/zh-hk?stage=end) |

### 从哪里改

| 要修改的内容 | 代码入口 |
| --- | --- |
| 游戏入口、场景与界面组装 | [页面入口](src/app/%5Blocale%5D/page.tsx)、[GameCanvas.tsx](src/game/GameCanvas.tsx)、[GameOverlays.tsx](src/game/GameOverlays.tsx) |
| 封面、滚动与倒放的制作名单 | [cover/](src/features/cover/)、[opening/](src/features/opening/)、[完整制作名单](src/features/credits/openingStaffRoll.ts) |
| 飞机、弹幕、字幕敌人与检查点 | [combat/](src/features/combat/)、[波次配置](src/features/combat/enemies/waves/) |
| 音乐循环、合唱切换与 Pod 配音 | [audio/](src/features/audio/) |
| 游玩记录、死亡重试与结局 | [对局生命周期](src/game/battleSession.ts)、[saves/](src/features/saves/)、[rescue/](src/features/rescue/)、[ending/](src/features/ending/) |
| 排行榜、留言与存档上传 | [community/](src/features/community/)、[API 路由](src/pages/api/)、[服务端存储](src/server/playerSaves.ts) |

### 社区数据

排行榜成绩、玩家留言和捐出的存档保存在 D1 的 `player_saves` 表。每个存档用独立 Cookie 关联自己的上传记录。玩家的选档、每局历史和累计统计仍保存在浏览器中，确认捐档时才会上传该局统计。切换到新的域名时，原域名的浏览器存档和 Cookie 无法自动带过去。沿用原域名和 HTTPS 可以保留这两项关联。

死亡时优先从 D1 抽取有署名的留言。迁移会向 `support_message_catalog` 写入 16 条有实机出处的原留言，以及 1,080 条由原版三段选词组成的鼓励留言。中文、日语和英语组合各 360 条，每条组合都有固定生成的玩家式 ID。实机原句保留画面中的玩家名和地区，断网时也可抽到。排行榜和捐档记录仍只来自 `player_saves`。[原版日英选词](https://github.com/nyorem/NierAutomataTextDump/blob/a6ac1c0b2cc217dad123517e58fd1854cecf7453/data/txtmess/txt_support.tmd.txt) · [实机留言画面](https://steamcommunity.com/sharedfiles/filedetails/?id=3787114822)

`pnpm dev` 和 `pnpm preview` 自动应用本地迁移。可以用下面的命令查看当前数据库的记录数。

```sh
pnpm exec wrangler d1 execute DB --local --command "SELECT enabled, COUNT(*) FROM player_saves GROUP BY enabled"
```

**迁移已有社区数据**　旧版本使用服务端的 `.nier-saves/` 目录，或 MongoDB 的 `nier.player` 集合。先备份旧数据。使用 MongoDB 时，用 `mongoexport` 导出这个集合的默认 JSON Lines 文件。以下转换命令按数据来源选一条执行，生成的 SQL 含匿名存档凭据，请留在 Git 忽略的 `.wrangler/` 目录中。

```sh
pnpm db:convert .nier-saves .wrangler/legacy-saves.sql
# 或读取 MongoDB 导出文件
pnpm db:convert /path/to/player.ndjson .wrangler/legacy-saves.sql
```

先运行 `pnpm db:migrate:local`，再执行 `pnpm exec wrangler d1 execute DB --local --file .wrangler/legacy-saves.sql` 核对记录。正式切换前，暂停旧服务写入，将最终备份转换为新文件 `.wrangler/final-saves.sql`。填写远端数据库 UUID，运行以下命令并核对数量后发布。转换器保留旧凭据、留言、捐档状态和时间戳，重复导入会保留目标库中已有的记录。

```sh
pnpm db:migrate:remote
pnpm exec wrangler d1 execute DB --remote --file .wrangler/final-saves.sql
pnpm exec wrangler d1 execute DB --remote --command "SELECT enabled, COUNT(*) FROM player_saves GROUP BY enabled"
```

### 检查与构建

```sh
pnpm format
pnpm format:check
pnpm typecheck
pnpm build
```

`pnpm build` 检查 Next.js 生产构建，`pnpm cf:build` 生成可部署的 `.open-next/`。要在本机运行发布版本，使用 `pnpm preview`。

## 来源与许可

项目始于一次 React Three Fiber 学习练习，部分粒子效果和游戏逻辑由 ChatGPT 辅助实现。图形实现参考了 Wawa Sensei 的教程和 Drei 的示例。[Drei 示例](https://github.com/pmndrs/drei) · [早期战斗截图](git_image/demo1.png)

部分音效取自 Mugen87 的 NieR 项目，Pod 的日语对白取自玩家整理的原作录音。[Mugen87/nier](https://github.com/Mugen87/nier) · [日语音频档案](https://steamcommunity.com/groups/nierMnM/discussions/2/135512625246228407/?ctp=4)

花海封面和选档界面播放冈部启一的《遺サレタ場所／斜光》（Quiet，无人声），采用 Mr. Cowbrown 整理的循环音源。[官方曲目表](https://www.jp.square-enix.com/music/sem/page/nier/automata/) · [循环音源](https://smashcustommusic.net/song/109411)

项目代码采用 [MIT 许可证](LICENSE)。
