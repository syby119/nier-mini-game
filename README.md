# NieR:Automata · [E] 结局网页版

> 我要一直战斗到何时为止呢？\
> 在这被鲜血沾满的战场的漩涡中。
>
> 我要一直守护到何时为止呢？\
> 在这不会完结、无限的互相杀戮中。
>
> 我要一直相信到何时为止呢？\
> 对于充满欺瞒与虚构的这个世界。
>
> 我要一直说谎到何时为止呢？\
> 在对于那暗无天日的未来持续着绝望的同时。

*向《NieR:Automata》的 E 结局致敬。*

## 开始游戏

[在线游玩](https://nier-mini-game.syby119.workers.dev/zh-hk) · [成绩排行榜](https://nier-mini-game.syby119.workers.dev/ranking)

![花海上方的 NieR:Automata 标题与主菜单，浅金色光点飘向右上角](docs/images/cover.webp)

界面与字幕使用繁体中文，Pod 对白为日语原声。

- 选择 **「新遊戲」**，输入名字建立存档，从序章和制作人员名单进入战斗。想直接开始射击，可以依次跳过序章和名单。
- 选择 **「繼續遊戲」**，可以查看已有存档的游玩记录和最高分，再从第一波开始新的一局。当前浏览器没有存档时，这个选项会置灰。
- 战斗中被击毁后，可以从当前名单段落的检查点重试。中途退出也会保存本局统计。通关后，你可以为下一位玩家留言，也可以选择捐出存档。确认捐档后，当前槽位会清空，已登记的成绩会保留。

### 战斗操作

| 设备 | 移动 | 瞄准与射击 | 暂停 |
| --- | --- | --- | --- |
| 键鼠 | W / A / S / D | 按住鼠标左键瞄准，再同时按住右键连射 | Esc |
| 手柄 | 左摇杆 | 右摇杆瞄准，按住 RB / R1 连射 | Start / Options |
| 触屏（横屏） | 在左半屏拖动 | 按住右半屏连射，拖动调整方向 | 点右上角暂停键 |

## 本地开发

在仓库根目录使用 Node.js 22.19 或更高版本，pnpm 版本见 [package.json](package.json)。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

`pnpm dev` 会先初始化本地 D1 数据库，再启动开发服务。等终端显示服务已就绪，打开它给出的地址并进入 `/zh-hk`。要在 Cloudflare 的本地运行时预览生产构建，运行 `pnpm preview`。

## 部署到 Cloudflare

正式站通过 Workers Builds 跟踪 `main` 分支，使用 OpenNext 将游戏和 API 部署到同一个 Worker。玩家成绩、留言和支援存档保存在 Cloudflare D1 中。

| Workers Builds 设置 | 值 |
| --- | --- |
| 根目录 | `/` |
| 构建命令 | `pnpm run cf:build` |
| 部署命令 | `pnpm run cf:publish` |

部署到自己的账号时，先创建 D1 数据库，在 `wrangler.jsonc` 的 `DB` 绑定中填入自己的数据库名称和 ID。如果更改 Worker 名称，同时更新 `WORKER_SELF_REFERENCE` 的 `service`。发布脚本会先应用数据库迁移，再发布游戏。首次部署时也会写入预置留言和支援飞行员。[部署配置](wrangler.jsonc) · [数据库迁移](migrations/)

## 致谢

- 本项目 fork 自 kjjkjjzyayufqza 开发的网页版 E 结局射击游戏，沿用了它的 React Three Fiber 战斗场景。[上游仓库 kjjkjjzyayufqza/nier-mini-game](https://github.com/kjjkjjzyayufqza/nier-mini-game) · [项目代码的 MIT 许可证](LICENSE)
- 感谢 PlatinumGames 与 Square Enix 创作《NieR:Automata》，也感谢原声团队为 E 结局写下《Weight of the World》。[原作官网](https://www.platinumgames.com/works/nier-automata) · [官方原声专辑](https://www.jp.square-enix.com/music/sem/page/nier/automata/)
- YNG2020 的 Windows 实现为飞机运动、弹幕轨迹和粒子效果提供了参考。[YNG2020/Nier-Automata-Ending-E](https://github.com/YNG2020/Nier-Automata-Ending-E)
- 部分音效取自 Mugen87 的尼尔小游戏，图形实现参考了 Wawa Sensei 和 Drei 的示例。[Mugen87/nier](https://github.com/Mugen87/nier) · [Wawa Sensei](https://wawasensei.dev/projects) · [Drei](https://github.com/pmndrs/drei)
- 花海封面使用 Mr. Cowbrown 整理的《遺サレタ場所／斜光》无人声循环版。Pod 的日语对白来自玩家整理的原作录音。[封面音乐](https://smashcustommusic.net/song/109411) · [社区音频档案](https://steamcommunity.com/groups/nierMnM/discussions/2/135512625246228407/)
- 感谢 Final Fantasy Peasant 的 E 结局实况和分享留言截图的玩家，让我们能核对援护演出和玩家留言。日英留言选词参考了 nyorem 整理的原作文本。[实机留言出处](migrations/0003_support_message_catalog.sql) · [原作日英选词](https://github.com/nyorem/NierAutomataTextDump/blob/a6ac1c0b2cc217dad123517e58fd1854cecf7453/data/txtmess/txt_support.tmd.txt)
