# 赞吉之主 第二集《船舶日之战》

公元 869 年 10 月 24 日，巴士拉城外谢坦运河。1500 多人结伴出城看剿奴大戏，三把钢刀对三艘战舰——船舶日之战。成片 7:06.5，1920×1080 · 30fps · bt709 · tv。

## 目录

- `01_成品视频/` 分享版成片（88MB，2-pass <95MB）+ QA 48 宫格总览
- `02_完整可复刻工程/` 全部源代码与素材（见下）
- `03_设计蓝图与思路/` Opus 5.5 制作蓝图全文、场景代码页、冷开场页存档，发布包与 SRT 字幕
- `04_中间产物/` 20 张关键帧、历版烟测/QA 图、人声 stem 与混音母带（mp3）

## 分工与设计思路

- **Opus 5.5（Notion 内置 AI）**：制作蓝图（五幕结构、核心隐喻「一座城的情绪就是那条船过高的重心」）、6 个核心动画场景代码（透视沙盘、晨光编队、箭雨 vs 砖石、浮力翻船+稳性仪表、1300 人溃散、芦苇 POV、墨迹划改）、冷开场 v3（前 10 秒留人：黑幕撕开、1500+ 巨字、酒菜/干粮/傲慢砸字、3 刀 VS 3 舰分屏）。
- **Muse**：旁白稿落地、TTS 配音（MiniMax-Speech onyx，56 句）、逐帧渲染管线、混音（人声 stem 分轨 + sidechain 强避让 BGM《we never》）、字幕烧录、QA 与版本迭代（v1→v4：修配音被埋、换冷开场、哈马德段提亮彩袍化）。
- 史实/推演/叙事手法三档印章、潮汐钟、漂浮头巾首尾呼应等设计见蓝图。

## 复刻步骤

依赖：Node ≥18 + puppeteer-core、Chrome/Chromium、ffmpeg。

```bash
cd 02_完整可复刻工程
npm i puppeteer-core   # 或复用已有 node_modules
# 逐帧渲染（render.mjs 内改 Chrome 路径与帧范围；确定性种子，逐帧一致）
node render.mjs
# 混音（需 assets/we_never_user.mp3，工程内已含）
python3 make_audio_v2.py   # 人声 stem + 避让混音
# 合成：帧序列 + mix + subs.ass 烧录，CRF20 原片 / 2-pass 分享版，参数见 finish_v4.sh
bash finish_v4.sh
```

场景接口：`scenes.js` 提供 `drawScene1..5(ctx,lt)`、`drawScene6a/6b`，`cold_v3.js` 提供 `drawScene0(ctx,lt)`（lt=场景内秒）；翻船时刻 `ZJ.S4_CAPSIZE_T≈7.5s`，场景 4 起点 = 4:40 减该值对齐演唱段。`film_v4.html` 按 `timeline.json`（56 句旁白时间轴）调度场景，字幕单行 ≤17 字、y=940 安全区。

## v5 发布版音频

v5 为发布版音频：BGM 后段渐强（170s 后渐强）、配音同步抬升、整体 -14.01 LUFS、True Peak -0.50 dBFS；混音脚本  + ，成品分享版即 v5。

## 已知瑕疵

原片 361MB 未入库（仅分享版）；人群远看偏点阵；20s 片名卡蓄力约 1 秒粉白空场；彩袍扁平风与立绘写实风有落差。帧序列（12800 帧）不入库，代码可逐帧复刻。
