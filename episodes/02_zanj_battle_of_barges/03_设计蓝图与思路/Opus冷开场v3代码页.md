Here is the result of "fetch" for the Page with URL https://app.notion.com/p/6a6319737b5c8318b6bd81d41e94443c as of 2026-12-30T05:06:45.660Z:
<page url="https://app.notion.com/p/6a6319737b5c8318b6bd81d41e94443c" icon="💥">
<ancestor-path></ancestor-path>
<properties>
{"title":"赞吉之主第二集·冷开场 v3（drawScene0）"}
</properties>
<iconMetadata>{"type":"emoji","emoji":"💥"}</iconMetadata>
<content>
## 集成

- 把下方代码追加到 scenes.js 末尾（或在 scenes.js 之后单独引入一个 s0.js 文件）；复用 <code>ZJ.figure / POSE / drawBarge</code>，零外部依赖，node --check 已通过，0–26s 已在 Chromium 逐镜头截图自检。
- 接口 <code>drawScene0(ctx, lt)</code>，lt 0→26。分镜：A 0–7.5 出城（0.6 日期砸字、3.2「1500+」滚数）｜B 7.5–13.5 酒菜/干粮/傲慢 → 11.5 褪色「却几乎，无人生还」｜C 13.5–17.3 「3 把钢刀 VS 3 艘战舰」｜D 17.3–19.9「船舶日 / يوم الشذا」｜E 19.9–26 片名卡，22.1 砸字，25.4 起淡黑。
- 可选：<code>window.ZJ_IMG.ali</code> = img/ali\_rebel\_cut2.png（片名卡右侧半透明剪影，无则跳过）。参数常量见 <code>ZJ.S0</code>。

## 代码（s0.js）

