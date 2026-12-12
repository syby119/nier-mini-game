# NieR:Automata · [E] 结局网页版

制作人员名单滚过屏幕，Pod 042 决定抢救即将被删除的数据。你接手一架小飞机，穿过弹幕，逐行击破名单上的职称和姓名。这款浏览器射击游戏以《NieR:Automata》的 E 结局为原型，支持键鼠、手柄和触屏，采用繁体中文界面与字幕、日语 Pod 配音。

**[在线游玩](https://nier-mini-game.syby119.workers.dev/zh-hk)** · [开始游戏](#开始游戏) · [本地运行](#本地运行) · [部署到 Cloudflare](#部署到-cloudflare)

![网页版游戏首页，白色花海上方显示 NieR:Automata 标题和「新遊戲」「繼續遊戲」两个选项](https://raw.githubusercontent.com/syby119/nier-mini-game/90ee973d58b2e69ecfc0a03fac93131cc2cc84c1/git_image/cover.webp)

## 本地运行

使用 Node.js 22.19 或更高版本，以及 `package.json` 指定的 pnpm 版本。已有源码时，在网页版仓库根目录从 `pnpm install` 开始。

```sh
git clone https://github.com/syby119/nier-mini-game.git
cd nier-mini-game
pnpm install
pnpm dev
```

`pnpm dev` 会初始化本地 D1 数据库，再启动开发服务。图片、模型、字体和音频都随仓库提供。[本地游戏首页](http://localhost:3000/zh-hk) · [游戏资源](public/)

## 开始游戏

打开游戏时先加载花海、标题图和封面音乐，等花海画出后再显示主菜单。在同一页面返回封面或重开一局时，游戏会复用已经加载的资源。

以 Chrome 空缓存访问本地 Cloudflare 生产构建实测，进入主菜单累计下载约 9.3 MB，从已有存档进入射击约 16.7 MB，从新游戏走到捐档告别约 23.2 MB。这些数字包含网页代码和媒体文件。

- **「新遊戲」**　输入玩家名创建存档时，游戏会预载序章音乐。阅读序章时，游戏开始准备制作人员名单中的 Pod 对白。序章依次讲述地球夺还战、寄叶计划的真相，以及 A2 在塔中的 C 结局。点击或按确认键翻页，按 Esc 或选「略過序章」可直接进入制作人员名单。
- **「繼續遊戲」**　当前浏览器没有存档时，这一项显示为灰色。有存档时，打开选档界面就会开始准备射击所需的模型、音乐和音效。选中槽位，点击「開始射擊」，直接从第一波 `DIRECTOR` 开始新的一局。
- **战斗中重试**　被击毁后选择继续，会从当前制作名单段落的检查点重新开打。

每个存档都保存在当前浏览器里。选档时可以查看游玩局数、通关次数、最高分、累计击破数、游玩时长和每局记录。战斗中每五秒保存一次统计，切走标签页或离开页面时也会保存，中途退出的对局同样计入历史。

| 战斗操作 | 键盘和鼠标 | 手柄 | 触屏 |
| --- | --- | --- | --- |
| 移动 | W / A / S / D | 左摇杆 | 按住左半屏，从落指处向移动方向拖动 |
| 瞄准 | 按住鼠标左键，移动指针 | 右摇杆 | 按住右半屏，从落指处向射击方向拖动 |
| 连续射击 | 按住左键瞄准后，再按住右键 | 按住 RB / R1 | 右手按住即连射，松开停火 |
| 暂停或恢复 | Esc | Start / Options | 点右上角暂停，再点「繼續戰鬥」恢复 |

手机打开游戏就会显示横屏。系统锁定竖屏时，可以把手机向左转来玩。游戏会按触屏视口的短边自动调整飞机、子弹和字幕的显示大小，最多放大到原来的 1.6 倍。游玩中转动手机会保留当前对局。

<details>
<summary>制作名单、援护与通关后的存档（含结局内容）</summary>

《曖昧ナ希望／氷雨》伴随序章、C 结局标题和制作名单，在 Pod 153 的第一句报告前降至 20% 音量。在 Pod 请求中断时等待，可以看完名单。同意中断后，名单停在当前行。完成对话并同意抢救数据，名单开始倒放。名单播放期间也可以随时点右上角的「跳至 E 結局」、按 Esc 或按手柄的 Start / Options，直接进入 E 结局标题。标题出现时音乐淡出，进入射击后，《Weight of the World》的独唱响起。

多次被击毁后，可以接受其他玩家的援护。乐曲从独唱转入合唱，支援机围绕本机列阵齐射。本机中弹时会损失一架支援机，随后有新的飞机补位。

援护提议从 D1 随机抽取其他玩家的支援档，发出提议的玩家最先入队。同一份支援档同一时间只分配给一队。援机被击落后，该档永久退出支援名单，补位机会再抽取可用的支援档。拒绝援护或结束战斗会归还尚未损失的支援档。支援档不足或无法联网时，由原作实录中的飞行员补位。

战绩分别记录本体受击次数和损失的支援存档份数。本体每掉一格血扣 250 分，每损失一份支援存档扣 1,000 分。每次扣分即时结算，分数扣到 0 为止，之后的击破照常加分。重试只记次数。

通关后，结算页面会先准备留言环节的 Pod 语音，随后按流程预载捐档和告别对白。玩家在结算通知中确认本局成绩，便可选择是否留言和捐档。服务器确认捐档后，浏览器清空该槽位及其游玩记录。正分存档在服务器生成一份新的支援档，援机牺牲后服务器仍保留捐档者的成绩。零分也能上榜。零分存档捐出时删除，排行榜保留署名和成绩。

</details>

## 部署到 Cloudflare

正式站运行在 Cloudflare Worker `nier-mini-game`。OpenNext 将 Next.js 页面和游戏 API 打包到同一个 Worker，图片、字体、模型和音频随 Workers Static Assets 发布。生产 D1 数据库 `nier-community` 已初始化，游戏通过 `DB` 绑定访问。[部署配置](wrangler.jsonc) · [Cloudflare 的 Next.js 部署指南](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)

### 更新正式站

推送或合并到 GitHub 的 `main` 分支会触发 Workers Builds。构建成功后，部署脚本先向 D1 应用尚未执行的迁移，再发布 Worker 和静态资源。新增表或补充预置留言时，在 `migrations/` 添加下一个编号的 SQL 文件并随代码提交。Cloudflare 控制台中该 Worker 的 **Deployments** 页面可以查看每次发布的状态和日志。[项目脚本](package.json) · [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/) · [D1 迁移](https://developers.cloudflare.com/d1/reference/migrations/)

| Workers Builds 设置 | 本项目的值 |
| --- | --- |
| 项目名称 | `nier-mini-game` |
| 生产分支 | `main` |
| Path | `/`（仓库根目录） |
| Build command | `pnpm run cf:build` |
| Deploy command | `pnpm run cf:publish` |

### 本地预览

在仓库根目录运行 `pnpm preview`，打开终端显示的地址并进入 `/zh-hk`。该命令应用本地数据库迁移、构建游戏，再用 Cloudflare 的运行时启动预览。本地数据位于 `.wrangler/state/`，开发和预览可在同一目录共享。日常改游戏仍可使用支持热更新的 `pnpm dev`。

Windows 原生环境可以运行 `pnpm dev`。如果用 WSL2 构建或预览 Worker，请在 WSL2 的项目副本里执行 `pnpm install --frozen-lockfile`，让 Wrangler 安装 Linux 运行时。

### 在自己的 Cloudflare 账号部署

1. 在自己的账号创建 D1 数据库。使用命令行时，先运行 `pnpm exec wrangler login`，再运行 `pnpm exec wrangler d1 create nier-community`。已有数据库的 UUID 可以用 `pnpm exec wrangler d1 list` 查看。
2. 仓库里的 `database_id` 指向本项目的正式库。在自己的仓库副本里，将 `wrangler.jsonc` 中 `DB` 的 `database_id` 和 `database_name` 改为自己的数据库 UUID 和名称。如果自定义 Worker 名称，同时修改 `name` 和 `WORKER_SELF_REFERENCE` 的 `service`。
3. 将配置推送到自己的 GitHub 仓库，在 Cloudflare 创建 Worker，连接该仓库并填写上表的构建与部署命令。部署身份需要该 Worker 的发布权限和该 D1 数据库的写权限。构建环境变量 `NEXT_PUBLIC_BASE_URL` 可设为自己的正式站点地址，供分享卡片使用。[Workers Builds 设置](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
4. 点击 **Deploy**，成功后打开 Worker 域名下的 `/zh-hk`。若通过命令行发布，配置好自己的绑定后直接运行 `pnpm run deploy`，同样会完成构建、数据库初始化和发布。

## 开发与调试

游戏使用 Next.js、TypeScript 和 React Three Fiber。Three.js 渲染场景，Rapier 处理碰撞，Zustand 管理游戏状态。

### 从哪里改

| 要修改的内容 | 代码入口 |
| --- | --- |
| 游戏入口、场景与界面组装 | [页面入口](src/app/%5Blocale%5D/page.tsx)、[GameCanvas.tsx](src/game/GameCanvas.tsx)、[GameOverlays.tsx](src/game/GameOverlays.tsx) |
| 封面、滚动与倒放的制作名单 | [cover/](src/features/cover/)、[opening/](src/features/opening/)、[完整制作名单](src/features/credits/openingStaffRoll.ts) |
| 飞机、弹幕、字幕敌人与检查点 | [combat/](src/features/combat/)、[波次配置](src/features/combat/enemies/waves/) |
| 音乐循环、合唱切换与 Pod 配音 | [audio/](src/features/audio/) |
| 游玩记录、死亡重试与结局 | [对局生命周期](src/game/battleSession.ts)、[saves/](src/features/saves/)、[rescue/](src/features/rescue/)、[ending/](src/features/ending/) |
| 成绩、留言与存档上传 | [community/](src/features/community/)、[API 路由](src/pages/api/)、[服务端存储](src/server/playerSaves.ts) |

### 社区数据

本地槽位、逐局历史和累计统计保存在浏览器中。通关后，在结算通知中点「完成」会将玩家名和本局分数写入 D1 的 `player_saves` 表。玩家选择留言时，服务器将文字和地区写入同一条记录。确认捐档后才会上传本局的射击、命中和游玩时长等明细。每个槽位通过独立的 Cookie 关联其上传记录。切换域名后，浏览器会使用该域名自己的本地槽位和 Cookie。

`save_donations` 记录捐档凭据、支援档 ID 和损失状态。零分档捐出后，凭据用于确认重试，`zero_score_name` 用于显示排行榜署名。`recorded_rescue_pilots` 预置了 11 名实录飞行员，可在真实支援档不足时补位。

死亡时从服务器抽取有署名的留言。`support_message_catalog` 保存 22 条有实机出处的留言和 1,080 条由原版三段选词组成的鼓励留言。中文、日语和英语组合各 360 条，每条组合都有固定生成的玩家式 ID。D1 将实机留言作者和合成署名的 `score` 都标为 `-1`。同名玩家的实际成绩由各自的存档记录。网页把外语原文放在上方，繁中译文放在下方。中文原文只显示一行。本次游戏已收到的留言在断网后仍可显示，首次离线时直接进入重试选择。[原版日英选词](https://github.com/nyorem/NierAutomataTextDump/blob/a6ac1c0b2cc217dad123517e58fd1854cecf7453/data/txtmess/txt_support.tmd.txt) · [实机留言画面](https://steamcommunity.com/sharedfiles/filedetails/?id=3787114822)

玩家提交留言或导入旧档时，D1 会按原文查找已有的译文，并写入 `player_saves.content_zh`。旧档中的外语自由文本可以随导入记录附上 `language` 和 `translation`。单独校译时，将原文、语种和繁中译文写入 `support_message_translations`，已有的同文留言也会一并补齐。待补译的外语原文保留在存档里，译文齐全后才进入抽选。

首次迁移会写入预置留言和飞行员，玩家成绩与捐档记录则从空表开始。在本地运行以下只读查询，可以核对留言初始化结果，应看到 `composed` 为 1,080 条、`gameplay` 为 22 条。

```sh
pnpm exec wrangler d1 execute DB --local --command "SELECT source_kind, COUNT(*) FROM support_message_catalog GROUP BY source_kind"
```

<details>
<summary>从旧版存档目录或 MongoDB 迁移已有数据</summary>

从旧版 `.nier-saves/` 或 MongoDB 导入历史记录时，先备份原始数据，再从 Git 历史取出对应的转换器。MongoDB 可用 `mongoexport` 导出 `nier.player` 集合。转换器接受存档目录或 JSON Lines 文件，生成的 SQL 含存档凭据，应保存在 Git 忽略的 `.wrangler/` 目录。

```sh
git worktree add --detach ../nier-save-import f4649c2
node ../nier-save-import/scripts/convert-saves.mjs /path/to/legacy-saves .wrangler/legacy-saves.sql
```

先运行 `pnpm db:migrate:local`，再执行 `pnpm exec wrangler d1 execute DB --local --file .wrangler/legacy-saves.sql` 核对记录。正式切换前，暂停旧服务写入，将最终备份转换为新文件 `.wrangler/final-saves.sql`。确认 `DB` 已绑定自己的目标数据库，再运行以下命令并核对数量后发布。转换器保留旧凭据、留言、捐档状态和时间戳，重复导入会保留目标库中已有的记录。

```sh
pnpm db:migrate:remote
pnpm exec wrangler d1 execute DB --remote --file .wrangler/final-saves.sql
pnpm exec wrangler d1 execute DB --remote --command "SELECT enabled, COUNT(*) FROM player_saves GROUP BY enabled"
```

</details>

### 检查与构建

```sh
pnpm format
pnpm format:check
pnpm typecheck
pnpm build
```

`pnpm build` 检查 Next.js 生产构建，`pnpm cf:build` 生成可部署的 `.open-next/`。要在本机运行发布版本，使用 `pnpm preview`。

## 来源与许可

项目始于一次 React Three Fiber 学习练习，部分粒子效果和游戏逻辑由 ChatGPT 辅助实现。图形实现参考了 Wawa Sensei 的教程和 Drei 的示例。[Drei 示例](https://github.com/pmndrs/drei) · [早期战斗截图](https://raw.githubusercontent.com/syby119/nier-mini-game/90ee973d58b2e69ecfc0a03fac93131cc2cc84c1/git_image/demo1.png)

部分音效取自 Mugen87 的 NieR 项目，Pod 的日语对白取自玩家整理的原作录音。[Mugen87/nier](https://github.com/Mugen87/nier) · [日语音频档案](https://steamcommunity.com/groups/nierMnM/discussions/2/135512625246228407/?ctp=4)

花海封面和选档界面播放冈部启一的《遺サレタ場所／斜光》（Quiet，无人声），采用 Mr. Cowbrown 整理的循环音源。[官方曲目表](https://www.jp.square-enix.com/music/sem/page/nier/automata/) · [循环音源](https://smashcustommusic.net/song/109411)

项目代码采用 [MIT 许可证](LICENSE)。
