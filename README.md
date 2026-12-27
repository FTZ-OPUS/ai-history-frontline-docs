# AI做历史战线纪录片

统一存放所有由纯代码驱动（**Three.js 3D 地形战线演化 + 2.5D 电影分镜 + 程序化字幕/混音 + Metal 无头 Chrome 逐帧渲染 + FFmpeg 封装**）的历史战线纪录片项目，包含分享版成品、片头、完整源码、离线地图/原画/配音素材与可复刻中间产物。

> GitHub 仓库slug不支持中文，故仓库名为 `ai-history-frontline-docs`，对应项目名 **AI做历史战线纪录片**。

## 目录索引

| 剧集目录 | 标题 | 时长 / 规格 | 内容 |
| --- | --- | --- | --- |
| [`episodes/01_zanj_rebellion_ep1`](./episodes/01_zanj_rebellion_ep1/) | 《赞吉之主 · 第一集：四败一成 · 死牢舌辩 · 沼泽星火（863—869）》 | 正片 `07:29.10` (`13,473` 帧 · 1080p30) + 片头 `15.04s` (720p24) | 分享版成片、MiniMax 配音 15 秒片头、QA 总览图、完整源码、`assets/data/img/tts` 离线素材、`mix.wav`、`layout.json`、`subs.ass` |

## 后续剧集规划

- `episodes/02_zanj_battle_of_barges` — 《赞吉之主 · 第二集：船舶日之战（869.10.24）》

## 设计原则

- **零云端依赖复刻**：离线存档地图 GeoJSON、DEM/彩图/势力遮罩、角色立绘抠图、配音与混音母带，任何新环境装好 `node` / `python` / `ffmpeg` / Chrome 即可从头渲出完全一致的 `1080p30` 成片。
- **跳过可再生庞大缓存**：不提交 `frames_map/`、`frames_panel/`、`frames_marsh/`（单集约 `8 GB` 逐帧 JPG 缓存）以及 `node_modules/`、`.venv/`。
