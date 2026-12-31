# AI做历史战线纪录片

统一存放所有由纯代码驱动（**Three.js 3D 地形战线演化 + 2.5D 电影分镜 + 程序化字幕/混音 + Metal 无头 Chrome 逐帧渲染 + FFmpeg 封装**）的历史战线纪录片项目，包含分享版成品、片头、完整源码、离线地图/原画/配音素材与可复刻中间产物。

> GitHub 仓库slug不支持中文，故仓库名为 `ai-history-frontline-docs`，对应项目名 **AI做历史战线纪录片**。

## 目录索引

| 剧集目录 | 标题 | 时长 / 规格 | 内容 |
| --- | --- | --- | --- |
| [`episodes/01_zanj_rebellion_ep1`](./episodes/01_zanj_rebellion_ep1/) | 《赞吉之主 · 第一集：四败一成 · 死牢舌辩 · 沼泽星火（863—869）》 | 正片 `07:29.10` (`13,473` 帧 · 1080p30) + 片头 `15.04s` (720p24) | 分享版成片、MiniMax 配音 15 秒片头、QA 总览图、完整源码、`assets/data/img/tts` 离线素材、`mix.wav`、`layout.json`、`subs.ass` |
| [`episodes/02_zanj_battle_of_barges`](./episodes/02_zanj_battle_of_barges/) | 《赞吉之主 · 第二集：船舶日之战（869.10.24）》 | 正片 `07:06.5` (`12,795` 帧 · 1080p30) | 分享版成片、QA 48 宫格、完整可复刻工程、Opus 5.5 设计蓝图与关键帧/音频 stem |
| [`episodes/03_zanj_sack_of_basra`](./episodes/03_zanj_sack_of_basra/) | 《赞吉之主 · 第三集：浴血巴士拉（871.9.7—9.10）》 | 正片 `04:56.60` (`8,898` 帧 · 1080p30) | 分享版成片（1080p 原片见 Release `ep3-v3`）、QA 48 宫格、完整双引擎工程（Three.js 3D 地图 + Opus 5.5 亮色关节人物动画 + 历史评述结尾）、油画人物/场景素材与 70 句配音 |

## 后续剧集规划

- `episodes/04_zanj_march_on_baghdad` — 《赞吉之主 · 第四集：兵临巴格达》（预告已埋入第三集尾声）

## 设计原则

- **零云端依赖复刻**：离线存档地图 GeoJSON、DEM/彩图/势力遮罩、角色立绘抠图、配音与混音母带，任何新环境装好 `node` / `python` / `ffmpeg` / Chrome 即可从头渲出完全一致的 `1080p30` 成片。
- **跳过可再生庞大缓存**：不提交 `frames_map/`、`frames_panel/`、`frames_marsh/`（单集约 `8 GB` 逐帧 JPG 缓存）以及 `node_modules/`、`.venv/`。
