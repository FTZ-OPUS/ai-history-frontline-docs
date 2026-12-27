# 《赞吉之主 · 第一集：四败一成 · 死牢舌辩 · 沼泽星火（863—869）》

## 1. `01_成品视频/`

- `赞吉之主_第一集_升级版_死牢舌辩_分享版.mp4` — `1920x1080 · 30fps · 449.10s · 13,473 帧`（2-pass 压缩，约 `92 MB`）
- `赞吉起义_15秒震撼片头_MiniMax配音版.mp4` — `1280x720 · 24fps · 15.04s · 360 帧`（服务器 MiniMax-Speech `onyx` 配音 + 纯净 `we never` 配乐 + 单行 `34px` 字幕）
- `contact_sheet_v2.jpg` / `contact_sheet_v1.jpg` — 48 宫格 QA 检视表

> 注：未上传 1080p 原片（`551 MB`）与逐帧 JPG 渲染缓存（`8.1 GB`），可由下方工程完整复刻重建。

## 2. `02_完整可复刻工程/`

- **台词与配音**：`lines.py`（47 句，含瓦西特死牢舌辩扩写与三把钢刀考据）、`tts_edge.py`、`tts/`（全部 47 句 `.mp3` + 裁静音 `.wav`）、`layout.json`（精确帧级时间轴）
- **配乐与字幕**：`mix_audio.py`（使用 `assets/we_never_user.mp3`，`0.00s` 起音、保留中文演唱段落、人声等比例放大并轻度软限幅）、`mix.wav`（`48kHz` 立体声混音母带）、`subs.ass`（170 条单行 `≤ 17` 字字幕）、`stream_subs.py`
- **地图与美术素材**：
  - `prep_map.py` + `data/`（Natural Earth 10m GeoJSON 与 `z=7` / `z=9` 离线瓦片）+ `assets/`（`color.jpg`、`height.png`、`land.png`、域扭曲势力遮罩 `reg0..3.png`、`detail_marsh.jpg`、`height_marsh.png`、`we_never_user.mp3`）
  - `cutout_and_pins.py` + `img/`（4 角色原画/透明抠图/圆形头像 + 6 张电影级场景底图）
- **三套渲染引擎**：
  - `film.html` / `film.js` — 3D 战略地形与势力潮汐演化（Three.js）
  - `marsh.html` / `marsh.js` — 巴士拉盐碱沼泽 `z=9` 近景与烽火粒子
  - `panels.html` / `panels.js` — 2.5D 视差人物分屏、闪电对决、瓦西特死牢舌辩卡片与印章
- **渲染与组装**：`render.mjs`、`orchestrate.py`（4 路并行无头 Chrome Metal 渲染 `13,473` 帧）、`assemble.sh`（链接帧检查、烧录字幕、CRF 20 原片 + 2-pass 分享版 + 响度与解码 QA）、`package.json`
- **版本备份**：`v1_backup/`（升级前 v1 脚本）

## 3. 一键复刻流程

进入 `02_完整可复刻工程/` 目录，确保本机具备 Node（`three` + `puppeteer-core`）、Python 3（`numpy` / `scipy` / `pillow` / `edge-tts`）、Google Chrome 和 `ffmpeg`/`ffprobe`：

```bash
# 1. 安装前端依赖（若未复用共享 node_modules）
npm install

# 2. （可选）已附带 tts/、layout.json、mix.wav、subs.ass，可直接跳至第 4 步；
#    如需重生成配音与混音：
python3 tts_edge.py
python3 mix_audio.py

# 3. 并行渲染全部 13,473 帧（4 路约 4.4 分钟）
WORKERS=4 python3 orchestrate.py

# 4. 组装 1080p 原片 + 分享版 + QA 总览图
bash assemble.sh
```

> 若环境路径与作者本机不同，请按需调整 `tts_edge.py` / `mix_audio.py` / `assemble.sh` 顶部 `FFMPEG` 与 `orchestrate.py` 顶部 `NODE` 路径。

## 4. 历史考据核对要点

本集核心人物与事件均核对自《塔巴里史》（*Ta'rikh al-Rusul wa'l-Muluk*）第 36 卷：
- 巴士拉总督：**穆罕默德·伊本·拉贾·希达里**（抓捕阿里妻儿与怀孕侍女）
- 巴蒂哈截捕者：**乌迈尔·伊本·阿马尔**（巴希拉族 *mawla*）
- 瓦西特总督：**穆罕默德·伊本·阿比·奥恩**（阿里凭口才说动其释囚，片中“杀我归功、激变背锅”明确标注为官场利害推演）
- 早期核心武装：起义之初全军仅**三把钢刀**（阿里·伊本·穆罕默德、阿里·伊本·阿班·穆哈拉比、穆罕默德·伊本·萨尔姆）
- 盐沼据点：巴兰哈尔旁的古拉什庄园（*Qasr al-Qurashi*），内应**雷汉**与**拉菲克**