```javascript
/* ==== 赞吉之主 S02 · 冷开场 v3 · drawScene0(ctx, lt) · 0–26s ====
   依赖：先加载 scenes.js（复用 window.ZJ.figure / POSE / drawBarge），本文件追加在其后（或直接拼接到 scenes.js 末尾）。
   确定性：无 Math.random / 无 Date，同一 lt 必得同一帧。字幕安全区 y>880 无关键元素。
   可选素材：window.ZJ_IMG.ali = img/ali_rebel_cut2.png（片名卡右侧剪影，无则跳过）
   镜头：A 0–7.5 出城（日期+1500+） | B 7.5–13.5 酒菜·干粮·傲慢→褪色 | C 13.5–17.3 3刀 VS 3舰 | D 17.3–19.9 船舶日 | E 19.9–26 片名卡（22.1 砸字） */
(function (G) {
'use strict';
const Z = G.ZJ; if (!Z || !Z.figure) throw new Error('drawScene0: 请先加载 scenes.js');
const W = 1920, H = 1080, TAU = Math.PI * 2;
const SERIF = '"Source Han Serif SC","Noto Serif CJK SC","Songti SC","STSong",serif';
const SANS = '"Source Han Sans SC","PingFang SC","Noto Sans CJK SC","Hiragino Sans GB",sans-serif';
const AR = '"Amiri","Noto Naskh Arabic","Geeza Pro","Al Bayan","Noto Sans Arabic",serif';
const C = { violet: '#2B1B5A', magenta: '#C2367A', orange: '#FF7A3D', gold: '#FFD27A', sun: '#FFF1C9', teal: '#2EC4B6', deepTeal: '#0B3C49', navy: '#0B1230', crimson: '#E63946', ink: '#1B1030', ivory: '#F6EBD5' };
const ROBES = ['#F6EBD5', '#FFB547', '#2EC4B6', '#E63946', '#4D9DE0', '#FFFFFF', '#F28482', '#9BE564'];
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eio = t => (t = clamp(t), t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eoe = t => (t = clamp(t), t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
function h1(n) { n = n | 0; n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
const hh = (i, k) => h1(i * 7919 + k * 104729 + 13);
function mkC(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function glow(ctx, x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(.3, col.replace('A', a * .4)); g.addColorStop(1, col.replace('A', 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); }
const GOLD = 'rgba(255,210,122,A)', SUNC = 'rgba(255,236,190,A)', RED = 'rgba(230,57,70,A)', TEALC = 'rgba(46,196,182,A)', ORA = 'rgba(255,122,61,A)';

/* ---------- 冲击节拍：砸字时刻（震屏 + 闪白 + 冲击波） ---------- */
const HITS = [[0.6, 1, 1], [3.2, .8, .5], [8.3, .35, 0], [9.3, .35, 0], [10.4, .6, .3], [13.9, 1, .8], [15.0, .7, .5], [15.4, .8, .4], [18.3, 1, 1], [22.1, 1, 1]];
function shake(lt) { let x = 0, y = 0; for (const [t, a] of HITS) { const d = lt - t; if (d > 0 && d < .6) { const e = a * 22 * Math.exp(-d * 9); x += e * Math.sin(d * 71 + t); y += e * Math.cos(d * 57 + t * 3); } } return [x, y]; }
function flash(lt) { let f = 0; for (const [t, , a] of HITS) { const d = lt - t; if (d > 0 && d < .5) f = Math.max(f, a * .85 * Math.exp(-d * 9)); } return f; }

/* ---------- 大字排版 ---------- */
function slamK(lt, t0, t1) { const a = lt - t0; if (a < 0 || (t1 != null && lt > t1)) return null; const u = clamp(a / .3);
  const sc = a < .3 ? lerp(2.8, 1, eoe(u)) : 1 + .05 * Math.exp(-(a - .3) * 7) * Math.sin((a - .3) * 34);
  return { sc, al: clamp(a / .1) * (t1 != null ? 1 - sstep(t1 - .45, t1, lt) : 1), a }; }
function ring(ctx, x, y, a, col, R = 900) { if (a < 0 || a > .8) return; const k = a / .8; ctx.save(); ctx.strokeStyle = col.replace('A', .75 * (1 - k)); ctx.lineWidth = 26 * (1 - k) + 2; ctx.beginPath(); ctx.arc(x, y, 40 + eoe(k) * R, 0, TAU); ctx.stroke(); ctx.restore(); }
function bigText(ctx, txt, x, y, size, o = {}) {
  ctx.save(); ctx.font = `${o.w || 900} ${size}px ${o.font || SERIF}`; ctx.textAlign = o.align || 'center'; ctx.textBaseline = 'alphabetic'; if (o.dir) ctx.direction = o.dir;
  if (o.ls) try { ctx.letterSpacing = o.ls; } catch (e) {}
  if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.gb || 40; }
  if (o.stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = o.sw || size * .09; ctx.strokeStyle = o.stroke; ctx.strokeText(txt, x, y); }
  ctx.shadowBlur = 0;
  let fs = o.fill || '#fff'; if (Array.isArray(fs)) { const g = ctx.createLinearGradient(0, y - size * .85, 0, y + size * .1); fs.forEach((c, i) => g.addColorStop(i / (fs.length - 1), c)); fs = g; }
  ctx.fillStyle = fs; ctx.fillText(txt, x, y);
  if (o.glint != null) { const w = ctx.measureText(txt).width, x0 = (o.align === 'left' ? x : x - w / 2), gx = lerp(x0 - 300, x0 + w + 300, o.glint);
    ctx.globalCompositeOperation = 'source-atop'; }
  ctx.restore();
  if (o.glint != null && o.glint > 0 && o.glint < 1) { // 高光扫过：在离屏裁剪
    const w2 = size * txt.length * 1.1, cv = glintC(), g2 = cv.getContext('2d'); g2.clearRect(0, 0, cv.width, cv.height);
    g2.font = `${o.w || 900} ${size}px ${o.font || SERIF}`; g2.textAlign = 'center'; g2.fillStyle = '#fff'; g2.fillText(txt, cv.width / 2, size * 1.05);
    g2.globalCompositeOperation = 'source-in'; const gx = lerp(-200, cv.width + 200, o.glint), gg = g2.createLinearGradient(gx - 160, 0, gx + 160, 0);
    gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(.5, 'rgba(255,255,255,.95)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); g2.fillStyle = gg; g2.fillRect(0, 0, cv.width, cv.height); g2.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(cv, x - cv.width / 2, y - size * 1.05); ctx.restore(); }
}
let _gc = null; function glintC() { if (!_gc) _gc = mkC(1600, 360); return _gc; }
function withSlam(ctx, k, x, y, fn) { if (!k || k.al <= 0) return; ctx.save(); ctx.globalAlpha *= k.al; ctx.translate(x, y); ctx.scale(k.sc, k.sc); ctx.translate(-x, -y); fn(); ctx.restore(); }
function seal(ctx, x, y, txt, size, a, rot = -.06) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.font = `900 ${size}px ${SERIF}`; const w = ctx.measureText(txt).width + size * .8, h = size * 1.5;
  ctx.fillStyle = '#C8202E'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeStyle = '#FFE3D6'; ctx.lineWidth = 2; ctx.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12); ctx.fillStyle = '#FFF4EA'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 2); ctx.restore(); }

/* ---------- 人物：深色描边 + 轮廓光 + 亮色袍（看得清） ---------- */
function ofig(ctx, x, y, s, p, fill, rim, line = C.ink) {
  const o = Math.max(1.6, s * .017);
  for (const d of [[o, 0], [-o, 0], [0, o], [0, -o]]) Z.figure(ctx, x + d[0], y + d[1], s, p, line);
  if (rim) Z.figure(ctx, x + o * 1.2, y - o * .5, s, p, rim);
  Z.figure(ctx, x, y, s, p, fill);
}
function props(ctx, x, y, s, kind, lt, i, col) { // 道具：0 酒罐 1 头顶食篮 2 举杯 3 彩旗
  ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.5, s * .014);
  if (kind === 0) { ctx.translate(x - .02 * s, y - .8 * s); ctx.rotate(-.5); ctx.fillStyle = '#C8643C'; ctx.beginPath(); ctx.ellipse(0, 0, .07 * s, .12 * s, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillRect(-.025 * s, -.17 * s, .05 * s, .06 * s); ctx.strokeRect(-.025 * s, -.17 * s, .05 * s, .06 * s); ctx.fillStyle = 'rgba(255,230,180,.6)'; ctx.fillRect(-.04 * s, -.06 * s, .015 * s, .1 * s); }
  else if (kind === 1) { const bx = x + .1 * s, by = y - 1.06 * s; ctx.fillStyle = '#E3A64A'; ctx.beginPath(); ctx.ellipse(bx, by, .13 * s, .045 * s, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#F2D29B'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(bx - .07 * s + k * .07 * s, by - .04 * s, .045 * s, Math.PI, 0); ctx.fill(); ctx.stroke(); } }
  else if (kind === 2) { const cx = x + .3 * s, cy = y - 1.18 * s + .02 * s * Math.sin(lt * 5 + i); ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(cx - .045 * s, cy - .05 * s); ctx.lineTo(cx + .045 * s, cy - .05 * s); ctx.lineTo(cx + .015 * s, cy + .03 * s); ctx.lineTo(cx - .015 * s, cy + .03 * s); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#B0123A'; ctx.fillRect(cx - .038 * s, cy - .048 * s, .076 * s, .02 * s); }
  else { const px = x + .16 * s; ctx.strokeStyle = '#3A2414'; ctx.lineWidth = Math.max(2, s * .02); ctx.beginPath(); ctx.moveTo(px, y - .35 * s); ctx.lineTo(px, y - 1.75 * s); ctx.stroke();
    ctx.fillStyle = col; ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.2, s * .01); ctx.beginPath(); ctx.moveTo(px, y - 1.73 * s);
    for (let k = 0; k <= 10; k++) { const u = k / 10; ctx.lineTo(px - u * .55 * s, y - 1.73 * s + Math.sin(lt * 6 - u * 5 + i) * .04 * s * u); }
    for (let k = 10; k >= 0; k--) { const u = k / 10; ctx.lineTo(px - u * .55 * s, y - 1.45 * s + Math.sin(lt * 6 - u * 5 + i + .5) * .04 * s * u - u * .06 * s); }
    ctx.closePath(); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}

/* ---------- 共享背景：炸裂黄昏天空 ---------- */
function sky(ctx, lt, sx, sy, hz, grade = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, '#24154F'); g.addColorStop(.38, '#8E2C7E'); g.addColorStop(.68, '#F0533D'); g.addColorStop(.88, '#FF9A3D'); g.addColorStop(1, '#FFD983');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz + 2);
  // 光芒
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(sx, sy);
  for (let i = 0; i < 22; i++) { const a = i / 22 * TAU + lt * .03 + hh(i, 1) * .2, w = .025 + .04 * hh(i, 2), L = 1500;
    ctx.fillStyle = `rgba(255,200,140,${.05 + .06 * hh(i, 3)})`; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); ctx.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); ctx.fill(); }
  ctx.restore();
  glow(ctx, sx, sy, 900, SUNC, .75); ctx.fillStyle = '#FFF6DA'; ctx.beginPath(); ctx.arc(sx, sy, 120, 0, TAU); ctx.fill(); glow(ctx, sx, sy, 220, 'rgba(255,255,240,A)', .9);
  // 被照亮的云带
  for (let i = 0; i < 14; i++) { const y = 70 + hh(i, 4) * (hz - 200), x = ((hh(i, 5) * 2600 + lt * (8 + 10 * hh(i, 6))) % 2600) - 340, w = 260 + 420 * hh(i, 7), t = y / hz;
    ctx.fillStyle = `rgba(${lerp(255, 255, t) | 0},${lerp(120, 200, t) | 0},${lerp(170, 120, t) | 0},${.18 + .18 * hh(i, 8)})`; ctx.beginPath(); ctx.ellipse(x, y, w, 9 + 10 * hh(i, 9), 0, 0, TAU); ctx.fill(); }
}
function water(ctx, lt, y0, y1, sx, x0 = 0, x1 = W) {
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#FFB25E'); g.addColorStop(.25, '#C2367A'); g.addColorStop(1, '#1D1450'); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let i = 0; i < 70; i++) { const t = Math.pow(hh(i, 11), 1.5), y = y0 + 4 + t * (y1 - y0 - 8), w = 20 + 160 * t * hh(i, 12), x = sx + (hh(i, 13) - .5) * (80 + 600 * t) + Math.sin(lt * 2 + i) * 12;
    ctx.fillStyle = `rgba(255,240,200,${.55 * (1 - t) + .1})`; ctx.fillRect(x - w / 2, y, w, 2 + 2 * t); }
}

/* ---------- 镜头 A：出城（0–7.5） ---------- */
let city = null;
function cityInit() { const c = mkC(W, 700), g = c.getContext('2d'); g.fillStyle = '#2A1748';
  g.beginPath(); g.moveTo(0, 700); g.lineTo(0, 470); for (let x = 0; x <= 760; x += 30) { const t = 470 - (h1(x) > .8 ? 40 : 0); g.lineTo(x, t); g.lineTo(x + 12, t); g.lineTo(x + 12, t - 16); g.lineTo(x + 22, t - 16); g.lineTo(x + 22, t); } g.lineTo(760, 590); g.lineTo(760, 700); g.fill();
  for (const [mx, mh] of [[90, 330], [300, 380], [470, 300], [700, 260]]) { g.fillRect(mx - 10, mh, 20, 470 - mh); g.beginPath(); g.arc(mx, mh, 18, 0, TAU); g.fill(); g.beginPath(); g.moveTo(mx - 5, mh - 14); g.lineTo(mx, mh - 60); g.lineTo(mx + 5, mh - 14); g.fill(); }
  for (const [dx, dr] of [[200, 75], [390, 58], [620, 46]]) { g.beginPath(); g.arc(dx, 470, dr, Math.PI, 0); g.fill(); }
  // 城墙顶部轮廓光
  g.globalCompositeOperation = 'source-atop'; const rg = g.createLinearGradient(0, 250, 0, 520); rg.addColorStop(0, 'rgba(255,160,110,.45)'); rg.addColorStop(1, 'rgba(255,160,110,0)'); g.fillStyle = rg; g.fillRect(0, 0, 800, 520); g.globalCompositeOperation = 'source-over';
  return c; }
const NA = 320, crowdA = []; for (let i = 0; i < NA; i++) crowdA.push({ d: lerp(-9.5, 7.2, hh(i, 21)), v: .1 + .05 * hh(i, 22), j: hh(i, 23) * 2 - 1, col: ROBES[Math.floor(hh(i, 24) * ROBES.length)], kind: Math.floor(hh(i, 25) * 7), ph: hh(i, 26) * TAU });
function shotA(ctx, lt) {
  if (!city) city = cityInit(); const SX = 1250, SY = 500, HZ = 585;
  const z = lerp(1.14, 1.0, eio(lt / 7.5)); ctx.save(); ctx.translate(900, 600); ctx.scale(z, z); ctx.translate(-900, -600);
  sky(ctx, lt, SX, SY, HZ);
  water(ctx, lt, HZ, 760, SX, 640, W);
  ctx.drawImage(city, 0, 0);
  glow(ctx, 600, 560, 200, GOLD, .9); ctx.fillStyle = '#FFE7A8'; ctx.beginPath(); ctx.moveTo(565, 592); ctx.lineTo(565, 530); ctx.arc(600, 530, 35, Math.PI, 0); ctx.lineTo(635, 592); ctx.fill();
  // 大地（被夕阳照亮）
  const gg = ctx.createLinearGradient(0, HZ, 0, H); gg.addColorStop(0, '#F2A65A'); gg.addColorStop(.35, '#C8643C'); gg.addColorStop(1, '#4A1E3A');
  ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(0, 592); ctx.lineTo(700, 592); ctx.bezierCurveTo(1100, 610, 1500, 660, W, 720); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.strokeStyle = 'rgba(255,236,190,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(700, 592); ctx.bezierCurveTo(1100, 610, 1500, 660, W, 720); ctx.stroke();
  // 道路光带
  ctx.fillStyle = 'rgba(255,220,150,.22)'; ctx.beginPath(); ctx.moveTo(570, 596); ctx.lineTo(640, 596); ctx.lineTo(1950, 900); ctx.lineTo(1300, 1000); ctx.fill();
  // 人群
  const vis = []; for (let i = 0; i < NA; i++) { const P = crowdA[i], u = (lt - P.d) * P.v; if (u < 0 || u > 1.08) continue;
    const s = 22 + 250 * Math.pow(u, 1.7), x = lerp(610, 1700, u) + P.j * 90 * u, y = 598 + 262 * Math.pow(u, 1.15) + P.j * (4 + 30 * u); vis.push({ P, i, s, x, y, u }); }
  vis.sort((a, b) => a.y - b.y);
  for (const { P, i, s, x, y, u } of vis) { const em = clamp(u * 20); ctx.save(); ctx.globalAlpha = em;
    const pose = Object.assign(Z.POSE.run(lt * 7 * P.v / .12 + P.ph, .32), { face: 1, tail: Math.sin(lt * 5 + i) });
    if (P.kind === 2) pose.armF = [2.75 + .2 * Math.sin(lt * 5 + i), .15];
    ofig(ctx, x, y, s, pose, P.col, '#FFF0C8'); if (P.kind < 4 && s > 40) props(ctx, x, y, s, P.kind, lt, i, ROBES[(i + 3) % ROBES.length]); ctx.restore(); }
  // 彩纸
  for (let i = 0; i < 90; i++) { const x = ((hh(i, 31) * 2400 + lt * (60 + 80 * hh(i, 32))) % 2400) - 240, y = ((hh(i, 33) * 900 + lt * (40 + 50 * hh(i, 34))) % 900) + 40 + Math.sin(lt * 2 + i) * 30, r = lt * (3 + 5 * hh(i, 35)) + i;
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(1, Math.abs(Math.sin(r * 1.3)) + .15); ctx.fillStyle = ROBES[i % ROBES.length]; ctx.fillRect(-7, -4, 14, 8); ctx.restore(); }
  ctx.restore();
  // 日期：0.6 砸下 → 3.0 后上移缩小
  const k1 = slamK(lt, .6, 7.4); if (k1) { const mv = eio((lt - 2.7) / .5), x = lerp(960, 470, mv), y = lerp(400, 205, mv), sc = lerp(1, .62, mv);
    ring(ctx, 960, 340, k1.a, GOLD);
    withSlam(ctx, k1, x, y, () => { ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y);
      bigText(ctx, '公 元', x, y - 170, 56, { fill: C.gold, stroke: C.ink, sw: 8, w: 700 });
      bigText(ctx, '869·10·24', x, y, 190, { font: SANS, fill: ['#FFFFFF', '#FFF0C8', '#FFB547'], stroke: C.ink, sw: 16, glow: 'rgba(255,90,60,.9)', gb: 50, glint: (lt - 1.0) / 1.2 });
      ctx.restore(); }); }
  // 1500+：3.2 砸下，数字滚动
  const k2 = slamK(lt, 3.2, 7.4); if (k2) { ring(ctx, 1330, 380, k2.a, SUNC, 1100); const n = Math.round(1500 * eoe(k2.a / .55));
    withSlam(ctx, k2, 1330, 430, () => { bigText(ctx, n + (k2.a > .55 ? '+' : ''), 1330, 470, 300, { font: SANS, fill: ['#FFFFFF', '#FFE08A', '#FF7A3D'], stroke: C.ink, sw: 22, glow: 'rgba(230,57,70,.95)', gb: 60 });
      const a3 = sstep(.6, 1.0, k2.a); ctx.globalAlpha *= a3; bigText(ctx, '人 · 结伴出城 · 看一场剿奴大戏', 1330, 560, 50, { fill: '#FFFFFF', stroke: C.ink, sw: 9, w: 700 }); }); }
}

/* ---------- 镜头 B：酒菜·干粮·傲慢 → 褪色（7.5–13.5） ---------- */
const ROWS = [{ n: 40, y: 640, s: 95, v: 45 }, { n: 22, y: 745, s: 175, v: 75 }, { n: 9, y: 868, s: 320, v: 120 }];
function shotB(ctx, lt) { const t = lt - 7.5, SX = 1480, SY = 470, HZ = 600;
  const z = lerp(1.0, 1.06, eio(t / 6)); ctx.save(); ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-960, -540);
  sky(ctx, lt, SX, SY, HZ); water(ctx, lt, HZ, 660, SX);
  if (!city) city = cityInit(); ctx.save(); ctx.globalAlpha = .55; ctx.drawImage(city, 0, 0, 800, 700, 40, 360, 400, 350); ctx.restore();
  const gg = ctx.createLinearGradient(0, 640, 0, H); gg.addColorStop(0, '#F2A65A'); gg.addColorStop(.4, '#B5523E'); gg.addColorStop(1, '#3A1634'); ctx.fillStyle = gg; ctx.fillRect(0, 650, W, H - 650);
  ctx.strokeStyle = 'rgba(255,236,190,.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 651); ctx.lineTo(W, 651); ctx.stroke();
  const drain = sstep(11.5, 12.6, lt);
  ROWS.forEach((R, ri) => { for (let k = 0; k < R.n; k++) { const id = ri * 100 + k, span = W + 2 * R.s + 200, x = ((hh(id, 41) * span + lt * R.v) % span) - R.s - 100, y = R.y + (hh(id, 42) - .5) * 20, s = R.s * (.85 + .3 * hh(id, 43));
    const fade = 1 - .88 * sstep(11.6 + hh(id, 44) * 1.0, 12.1 + hh(id, 44) * 1.0, lt); ctx.save(); ctx.globalAlpha = fade;
    const kind = Math.floor(hh(id, 45) * 4), pose = Object.assign(Z.POSE.run(lt * (5 + ri) + hh(id, 46) * TAU, .3), { face: 1, tail: Math.sin(lt * 4 + k) });
    if (kind === 2) pose.armF = [2.75 + .2 * Math.sin(lt * 5 + k), .15]; if (kind === 0) pose.armB = [2.4, .6];
    ofig(ctx, x, y, s, pose, ROBES[Math.floor(hh(id, 47) * ROBES.length)], '#FFF0C8'); props(ctx, x, y, s, kind, lt, k, ROBES[(k + ri) % ROBES.length]); ctx.restore(); } });
  ctx.restore();
  // 三个词
  const words = [['酒菜', 8.3, 470, 270, 140, ['#FFFFFF', '#FFE08A', '#FFB547']], ['干粮', 9.3, 960, 270, 140, ['#FFFFFF', '#E9FFF8', '#2EC4B6']], ['傲慢', 10.4, 1450, 285, 190, ['#FFFFFF', '#FF8A8A', '#E63946']]];
  for (const [w, t0, x, y, sz, fill] of words) { const k = slamK(lt, t0, 11.9); if (!k) continue; ring(ctx, x, y - 60, k.a, w === '傲慢' ? RED : GOLD, 500);
    withSlam(ctx, k, x, y, () => { ctx.save(); if (w === '傲慢') { ctx.translate(x, y); ctx.rotate(-.06); ctx.translate(-x, -y); } bigText(ctx, w, x, y, sz, { fill, stroke: C.ink, sw: sz * .1, glow: w === '傲慢' ? 'rgba(230,57,70,1)' : 'rgba(255,140,60,.8)', gb: 45 }); ctx.restore(); });
    if (w !== '傲慢') { const a = sstep(t0 + .2, t0 + .5, lt) * (1 - sstep(11.5, 11.9, lt)); ctx.save(); ctx.globalAlpha = a; bigText(ctx, '带 着', x, y - sz - 6, 40, { fill: '#FFF0C8', stroke: C.ink, sw: 7, w: 700 }); ctx.restore(); }
    else { const a = sstep(t0 + .2, t0 + .5, lt) * (1 - sstep(11.5, 11.9, lt)); ctx.save(); ctx.globalAlpha = a; bigText(ctx, '全 城 的', x, y - sz - 6, 40, { fill: '#FFF0C8', stroke: C.ink, sw: 7, w: 700 }); ctx.restore(); } }
  // 褪色调色：去饱和 + 暗绯
  if (drain > 0) { ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = drain * .92; ctx.fillStyle = 'hsl(0,0%,50%)'; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = drain * .75; ctx.fillStyle = '#5A1A2A'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  // 却几乎，无人生还（逐字浮现，克制）
  const txt = '却几乎，无人生还'; for (let i = 0; i < txt.length; i++) { const a = sstep(11.95 + i * .13, 12.35 + i * .13, lt) * (1 - sstep(13.15, 13.45, lt)); if (a <= 0) continue;
    ctx.save(); ctx.globalAlpha = a; const x = 960 + (i - (txt.length - 1) / 2) * 140, y = 520 + (1 - a) * 20; bigText(ctx, txt[i], x, y, 128, { fill: i >= 4 ? '#FF6B6B' : '#FFFFFF', stroke: '#12080E', sw: 10, glow: i >= 4 ? 'rgba(230,57,70,.9)' : 'rgba(0,0,0,.8)', gb: 30 }); ctx.restore(); }
  const bk = sstep(13.1, 13.5, lt); if (bk > 0) { ctx.fillStyle = `rgba(0,0,0,${bk})`; ctx.fillRect(0, 0, W, H); }
}

/* ---------- 镜头 C：3 把钢刀 VS 3 艘战舰（13.5–17.3） ---------- */
function sabre(ctx, x, y, L, ang, glint) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); const w = L * .065;
  ctx.shadowColor = 'rgba(46,196,182,.9)'; ctx.shadowBlur = 40;
  const g = ctx.createLinearGradient(0, -L * .12, 0, w); g.addColorStop(0, '#FFFFFF'); g.addColorStop(.45, '#CFE3EE'); g.addColorStop(.7, '#7F97A8'); g.addColorStop(1, '#3A4A58');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -w * .5); ctx.quadraticCurveTo(L * .55, -w * .6, L, -L * .14); ctx.quadraticCurveTo(L * .6, w * .2 - L * .01, L * .02, w * .6); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#0D1C26'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(L * .05, -w * .1); ctx.quadraticCurveTo(L * .55, -w * .25, L * .95, -L * .13); ctx.stroke();
  if (glint > 0 && glint < 1) { const gx = lerp(0, L, glint), gy = -L * .14 * (glint * glint); ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, gx, gy, 120, 'rgba(255,255,255,A)', .9); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx - 70, gy); ctx.lineTo(gx + 70, gy); ctx.moveTo(gx, gy - 70); ctx.lineTo(gx, gy + 70); ctx.stroke(); ctx.restore(); }
  ctx.fillStyle = '#FFC94A'; ctx.strokeStyle = '#3A2414'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(-6, 0, 12, w * 1.3, 0, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5A2A1A'; ctx.fillRect(-L * .2, -w * .4, L * .19, w * .8); ctx.strokeRect(-L * .2, -w * .4, L * .19, w * .8);
  ctx.strokeStyle = '#FFC94A'; for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.moveTo(-L * .2 + k * L * .032, -w * .4); ctx.lineTo(-L * .2 + k * L * .032 + 8, w * .4); ctx.stroke(); }
  ctx.fillStyle = '#FFC94A'; ctx.beginPath(); ctx.arc(-L * .21, 0, w * .6, 0, TAU); ctx.fill(); ctx.restore();
}
const DIAG = t => [lerp(1060, 860, t)];
function shotC(ctx, lt) { const t = lt - 13.5;
  // 左：冷钢青
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1060, 0); ctx.lineTo(860, H); ctx.lineTo(0, H); ctx.closePath(); ctx.clip();
  const lg = ctx.createRadialGradient(420, 600, 50, 420, 600, 1100); lg.addColorStop(0, '#1E8C8A'); lg.addColorStop(.5, '#0B3C49'); lg.addColorStop(1, '#06141E'); ctx.fillStyle = lg; ctx.fillRect(0, 0, 1100, H);
  for (let i = 0; i < 40; i++) { const y = ((hh(i, 51) * 1200 - t * (300 + 300 * hh(i, 52))) % 1200 + 1200) % 1200 - 60; ctx.fillStyle = `rgba(180,255,245,${.15 + .3 * hh(i, 53)})`; ctx.fillRect(hh(i, 54) * 1060, y, 2, 30 + 60 * hh(i, 55)); }
  for (let b = 0; b < 3; b++) { const t0 = 13.75 + b * .18, u = eoe((lt - t0) / .4); if (lt < t0) continue; sabre(ctx, lerp(-700, 170, u) + b * 25, 640 + b * 95, 640, -.22 + b * .08, (lt - t0 - .5) / .7); }
  const kL = slamK(lt, 13.9); if (kL) { ring(ctx, 430, 330, kL.a, TEALC, 700); withSlam(ctx, kL, 430, 360, () => { bigText(ctx, '3', 330, 470, 400, { font: SANS, fill: ['#FFFFFF', '#CFF7F2', '#2EC4B6'], stroke: '#04121A', sw: 26, glow: 'rgba(46,196,182,1)', gb: 60 }); bigText(ctx, '把钢刀', 640, 440, 110, { fill: '#FFFFFF', stroke: '#04121A', sw: 12, align: 'center' }); bigText(ctx, '起义军仅有的兵刃', 640, 500, 36, { fill: '#BFF5EE', stroke: '#04121A', sw: 6, w: 700 }); }); }
  ctx.restore();
  // 右：烈焰橙
  ctx.save(); ctx.beginPath(); ctx.moveTo(1060, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(860, H); ctx.closePath(); ctx.clip();
  sky(ctx, lt, 1500, 560, 640); water(ctx, lt, 640, H, 1500, 800, W);
  const bs = [[1300, 690, .30, 15.25], [1700, 730, .36, 15.4], [1450, 820, .46, 15.55]];
  for (const [x, y, s, t0] of bs) { if (lt < t0) continue; const u = eoe((lt - t0) / .5); Z.drawBarge(ctx, lerp(2500, x, u), y, s, lt, { rowers: 8, archers: 5, col: '#1A0F1C', rim: '#FFE08A' }); }
  const kR = slamK(lt, 15.4); if (kR) { ring(ctx, 1500, 330, kR.a, ORA, 700); withSlam(ctx, kR, 1500, 360, () => { bigText(ctx, '3', 1330, 420, 400, { font: SANS, fill: ['#FFFFFF', '#FFE08A', '#FF5A2A'], stroke: C.ink, sw: 26, glow: 'rgba(255,90,40,1)', gb: 60 }); bigText(ctx, '艘战舰', 1640, 390, 110, { fill: '#FFFFFF', stroke: C.ink, sw: 12 }); bigText(ctx, '巴士拉沙扎大驳船', 1640, 450, 36, { fill: '#FFF0C8', stroke: C.ink, sw: 6, w: 700 }); }); }
  ctx.restore();
  // 对角分割线 + 火花
  const dl = eoe(t / .35); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 6; ctx.shadowColor = '#FFFFFF'; ctx.shadowBlur = 30;
  ctx.beginPath(); ctx.moveTo(1060, 0); ctx.lineTo(lerp(1060, 860, dl), H * dl); ctx.stroke(); ctx.shadowBlur = 0;
  for (let i = 0; i < 50; i++) { const life = ((t * 1.6 + hh(i, 61)) % 1), v = hh(i, 62), py = hh(i, 63) * 880, px = lerp(1060, 860, py / H); ctx.fillStyle = `rgba(255,${200 + 55 * v | 0},150,${1 - life})`; ctx.beginPath(); ctx.arc(px + (v - .5) * 400 * life, py - 120 * life + 200 * life * life, 2 + 2 * v, 0, TAU); ctx.fill(); }
  ctx.restore();
  // VS
  const kV = slamK(lt, 15.0); if (kV) { ring(ctx, 960, 560, kV.a, 'rgba(255,255,255,A)', 600); withSlam(ctx, kV, 960, 560, () => { ctx.save(); ctx.translate(960, 600); ctx.rotate(-.1); bigText(ctx, 'VS', 0, 0, 210, { font: SANS, fill: ['#FFFFFF', '#FFFFFF', '#FFD27A'], stroke: '#12080E', sw: 18, glow: 'rgba(255,255,255,.9)', gb: 40, w: 900 }); ctx.restore(); }); }
  const out = sstep(17.0, 17.3, lt); if (out > 0) { ctx.fillStyle = `rgba(255,240,220,${out})`; ctx.fillRect(0, 0, W, H); }
}

/* ---------- 镜头 D：船舶日（17.3–19.9） ---------- */
function shotD(ctx, lt) { const t = lt - 17.3;
  const g = ctx.createRadialGradient(960, 430, 50, 960, 430, 1300); g.addColorStop(0, '#FF6A3D'); g.addColorStop(.25, '#B0183A'); g.addColorStop(.6, '#40103A'); g.addColorStop(1, '#0E0820'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(960, 430); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU + t * .08, w = .03; ctx.fillStyle = 'rgba(255,170,110,.07)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - w) * 1400, Math.sin(a - w) * 1400); ctx.lineTo(Math.cos(a + w) * 1400, Math.sin(a + w) * 1400); ctx.fill(); } ctx.restore();
  ctx.strokeStyle = 'rgba(255,214,140,.7)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(960, 430, 330 + 20 * eoe(t), 0, TAU); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(960, 430, 360 + 30 * eoe(t), 0, TAU); ctx.stroke();
  // 地平线燃烧的三舰
  const wg = ctx.createLinearGradient(0, 740, 0, H); wg.addColorStop(0, '#FF8A3D'); wg.addColorStop(.2, '#7A1A3A'); wg.addColorStop(1, '#120820'); ctx.fillStyle = wg; ctx.fillRect(0, 740, W, H - 740);
  for (const [x, s] of [[520, .2], [960, .26], [1400, .2]]) { Z.drawBarge(ctx, x, 760, s, lt, { rowers: 6, archers: 4, col: '#14081A', rim: '#FF9A5A' });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 26; k++) { const life = ((lt * 1.4 + hh(k + x, 71)) % 1), fx = x + (hh(k + x, 72) - .5) * 1080 * s * .7; ctx.fillStyle = `rgba(255,${120 + 100 * (1 - life) | 0},40,${.55 * (1 - life)})`; ctx.beginPath(); ctx.arc(fx + Math.sin(lt * 5 + k) * 8, 760 - 120 * s * 4 * life * .6 - 30, (14 + 20 * hh(k, 73)) * (1 - life) * s * 3, 0, TAU); ctx.fill(); } ctx.restore(); }
  embers(ctx, lt, 120, 1);
  const kS = slamK(lt, 18.3); if (kS) { ring(ctx, 960, 430, kS.a, GOLD, 1200);
    withSlam(ctx, kS, 960, 430, () => { bigText(ctx, '船舶日', 960, 520, 290, { fill: ['#FFFFFF', '#FFF0C8', '#FFC94A', '#FF8A3D'], stroke: '#1A0610', sw: 22, glow: 'rgba(255,60,40,1)', gb: 70, glint: (lt - 18.6) / .9 });
      bigText(ctx, 'يوم الشذا', 960, 640, 80, { font: AR, w: 700, fill: C.gold, stroke: '#1A0610', sw: 8, dir: 'rtl' }); });
    seal(ctx, 1480, 250, '史称', 46, sstep(18.7, 18.9, lt)); }
  else { const a = sstep(17.5, 17.9, lt); ctx.save(); ctx.globalAlpha = a; bigText(ctx, '这一天 · 史书称它为', 960, 450, 64, { fill: '#FFF0C8', stroke: '#1A0610', sw: 8, w: 700 }); ctx.restore(); }
}
function embers(ctx, lt, n, a0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const life = ((lt * (.12 + .1 * hh(i, 81)) + hh(i, 82)) % 1), x = hh(i, 83) * W + Math.sin(lt * 1.5 + i) * 30 + life * 80, y = H - life * (H + 100), r = 1.5 + 3 * hh(i, 84);
  ctx.fillStyle = `rgba(255,${150 + 80 * hh(i, 85) | 0},80,${a0 * Math.sin(life * Math.PI) * .9})`; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); } ctx.restore(); }

/* ---------- 镜头 E：片名卡（19.9–26，22.1 砸字） ---------- */
function reedFG(ctx, lt, side) { for (let i = 0; i < 26; i++) { const x = side < 0 ? hh(i, 91) * 420 - 60 : W - hh(i, 91) * 420 + 60, h = 380 + 420 * hh(i, 92), b = (side * -1) * (60 + 120 * hh(i, 93)) + Math.sin(lt * 1.1 + i) * 14, w = 10 + 14 * hh(i, 94);
  for (const [col, dx] of [['rgba(255,170,90,.85)', side * -3], ['#0C0A1E', 0]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - w / 2 + dx, H); ctx.quadraticCurveTo(x + b * .35 + dx, H - h * .55, x + b + dx, H - h); ctx.quadraticCurveTo(x + b * .35 + w * .4 + dx, H - h * .55, x + w / 2 + dx, H); ctx.fill(); } } }
function shotE(ctx, lt) { const t = lt - 19.9, z = lerp(1.06, 1.0, eio(t / 6));
  ctx.save(); ctx.translate(960, 540); ctx.scale(z, z); ctx.translate(-960, -540);
  const g = ctx.createLinearGradient(0, 0, 0, 660); g.addColorStop(0, '#0B1230'); g.addColorStop(.55, '#3A1D5C'); g.addColorStop(.85, '#B8366E'); g.addColorStop(1, '#FF9A3D'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 662);
  glow(ctx, 960, 660, 900, ORA, .55);
  for (let i = 0; i < 160; i++) { ctx.fillStyle = `rgba(255,255,255,${.2 + .6 * hh(i, 101) * (.6 + .4 * Math.sin(lt * 2 + i))})`; ctx.fillRect(hh(i, 102) * W, hh(i, 103) * 380, 2, 2); }
  water(ctx, lt, 660, H, 960);
  const img = G.ZJ_IMG && G.ZJ_IMG.ali; if (img && img.naturalWidth) { const hgt = 860, wid = hgt * img.naturalWidth / img.naturalHeight; ctx.save(); ctx.globalAlpha = .55 * sstep(20.2, 21.5, lt); ctx.drawImage(img, 1480 - wid / 2, 660 - hgt + 120, wid, hgt); ctx.restore(); }
  reedFG(ctx, lt, -1); reedFG(ctx, lt, 1); embers(ctx, lt, 90, .9);
  ctx.restore();
  // 22.1 前：光线由中心向两侧蓄力
  const pre = sstep(20.6, 22.05, lt) * (1 - sstep(22.1, 22.5, lt)); if (pre > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const w = 960 * pre; const lg = ctx.createLinearGradient(960 - w, 0, 960 + w, 0); lg.addColorStop(0, 'rgba(255,210,122,0)'); lg.addColorStop(.5, 'rgba(255,240,200,1)'); lg.addColorStop(1, 'rgba(255,210,122,0)'); ctx.fillStyle = lg; ctx.fillRect(960 - w, 395, 2 * w, 6 + 10 * pre); ctx.restore(); }
  const kT = slamK(lt, 22.1); if (kT) { ring(ctx, 960, 340, kT.a, GOLD, 1300);
    withSlam(ctx, kT, 960, 340, () => bigText(ctx, '赞吉之主', 960, 420, 220, { fill: ['#FFF8DC', '#FFE08A', '#F2B84B', '#A8641E', '#FFD27A'], stroke: '#1A0E06', sw: 14, glow: 'rgba(255,150,60,.95)', gb: 60, glint: (lt - 22.5) / 1.3 }));
    const a2 = sstep(22.6, 23.1, lt); ctx.save(); ctx.globalAlpha = a2; ctx.translate(0, (1 - a2) * 20);
    ctx.strokeStyle = 'rgba(255,210,122,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(560, 470); ctx.lineTo(1360, 470); ctx.stroke();
    bigText(ctx, '第二集 · 船舶日之战', 960, 555, 72, { fill: '#FFFFFF', stroke: '#1A0E06', sw: 8, w: 700, glow: 'rgba(230,57,70,.8)', gb: 25 }); ctx.restore();
    const a3 = sstep(23.2, 23.8, lt); ctx.save(); ctx.globalAlpha = a3 * .9; bigText(ctx, 'THE LORD OF THE ZANJ · EPISODE 2 · THE DAY OF THE BARGES', 960, 615, 24, { font: SANS, w: 600, fill: '#FFE7B0', ls: '6px' }); ctx.restore(); }
  const bk = sstep(25.4, 26, lt); if (bk > 0) { ctx.fillStyle = `rgba(0,0,0,${bk})`; ctx.fillRect(0, 0, W, H); }
}

/* ---------- 统一出口 ---------- */
let _gr = null;
function grain(ctx, lt) { if (!_gr) { _gr = []; for (let k = 0; k < 4; k++) { const c = mkC(256, 256), g = c.getContext('2d'), id = g.createImageData(256, 256); for (let i = 0; i < id.data.length; i += 4) { const v = h1(k * 70001 + i) * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); _gr.push(c); } }
  const f = Math.floor(lt * 30 + 1e-6); ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = .05; for (let y = 0; y < H; y += 256) for (let x = 0; x < W; x += 256) ctx.drawImage(_gr[f & 3], x, y); ctx.restore(); }
function drawScene0(ctx, lt) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const [sx, sy] = shake(lt); ctx.translate(960 + sx, 540 + sy); ctx.scale(1.03, 1.03); ctx.translate(-960, -540);
  if (lt < 7.5) shotA(ctx, lt); else if (lt < 13.5) shotB(ctx, lt); else if (lt < 17.3) shotC(ctx, lt); else if (lt < 19.9) shotD(ctx, lt); else shotE(ctx, lt);
  ctx.restore();
  // 开场：黑幕从中线撕开（0–0.6）
  if (lt < .75) { const o = eoe((lt - .1) / .55), hgt = 540 * (1 - o); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, hgt); ctx.fillRect(0, H - hgt, W, hgt);
    if (o < 1) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = ctx.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, 'rgba(255,190,120,0)'); lg.addColorStop(.5, 'rgba(255,245,220,1)'); lg.addColorStop(1, 'rgba(255,190,120,0)'); ctx.fillStyle = lg; ctx.fillRect(0, hgt - 3, W, 6); ctx.fillRect(0, H - hgt - 3, W, 6); ctx.restore(); } }
  // 切镜闪白 + 冲击闪光
  let fl = flash(lt); for (const tc of [7.5, 19.9]) { const d = lt - tc; if (d >= 0 && d < .35) fl = Math.max(fl, .7 * (1 - d / .35)); }
  { const d = lt - 17.3; if (d >= 0 && d < .4) fl = Math.max(fl, 1 - d / .4); }
  if (fl > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,236,210,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  // 暗角 + 颗粒
  const v = ctx.createRadialGradient(960, 540, 420, 960, 540, 1150); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,20,.55)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  grain(ctx, lt);
}
G.drawScene0 = drawScene0; Z.S0 = { DUR: 26, TITLE_T: 22.1, CUTS: [0, 7.5, 13.5, 17.3, 19.9] };
})(typeof window !== 'undefined' ? window : globalThis);
```
</content>
</page>