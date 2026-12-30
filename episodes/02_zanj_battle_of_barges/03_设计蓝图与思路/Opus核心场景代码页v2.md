Here is the result of "fetch" for the Page with URL https://app.notion.com/p/bd3319737b5c839d8c4e815faa24d10c as of 2026-12-29T20:30:49.723Z:
<page url="https://app.notion.com/p/bd3319737b5c839d8c4e815faa24d10c" icon="🎬">
<ancestor-path></ancestor-path>
<properties>
{"title":"赞吉之主第二集·核心动画场景代码 v2"}
</properties>
<iconMetadata>{"type":"emoji","emoji":"🎬"}</iconMetadata>
<content>
## 集成说明

- 按顺序拼接全部代码块 = scenes.js（零依赖，约 94KB）（必须拼成单文件：首块开启、末块闭合同一个 IIFE），再用一个 script 标签引入。
- 接口：<code>drawScene1..5(ctx, lt)</code>、<code>drawScene6a(ctx, lt)</code>、<code>drawScene6b(ctx, lt)</code>，画布 1920×1080，lt=场景内秒数，纯确定性，可逐帧渲染。
- 场景1 时间轴：<code>S1={T_ENTER:12,T_DEP:20,T_HIDE:28,T_AMB:34,T_ENC:37,T_GATE:43,T_JAM:46}</code>。
- 场景4 翻覆时刻：<code>ZJ.S4_CAPSIZE_T</code>（≈7.48s）→ 场景4 起点 = 4:40 − S4\_CAPSIZE\_T，保证卡点。
- 场景3/4/5 首次调用时同步预计算（物理/人群），建议渲染前先调用一次 <code>lt=0</code> 预热。
- 可选：<code>window.ZJ_IMG.marsh</code> 传入盐沼纹理图。字幕安全区 y>880 无关键元素。

## 核心工具 / 人物系统 / 驳船 / 天空水面（s\_core.js）

```javascript
/* ==== 赞吉之主 S02 · 核心动画场景 v2 · Canvas2D 1920×1080 · 确定性逐帧 ====
   接口：drawScene1..5(ctx, lt) / drawScene6a(ctx, lt) 芦苇POV / drawScene6b(ctx, lt) 墨迹划改
   lt = 场景内秒数。所有随机来自固定种子哈希，同一 lt 必得同一画面。零外部依赖。
   可选：window.ZJ_IMG = {marsh:Image} 预加载 assets/detail_marsh.jpg 作沙盘细节叠加（无则纯程序化）。 */
(function (G) {
'use strict';
const W = 1920, H = 1080, FPS = 30, TAU = Math.PI * 2;
const P = {
  night:'#0E1420', navy:'#1A2238', dusk:'#2A2F4A', amber:'#FF8A3D', amberSoft:'#F2A65A', gold:'#D9A441',
  ivory:'#EADBC0', lapis:'#1F4E79', reed:'#2E4A3A', reedLt:'#56703F', reedDk:'#1A2A20', mud:'#6B4F35',
  char:'#141210', ember:'#C8452E', water:'#1C3A44', waterHi:'#6FA3AE', crimson:'#5A1A1E',
  parch:'#E8D6B0', ink:'#2A1D14', cinnabar:'#B22222', red:'#E0483B', cyan:'#4FB3C8', green:'#6FBF73'
};
const F_SERIF = '"Source Han Serif SC","Noto Serif CJK SC","Songti SC","STSong",serif';
const F_SANS  = '"Source Han Sans SC","PingFang SC","Noto Sans CJK SC","Hiragino Sans GB",sans-serif';
const F_AR    = '"Amiri","Noto Naskh Arabic","Geeza Pro","Al Bayan","Noto Sans Arabic",serif';

/* ---------- 数学 / 随机 ---------- */
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const eio = t => (t = clamp(t), t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const eob = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const eoe = t => (t = clamp(t), t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const win = (t, a, b, f = .6) => sstep(a, a + f, t) * (1 - sstep(b - f, b, t));
function h1(n) { n = n | 0; n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n = Math.imul(n ^ (n >>> 16), 0x45d9f3b); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
function h2(i, j) { return h1((Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + 0x1234567) | 0); }
function vn(x, y, per) {
  let xi = Math.floor(x), yi = Math.floor(y); const xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  let x1 = xi + 1, y1 = yi + 1;
  if (per) { const m = q => ((q % per) + per) % per; xi = m(xi); yi = m(yi); x1 = m(x1); y1 = m(y1); }
  const a = h2(xi, yi), b = h2(x1, yi), c = h2(xi, y1), d = h2(x1, y1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o = 4, per = 0) { let s = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f, per ? per * f : 0); n += a; f *= 2; a *= .5; } return s / n; }
function rng(seed) { let a = seed >>> 0; return function () { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hx(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function rgba(c, a) { const k = hx(c); return `rgba(${k[0]},${k[1]},${k[2]},${a})`; }
function mixC(a, b, t, al = 1) { const A = hx(a), B = hx(b); t = clamp(t); return `rgba(${A[0] + (B[0] - A[0]) * t | 0},${A[1] + (B[1] - A[1]) * t | 0},${A[2] + (B[2] - A[2]) * t | 0},${al})`; }
function mkC(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function densify(pts, n) {
  const out = [], cr = (p0, p1, p2, p3, t, i) => { const t2 = t * t, t3 = t2 * t; return .5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3); };
  for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; out.push([cr(p0, p1, p2, p3, t, 0), cr(p0, p1, p2, p3, t, 1)]); } }
  out.push(pts[pts.length - 1].slice()); return out;
}

/* ---------- 通用画面工具 ---------- */
let _grain = null;
function grain(ctx, lt, amt = .06) {
  if (!_grain) { _grain = []; const r = rng(777); for (let k = 0; k < 4; k++) { const c = mkC(256, 256), g = c.getContext('2d'), id = g.createImageData(256, 256); for (let i = 0; i < id.data.length; i += 4) { const v = r() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); _grain.push(c); } }
  const f = Math.floor(lt * FPS + 1e-6), c = _grain[f & 3], ox = -((h1(f) * 256) | 0), oy = -((h1(f + 999) * 256) | 0);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = amt;
  for (let y = oy; y < H; y += 256) for (let x = ox; x < W; x += 256) ctx.drawImage(c, x, y);
  ctx.restore();
}
function vignette(ctx, s = .55) { const g = ctx.createRadialGradient(W / 2, H / 2, H * .35, W / 2, H / 2, H * .98); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${s})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
function finish(ctx, lt, v = .55, g = .06) { vignette(ctx, v); grain(ctx, lt, g); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
/* 印章：kind = 'fact' 实心朱砂 | 'spec' 推演·金色虚线 | 'device' 叙事手法·朱砂虚线；单行 nowrap */
function stamp(ctx, x, y, text, kind = 'spec', size = 30, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.font = `900 ${size}px ${F_SERIF}`;
  const tw = ctx.measureText(text).width, pad = size * .42, w = tw + pad * 2, h = size + pad * 1.25;
  ctx.translate(x, y); ctx.rotate(-.035);
  if (kind === 'fact') { ctx.fillStyle = P.cinnabar; rr(ctx, -w / 2, -h / 2, w, h, 6); ctx.fill(); ctx.fillStyle = '#F6E9D4'; }
  else { const c = kind === 'device' ? P.cinnabar : P.gold; ctx.setLineDash([7, 4]); ctx.lineWidth = 2.6; ctx.strokeStyle = c; rr(ctx, -w / 2, -h / 2, w, h, 6); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; rr(ctx, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 4); ctx.globalAlpha *= .5; ctx.stroke(); ctx.globalAlpha /= .5; ctx.fillStyle = c; }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, size * .04); ctx.restore();
}
/* 标签：锚点(ax,ay) → 文字(tx,ty)，带引线 */
function tag(ctx, ax, ay, tx, ty, title, sub, col, a) {
  if (a <= 0) return; ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = rgba(col, .85); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(tx, ty + 8); ctx.lineTo(tx + (tx > ax ? 18 : -18), ty + 8); ctx.stroke();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ax, ay, 4, 0, TAU); ctx.fill();
  ctx.textAlign = tx > ax ? 'left' : 'right'; const ox = tx > ax ? 24 : -24;
  ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 8;
  ctx.font = `700 34px ${F_SERIF}`; ctx.fillStyle = '#F3EBDD'; ctx.fillText(title, tx + ox, ty + 2);
  if (sub) { ctx.font = `500 22px ${F_SANS}`; ctx.fillStyle = col; ctx.fillText(sub, tx + ox, ty + 34); }
  ctx.restore();
}

/* ---------- 人物系统：贝塞尔+锥形肢体剪影（替代火柴人） ----------
   角度约定：0 = 竖直向下，+ = 朝面向方向前摆；face=±1 */
function seg(o, a, L) { return [o[0] + Math.sin(a) * L, o[1] + Math.cos(a) * L]; }
function ik2(o, t, L1, L2, bend) {
  const dx = t[0] - o[0], dy = t[1] - o[1]; let d = Math.hypot(dx, dy);
  d = clamp(d, Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), k = a + bend * b;
  return [o[0] + Math.cos(k) * L1, o[1] + Math.sin(k) * L1];
}
function taper(ctx, a, b, wa, wb) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6, nx = -dy / l, ny = dx / l, tn = Math.atan2(ny, nx);
  ctx.beginPath(); ctx.moveTo(a[0] + nx * wa / 2, a[1] + ny * wa / 2); ctx.lineTo(b[0] + nx * wb / 2, b[1] + ny * wb / 2);
  ctx.arc(b[0], b[1], wb / 2, tn, tn + Math.PI, true); ctx.lineTo(a[0] - nx * wa / 2, a[1] - ny * wa / 2);
  ctx.arc(a[0], a[1], wa / 2, tn + Math.PI, tn, true); ctx.closePath(); ctx.fill();
}
function figure(ctx, x, y, s, p, col) {
  ctx.save(); ctx.translate(x, y); if (p.rot) ctx.rotate(p.rot); ctx.scale(p.face || 1, 1);
  ctx.fillStyle = col; ctx.strokeStyle = col;
  const lean = p.lean || 0, hip = [0, -0.47 * s - (p.bob || 0) * s];
  const sp = [Math.sin(lean), -Math.cos(lean)], pr = [Math.cos(lean), Math.sin(lean)];
  const sh = [hip[0] + sp[0] * .36 * s, hip[1] + sp[1] * .36 * s];
  const L = .24 * s, lw = .075 * s, aw = .052 * s, AL = .19 * s;
  const legs = [p.legB || [-.05, 0], p.legF || [.05, 0]];
  if (!p.noLegs) for (const q of legs) { const k = seg(hip, q[0], L), f = seg(k, q[0] + q[1], L); taper(ctx, hip, k, lw * 1.15, lw * .8); taper(ctx, k, f, lw * .8, lw * .5); ctx.beginPath(); ctx.ellipse(f[0] + .035 * s, f[1] - .012 * s, .05 * s, .02 * s, 0, 0, TAU); ctx.fill(); }
  const shB = [sh[0] - pr[0] * .02 * s, sh[1] - pr[1] * .02 * s + .01 * s], shF = [sh[0] + pr[0] * .03 * s, sh[1] + pr[1] * .03 * s];
  const armPts = (q, o, bend) => { let e, h; if (q.t) { e = ik2(o, q.t, AL, AL, q.b || bend); h = q.t; } else { e = seg(o, q[0], AL); h = seg(e, q[0] + q[1], AL); } return [o, e, h]; };
  let aB, aF, bowD = null;
  if (p.bow) {
    const aim = p.bow.aim, dr = p.bow.draw, dir = [Math.cos(aim), -Math.sin(aim)];
    const hF = [shF[0] + dir[0] * .37 * s, shF[1] + dir[1] * .37 * s], hB = [hF[0] - dir[0] * (.07 + dr * .29) * s, hF[1] - dir[1] * (.07 + dr * .29) * s];
    aF = [shF, ik2(shF, hF, AL, AL, 1), hF]; aB = [shB, ik2(shB, hB, AL, AL, -1), hB]; bowD = { dir, hF, hB, dr };
  } else { aB = armPts(p.armB || [.1, .15], shB, 1); aF = armPts(p.armF || [.12, .2], shF, 1); }
  const arm = a => { taper(ctx, a[0], a[1], aw, aw * .8); taper(ctx, a[1], a[2], aw * .8, aw * .55); ctx.beginPath(); ctx.arc(a[2][0], a[2][1], aw * .42, 0, TAU); ctx.fill(); };
  arm(aB);
  const sw = .115 * s, ww = .085 * s;
  const sL = [sh[0] - pr[0] * sw, sh[1] - pr[1] * sw], sR = [sh[0] + pr[0] * sw, sh[1] + pr[1] * sw];
  const wL = [hip[0] - pr[0] * ww, hip[1] - pr[1] * ww], wR = [hip[0] + pr[0] * ww, hip[1] + pr[1] * ww];
  ctx.beginPath(); ctx.moveTo(sL[0], sL[1]); ctx.quadraticCurveTo(sh[0] + sp[0] * .055 * s, sh[1] + sp[1] * .055 * s, sR[0], sR[1]);
  if (p.robe !== false) {
    const fl = 1 + (p.flare || 0), sw2 = (p.sway || 0) * s; let hR, hL;
    if (p.seated) { const k = seg(hip, legs[1][0], L); hR = [k[0] + .02 * s, k[1] + .035 * s]; hL = [hip[0] - .09 * s, hip[1] + .07 * s]; }
    else { hR = [hip[0] + .16 * s * fl + sw2, -.11 * s]; hL = [hip[0] - .13 * s * fl + sw2, -.11 * s]; }
    ctx.quadraticCurveTo(wR[0] + .012 * s, wR[1], hR[0], hR[1]);
    ctx.quadraticCurveTo((hR[0] + hL[0]) / 2, hR[1] + .03 * s, hL[0], hL[1]);
    ctx.quadraticCurveTo(wL[0] - .012 * s, wL[1], sL[0], sL[1]);
  } else { ctx.lineTo(wR[0], wR[1]); ctx.lineTo(wL[0], wL[1]); }
  ctx.closePath(); ctx.fill();
  const hc = [sh[0] + sp[0] * .13 * s, sh[1] + sp[1] * .13 * s];
  taper(ctx, sh, hc, .065 * s, .05 * s);
  ctx.beginPath(); ctx.arc(hc[0], hc[1], .066 * s, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hc[0] + .058 * s, hc[1] - .012 * s); ctx.lineTo(hc[0] + .088 * s, hc[1] + .014 * s); ctx.lineTo(hc[0] + .056 * s, hc[1] + .024 * s); ctx.fill();
  if (p.helm) { ctx.beginPath(); ctx.moveTo(hc[0] - .075 * s, hc[1] - .01 * s); ctx.quadraticCurveTo(hc[0] - .06 * s, hc[1] - .1 * s, hc[0] + .01 * s, hc[1] - .15 * s); ctx.quadraticCurveTo(hc[0] + .06 * s, hc[1] - .09 * s, hc[0] + .075 * s, hc[1] - .01 * s); ctx.fill(); }
  else if (p.turban !== false) {
    ctx.beginPath(); ctx.ellipse(hc[0] - .006 * s, hc[1] - .038 * s, .082 * s, .052 * s, lean * .5, 0, TAU); ctx.fill();
    if (p.tail != null) { const tl = p.tail; ctx.beginPath(); ctx.moveTo(hc[0] - .06 * s, hc[1] - .04 * s); ctx.quadraticCurveTo(hc[0] - .17 * s, hc[1] + tl * .05 * s, hc[0] - .22 * s, hc[1] + .07 * s + tl * .03 * s); ctx.lineTo(hc[0] - .16 * s, hc[1] + .07 * s); ctx.quadraticCurveTo(hc[0] - .1 * s, hc[1] + .01 * s, hc[0] - .04 * s, hc[1]); ctx.fill(); }
  }
  if (p.beard) { ctx.beginPath(); ctx.moveTo(hc[0] + .03 * s, hc[1] + .03 * s); ctx.quadraticCurveTo(hc[0] + .08 * s, hc[1] + .07 * s, hc[0] + .03 * s, hc[1] + .12 * s); ctx.lineTo(hc[0] - .03 * s, hc[1] + .05 * s); ctx.fill(); }
  arm(aF);
  if (bowD) {
    const { dir, hF, hB, dr } = bowD, pp = [-dir[1], dir[0]], bl = .42 * s;
    const t1 = [hF[0] + pp[0] * bl - dir[0] * (.12 + dr * .05) * s, hF[1] + pp[1] * bl - dir[1] * (.12 + dr * .05) * s];
    const t2 = [hF[0] - pp[0] * bl - dir[0] * (.12 + dr * .05) * s, hF[1] - pp[1] * bl - dir[1] * (.12 + dr * .05) * s];
    ctx.lineWidth = .024 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(t1[0], t1[1]); ctx.quadraticCurveTo(hF[0] + dir[0] * .14 * s, hF[1] + dir[1] * .14 * s, t2[0], t2[1]); ctx.stroke();
    ctx.lineWidth = Math.max(1, .006 * s); ctx.strokeStyle = p.strCol || 'rgba(234,219,192,.55)'; ctx.beginPath(); ctx.moveTo(t1[0], t1[1]); ctx.lineTo(hB[0], hB[1]); ctx.lineTo(t2[0], t2[1]); ctx.stroke();
    if (p.bow.arrow !== false) { ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.2, .009 * s); ctx.beginPath(); ctx.moveTo(hB[0] - dir[0] * .03 * s, hB[1] - dir[1] * .03 * s); ctx.lineTo(hF[0] + dir[0] * .16 * s, hF[1] + dir[1] * .16 * s); ctx.stroke(); }
  }
  if (p.brick) { const h = aF[2]; ctx.fillStyle = p.brickCol || '#8A5A3C'; ctx.fillRect(h[0] - .035 * s, h[1] - .05 * s, .07 * s, .045 * s); }
  if (p.spear) { const h = aF[2], a = p.spear; ctx.lineWidth = .016 * s; ctx.beginPath(); ctx.moveTo(h[0] - Math.sin(a) * .5 * s, h[1] - Math.cos(a) * .5 * s); ctx.lineTo(h[0] + Math.sin(a) * .55 * s, h[1] + Math.cos(a) * .55 * s); ctx.stroke(); ctx.beginPath(); const tp = [h[0] + Math.sin(a) * .62 * s, h[1] + Math.cos(a) * .62 * s]; ctx.arc(tp[0], tp[1], .02 * s, 0, TAU); ctx.fill(); }
  ctx.restore();
}
/* 轮廓光：先画偏移的亮色剪影，再画主体 → 单侧描边光 */
function fig(ctx, x, y, s, p, col, rim, dx = 2) { if (rim) figure(ctx, x + dx, y - Math.abs(dx) * .4, s, p, rim); figure(ctx, x, y, s, p, col); }
const POSE = {
  stand: ph => ({ lean: .02 * Math.sin(ph), legB: [-.07, .02], legF: [.07, -.03], armB: [-.12, .2], armF: [.15 + .05 * Math.sin(ph), .25] }),
  run: (ph, k = 1) => { const s = Math.sin(ph), c = Math.cos(ph); return { lean: .3 * k, bob: .025 * Math.abs(c) * k, flare: .1, sway: -.03 * k, legF: [.1 + .8 * s * k, -.2 - 1.0 * Math.max(0, -c) * k], legB: [.1 - .8 * s * k, -.2 - 1.0 * Math.max(0, c) * k], armF: [-.7 * s * k + .3, 1.2], armB: [.7 * s * k + .3, 1.2], tail: s }; },
  bow: (aim, draw, ph = 0) => ({ lean: -.08 + .015 * Math.sin(ph), legB: [-.2, .05], legF: [.22, -.08], bow: { aim, draw } }),
  throw: u => { u = clamp(u); const a = u < .62 ? lerp(.5, 3.9, eio(u / .62)) : lerp(3.9, 1.2, eoe((u - .62) / .25)); const lean = u < .62 ? lerp(0, -.25, u / .62) : lerp(-.25, .35, clamp((u - .62) / .2)); return { lean, legB: [-.3, .1], legF: [.3, -.15], armF: [a, .35], armB: [lerp(.6, -.4, u), .4], brick: u < .62 }; },
  row: ph => { const s = Math.sin(ph); return { lean: .32 * s, seated: true, legB: [1.45, -1.3], legF: [1.5, -1.4] }; },
  fall: ph => ({ lean: .4, rot: ph, legB: [-.6, -.4], legF: [.9, -.5], armB: [2.6, .3], armF: [2.2, -.4] })
};

/* ---------- 侧视大驳船 shadhā（场景2、6a 复用） ----------
   x 船中心，y 水线，sc 缩放（sc=1 → 船长约 1080px），lt 时间，o:{phase, archers, rowers, crimson, rim} */
function drawBarge(ctx, x, y, sc, lt, o = {}) {
  const ph0 = o.phase || 0, om = TAU * .55, nR = o.rowers || 10, col = o.col || '#120E0B', rim = o.rim || P.amberSoft;
  const bobY = 3 * sc * Math.sin(om * lt * 2 + ph0), pitch = .006 * Math.sin(om * lt + ph0 + .7);
  ctx.save(); ctx.translate(x, y + bobY); ctx.rotate(pitch); ctx.scale(sc, sc);
  // 倒影
  ctx.save(); ctx.scale(1, -.55); ctx.globalAlpha = .22; ctx.fillStyle = '#05080C'; hullPath(ctx); ctx.fill(); ctx.restore();
  // 桨手（舷内，只露上半身）
  const rowerX = i => -360 + i * (700 / (nR - 1));
  const oarPhase = i => om * lt + ph0 - i * .16;
  const oar = i => { const px = rowerX(i) + 26, py = -52, f = oarPhase(i), sw = Math.sin(f), inW = sstep(-.25, .25, Math.cos(f));
    const bx = px - 150 * sw, by = 6 + lerp(-34, 12, inW); const hxp = px + (px - bx) * .3, hyp = py + (py - by) * .3; return { px, py, bx, by, hxp, hyp, inW, f }; };
  for (let i = 0; i < nR; i++) {
    const O = oar(i), f = O.f;
    fig(ctx, rowerX(i), 18, 118, Object.assign(POSE.row(f + Math.PI / 2), { face: 1, armF: { t: [O.hxp - rowerX(i), O.hyp - 18], b: 1 }, armB: { t: [O.hxp - rowerX(i) - 6, O.hyp - 14], b: 1 }, tail: Math.sin(f) }), col, rim, -2.5);
  }
  // 弓手平台 + 弓手
  const na = o.archers == null ? 6 : o.archers;
  ctx.fillStyle = '#2A1C12'; ctx.fillRect(-190, -112, 380, 52); ctx.fillStyle = P.gold; ctx.fillRect(-190, -114, 380, 4);
  for (let i = 0; i < na; i++) {
    const ax = -160 + i * (320 / Math.max(1, na - 1)), seed = h1(i * 31 + 7);
    const pose = o.aim != null ? POSE.bow(o.aim + (seed - .5) * .2, clamp(Math.sin(lt * 2.1 + i) * .5 + .5), lt + i) : Object.assign(POSE.stand(lt * 1.3 + i), { armF: [.25, .35], spear: Math.PI * .97 });
    fig(ctx, ax, -112, 150, Object.assign(pose, { face: 1, tail: Math.sin(lt * 3 + i) }), col, rim, -2.5);
  }
  // 船体
  const g = ctx.createLinearGradient(0, -130, 0, 40); g.addColorStop(0, '#6B4A2E'); g.addColorStop(.55, '#3B2818'); g.addColorStop(1, '#1A120C');
  ctx.fillStyle = g; hullPath(ctx); ctx.fill();
  ctx.save(); hullPath(ctx); ctx.clip(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
  for (let k = 1; k <= 5; k++) { ctx.beginPath(); ctx.moveTo(-540, -110 + k * 26); ctx.quadraticCurveTo(0, -40 + k * 22, 560, -120 + k * 30); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,170,90,.10)'; ctx.fillRect(-560, -140, 1120, 30); ctx.restore();
  ctx.strokeStyle = P.gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-500, -88); ctx.quadraticCurveTo(-60, -50, 470, -78); ctx.stroke();
  for (let i = 0; i < nR; i++) { ctx.fillStyle = '#0B0806'; ctx.beginPath(); ctx.arc(rowerX(i) + 26, -52, 6, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#E9DCC4'; ctx.beginPath(); ctx.ellipse(505, -96, 13, 8, -.3, 0, TAU); ctx.fill(); ctx.fillStyle = '#0B0806'; ctx.beginPath(); ctx.arc(508, -96, 4.5, 0, TAU); ctx.fill();
  // 桨 + 水花
  for (let i = 0; i < nR; i++) {
    const O = oar(i);
    ctx.strokeStyle = '#2B1D12'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(O.hxp, O.hyp); ctx.lineTo(O.bx, O.by); ctx.stroke();
    ctx.fillStyle = '#3A2716'; ctx.save(); ctx.translate(O.bx, O.by); ctx.rotate(Math.atan2(O.by - O.py, O.bx - O.px)); ctx.beginPath(); ctx.ellipse(-6, 0, 26, 9, 0, 0, TAU); ctx.fill(); ctx.restore();
    const cyc = ((O.f + Math.PI / 2) % TAU + TAU) % TAU, age = cyc / om;
    if (age < .55) for (let k = 0; k < 9; k++) {
      const r1 = h2(i, k * 3 + 1), r2 = h2(i, k * 3 + 2), vx = (r1 - .5) * 260, vy = -(180 + r2 * 260), a = age;
      const dx = O.bx + vx * a, dy = 8 + vy * a + 900 * a * a;
      if (dy < 14) { ctx.fillStyle = `rgba(220,236,240,${.75 * (1 - a / .55)})`; ctx.beginPath(); ctx.arc(dx, dy, 3 + r1 * 3, 0, TAU); ctx.fill(); }
    }
    if (O.inW > .5) { ctx.strokeStyle = `rgba(200,225,232,${.35 * O.inW})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(O.bx, 10, 30 + 20 * Math.sin(O.f), 6, 0, 0, TAU); ctx.stroke(); }
  }
  // 旗
  for (const fx of [-470, 300]) {
    ctx.strokeStyle = '#1A120C'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(fx, -90); ctx.lineTo(fx, -330); ctx.stroke();
    ctx.fillStyle = fx < 0 ? P.ivory : P.gold; ctx.beginPath(); ctx.moveTo(fx, -325);
    for (let k = 0; k <= 12; k++) { const u = k / 12; ctx.lineTo(fx - u * 150, -325 + Math.sin(lt * 5 - u * 6 + fx) * 12 * u); }
    for (let k = 12; k >= 0; k--) { const u = k / 12; ctx.lineTo(fx - u * 150, -255 + Math.sin(lt * 5 - u * 6 + fx + .4) * 12 * u - u * 10); }
    ctx.closePath(); ctx.fill();
  }
  // 尾迹
  ctx.strokeStyle = 'rgba(200,225,232,.25)'; ctx.lineWidth = 3;
  for (let k = 0; k < 4; k++) { const off = ((lt * 140 + k * 120) % 480); ctx.globalAlpha = 1 - off / 480; ctx.beginPath(); ctx.moveTo(-520 - off, 30 + k * 2); ctx.lineTo(-620 - off * 1.2, 38 + off * .06); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.restore();
}
function hullPath(ctx) {
  ctx.beginPath(); ctx.moveTo(-545, -150); ctx.quadraticCurveTo(-505, -84, -440, -84);
  ctx.quadraticCurveTo(0, -48, 450, -80); ctx.quadraticCurveTo(515, -100, 560, -165); ctx.lineTo(545, -160);
  ctx.quadraticCurveTo(500, 10, 380, 34); ctx.lineTo(-400, 34); ctx.quadraticCurveTo(-505, 24, -545, -150); ctx.closePath();
}
/* 天空 + 远岸（多场景复用） */
function skyDusk(ctx, top, mid, bot, hz) { const g = ctx.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, top); g.addColorStop(.6, mid); g.addColorStop(1, bot); ctx.fillStyle = g; ctx.fillRect(0, 0, W, hz + 2); }
function sunGlow(ctx, x, y, r, col, a) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(.25, rgba(col, a * .45)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function waterBand(ctx, y0, y1, lt, cTop, cBot, crim = 0) {
  const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, mixC(cTop, P.crimson, crim * .8)); g.addColorStop(1, mixC(cBot, P.crimson, crim)); ctx.fillStyle = g; ctx.fillRect(0, y0, W, y1 - y0);
  ctx.lineWidth = 2;
  for (let i = 0; i < 140; i++) { const r = h1(i * 17 + 3), yy = y0 + Math.pow(h1(i * 7 + 1), 1.6) * (y1 - y0), len = 30 + r * 120 * (1 + (yy - y0) / (y1 - y0)), xx = ((h1(i * 5) * W + lt * (20 + r * 40)) % (W + 200)) - 100;
    ctx.strokeStyle = `rgba(150,195,205,${.06 + .1 * r})`; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx + len, yy); ctx.stroke(); }
}
```

## 场景1 · 透视沙盘推演（s1.js）

```javascript

/* =====================================================================
   场景1 · 谢坦运河动态沙盘（Mode-7 透视沙盘 + 山影等高线 + 逐像素潮位）
   时间轴（秒，可整体缩放）：0 全景 → 12 船队入河 → 20 伏兵部署后隐没 → 34 伏兵弹起
   → 37 合围箭头 → 43 前后闸门闭合 → 46 退路堵塞（船队挤压）→ 60
   ===================================================================== */
const S1 = { T_ENTER: 12, T_DEP: 20, T_HIDE: 28, T_AMB: 34, T_ENC: 37, T_GATE: 43, T_JAM: 46 };
let s1 = null;
function s1Init() {
  const MW = 1600, MH = 1000, N = MW * MH;
  const canal = densify([[-60, 640], [180, 610], [400, 560], [620, 535], [840, 565], [1040, 545], [1240, 480], [1440, 440], [1660, 425]], 24);
  const cum = [0]; for (let i = 1; i < canal.length; i++) cum.push(cum[i - 1] + Math.hypot(canal[i][0] - canal[i - 1][0], canal[i][1] - canal[i - 1][1]));
  const LEN = cum[cum.length - 1];
  const tribs = [[[300, 590], [250, 450], [190, 300], [210, 120]], [[700, 548], [760, 700], [800, 880], [760, 1010]], [[980, 556], [930, 400], [960, 240]], [[1180, 505], [1260, 650], [1340, 830]], [[1380, 452], [1330, 300], [1400, 140]], [[520, 548], [570, 720], [500, 900]]].map(t => densify(t, 14));
  const dist = new Float32Array(N).fill(1e4), tdist = new Float32Array(N).fill(1e4);
  const brush = (pts, arr, R) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1];
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - R)), x1 = Math.min(MW - 1, Math.ceil(Math.max(a[0], b[0]) + R)), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - R)), y1 = Math.min(MH - 1, Math.ceil(Math.max(a[1], b[1]) + R));
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { let t = ((x - a[0]) * dx + (y - a[1]) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = a[0] + dx * t - x, ey = a[1] + dy * t - y, d = Math.sqrt(ex * ex + ey * ey), k = y * MW + x; if (d < arr[k]) arr[k] = d; } } };
  brush(canal, dist, 100); for (const t of tribs) brush(t, tdist, 34);
  const GW = 201, GH = 126, gn = new Float32Array(GW * GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) gn[y * GW + x] = fbm(x / 18, y / 18, 4);
  const sg = (x, y) => { const fx = x / (MW - 1) * (GW - 1), fy = y / (MH - 1) * (GH - 1), xi = Math.min(GW - 2, fx | 0), yi = Math.min(GH - 2, fy | 0), u = fx - xi, v = fy - yi, k = yi * GW + xi; return (gn[k] * (1 - u) + gn[k + 1] * u) * (1 - v) + (gn[k + GW] * (1 - u) + gn[k + GW + 1] * u) * v; };
  const hm = new Float32Array(N), mm = new Float32Array(N);
  const city = (x, y) => Math.hypot((x - 110) / 150, (y - 760) / 110);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = y * MW + x, m = sg(x, y); mm[k] = m; let h = 2.6 * m - .45 + (h2(x, y) - .5) * .06;
    const d = dist[k]; h += 7.5 * Math.exp(-Math.pow((d - 38) / 11, 2)) * (.85 + .3 * m);
    if (d < 24) { const c = 1 - (d / 24) * (d / 24); h = h * (1 - c) - 4.6 * c; }
    const td = tdist[k]; if (td < 10) { const c = 1 - (td / 10) * (td / 10); h = h * (1 - c) - 2.4 * c; } else if (td < 24) h += 1.5 * Math.exp(-Math.pow((td - 15) / 4, 2));
    const cd = city(x, y); if (cd < 1) h = lerp(h, 1.6, sstep(1, .75, cd));
    hm[k] = h;
  }
  const tex = mkC(MW, MH), tg = tex.getContext('2d'), img = tg.createImageData(MW, MH), D = img.data;
  let L = [-.55, -.38, .74]; const ln = Math.hypot(L[0], L[1], L[2]); L = L.map(v => v / ln);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const k = y * MW + x, h = hm[k], gx = (hm[Math.min(k + 1, N - 1)] - hm[Math.max(k - 1, 0)]) * .5, gy = (hm[Math.min(k + MW, N - 1)] - hm[Math.max(k - MW, 0)]) * .5;
    let nx = -gx * 1.8, ny = -gy * 1.8, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
    const sh = .38 + .9 * clamp(nx * L[0] + ny * L[1] + nz * L[2]);
    let c; const m = mm[k], hs = h2(x * 3, y * 7);
    if (h < -.6) c = [58, 46, 34];
    else if (h > 2.6 && dist[k] < 70) { const t = clamp((h - 2.6) / 5); c = [lerp(110, 150, t), lerp(86, 118, t), lerp(58, 80, t)]; }
    else { const r = sstep(.44, .6, m + (hs - .5) * .1); c = [lerp(132, 52, r), lerp(116, 82, r), lerp(86, 56, r)]; if (r > .5) { const st = .75 + .5 * hs; c = c.map(v => v * st); } else if (hs > .985) c = [200, 190, 170]; }
    const cd = city(x, y);
    if (cd < 1) { const bx = x >> 3, by = y >> 3, road = (x & 7) === 0 || (y & 7) === 0 || h2(bx, by) < .12; const tone = h2(bx + 99, by); c = road ? [70, 58, 44] : [lerp(150, 205, tone), lerp(126, 175, tone), lerp(90, 120, tone)]; if (h2(bx, by * 3) > .985) c = [217, 164, 65]; }
    const cv = h / 1.1, fr = cv - Math.floor(cv); let cl = 1; if (h > -.4 && fr < .07) cl = Math.floor(cv) % 5 === 0 ? .7 : .84;
    D[k * 4] = clamp(c[0] * sh * cl, 0, 255); D[k * 4 + 1] = clamp(c[1] * sh * cl, 0, 255); D[k * 4 + 2] = clamp(c[2] * sh * cl * .95, 0, 255); D[k * 4 + 3] = 255;
  }
  tg.putImageData(img, 0, 0);
  if (G.ZJ_IMG && G.ZJ_IMG.marsh && G.ZJ_IMG.marsh.naturalWidth) { tg.globalCompositeOperation = 'soft-light'; tg.globalAlpha = .35; tg.drawImage(G.ZJ_IMG.marsh, 0, 0, MW, MH); tg.globalCompositeOperation = 'source-over'; tg.globalAlpha = 1; }
  const hh = new Float32Array(800 * 500); for (let y = 0; y < 500; y++) for (let x = 0; x < 800; x++) hh[y * 800 + x] = hm[(y * 2) * MW + x * 2];
  const rip = new Float32Array(128 * 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) rip[y * 128 + x] = fbm(x / 16, y / 16, 3, 8);
  const wC = mkC(800, 500), wCtx = wC.getContext('2d'), wImg = wCtx.createImageData(800, 500);
  const fC = mkC(MW, MH), fCtx = fC.getContext('2d');
  const at = s => { s = clamp(s, 0, LEN); let lo = 0, hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m; else hi = m; } const t = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1), a = canal[lo], b = canal[hi], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [a[0] + dx * t, a[1] + dy * t, dx / l, dy / l]; };
  const amb = []; for (let i = 0; i < 64; i++) { const side = i % 2 ? 1 : -1, s = LEN * (.5 + .22 * h1(i * 13 + 5)); amb.push({ s, side, off: 34 + h1(i * 7) * 14, d: h1(i * 3 + 1) * .9 }); }
  return { MW, MH, tex, hh, rip, wC, wCtx, wImg, fC, fCtx, at, LEN, amb };
}
function s1Cam(t) {
  const K = [[0, 700, 1330, 640], [12, 560, 1110, 380], [24, 820, 1020, 330], [33, 1000, 1120, 470], [45, 1010, 1010, 330], [60, 1030, 990, 300]];
  let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[i], b = K[i + 1], u = eio((t - a[0]) / (b[0] - a[0]));
  return { cx: lerp(a[1], b[1], u), cy: lerp(a[2], b[2], u), h: lerp(a[3], b[3], u) };
}
function drawScene1(ctx, lt) {
  if (!s1) s1 = s1Init(); const S = s1, T = S1;
  const level = 1.3 - 2.9 * sstep(T.T_ENTER - 4, T.T_GATE + 6, lt);
  // —— 逐像素潮位 ——
  const d = S.wImg.data, hh = S.hh, oA = (lt * 7) | 0, oB = (lt * 4) | 0;
  for (let y = 0, k = 0; y < 500; y++) for (let x = 0; x < 800; x++, k++) {
    const dep = level - hh[k], j = k * 4;
    if (dep > 0) { const r = S.rip[((y + oA) & 127) * 128 + ((x + oA * 2) & 127)] * .6 + S.rip[((y * 2 - oB) & 127) * 128 + ((x * 2 + oB) & 127)] * .4, t = Math.min(1, dep / 4), sp = r > .64 ? (r - .64) * 3.4 : 0;
      d[j] = lerp(58, 20, t) + sp * 150; d[j + 1] = lerp(96, 50, t) + sp * 140; d[j + 2] = lerp(104, 62, t) + sp * 110; d[j + 3] = Math.min(1, dep * 2.4) * 232; }
    else if (dep > -.8) { d[j] = 22; d[j + 1] = 18; d[j + 2] = 14; d[j + 3] = (1 + dep / .8) * 120; }
    else d[j + 3] = 0;
  }
  S.wCtx.putImageData(S.wImg, 0, 0);
  const f = S.fCtx; f.drawImage(S.tex, 0, 0); f.drawImage(S.wC, 0, 0, S.MW, S.MH);
  // —— 船队位置（含退路堵塞） ——
  const LEN = S.LEN, sGF = LEN * .725, sGR = LEN * .5;
  const lead = lerp(70, LEN * .70, eio((lt - T.T_ENTER) / (T.T_GATE - T.T_ENTER + 2)));
  const gap = lerp(34, 21, eio((lt - T.T_JAM) / 4));
  const boats = []; for (let i = 0; i < 7; i++) { const s = lead - i * gap - (i > 2 ? 6 : 0); boats.push({ s, big: i < 3, p: S.at(s), wob: i > 2 ? Math.sin(lt * 2.3 + i) * .25 * sstep(T.T_JAM, T.T_JAM + 2, lt) : 0 }); }
  const moving = lt > T.T_ENTER && lt < T.T_GATE + 2;
  // 平铺于沙盘的元素：尾迹、伏击区、合围箭头、闸门
  f.lineCap = 'round';
  if (moving) for (const b of boats) { const [x, y, tx, ty] = b.p, nx = -ty, ny = tx; f.strokeStyle = 'rgba(210,235,240,.38)'; f.lineWidth = 1.6; f.beginPath(); f.moveTo(x - tx * 60 + nx * 12, y - ty * 60 + ny * 12); f.lineTo(x - tx * 8, y - ty * 8); f.lineTo(x - tx * 60 - nx * 12, y - ty * 60 - ny * 12); f.stroke(); }
  const ambA = sstep(T.T_AMB, T.T_AMB + 1.5, lt);
  if (ambA > 0) { const pulse = .55 + .45 * Math.sin(lt * 4); for (const side of [-1, 1]) { f.strokeStyle = rgba(P.ember, .22 * ambA * pulse); f.lineWidth = 26; f.beginPath(); for (let s = sGR; s <= sGF; s += 8) { const [x, y, tx, ty] = S.at(s); const px = x - ty * 40 * side, py = y + tx * 40 * side; s === sGR ? f.moveTo(px, py) : f.lineTo(px, py); } f.stroke(); } }
  for (const a of S.amb) { const tR = T.T_AMB + a.d * .8, age = lt - tR; if (age > 0 && age < .7) { const [x, y, tx, ty] = S.at(a.s); const px = x - ty * a.off * a.side, py = y + tx * a.off * a.side; f.strokeStyle = rgba(P.ember, .7 * (1 - age / .7)); f.lineWidth = 2; f.beginPath(); f.arc(px, py, 4 + age * 30, 0, TAU); f.stroke(); } }
  const encP = eio((lt - T.T_ENC) / 1.6);
  if (encP > 0) {
    const arrows = [[.53, -1, .6], [.6, 1, .66], [.66, -1, .71], [.56, 1, .52], [.7, 1, .64]];
    for (let i = 0; i < arrows.length; i++) { const [sa, side, sb] = arrows[i], pp = clamp(encP * 1.25 - i * .06); if (pp <= 0) continue;
      const A = S.at(LEN * sa), B = S.at(LEN * sb); const p0 = [A[0] - A[3] * 70 * side, A[1] + A[2] * 70 * side], p2 = [B[0] - B[3] * 8 * side, B[1] + B[2] * 8 * side], c = [(p0[0] + p2[0]) / 2 - A[3] * 50 * side, (p0[1] + p2[1]) / 2 + A[2] * 50 * side];
      const pt = u => [(1 - u) * (1 - u) * p0[0] + 2 * (1 - u) * u * c[0] + u * u * p2[0], (1 - u) * (1 - u) * p0[1] + 2 * (1 - u) * u * c[1] + u * u * p2[1]];
      f.strokeStyle = rgba(P.cinnabar, .9); f.lineWidth = 9; f.beginPath(); for (let k = 0; k <= 30; k++) { const q = pt(k / 30 * pp); k ? f.lineTo(q[0], q[1]) : f.moveTo(q[0], q[1]); } f.stroke();
      const e = pt(pp), e2 = pt(Math.max(0, pp - .04)), an = Math.atan2(e[1] - e2[1], e[0] - e2[0]); f.fillStyle = P.cinnabar; f.beginPath(); f.moveTo(e[0] + Math.cos(an) * 18, e[1] + Math.sin(an) * 18); f.lineTo(e[0] + Math.cos(an + 2.5) * 16, e[1] + Math.sin(an + 2.5) * 16); f.lineTo(e[0] + Math.cos(an - 2.5) * 16, e[1] + Math.sin(an - 2.5) * 16); f.fill(); }
  }
  const gP = eoe((lt - T.T_GATE) / .6);
  if (gP > 0) for (const sg of [sGR, sGF]) { const [x, y, tx, ty] = S.at(sg), nx = -ty, ny = tx, w = 44 * gP; f.strokeStyle = rgba(P.cinnabar, .35); f.lineWidth = 22; f.beginPath(); f.moveTo(x - nx * w, y - ny * w); f.lineTo(x + nx * w, y + ny * w); f.stroke(); f.strokeStyle = P.cinnabar; f.lineWidth = 8; f.stroke(); }
  // —— Mode-7 透视投影 ——
  const cam = s1Cam(lt), FOC = 900, Y0 = -420;
  ctx.fillStyle = P.night; ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  for (let ys = 0; ys < H; ys += 2) { const z = cam.h * FOC / (ys + 1 - Y0), v = cam.cy - z; if (v < 0 || v >= S.MH) continue;
    let ssw = W * z / FOC, ssx = cam.cx - ssw / 2, dx = 0, dw = W;
    if (ssx < 0) { dx = -ssx * FOC / z; ssw += ssx; ssx = 0; dw -= dx; } if (ssx + ssw > S.MW) { const c = ssx + ssw - S.MW; ssw -= c; dw -= c * FOC / z; }
    if (ssw > 1 && dw > 1) ctx.drawImage(S.fC, ssx, v, ssw, 1, dx, ys, dw, 2.4); }
  const proj = (u, v) => { const z = cam.cy - v; if (z < 5) return null; return { x: W / 2 + (u - cam.cx) * FOC / z, y: Y0 + cam.h * FOC / z, k: FOC / z }; };
  // 远景雾
  const hz = ctx.createLinearGradient(0, 0, 0, 520); hz.addColorStop(0, 'rgba(14,20,32,.95)'); hz.addColorStop(.5, 'rgba(30,34,58,.45)'); hz.addColorStop(1, 'rgba(14,20,32,0)'); ctx.fillStyle = hz; ctx.fillRect(0, 0, W, 520);
  const warm = ctx.createLinearGradient(0, 0, W, 0); warm.addColorStop(0, 'rgba(255,138,61,.10)'); warm.addColorStop(1, 'rgba(31,78,121,.12)'); ctx.fillStyle = warm; ctx.fillRect(0, 0, W, H);
  // —— 立体元素：伏兵旗针 ——
  const dep = win(lt, T.T_DEP, T.T_HIDE + 1.2, .8), sink = sstep(T.T_HIDE - 1, T.T_HIDE + 1, lt);
  const pins = [];
  for (const a of S.amb) { const [x, y, tx, ty] = S.at(a.s); const px = x - ty * a.off * a.side, py = y + tx * a.off * a.side, q = proj(px, py); if (!q) continue;
    const rise = eob((lt - (T.T_AMB + a.d * .8)) / .45); let hgt, al, hot;
    if (lt < T.T_AMB) { hgt = 14 * (1 - sink); al = dep * .7; hot = 0; } else { hgt = 18 * rise; al = clamp(rise * 1.2); hot = 1; }
    if (al > .01 && hgt > .2) pins.push({ q, hgt, al, hot, y: py }); }
  pins.sort((a, b) => a.y - b.y);
  for (const p of pins) { const { q } = p, hp = p.hgt * q.k * .9; ctx.globalAlpha = p.al;
    ctx.strokeStyle = p.hot ? '#1A1210' : 'rgba(234,219,192,.6)'; ctx.lineWidth = Math.max(1, q.k * .9); ctx.setLineDash(p.hot ? [] : [3, 3]); ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x, q.y - hp); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = p.hot ? P.ember : 'rgba(234,219,192,.5)'; ctx.beginPath(); ctx.arc(q.x, q.y - hp, Math.max(2, q.k * 2.6), 0, TAU); ctx.fill();
    if (p.hot) { sunGlow(ctx, q.x, q.y - hp, q.k * 12, P.amber, .35); } ctx.globalAlpha = 1; }
  // —— 立体元素：船队 ——
  const bq = []; for (const b of boats) { const [x, y, tx, ty] = b.p, q = proj(x, y), q2 = proj(x + tx * 10, y + ty * 10); if (q && q2) bq.push({ b, q, q2, y }); }
  bq.sort((a, b) => a.y - b.y);
  for (const { b, q, q2 } of bq) { const an = Math.atan2(q2.y - q.y, q2.x - q.x) + b.wob, Lh = (b.big ? 15 : 9) * q.k, Wh = (b.big ? 4.2 : 2.8) * q.k;
    ctx.save(); ctx.translate(q.x, q.y); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(2, 3, Lh, Wh * .6, an, 0, TAU); ctx.fill();
    ctx.rotate(an); ctx.fillStyle = b.big ? P.gold : '#B08A3A'; ctx.strokeStyle = '#3A2A14'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(Lh, 0); ctx.quadraticCurveTo(Lh * .4, -Wh, -Lh * .9, -Wh * .8); ctx.lineTo(-Lh, Wh * .8); ctx.quadraticCurveTo(Lh * .4, Wh, Lh, 0); ctx.fill(); ctx.stroke();
    ctx.rotate(-an); const mh = (b.big ? 22 : 13) * q.k * .9; ctx.strokeStyle = '#2A1C10'; ctx.lineWidth = Math.max(1, q.k * .5); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -mh); ctx.stroke();
    ctx.fillStyle = b.big ? P.ivory : P.gold; ctx.beginPath(); ctx.moveTo(0, -mh); for (let k = 0; k <= 6; k++) ctx.lineTo(-k * q.k * 1.4, -mh + Math.sin(lt * 6 - k) * q.k * .5); for (let k = 6; k >= 0; k--) ctx.lineTo(-k * q.k * 1.4, -mh + q.k * 4 + Math.sin(lt * 6 - k) * q.k * .5); ctx.fill(); ctx.restore(); }
  // —— 标签 ——
  const lab = (u, v, dx, dy, t1, t2, col, a) => { const q = proj(u, v); if (q) tag(ctx, q.x, q.y, q.x + dx, q.y + dy, t1, t2, col, a); };
  lab(110, 740, -170, -150, '巴士拉', 'al-Baṣra', P.gold, win(lt, 1, 20));
  { const c = S.at(LEN * .62); lab(c[0], c[1], 160, -210, '谢坦运河', 'Nahr al-Shayṭān · 恶魔运河', P.waterHi, win(lt, 3, 30)); }
  { const c = boats[0].p; lab(c[0], c[1], -220, 120, '哈马德·萨吉', '巴士拉船队 · 3 艘沙扎 + 护航', P.gold, win(lt, T.T_ENTER, 60) * (1 - win(lt, T.T_DEP, T.T_HIDE + 1) * .7)); }
  { const c = S.at(LEN * .6); lab(c[0] - c[3] * 40, c[1] + c[2] * 40, -260, -190, '穆哈拉比', '一岸伏兵', P.ember, Math.max(win(lt, T.T_DEP, T.T_HIDE), win(lt, T.T_AMB + .5, 60))); }
  { const c = S.at(LEN * .64); lab(c[0] + c[3] * 40, c[1] - c[2] * 40, 220, 150, '苏莱曼·伊本·贾米 / 阿布·莱斯', '另一岸伏兵', P.ember, Math.max(win(lt, T.T_DEP + .6, T.T_HIDE), win(lt, T.T_AMB + .9, 60))); }
  { const c = S.at(LEN * .82); lab(c[0] - c[3] * 120, c[1] + c[2] * 120, 170, -150, '阿里·伊本·穆罕默德', '坐镇后方', '#F3EBDD', win(lt, T.T_DEP + 1.2, T.T_HIDE) + win(lt, T.T_ENC, 60) * .8); }
  // 闸门字
  if (gP > 0) for (const [sg, t] of [[sGR, '退路'], [sGF, '去路']]) { const c = S.at(sg), q = proj(c[0], c[1]); if (q) { ctx.save(); ctx.globalAlpha = gP; ctx.font = `900 ${Math.min(64, 18 + q.k * 6)}px ${F_SERIF}`; ctx.textAlign = 'center'; ctx.fillStyle = '#F6E2D0'; ctx.shadowColor = P.cinnabar; ctx.shadowBlur = 18; ctx.fillText(t + '已断', q.x, q.y - 26 - q.k * 6); ctx.restore(); } }
  // —— 潮汐时钟 HUD（右上） ——
  { const cx = 1720, cy = 250, R = 110; ctx.save(); ctx.globalAlpha = win(lt, T.T_ENTER - 2, 60);
    ctx.fillStyle = 'rgba(14,20,32,.55)'; rr(ctx, cx - 150, cy - 140, 300, 230, 14); ctx.fill();
    ctx.strokeStyle = rgba(P.waterHi, .35); ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    const u = clamp((1.3 - level) / 2.9), a = lerp(Math.PI * 1.1, Math.PI * 1.9, 1 - u);
    ctx.strokeStyle = P.waterHi; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI * 1.1, a); ctx.stroke();
    for (let i = 0; i <= 10; i++) { const aa = lerp(Math.PI * 1.1, Math.PI * 1.9, i / 10); ctx.strokeStyle = 'rgba(234,219,192,.5)'; ctx.lineWidth = i % 5 ? 1 : 2.5; ctx.beginPath(); ctx.moveTo(cx + Math.cos(aa) * (R - 22), cy + Math.sin(aa) * (R - 22)); ctx.lineTo(cx + Math.cos(aa) * (R - 12), cy + Math.sin(aa) * (R - 12)); ctx.stroke(); }
    ctx.strokeStyle = '#F3EBDD'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (R - 26), cy + Math.sin(a) * (R - 26)); ctx.stroke(); ctx.fillStyle = P.gold; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, TAU); ctx.fill();
    ctx.textAlign = 'center'; ctx.fillStyle = '#F3EBDD'; ctx.font = `700 40px ${F_SANS}`; ctx.fillText((level >= 0 ? '+' : '') + level.toFixed(1) + ' m', cx, cy + 50);
    ctx.font = `500 22px ${F_SANS}`; ctx.fillStyle = P.ivory; ctx.fillText('潮位 · 退潮中', cx, cy - 30);
    ctx.font = `500 18px ${F_SANS}`; ctx.fillStyle = rgba(P.ivory, .7); ctx.fillText('涨', cx - R + 4, cy + 20); ctx.fillText('退', cx + R - 4, cy + 20); ctx.restore();
    stamp(ctx, cx, cy + 118, '推演', 'spec', 24, win(lt, T.T_ENTER - 2, 60)); }
  stamp(ctx, 1800, 70, '推演 · 地形示意', 'spec', 26, win(lt, 0, 60) * .9);
  finish(ctx, lt, .5, .05);
}
G.drawScene1 = drawScene1;
```

## 场景2 · 晨光编队（s2.js）

```javascript

/* =====================================================================
   场景2 · 划桨驳船编队（晨光出征，三层视差，桨手 IK 握桨，桨相位波）
   ===================================================================== */
let s2 = null;
function s2Init() {
  const sky = mkC(W, 560), g = sky.getContext('2d');
  skyDusk(g, '#1E2846', '#8A5A6A', '#F0A15A', 560); sunGlow(g, 1500, 520, 520, '#FFD28A', .85);
  g.fillStyle = '#FFE6B0'; g.beginPath(); g.arc(1500, 520, 46, 0, TAU); g.fill();
  for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,210,170,${.08 + h1(i) * .1})`; g.beginPath(); g.ellipse(h1(i * 3) * W, 90 + h1(i * 5) * 260, 160 + h1(i * 7) * 260, 7 + h1(i * 9) * 8, 0, 0, TAU); g.fill(); }
  // 巴士拉天际线
  g.fillStyle = 'rgba(60,40,60,.75)'; g.beginPath(); g.moveTo(0, 520);
  for (let x = 0; x <= 1100; x += 18) { const hh = 30 + h1(x) * 40 + (h1(x * 3) > .92 ? 50 : 0); g.lineTo(x, 520 - hh); g.lineTo(x + 18, 520 - hh); }
  g.lineTo(1100, 560); g.lineTo(0, 560); g.fill();
  for (const [mx, mh] of [[220, 170], [480, 210], [760, 150], [960, 185]]) { g.fillRect(mx - 7, 520 - mh, 14, mh); g.beginPath(); g.arc(mx, 520 - mh, 12, 0, TAU); g.fill(); g.beginPath(); g.moveTo(mx - 4, 520 - mh - 10); g.lineTo(mx, 520 - mh - 40); g.lineTo(mx + 4, 520 - mh - 10); g.fill(); }
  for (const [dx, dr] of [[350, 60], [650, 48]]) { g.beginPath(); g.arc(dx, 480, dr, Math.PI, 0); g.fill(); }
  return { sky };
}
function drawScene2(ctx, lt) {
  if (!s2) s2 = s2Init();
  const camX = lt * 38;
  ctx.drawImage(s2.sky, -(camX * .05 % 40), 0);
  // 远岸 + 人群
  const bankY = 560; ctx.fillStyle = '#2A2230'; ctx.beginPath(); ctx.moveTo(0, bankY);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, bankY - 14 - 8 * Math.sin((x + camX * .3) * .01)); ctx.lineTo(W, bankY + 30); ctx.lineTo(0, bankY + 30); ctx.fill();
  for (let i = 0; i < 260; i++) { const wx = ((h1(i * 11) * 2600 - camX * .3) % 2600 + 2600) % 2600 - 300, s = 22 + h1(i * 5) * 10, by = bankY - 12;
    fig(ctx, wx, by, s, Object.assign(POSE.stand(lt * 2 + i), { face: h1(i) > .3 ? 1 : -1, armF: h1(i * 2) > .7 ? [2.8 + .3 * Math.sin(lt * 6 + i), .2] : [.15, .2] }), '#1A1420', null);
    if (h1(i * 9) > .93) { ctx.strokeStyle = '#1A1420'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx + 6, by - s); ctx.lineTo(wx + 6, by - s * 2); ctx.stroke(); ctx.fillStyle = h1(i * 4) > .5 ? P.lapis : P.gold; ctx.fillRect(wx + 6, by - s * 2, 16, 10); } }
  waterBand(ctx, bankY + 10, H, lt, '#6A5A6A', '#13202A');
  // 阳光倒影柱
  for (let i = 0; i < 60; i++) { const y = 590 + i * 8, w = 30 + i * 3 + 20 * Math.sin(lt * 2 + i), a = .32 * (1 - i / 60); ctx.fillStyle = `rgba(255,210,140,${a})`; ctx.fillRect(1500 - w / 2 + 14 * Math.sin(lt * 3 + i * .7), y, w, 2); }
  // 后排驳船 + 护航桨船
  const back = ((900 + lt * 22 - camX * .5) % 2600) - 300;
  drawBarge(ctx, back, 640, .34, lt, { phase: 1.3, rowers: 8, col: '#2A1E22', rim: '#E59A6A', archers: 5 });
  for (let i = 0; i < 3; i++) { const ex = ((300 + i * 520 + lt * 30 - camX * .6) % 2400 + 2400) % 2400 - 200; drawBarge(ctx, ex, 690 + i * 6, .2, lt, { phase: i * 2.1, rowers: 5, archers: 0, col: '#211819', rim: '#E59A6A' }); }
  drawBarge(ctx, ((200 + lt * 30 - camX * .7) % 2600 + 2600) % 2600 - 300, 730, .5, lt, { phase: .4, rowers: 9, col: '#1C1416', rim: '#EE9F64', archers: 6 });
  // 前排主驳船（相机跟拍，缓慢入画）
  drawBarge(ctx, lerp(760, 1060, eio(lt / 16)), 840, 1.0, lt, { phase: 0, rowers: 10, archers: 6, col: '#120E0B', rim: P.amberSoft });
  // 前景水面压暗 + 光尘
  const fg = ctx.createLinearGradient(0, 860, 0, H); fg.addColorStop(0, 'rgba(10,16,24,0)'); fg.addColorStop(1, 'rgba(10,16,24,.7)'); ctx.fillStyle = fg; ctx.fillRect(0, 860, W, H - 860);
  for (let i = 0; i < 70; i++) { const x = (h1(i * 3) * W + lt * (10 + h1(i) * 30)) % W, y = 120 + h1(i * 7) * 620 + Math.sin(lt + i) * 10; ctx.fillStyle = `rgba(255,220,170,${.15 + .25 * h1(i * 13)})`; ctx.beginPath(); ctx.arc(x, y, 1 + h1(i * 5) * 2, 0, TAU); ctx.fill(); }
  finish(ctx, lt, .5, .06);
}
G.drawScene2 = drawScene2;
```

## 场景4 物理 · 截面浮力（phys.js）

```javascript

/* ---------- 横截面浮力物理（场景3/4 共用） ---------- */
const HULL = [[-1.3, 0], [1.3, 0], [2.1, 1.4], [-2.1, 1.4]];
function clipBelow(poly) { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], ina = a[1] < 0, inb = b[1] < 0; if (ina) out.push(a); if (ina !== inb) { const t = a[1] / (a[1] - b[1]); out.push([a[0] + (b[0] - a[0]) * t, 0]); } } return out; }
function areaCent(p) { let A = 0, cx = 0, cy = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; A += c; cx += (a[0] + b[0]) * c; cy += (a[1] + b[1]) * c; } A *= .5; if (Math.abs(A) < 1e-9) return [0, 0, 0]; return [Math.abs(A), cx / (6 * A), cy / (6 * A)]; }
function xform(pt, th, h) { const c = Math.cos(th), s = Math.sin(th); return [pt[0] * c - pt[1] * s, pt[0] * s + pt[1] * c + h]; }
function buoy(th, Areq) { let lo = -3, hi = 2.5, h = 0, r = null; for (let it = 0; it < 32; it++) { h = (lo + hi) / 2; r = areaCent(clipBelow(HULL.map(p => xform(p, th, h)))); if (r[0] > Areq) lo = h; else hi = h; } return { h, B: [r[1], r[2]] }; }
let s4sim = null;
function s4Sim() {
  const dt = 1 / 30, sub = 6, NA = 14, mh = 1.6, ma = .09, M0 = mh + NA * ma, A0 = 2.27, frames = [];
  const ar = []; for (let i = 0; i < NA; i++) ar.push({ x: -1.6 + 3.2 * i / (NA - 1), st: 0, over: false, tO: 0, p0: null, v0: null, d: h1(i * 7 + 3) * 1.6, tg: -1.9 + .3 * h1(i * 5 + 1) });
  const kicks = []; { let t = 2; while (t < 30) { kicks.push([t, .035 * (h1(kicks.length * 3 + 11) - .3)]); t += .25 + .4 * h1(kicks.length * 5 + 2); } }
  let th = .02, om = 0, fl = 0, ki = 0, tCap = -1, thC = 0, hC = 0, h = -.75, B = [0, .3], Gw = [0, .5];
  for (let f = 0; f < 30 * 26; f++) {
    for (let s = 0; s < sub; s++) {
      const t = (f + s / sub) * dt, d = dt / sub;
      for (let i = 0; i < NA; i++) { const a = ar[i]; if (a.over) continue;
        if (t > 2.5 + a.d * 1.5) { const dx = a.tg - a.x; a.x += Math.sign(dx) * Math.min(Math.abs(dx), .2 * d); }
        a.st = sstep(5, 7, t) * .35;
        if (Math.abs(th) > .08) a.x -= 1.1 * Math.sin(th) * d;
        if (a.x < -2.0) { if (th > .75) { a.over = true; a.tO = t; const lp = [a.x, 1.85 + a.st]; a.p0 = xform(lp, th, h); a.v0 = [-1.2 - 1.5 * h1(i * 9), 1 + 1.5 * h1(i * 13)]; } else a.x = -2.0; }
        if (a.x > 2.0) a.x = 2.0;
      }
      if (tCap >= 0) { const u = eio((t - tCap) / 3.4); th = lerp(thC, 2.85, u) + .05 * Math.sin((t - tCap) * 3) * (1 - u); h = lerp(hC, -1.25, u); Gw = xform([0, .7], th, h); B = [Gw[0] * .3, h * .5]; continue; }
      let M = mh + fl, mx = 0, my = mh * .55; for (const a of ar) if (!a.over) { M += ma; mx += ma * a.x; my += ma * (1.85 + a.st); }
      const fs = th >= 0 ? -1.5 : 1.5; mx += fl * fs; my += fl * .5; const Gl = [mx / M, my / M];
      const bb = buoy(th, A0 * M / M0); h = bb.h; B = bb.B; Gw = xform(Gl, th, h);
      const c = Math.abs(th) > 2.4 ? 2.2 : .8;
      let al = 7 * (B[0] - Gw[0]) * (M / M0) - c * om + (th > 1.0 ? 1.6 * Math.sin(Math.min(th, 3) ) + .8 : 0);
      while (ki < kicks.length && kicks[ki][0] <= t) { om += kicks[ki][1]; ki++; }
      const corner = xform([th >= 0 ? -2.1 : 2.1, 1.4], th, h); if (corner[1] < 0 && Math.abs(th) < 2.6) fl = Math.min(3, fl + .5 * (-corner[1]) * d);
      om += al * d; th += om * d; if (th > 3.05) { th = 3.05; om *= -.2; }
      if (tCap < 0 && th > 1.0) { tCap = t; thC = th; hC = h; }
    }
    frames.push({ th, h, B: B.slice(), G: Gw.slice(), fl, ar: ar.map(a => ({ x: a.x, st: a.st, over: a.over, tO: a.tO, p0: a.p0, v0: a.v0 })) });
  }
  return { frames, tCap: tCap < 0 ? 10 : tCap, kicks };
}
```

## 场景3 箭雨vs砖石 / 场景4 翻船（s34.js）

```javascript

/* ---------- 船尾视角横截面驳船（场景3/4） ---------- */
function secScr(lp, th, h, cx, wy, pxm) { const w = xform(lp, th, h); return [cx + w[0] * pxm, wy - w[1] * pxm]; }
function drawTransom(ctx, th, h, cx, wy, pxm, crim) {
  const pts = HULL.map(p => secScr(p, th, h, cx, wy, pxm));
  const g = ctx.createLinearGradient(0, pts[2][1], 0, pts[0][1]); g.addColorStop(0, '#5A3D24'); g.addColorStop(1, '#22160D');
  ctx.fillStyle = g; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2;
  for (let k = 1; k < 6; k++) { const a = secScr([-2.3, k * .24], th, h, cx, wy, pxm), b = secScr([2.3, k * .24], th, h, cx, wy, pxm); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = P.gold; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(pts[3][0], pts[3][1]); ctx.lineTo(pts[2][0], pts[2][1]); ctx.stroke();
  const lp = secScr([1.7, 1.75], th, h, cx, wy, pxm); ctx.strokeStyle = '#1A120C'; ctx.lineWidth = 4; const lb = secScr([1.7, 1.4], th, h, cx, wy, pxm); ctx.beginPath(); ctx.moveTo(lb[0], lb[1]); ctx.lineTo(lp[0], lp[1]); ctx.stroke();
  return pts;
}
function levee(ctx, pts, lt, top) {
  const g = ctx.createLinearGradient(0, top, 0, H); g.addColorStop(0, '#5A4430'); g.addColorStop(1, '#1E160F');
  ctx.fillStyle = g; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,170,100,.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); ctx.lineTo(pts[1][0], pts[1][1]); ctx.lineTo(pts[2][0], pts[2][1]); ctx.stroke();
}
function reedsRow(ctx, x0, x1, y, lt, n, hgt, col, seed) {
  ctx.strokeStyle = col; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) { const r = h1(seed + i * 7), x = lerp(x0, x1, h1(seed + i * 13)), hh = hgt * (.6 + .6 * r), b = Math.sin(lt * 1.4 + i) * 6 + 10 * (r - .5);
    ctx.lineWidth = 2 + 3 * r; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + b * .3, y - hh * .6, x + b, y - hh); ctx.stroke();
    if (r > .6) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x + b, y - hh - 8, 4, 12, b * .02, 0, TAU); ctx.fill(); } }
}

/* =====================================================================
   场景3 · 箭雨 vs 砖石雨（解析弹道预计算 + 船体受击阻尼振动 + 落水涟漪）
   lt 0–20s；4–10s 出现「仰射/俯击」标注
   ===================================================================== */
let s3 = null;
const S3 = { WY: 640, PXM: 95, CX: 960, GRAV: 1400 };
function s3Ground(x) { if (x <= 500) return 360; if (x < 690) return 360 + (x - 500) / 190 * 280; if (x <= 1230) return S3.WY; if (x < 1420) return 360 + (1420 - x) / 190 * 280; return 360; }
function s3Init() {
  const archers = [-1.6, -1.0, -.4, .4, 1.0, 1.6].map((lx, i) => ({ lx, face: lx < 0 ? -1 : 1, shots: [] }));
  const zanj = []; for (let i = 0; i < 7; i++) zanj.push({ x: 150 + i * 52 + h1(i) * 20, face: 1, rel: [] }); for (let i = 0; i < 7; i++) zanj.push({ x: 1770 - i * 52 - h1(i + 50) * 20, face: -1, rel: [] });
  const proj = [], g = S3.GRAV;
  const sim = (pr) => { let x = pr.x0, y = pr.y0, vx = pr.vx, vy = pr.vy, t = 0; const dt = 1 / 240;
    for (let k = 0; k < 2400; k++) { const nx = x + vx * dt, ny = y + vy * dt; vy += g * dt; t += dt;
      if (pr.k === 'b' && nx > 760 && nx < 1160 && ny >= 578 && y < 578 + 5) { pr.tI = pr.t0 + t; pr.ix = nx; pr.iy = 578; pr.hit = 'hull'; return; }
      if (pr.k === 'a' && pr.t0 + t > pr.t0 + .1 && nx > 760 && nx < 1160 && ny > 578 && vy > 0) { pr.tI = pr.t0 + t; pr.ix = nx; pr.iy = 578; pr.hit = 'hull'; return; }
      const gy = s3Ground(nx); if (ny >= gy && vy > 0) { pr.tI = pr.t0 + t; pr.ix = nx; pr.iy = gy; pr.hit = (nx > 690 && nx < 1230) ? 'water' : 'land'; pr.ang = Math.atan2(vy, vx); return; }
      x = nx; y = ny; }
    pr.tI = pr.t0 + 10; pr.ix = x; pr.iy = y; pr.hit = 'none'; };
  let id = 0;
  for (let v = 0; v < 15; v++) { const tv = .6 + v * 1.4; archers.forEach((a, ai) => { const n = 2 + (h1(v * 17 + ai) > .5 ? 1 : 0); for (let j = 0; j < n; j++) { const r = k => h1(id * 31 + k), t0 = tv + r(1) * .18 + j * .22;
    const x0 = S3.CX + a.lx * S3.PXM + a.face * 40, y0 = 500, xt = a.face < 0 ? 60 + r(2) * 520 : 1860 - r(2) * 520, yt = 360, th = (48 + r(3) * 14) * Math.PI / 180;
    const dx = Math.abs(xt - x0), dyu = y0 - yt, v2 = g * dx * dx / (2 * Math.cos(th) ** 2 * (dx * Math.tan(th) - dyu)), sp = Math.sqrt(Math.max(1e4, v2)) * (.95 + r(4) * .12);
    const pr = { k: 'a', t0, x0, y0, vx: Math.cos(th) * sp * a.face, vy: -Math.sin(th) * sp, id: id++ }; sim(pr); proj.push(pr); a.shots.push(t0); } }); }
  { let t = .3, n = 0; while (t < 20) { const rate = 6 + 54 * sstep(0, 8, t), r = k => h1(9000 + n * 31 + k); const zi = Math.floor(r(1) * zanj.length), z = zanj[zi];
    const x0 = z.x + z.face * 22, y0 = 205, xt = 780 + r(2) * 360, yt = 560 + r(3) * 40, th = (-5 + r(4) * 40) * Math.PI / 180, dx = Math.abs(xt - x0), dyu = y0 - yt;
    const v2 = g * dx * dx / (2 * Math.cos(th) ** 2 * (dx * Math.tan(th) - dyu)), sp = Math.sqrt(Math.max(1e4, v2));
    const pr = { k: 'b', t0: t, x0, y0, vx: Math.cos(th) * sp * z.face, vy: -Math.sin(th) * sp, id: id++, spin: (r(5) - .5) * 18, col: ['#8A5A3C', '#9E7A5A', '#6E6A62'][Math.floor(r(6) * 3)] };
    sim(pr); proj.push(pr); z.rel.push(t); t += (.5 + r(7)) / rate; n++; } }
  const hits = proj.filter(p => p.hit === 'hull' && p.k === 'b').map(p => ({ t: p.tI, s: p.ix < S3.CX ? 1 : -1, m: .6 + h1(p.id) * .6 }));
  return { proj, archers, zanj, hits };
}
function drawScene3(ctx, lt) {
  if (!s3) s3 = s3Init(); const S = s3, WY = S3.WY;
  skyDusk(ctx, '#1A2038', '#6A4458', '#D9875A', 640); sunGlow(ctx, 960, 420, 700, '#FFB070', .45);
  for (let i = 0; i < 5; i++) { const sx = 200 + i * 380 + h1(i) * 120; for (let k = 0; k < 14; k++) { const a = ((lt * .08 + k / 14) % 1), y = 360 - a * 360, r = 30 + a * 140; ctx.fillStyle = `rgba(40,30,40,${.18 * (1 - a)})`; ctx.beginPath(); ctx.arc(sx + Math.sin(a * 5 + i) * 40 + a * 80, y, r, 0, TAU); ctx.fill(); } }
  let sh = 0, sv = 0; for (const hI of S.hits) { const a = lt - hI.t; if (a > 0 && a < 2.5) { const e = Math.exp(-3 * a); sh += .02 * hI.m * hI.s * e * Math.sin(10 * a); sv += .02 * hI.m * e * Math.sin(13 * a + 1); } }
  const crim = .12 * sstep(6, 20, lt);
  waterBand(ctx, WY, H, lt, '#2D4A54', '#0E1E26', crim);
  const th = sh, hv = -.75 + sv;
  // 船上弓手
  for (const a of S.archers) { let nx = 99, pv = -99; for (const t of a.shots) { if (t >= lt && t < nx) nx = t; if (t < lt && t > pv) pv = t; }
    const draw = sstep(nx - .7, nx - .05, lt) * (lt - pv < .15 ? 0 : 1), feet = secScr([a.lx, .9], th, hv, S3.CX, WY, S3.PXM);
    ctx.save(); ctx.translate(feet[0], feet[1]); ctx.rotate(-th); fig(ctx, 0, 0, 150, Object.assign(POSE.bow(.95 + h1(a.lx * 100 | 0) * .15, draw, lt + a.lx), { face: a.face, helm: Math.abs(a.lx) < .5, tail: Math.sin(lt * 3 + a.lx) }), '#15100D', P.amberSoft, a.face * -2.5); ctx.restore(); }
  drawTransom(ctx, th, hv, S3.CX, WY, S3.PXM, crim);
  ctx.fillStyle = rgba('#1C3A44', .55); ctx.fillRect(0, WY + 4, W, H - WY);
  // 两岸堤
  levee(ctx, [[0, 360], [500, 360], [720, 700], [720, H], [0, H]], lt, 360); levee(ctx, [[1920, 360], [1420, 360], [1200, 700], [1200, H], [1920, H]], lt, 360);
  reedsRow(ctx, 0, 520, 362, lt, 60, 90, '#1E2A22', 11); reedsRow(ctx, 1400, 1920, 362, lt, 60, 90, '#1E2A22', 99);
  // 赞吉投掷手
  for (const z of S.zanj) { let nx = 99, pv = -99; for (const t of z.rel) { if (t >= lt && t < nx) nx = t; if (t < lt && t > pv) pv = t; }
    let u = 0; if (nx - lt < .45) u = .62 - (nx - lt) / .45 * .62; else if (lt - pv < .3) u = .62 + (lt - pv) / .3 * .38;
    fig(ctx, z.x, 362, 150, Object.assign(u > 0 ? POSE.throw(u) : POSE.stand(lt * 2 + z.x), { face: z.face, turban: h1(z.x | 0) > .4, robe: h1(z.x * 3 | 0) > .5, tail: Math.sin(lt * 4 + z.x) }), '#0E0C0A', P.ember, -z.face * 2.5); }
  // 弹道
  const g = S3.GRAV;
  for (const p of S.proj) { const a = lt - p.t0; if (a < 0) continue;
    if (lt < p.tI) { const x = p.x0 + p.vx * a, y = p.y0 + p.vy * a + .5 * g * a * a, vx = p.vx, vy = p.vy + g * a, an = Math.atan2(vy, vx);
      if (p.k === 'a') { for (let k = 1; k <= 6; k++) { const b = Math.max(0, a - k * .012); ctx.strokeStyle = `rgba(234,219,192,${.35 * (1 - k / 7)})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(p.x0 + p.vx * b, p.y0 + p.vy * b + .5 * g * b * b); const b2 = Math.max(0, a - (k - 1) * .012); ctx.lineTo(p.x0 + p.vx * b2, p.y0 + p.vy * b2 + .5 * g * b2 * b2); ctx.stroke(); }
        ctx.save(); ctx.translate(x, y); ctx.rotate(an); ctx.strokeStyle = 'rgba(240,228,205,.95)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(4, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-29, -4); ctx.moveTo(-24, 0); ctx.lineTo(-29, 4); ctx.stroke(); ctx.restore(); }
      else { ctx.save(); ctx.translate(x, y); ctx.rotate(a * p.spin); ctx.fillStyle = p.col; rr(ctx, -6, -4, 12, 8, 2); ctx.fill(); ctx.restore(); ctx.strokeStyle = 'rgba(200,170,130,.2)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - vx * .03, y - vy * .03); ctx.stroke(); } }
    else { const b = lt - p.tI;
      if (p.hit === 'water' && b < .8) { ctx.strokeStyle = `rgba(210,232,238,${.6 * (1 - b / .8)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(p.ix, WY + 4, 6 + b * 40, 2 + b * 8, 0, 0, TAU); ctx.stroke();
        for (let k = 0; k < 6; k++) { const vx = (h2(p.id, k) - .5) * 200, vy = -150 - h2(p.id, k + 9) * 250, y = WY + vy * b + 700 * b * b; if (y < WY + 4) { ctx.fillStyle = `rgba(220,236,240,${.8 * (1 - b / .8)})`; ctx.beginPath(); ctx.arc(p.ix + vx * b, y, 2.5, 0, TAU); ctx.fill(); } } }
      if (p.hit === 'land' && p.k === 'a' && b < 4) { ctx.save(); ctx.globalAlpha = 1 - sstep(3, 4, b); ctx.translate(p.ix, p.iy); ctx.rotate(p.ang); ctx.strokeStyle = 'rgba(240,228,205,.9)'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(2, 0); ctx.stroke(); ctx.restore(); }
      if (p.hit === 'hull' && b < .6) for (let k = 0; k < 6; k++) { const vx = (h2(p.id, k) - .5) * 300, vy = -100 - h2(p.id, k + 3) * 200; ctx.fillStyle = `rgba(122,85,52,${1 - b / .6})`; ctx.save(); ctx.translate(p.ix + vx * b, p.iy + vy * b + 900 * b * b); ctx.rotate(b * 20 + k); ctx.fillRect(-3, -1.5, 6, 3); ctx.restore(); } } }
  // 标注：仰射 vs 俯击
  const an = win(lt, 4, 10, .8);
  if (an > 0) { ctx.save(); ctx.globalAlpha = an; ctx.setLineDash([10, 8]); ctx.lineWidth = 3;
    const path = (x0, y0, vx, vy, T, col) => { ctx.strokeStyle = col; ctx.beginPath(); for (let k = 0; k <= 40; k++) { const t = T * k / 40, x = x0 + vx * t, y = y0 + vy * t + .5 * g * t * t; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); };
    path(860, 500, -560, -800, .8, P.gold); path(420, 205, 700, -90, .72, P.ember); ctx.setLineDash([]);
    ctx.font = `900 48px ${F_SERIF}`; ctx.fillStyle = P.gold; ctx.textAlign = 'center'; ctx.shadowColor = '#000'; ctx.shadowBlur = 10; ctx.fillText('仰射', 720, 200);
    ctx.fillStyle = '#FF9A70'; ctx.fillText('俯击', 560, 300);
    ctx.strokeStyle = 'rgba(243,235,221,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(560, 360); ctx.lineTo(560, 578); ctx.moveTo(548, 360); ctx.lineTo(572, 360); ctx.moveTo(548, 578); ctx.lineTo(572, 578); ctx.stroke();
    ctx.font = `600 28px ${F_SANS}`; ctx.fillStyle = '#F3EBDD'; ctx.textAlign = 'left'; ctx.fillText('高差 ≈ 5 m', 580, 480); ctx.restore();
    stamp(ctx, 1790, 80, '推演', 'spec', 28, an); }
  finish(ctx, lt, .55, .06);
}
G.drawScene3 = drawScene3;

/* =====================================================================
   场景4 · 驳船倾覆 + 稳性仪表（真实截面浮力：浮心=水下多边形质心）
   左：船尾视角艺术画面；右：G/B/M、重心轨迹、倾角标尺、GZ 曲线
   翻覆时刻 = ZJ.S4_CAPSIZE_T（约 7.5s）→ 场景起点 = 4:40 − 该值
   ===================================================================== */
const S4 = { CX: 575, WY: 600, PXM: 120 };
let s4g = {};
function s4Frame(lt) { if (!s4sim) s4sim = s4Sim(); const fr = s4sim.frames; return fr[clamp(Math.round(lt * 30), 0, fr.length - 1)]; }
function s4GZ(Gl) { const out = []; for (let d = 0; d <= 80; d += 4) { const t = d * Math.PI / 180, b = buoy(t, 2.27), g = xform(Gl, t, b.h); out.push([d, b.B[0] - g[0]]); } return out; }
function drawScene4(ctx, lt) {
  const F = s4Frame(lt), tC = s4sim.tCap, th = F.th, hv = F.h, crim = .35 * sstep(tC + 1, tC + 12, lt), { CX, WY, PXM } = S4;
  // ===== 左：艺术画面 =====
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1150, H); ctx.clip();
  skyDusk(ctx, '#141A30', '#5A3A50', '#C9744E', WY); sunGlow(ctx, 600, 520, 600, '#FF9A5A', .4);
  levee(ctx, [[0, 300], [90, 300], [250, 640], [250, H], [0, H]], lt, 300); levee(ctx, [[1150, 300], [1060, 300], [900, 640], [900, H], [1150, H]], lt, 300);
  reedsRow(ctx, 0, 110, 302, lt, 18, 80, '#1A2420', 5); reedsRow(ctx, 1040, 1150, 302, lt, 18, 80, '#1A2420', 55);
  for (let i = 0; i < 3; i++) { const z = 25 + i * 32, u = ((lt * .9 + i * .33) % 1); fig(ctx, z, 302, 120, POSE.throw(u), '#0E0C0A', P.ember, 2.2); }
  // 甲板弓手
  for (let i = 0; i < F.ar.length; i++) { const a = F.ar[i]; if (a.over) continue; const feet = secScr([a.x, .9], th, hv, CX, WY, PXM), panic = sstep(.25, .5, th);
    ctx.save(); ctx.translate(feet[0], feet[1]); ctx.rotate(-th);
    const pose = panic > .5 ? Object.assign(POSE.stand(lt * 8 + i), { lean: -.3, armF: [2.6 + .3 * Math.sin(lt * 9 + i), .3], armB: [2.2, .5] }) : POSE.bow(.55 + h1(i) * .2, clamp(Math.sin(lt * 1.7 + i * 1.3) * .5 + .5), lt + i);
    fig(ctx, 0, -a.st * PXM * .5, 200, Object.assign(pose, { face: -1, helm: i % 4 === 0, tail: Math.sin(lt * 3 + i) }), '#14100D', P.amberSoft, 2.5); ctx.restore(); }
  drawTransom(ctx, th, hv, CX, WY, PXM, crim);
  // 砖块（与物理冲量同步）
  for (const [tk] of s4sim.kicks) { const a = lt - (tk - .7); if (a < 0 || a > .7 + .5) continue; const end = secScr([-1.6, 1.5], th, hv, CX, WY, PXM);
    if (a <= .7) { const u = a / .7, x = lerp(70, end[0], u), y = lerp(230, end[1], u) - 160 * 4 * u * (1 - u); ctx.save(); ctx.translate(x, y); ctx.rotate(u * 9); ctx.fillStyle = '#8A5A3C'; rr(ctx, -8, -5, 16, 10, 2); ctx.fill(); ctx.restore(); }
    else { const b = a - .7; for (let k = 0; k < 5; k++) { ctx.fillStyle = `rgba(122,85,52,${1 - b / .5})`; ctx.fillRect(end[0] + (h2(tk * 100 | 0, k) - .5) * 300 * b, end[1] - 200 * b + 900 * b * b, 6, 3); } } }
  // 落水者
  for (let i = 0; i < F.ar.length; i++) { const a = F.ar[i]; if (!a.over) continue; const ag = lt - a.tO; if (ag < 0) continue;
    const vy0 = a.v0[1]; let tw = (vy0 + Math.sqrt(vy0 * vy0 + 2 * 9.8 * Math.max(0, a.p0[1]))) / 9.8; let wx, wy, alp = 1;
    if (ag < tw) { wx = a.p0[0] + a.v0[0] * ag; wy = a.p0[1] + vy0 * ag - 4.9 * ag * ag; } else { const s = ag - tw; wx = a.p0[0] + a.v0[0] * tw - s * .15; wy = -s * .45 - .3; alp = 1 - sstep(.5, 3.5, s);
      if (s < 1) { const sx = CX + (a.p0[0] + a.v0[0] * tw) * PXM; ctx.strokeStyle = `rgba(210,232,238,${.7 * (1 - s)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(sx, WY + 6, 20 + s * 90, 5 + s * 14, 0, 0, TAU); ctx.stroke();
        for (let k = 0; k < 10; k++) { const vx = (h2(i, k) - .5) * 300, vy = -200 - h2(i, k + 20) * 350, y = WY + vy * s + 900 * s * s; if (y < WY + 6) { ctx.fillStyle = `rgba(225,240,244,${.85 * (1 - s)})`; ctx.beginPath(); ctx.arc(sx + vx * s, y, 3 + h2(i, k + 40) * 3, 0, TAU); ctx.fill(); } } } }
    if (alp > 0) { ctx.save(); ctx.globalAlpha = alp; fig(ctx, CX + wx * PXM, WY - wy * PXM, 190, Object.assign(POSE.fall(-ag * (2 + h1(i) * 2)), { face: -1 }), wy < 0 ? '#0A1418' : '#14100D', wy < 0 ? null : P.amberSoft, 2); ctx.restore(); } }
  // 水面（半透明覆盖 → 水下部分染色）
  const wg = ctx.createLinearGradient(0, WY, 0, H); wg.addColorStop(0, mixC('#2F5560', P.crimson, crim, .72)); wg.addColorStop(1, mixC('#0C1A22', P.crimson, crim * 1.2, .96)); ctx.fillStyle = wg;
  ctx.beginPath(); ctx.moveTo(0, WY); for (let x = 0; x <= 1150; x += 20) ctx.lineTo(x, WY + 4 * Math.sin(x * .02 + lt * 2.4) + 2 * Math.sin(x * .05 - lt * 3)); ctx.lineTo(1150, H); ctx.lineTo(0, H); ctx.fill();
  ctx.strokeStyle = 'rgba(160,205,215,.55)'; ctx.lineWidth = 2; ctx.beginPath(); for (let x = 0; x <= 1150; x += 20) { const y = WY + 4 * Math.sin(x * .02 + lt * 2.4) + 2 * Math.sin(x * .05 - lt * 3); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  // 气泡 + 漂浮物
  if (lt > tC) { for (let k = 0; k < 60; k++) { const a = ((lt - tC) * .5 + h1(k)) % 1, x = CX + (h1(k * 3) - .5) * 500 + Math.sin(a * 12 + k) * 6, y = H - a * (H - WY); const r = 3 + h1(k * 7) * 6, gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(220,240,245,.75)'); gr.addColorStop(1, 'rgba(220,240,245,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    const fa = sstep(tC + 1.5, tC + 4, lt); for (let k = 0; k < 9; k++) { const x = 200 + h1(k * 11) * 750 + (lt - tC) * (6 + h1(k) * 10), y = WY + 3 + Math.sin(lt * 1.6 + k) * 3; ctx.save(); ctx.globalAlpha = fa; ctx.translate(x, y); ctx.rotate(Math.sin(lt + k) * .2);
      if (k % 3 === 0) { ctx.fillStyle = '#E9DCC4'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 7, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke(); }
      else if (k % 3 === 1) { ctx.fillStyle = '#4A3220'; ctx.fillRect(-26, -5, 52, 10); ctx.strokeStyle = '#D8C9A8'; ctx.lineWidth = 1.5; for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(26, -3 + j * 3); ctx.lineTo(40, -6 + j * 4); ctx.stroke(); } }
      else { ctx.fillStyle = '#2A1C12'; ctx.fillRect(-30, -3, 60, 6); ctx.fillStyle = '#3A3633'; ctx.beginPath(); ctx.arc(32, 0, 6, 0, TAU); ctx.fill(); for (let j = 0; j < 4; j++) { const a2 = ((lt * .4 + j / 4) % 1); ctx.fillStyle = `rgba(80,76,72,${.4 * (1 - a2)})`; ctx.beginPath(); ctx.arc(34 + a2 * 20, -a2 * 90, 6 + a2 * 22, 0, TAU); ctx.fill(); } }
      ctx.restore(); } }
  // 重心隐喻：船上红点 + 轨迹
  { const ga = 1 - sstep(tC + .5, tC + 2, lt); if (ga > 0) { ctx.save(); ctx.globalAlpha = ga; ctx.strokeStyle = rgba(P.red, .6); ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k <= 60; k++) { const f2 = s4Frame(Math.max(0, lt - k / 20)); const x = CX + f2.G[0] * PXM, y = WY - f2.G[1] * PXM; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    const gx = CX + F.G[0] * PXM, gy = WY - F.G[1] * PXM; sunGlow(ctx, gx, gy, 40, P.red, .8); ctx.fillStyle = P.red; ctx.beginPath(); ctx.arc(gx, gy, 8, 0, TAU); ctx.fill();
    ctx.font = `700 30px ${F_SERIF}`; ctx.fillStyle = '#FFD9CF'; ctx.textAlign = 'left'; ctx.shadowColor = '#000'; ctx.shadowBlur = 8; ctx.fillText('重心', gx + 18, gy - 12); ctx.restore(); } }
  { const a = win(lt, tC + 2.5, tC + 9, 1); if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.font = `600 42px ${F_SERIF}`; ctx.textAlign = 'center'; ctx.fillStyle = '#F3EBDD'; ctx.shadowColor = '#000'; ctx.shadowBlur = 14; ctx.fillText('一座城的情绪，就是那个过高的重心', 575, 840); ctx.restore(); } }
  ctx.restore();
  // ===== 右：稳性仪表 =====
  const X0 = 1150; ctx.fillStyle = '#121822'; ctx.fillRect(X0, 0, W - X0, H);
  ctx.strokeStyle = '#1F2836'; ctx.lineWidth = 1; for (let x = X0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(X0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.fillStyle = rgba(P.gold, .5); ctx.fillRect(X0, 0, 2, H);
  ctx.font = `700 34px ${F_SERIF}`; ctx.fillStyle = '#F3EBDD'; ctx.textAlign = 'left'; ctx.fillText('稳性仪表', X0 + 50, 78); ctx.font = `500 20px ${F_SANS}`; ctx.fillStyle = rgba(P.ivory, .6); ctx.fillText('STABILITY · 横截面浮力模型', X0 + 50, 108);
  stamp(ctx, 1830, 82, '推演', 'spec', 24);
  const DX = 1535, DY = 470, DP = 85, ds = p => [DX + p[0] * DP, DY - p[1] * DP];
  // 倾角标尺
  const R = 300; ctx.lineWidth = 2;
  for (let d = -70; d <= 70; d += 5) { const a = -Math.PI / 2 + d * Math.PI / 180, big = d % 10 === 0, r1 = R - (big ? 22 : 12); ctx.strokeStyle = Math.abs(d) >= 45 ? P.red : Math.abs(d) >= 17 ? P.amber : 'rgba(234,219,192,.6)'; ctx.beginPath(); ctx.moveTo(DX + Math.cos(a) * r1, DY + Math.sin(a) * r1); ctx.lineTo(DX + Math.cos(a) * R, DY + Math.sin(a) * R); ctx.stroke();
    if (d % 30 === 0) { ctx.font = `500 20px ${F_SANS}`; ctx.fillStyle = 'rgba(234,219,192,.8)'; ctx.textAlign = 'center'; ctx.fillText(Math.abs(d) + '°', DX + Math.cos(a) * (R + 26), DY + Math.sin(a) * (R + 26) + 7); } }
  ctx.font = `500 18px ${F_SANS}`; ctx.fillStyle = P.amber; ctx.textAlign = 'center'; { const a = -Math.PI / 2 - 17 * Math.PI / 180; ctx.fillText('甲板入水', DX + Math.cos(a) * (R - 50), DY + Math.sin(a) * (R - 50)); } ctx.fillStyle = P.red; { const a = -Math.PI / 2 - 52 * Math.PI / 180; ctx.fillText('不可逆', DX + Math.cos(a) * (R - 50), DY + Math.sin(a) * (R - 50)); }
  // 水线 + 截面
  ctx.fillStyle = rgba('#1C3A44', .5); ctx.fillRect(X0 + 2, DY, W - X0, 230); ctx.strokeStyle = P.waterHi; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X0 + 2, DY); ctx.lineTo(W, DY); ctx.stroke();
  const hp = HULL.map(p => ds(xform(p, th, hv))); ctx.fillStyle = 'rgba(122,85,52,.35)'; ctx.strokeStyle = '#C9A57A'; ctx.lineWidth = 2.5; ctx.beginPath(); hp.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fill(); ctx.stroke();
  const sub = clipBelow(HULL.map(p => xform(p, th, hv))); if (sub.length > 2) { ctx.fillStyle = rgba(P.cyan, .18); ctx.beginPath(); sub.forEach((p, i) => { const q = ds(p); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill(); }
  const K = xform([0, 0], th, hv), dvec = [-Math.sin(th), Math.cos(th)]; let sM = 1.9; if (Math.abs(th) > .03) sM = clamp((F.B[0] - K[0]) / dvec[0], 0, 4);
  const Mw = [K[0] + dvec[0] * sM, K[1] + dvec[1] * sM], cl1 = ds(K), cl2 = ds([K[0] + dvec[0] * 3.4, K[1] + dvec[1] * 3.4]);
  ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(234,219,192,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cl1[0], cl1[1]); ctx.lineTo(cl2[0], cl2[1]); ctx.stroke(); ctx.setLineDash([]);
  { const a = -Math.PI / 2 - th; ctx.strokeStyle = '#F3EBDD'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(DX + Math.cos(a) * (R - 40), DY + Math.sin(a) * (R - 40)); ctx.lineTo(DX + Math.cos(a) * (R + 4), DY + Math.sin(a) * (R + 4)); ctx.stroke(); }
  const capd = lt > tC;
  if (!capd) {
    ctx.strokeStyle = rgba(P.red, .5); ctx.lineWidth = 2.5; ctx.beginPath(); for (let k = 0; k <= 100; k++) { const f2 = s4Frame(Math.max(0, lt - k / 20)), q = ds(f2.G); k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke();
    const gS = ds(F.G), bS = ds(F.B), mS = ds(Mw), gz = F.B[0] - F.G[0];
    ctx.strokeStyle = 'rgba(234,219,192,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bS[0], bS[1] + 40); ctx.lineTo(bS[0], gS[1] - 120); ctx.stroke(); ctx.beginPath(); ctx.moveTo(gS[0], gS[1] + 40); ctx.lineTo(gS[0], gS[1] - 60); ctx.stroke();
    ctx.strokeStyle = gz >= 0 ? P.green : P.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(gS[0], gS[1]); ctx.lineTo(bS[0], gS[1]); ctx.stroke();
    const dot = (p, c, t, dx) => { sunGlow(ctx, p[0], p[1], 26, c, .6); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, TAU); ctx.fill(); ctx.font = `600 22px ${F_SANS}`; ctx.fillStyle = c; ctx.textAlign = dx > 0 ? 'left' : 'right'; ctx.fillText(t, p[0] + dx, p[1] + 7); };
    dot(mS, P.gold, '稳心 M', 16); dot(bS, P.cyan, '浮心 B', 16); dot(gS, P.red, '重心 G', -16);
  }
  // 读数
  const deg = th * 180 / Math.PI, state = capd ? '倾覆' : Math.abs(deg) > 30 ? '危险' : Math.abs(deg) > 12 ? '警戒' : '稳定', sc = capd ? P.red : Math.abs(deg) > 30 ? P.red : Math.abs(deg) > 12 ? P.amber : P.green;
  ctx.textAlign = 'left'; ctx.font = `700 52px ${F_SANS}`; ctx.fillStyle = '#F3EBDD'; ctx.fillText(Math.min(180, Math.abs(deg)).toFixed(1) + '°', X0 + 50, 650); ctx.font = `500 22px ${F_SANS}`; ctx.fillStyle = rgba(P.ivory, .65); ctx.fillText('横倾角 θ', X0 + 50, 684);
  ctx.font = `700 44px ${F_SERIF}`; ctx.fillStyle = sc; ctx.textAlign = 'right'; ctx.fillText(state, W - 50, 650); ctx.font = `500 22px ${F_SANS}`; ctx.fillStyle = rgba(P.ivory, .65); ctx.fillText('状态', W - 50, 684);
  { const key = Math.floor(Math.min(lt, tC - .05) * 2); if (s4g.k !== key) { const F2 = s4Frame(key / 2), c = Math.cos(-F2.th), s = Math.sin(-F2.th), gx = F2.G[0], gy = F2.G[1] - F2.h; s4g.c = s4GZ([gx * c - gy * s, gx * s + gy * c]); s4g.k = key; } }
  const px0 = X0 + 60, px1 = W - 50, py0 = 720, py1 = 860, gzs = s4g.c, mx = .6;
  ctx.strokeStyle = 'rgba(234,219,192,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px0, py0); ctx.lineTo(px0, py1); ctx.lineTo(px1, py1); ctx.stroke(); const z0 = py0 + (py1 - py0) * .55; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(px0, z0); ctx.lineTo(px1, z0); ctx.stroke(); ctx.setLineDash([]);
  const gp = ([d, v]) => [px0 + d / 80 * (px1 - px0), z0 - clamp(v / mx, -1, 1) * (z0 - py0)];
  ctx.strokeStyle = P.gold; ctx.lineWidth = 2.5; ctx.beginPath(); gzs.forEach((q, i) => { const p = gp(q); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.stroke();
  for (let i = 1; i < gzs.length; i++) if (gzs[i - 1][1] > 0 && gzs[i][1] <= 0) { const p = gp(gzs[i]); ctx.fillStyle = P.red; ctx.beginPath(); ctx.arc(p[0], z0, 6, 0, TAU); ctx.fill(); ctx.font = `500 18px ${F_SANS}`; ctx.textAlign = 'center'; ctx.fillText('不可逆点', p[0], z0 - 14); break; }
  { const p = gp([clamp(Math.abs(deg), 0, 80), 0]); const q = gzs[Math.min(gzs.length - 1, Math.round(clamp(Math.abs(deg), 0, 80) / 4))]; const pp = gp(q); sunGlow(ctx, p[0], pp[1], 22, '#FFFFFF', .7); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p[0], pp[1], 5, 0, TAU); ctx.fill(); }
  ctx.font = `500 18px ${F_SANS}`; ctx.fillStyle = rgba(P.ivory, .6); ctx.textAlign = 'left'; ctx.fillText('复原力臂 GZ', px0 + 8, py0 + 4); ctx.textAlign = 'right'; ctx.fillText('θ 0°—80°', px1, py1 - 8);
  if (capd && lt - tC < .3) { ctx.strokeStyle = rgba(P.red, Math.floor((lt - tC) * 30 / 4) % 2 ? 0 : .9); ctx.lineWidth = 8; ctx.strokeRect(X0 + 6, 6, W - X0 - 12, H - 12); }
  finish(ctx, lt, .45, .05);
}
G.drawScene4 = drawScene4;
```

## 场景5 人群 / 场景6a 芦苇POV / 场景6b 羊皮纸 + 导出（s56.js）

```javascript

/* =====================================================================
   场景5 · 堤岸人群溃散（社会力 Boids 预计算 · 恐慌波 · 瓶颈踩踏 · 克制无血）
   0–4s 看客平静 → 4s 恐慌波自右向左扩散 → 瓶颈处拥挤热力暗绯 → 落水淡出
   ===================================================================== */
const S5 = { N: 1300, FR: 36 * 30, TP: 4 };
const s5yt = x => 300 + 18 * Math.sin(x * .004), s5yw = x => 640 - 150 * Math.exp(-Math.pow((x - 760) / 140, 2));
let s5 = null;
function s5Init() {
  const { N, FR } = S5, r = rng(20251024), X = new Float32Array(N), Y = new Float32Array(N), VX = new Float32Array(N), VY = new Float32Array(N), ST = new Uint8Array(N), FT = new Int32Array(N).fill(-1), SPD = new Float32Array(N);
  for (let i = 0; i < N; i++) { const x = 60 + r() * 1820; X[i] = x; Y[i] = lerp(s5yt(x) + 12, s5yw(x) - 12, r()); SPD[i] = 2.1 + r() * 1.5; }
  const PX = new Float32Array(N * FR), PY = new Float32Array(N * FR), PS = new Uint8Array(N * FR), VV = new Float32Array(N * FR);
  const CS = 10, GW = 200, GH = 80, head = new Int32Array(GW * GH), next = new Int32Array(N);
  for (let f = 0; f < FR; f++) {
    head.fill(-1); for (let i = 0; i < N; i++) { if (ST[i] >= 2) continue; const cx = clamp(Math.floor((X[i] + 100) / CS), 0, GW - 1), cy = clamp(Math.floor(Y[i] / CS), 0, GH - 1), c = cy * GW + cx; next[i] = head[c]; head[c] = i; }
    const front = 1750 - (f - S5.TP * 30) * 9;
    for (let i = 0; i < N; i++) {
      if (ST[i] === 2) { X[i] += .3; continue; } if (ST[i] === 3) continue;
      if (ST[i] === 0 && f > S5.TP * 30 && X[i] > front) ST[i] = 1;
      const yt = s5yt(X[i]), yw = s5yw(X[i]), ym = (yt + yw) / 2;
      let dx, dy; if (ST[i] === 0) { dx = .25 * (h1(i) - .3) + .1 * Math.sin(f * .02 + i); dy = .05 * Math.sin(f * .03 + i * 2); } else { dx = -SPD[i]; dy = (ym - Y[i]) * .004; }
      let fx = 0, fy = 0, pr = 0; const cx = clamp(Math.floor((X[i] + 100) / CS), 0, GW - 1), cy = clamp(Math.floor(Y[i] / CS), 0, GH - 1);
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const gx = cx + ox, gy = cy + oy; if (gx < 0 || gy < 0 || gx >= GW || gy >= GH) continue; for (let j = head[gy * GW + gx]; j >= 0; j = next[j]) { if (j === i) continue; const ex = X[i] - X[j], ey = Y[i] - Y[j], d2 = ex * ex + ey * ey; if (d2 < 81 && d2 > 1e-4) { const d = Math.sqrt(d2), k = (9 - d) / 9 * .9; fx += ex / d * k; fy += ey / d * k; pr += k; } } }
      if (Y[i] < yt + 6) fy += .35; if (Y[i] > yw - 6) fy -= .12;
      VX[i] += (dx - VX[i]) * .1 + fx; VY[i] += (dy - VY[i]) * .1 + fy; const sp = Math.hypot(VX[i], VY[i]); if (sp > 3.6) { VX[i] *= 3.6 / sp; VY[i] *= 3.6 / sp; }
      X[i] += VX[i]; Y[i] += VY[i];
      if (ST[i] === 1 && ((pr > 2.0 && Y[i] > yw - 12 && h2(i, f) < .08) || Y[i] > yw + 2)) { ST[i] = 2; FT[i] = f; }
      if (X[i] < -40) ST[i] = 3;
    }
    for (let i = 0; i < N; i++) { const k = f * N + i; PX[k] = X[i]; PY[k] = Y[i]; PS[k] = ST[i]; VV[k] = Math.hypot(VX[i], VY[i]); }
  }
  const bg = mkC(W, H), g = bg.getContext('2d');
  skyDusk(g, '#141A30', '#4A3450', '#B86A4A', 240); g.fillStyle = '#231C28'; g.beginPath(); g.moveTo(0, 240); for (let x = 0; x <= W; x += 30) g.lineTo(x, 226 - 10 * vn(x * .01, 3)); g.lineTo(W, 280); g.lineTo(0, 280); g.fill();
  g.fillStyle = '#1B2A30'; g.fillRect(0, 240, W, 60);
  g.fillStyle = '#4E3B2A'; g.beginPath(); g.moveTo(0, s5yt(0)); for (let x = 0; x <= W; x += 10) g.lineTo(x, s5yt(x)); for (let x = W; x >= 0; x -= 10) g.lineTo(x, s5yw(x)); g.closePath(); g.fill();
  const id = g.getImageData(0, 0, W, H), D = id.data; for (let y = 280; y < 700; y++) for (let x = 0; x < W; x++) { if (y < s5yt(x) || y > s5yw(x)) continue; const k = (y * W + x) * 4, n = fbm(x / 60, y / 30, 3) * .5 + h2(x, y) * .15; D[k] *= .8 + n; D[k + 1] *= .8 + n; D[k + 2] *= .8 + n; } g.putImageData(id, 0, 0);
  for (let x = 0; x < W; x += 6) { const y = s5yt(x), hh = 30 + h1(x) * 50; g.strokeStyle = h1(x * 3) > .5 ? '#1E2E24' : '#2A3A2C'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + 4); g.quadraticCurveTo(x + 4, y - hh * .5, x + 8 * (h1(x * 7) - .5), y - hh); g.stroke(); }
  return { PX, PY, PS, VV, FT, bg, heat: mkC(96, 54) };
}
function drawScene5(ctx, lt) {
  if (!s5) s5 = s5Init(); const S = s5, { N } = S5, f = clamp(Math.round(lt * 30), 0, S5.FR - 1), o = f * N, crim = .3 * sstep(S5.TP + 2, S5.TP + 14, lt);
  const push = 1 + .04 * eio(lt / 30); ctx.save(); ctx.translate(W / 2, 480); ctx.scale(push, push); ctx.translate(-W / 2, -480);
  ctx.drawImage(S.bg, 0, 0);
  const wg = ctx.createLinearGradient(0, 480, 0, H); wg.addColorStop(0, mixC('#2A4A54', P.crimson, crim)); wg.addColorStop(1, mixC('#0C1820', P.crimson, crim * 1.2)); ctx.fillStyle = wg;
  ctx.beginPath(); for (let x = 0; x <= W; x += 10) x ? ctx.lineTo(x, s5yw(x)) : ctx.moveTo(x, s5yw(x)); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  ctx.strokeStyle = 'rgba(170,210,220,.35)'; ctx.lineWidth = 2; ctx.beginPath(); for (let x = 0; x <= W; x += 10) { const y = s5yw(x) + 2 + Math.sin(x * .03 + lt * 2) * 1.5; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  for (let i = 0; i < 90; i++) { const y = 560 + h1(i) * 500, x = ((h1(i * 3) * W + lt * 15) % W); if (y > s5yw(x) + 8) { ctx.strokeStyle = 'rgba(150,195,205,.12)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40 + h1(i * 5) * 80, y); ctx.stroke(); } }
  // 落水者：涟漪 + 下沉淡出 + 漂浮头巾
  for (let i = 0; i < N; i++) { const ft = S.FT[i]; if (ft < 0 || ft > f) continue; const a = (f - ft) / 30, x = S.PX[o + i], y = S.PY[o + i];
    if (a < 2) { ctx.strokeStyle = `rgba(200,228,235,${.5 * (1 - a / 2)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(x, y + 4, 4 + a * 20, 1.5 + a * 6, 0, 0, TAU); ctx.stroke(); }
    if (a < 1.4) { ctx.fillStyle = `rgba(20,24,28,${.8 * (1 - a / 1.4)})`; ctx.beginPath(); ctx.ellipse(x, y + a * 6, 3, 5 - a * 2, 0, 0, TAU); ctx.fill(); }
    if (h1(i * 41) < .12) { ctx.fillStyle = 'rgba(233,220,196,.85)'; ctx.beginPath(); ctx.ellipse(x + a * 4, y + 10 + Math.sin(lt * 2 + i) * 1.5, 6, 2.2, 0, 0, TAU); ctx.fill(); } }
  // 拥挤热力
  { const hc = S.heat, hg = hc.getContext('2d'), im = hg.createImageData(96, 54), cnt = new Float32Array(96 * 54);
    for (let i = 0; i < N; i++) { if (S.PS[o + i] !== 1) continue; const gx = Math.floor(S.PX[o + i] / 20), gy = Math.floor(S.PY[o + i] / 20); if (gx >= 0 && gx < 96 && gy >= 0 && gy < 54) cnt[gy * 96 + gx]++; }
    for (let k = 0; k < cnt.length; k++) { const a = clamp((cnt[k] - 5) / 10, 0, 1) * .55; im.data[k * 4] = 120; im.data[k * 4 + 1] = 26; im.data[k * 4 + 2] = 30; im.data[k * 4 + 3] = a * 255; }
    hg.putImageData(im, 0, 0); ctx.save(); ctx.imageSmoothingEnabled = true; ctx.filter = 'blur(18px)'; ctx.drawImage(hc, 0, 0, W, H * 1.0); ctx.filter = 'none'; ctx.restore(); }
  // 人群（按 y 排序近似：分两遍）
  const robes = ['#EADBC0', '#D8C7A8', '#C9B08A', '#9E8A6A', '#B89A78'];
  for (let i = 0; i < N; i++) { const st = S.PS[o + i]; if (st >= 2) continue; const x = S.PX[o + i], y = S.PY[o + i], v = S.VV[o + i];
    const pv = f > 2 ? [S.PX[o - 2 * N + i], S.PY[o - 2 * N + i]] : [x, y], dx = x - pv[0], dy = y - pv[1];
    if (v > 1.2) { ctx.strokeStyle = `rgba(234,219,192,${clamp((v - 1.2) / 2.4) * .35})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dx * 4, y - dy * 4); ctx.stroke(); }
    const bob = st === 1 ? Math.abs(Math.sin(f * .55 + i)) * 2 : 0;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x + 2, y + 3, 5, 2.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = robes[i % 5]; ctx.beginPath(); ctx.ellipse(x, y - 5 - bob, 3.6, 6.5, st === 1 ? -.35 : 0, 0, TAU); ctx.fill();
    ctx.fillStyle = h1(i * 3) < .15 ? P.lapis : (h1(i * 5) < .5 ? '#F4ECDD' : '#3A2C22'); ctx.beginPath(); ctx.arc(x - (st === 1 ? 1.5 : 0), y - 12 - bob, 2.6, 0, TAU); ctx.fill(); }
  // 流向箭纹
  const fa = sstep(S5.TP, S5.TP + 2, lt) * .5;
  if (fa > 0) for (let k = 0; k < 40; k++) { const x = ((h1(k) * 2200 - lt * 220) % 2200 + 2200) % 2200 - 140, y = lerp(s5yt(x) + 30, s5yw(x) - 30, h1(k * 7)); ctx.strokeStyle = `rgba(255,190,150,${fa * .4})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 14, y - 10); ctx.lineTo(x, y); ctx.lineTo(x + 14, y + 10); ctx.stroke(); }
  ctx.restore();
  finish(ctx, lt, .55, .06);
}
G.drawScene5 = drawScene5;

/* =====================================================================
   场景6a · 希布尔芦苇第一视角（5 层视差 · 呼吸晃动 · 景深 · 15s 拨开芦苇）
   ===================================================================== */
const S6 = { T_PART: 15 };
let s6 = null;
function s6Init() {
  const layers = [{ n: 70, h: [380, 620], w: [8, 14], c: ['#2E4A3A', '#3E5A3A'], blur: 1.5, par: .6, y: 700 }, { n: 34, h: [600, 900], w: [14, 26], c: ['#22382C', '#2E4A3A'], blur: 0, par: 1, y: 1100 }, { n: 12, h: [900, 1250], w: [36, 60], c: ['#14201A', '#1A2A20'], blur: 7, par: 1.8, y: 1150 }];
  layers.forEach((L, li) => { L.bl = []; for (let i = 0; i < L.n; i++) { const r = k => h1(li * 1000 + i * 17 + k); L.bl.push({ x: r(1) * 2200 - 140, h: lerp(L.h[0], L.h[1], r(2)), w: lerp(L.w[0], L.w[1], r(3)), bend: (r(4) - .5) * 260, ph: r(5) * TAU, c: r(6) > .5 ? L.c[0] : L.c[1], part: Math.abs(r(1) * 2200 - 140 - 960) < 520 }); } });
  return { layers, bg: mkC(W, H), lay: mkC(W, H) };
}
function blade(ctx, b, y0, lt, extra) {
  const sway = Math.sin(lt * 1.1 + b.ph) * 14, bx = b.bend + sway + extra, tipX = b.x + bx, tipY = y0 - b.h;
  ctx.fillStyle = b.c; ctx.beginPath(); ctx.moveTo(b.x - b.w / 2, y0); ctx.quadraticCurveTo(b.x - b.w * .4 + bx * .35, y0 - b.h * .55, tipX, tipY); ctx.quadraticCurveTo(b.x + b.w * .4 + bx * .35, y0 - b.h * .55, b.x + b.w / 2, y0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,120,.10)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b.x, y0); ctx.quadraticCurveTo(b.x + bx * .35, y0 - b.h * .55, tipX, tipY); ctx.stroke();
}
function drawScene6a(ctx, lt) {
  if (!s6) s6 = s6Init(); const S = s6, pu = eio((lt - S6.T_PART) / .9), bx = Math.sin(lt * .9) * 2.5, by = Math.sin(lt * 1.3) * 1.8, rot = Math.sin(lt * .7) * .3 * Math.PI / 180;
  const g = S.bg.getContext('2d');
  skyDusk(g, '#20283E', '#7A5060', '#E39A62', 520); sunGlow(g, 1300, 470, 520, '#FFC88A', .6);
  g.fillStyle = '#2A2430'; g.beginPath(); g.moveTo(0, 500); for (let x = 0; x <= W; x += 30) g.lineTo(x, 492 - 14 * vn(x * .008, 1)); g.lineTo(W, 530); g.lineTo(0, 530); g.fill();
  waterBand(g, 520, H, lt, '#8A6A70', '#1A2A32');
  const u = clamp(lt / 20), drum = 1 + .012 * Math.max(0, Math.sin(lt * TAU * .75)) ** 8;
  for (let i = 2; i >= 0; i--) drawBarge(g, lerp(150, 980, u) - i * 260 * lerp(.25, .55, u), 560 + i * 4 + u * 40, lerp(.2, .48, u) * (1 - i * .12) * drum, lt, { phase: i * 1.7, rowers: 9, archers: 6, col: '#1E1618', rim: '#F0A070' });
  ctx.save(); ctx.translate(W / 2 + bx, H / 2 + by); ctx.rotate(rot); ctx.scale(1.03, 1.03); ctx.translate(-W / 2, -H / 2);
  ctx.filter = `blur(${lerp(3.5, 0, pu).toFixed(2)}px)`; ctx.drawImage(S.bg, 0, 0); ctx.filter = 'none';
  S.layers.forEach((L, li) => { const lg = S.lay.getContext('2d'); lg.clearRect(0, 0, W, H); lg.save(); lg.translate(bx * L.par, by * L.par);
    for (const b of L.bl) { let ex = 0; if (li >= 1 && b.part) ex = (b.x < 960 ? -1 : 1) * pu * (li === 2 ? 520 : 300); blade(lg, b, L.y, lt, ex); }
    lg.restore(); ctx.filter = L.blur ? `blur(${L.blur}px)` : 'none'; ctx.drawImage(S.lay, 0, 0); ctx.filter = 'none'; });
  // 拨开芦苇的手
  if (pu > 0) for (const sd of [-1, 1]) { const hx2 = 960 + sd * lerp(260, 620, pu), hy = lerp(1250, 900, eob(clamp((lt - S6.T_PART + .2) / .8))); ctx.save(); ctx.translate(hx2, hy); ctx.scale(sd, 1); ctx.rotate(-.5);
    ctx.fillStyle = '#0B0908'; ctx.beginPath(); ctx.ellipse(0, 60, 70, 95, 0, 0, TAU); ctx.fill(); ctx.fillRect(-60, 60, 120, 300);
    for (let k = 0; k < 4; k++) taper(ctx, [-45 + k * 30, 0], [-55 + k * 34, -95 + Math.abs(k - 1.5) * 18], 30, 22);
    taper(ctx, [60, 60], [120, 0], 32, 24); ctx.strokeStyle = 'rgba(240,160,100,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 60, 70, 95, 0, -1.2, .3); ctx.stroke(); ctx.restore(); }
  ctx.restore();
  // 心跳暗角 + 前景泥水反光
  const hb = Math.pow(Math.max(0, Math.sin(lt * TAU * 1.1)), 12) * .15; vignette(ctx, .62 + hb);
  ctx.fillStyle = 'rgba(255,170,100,.05)'; for (let i = 0; i < 20; i++) ctx.fillRect(h1(i) * W, 1040 + h1(i * 3) * 30, 80 + h1(i * 5) * 160, 2);
  { const a = win(lt, 2, 9, .8); if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = P.ember; ctx.fillRect(120, 752, 4, 100); ctx.font = `700 52px ${F_SERIF}`; ctx.fillStyle = '#F3EBDD'; ctx.textAlign = 'left'; ctx.shadowColor = '#000'; ctx.shadowBlur = 10; ctx.fillText('希布尔·伊本·萨利姆', 142, 800); ctx.font = `500 28px ${F_SANS}`; ctx.fillStyle = P.gold; ctx.fillText('本战亲历者之一 · 第一视角', 142, 842); ctx.restore(); } }
  stamp(ctx, 1760, 80, '推演 · 视角重建', 'spec', 26, win(lt, 1, 20));
  grain(ctx, lt, .07);
}
G.drawScene6a = drawScene6a;

/* =====================================================================
   场景6b · 塔巴里墨迹划改「可憎之人」（羊皮纸 · 芦苇笔 · 从右往左书写 · 叙事手法印章）
   0.5 卷名 → 2.0–2.6 划改 → 2.6 墨滴 → 3.0–4.4 写下 الخبيث → 4.8 中文释义 → 5.5 印章
   ===================================================================== */
let s6b = null;
function s6bInit() {
  const c = mkC(960, 540), g = c.getContext('2d'), im = g.createImageData(960, 540), D = im.data;
  for (let y = 0; y < 540; y++) for (let x = 0; x < 960; x++) { const n = fbm(x / 120, y / 120, 5), sp = fbm(x / 22 + 40, y / 22, 3), fib = h2(x, y >> 1) * .06, vg = Math.hypot((x - 480) / 520, (y - 270) / 330);
    const k = (y * 960 + x) * 4, t = clamp(.85 + n * .25 - (sp > .68 ? (sp - .68) * 1.4 : 0) + fib - vg * vg * .45, 0, 1.15);
    D[k] = 232 * t; D[k + 1] = 214 * t; D[k + 2] = 176 * t * .97; D[k + 3] = 255; }
  g.putImageData(im, 0, 0); return { parch: c };
}
function drawScene6b(ctx, lt) {
  if (!s6b) s6b = s6bInit(); const zoom = 1 + .06 * eio(lt / 9);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2);
  ctx.imageSmoothingEnabled = true; ctx.drawImage(s6b.parch, 0, 0, W, H);
  ctx.strokeStyle = rgba(P.ink, .55); ctx.lineWidth = 2; ctx.strokeRect(150, 110, 1620, 760); ctx.lineWidth = 1; ctx.strokeRect(162, 122, 1596, 736);
  ctx.save(); ctx.globalAlpha = sstep(.3, 1.2, lt); ctx.font = `500 40px ${F_AR}`; ctx.fillStyle = rgba(P.ink, .7); ctx.textAlign = 'right'; ctx.direction = 'rtl'; ctx.fillText('تاريخ الرسل والملوك', 1700, 190); ctx.restore();
  ctx.save(); ctx.globalAlpha = sstep(.5, 1.4, lt) * .75; ctx.font = `600 30px ${F_SERIF}`; ctx.fillStyle = P.ink; ctx.textAlign = 'center'; const vt = '塔巴里·历代先知与帝王史·卷三十六'; for (let i = 0; i < vt.length; i++) ctx.fillText(vt[i], 240, 190 + i * 38); ctx.restore();
  // 第一行：阿里之名
  ctx.save(); ctx.font = `700 120px ${F_AR}`; ctx.direction = 'rtl'; ctx.textAlign = 'right'; const n1 = 'علي بن محمد', w1 = ctx.measureText(n1).width; ctx.fillStyle = P.ink; ctx.globalAlpha = .92; ctx.fillText(n1, 1600, 420); ctx.restore();
  // 划改（右→左，手绘抖动）
  const sp = eio((lt - 2.0) / .6), sx0 = 1620, sx1 = 1600 - w1 - 30, pts = []; for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push([lerp(sx0, sx1, u), 385 + (vn(u * 6, 7) - .5) * 14 + u * 8]); }
  let pen = null;
  if (sp > 0) { ctx.save(); ctx.strokeStyle = P.ink; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const n = Math.max(1, Math.floor(sp * 40));
    for (let pass = 0; pass < 2; pass++) { ctx.lineWidth = pass ? 7 : 12; ctx.globalAlpha = pass ? .95 : .25; ctx.beginPath(); for (let k = 0; k <= n; k++) { const p = pts[k]; k ? ctx.lineTo(p[0], p[1] + pass * 2) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); }
    ctx.restore(); if (sp < 1) pen = pts[n]; }
  { const a = lt - 2.6; if (a > 0) { const r = 26 * eoe(a / .4), p = pts[40]; ctx.fillStyle = P.ink; ctx.beginPath(); for (let k = 0; k <= 24; k++) { const an = k / 24 * TAU, rr2 = r * (.75 + .5 * vn(Math.cos(an) * 2 + 9, Math.sin(an) * 2)); k ? ctx.lineTo(p[0] - 10 + Math.cos(an) * rr2, p[1] + 26 + Math.sin(an) * rr2) : ctx.moveTo(p[0] - 10 + rr2, p[1] + 26); } ctx.closePath(); ctx.fill(); } }
  // 第二行：al-khabīth 从右往左浮现 + 墨晕
  const rp = clamp((lt - 3.0) / 1.4); if (rp > 0) { ctx.save(); ctx.font = `700 160px ${F_AR}`; ctx.direction = 'rtl'; ctx.textAlign = 'right'; const n2 = 'الخبيث', w2 = ctx.measureText(n2).width, xr = 1600, front = xr - w2 * rp;
    ctx.beginPath(); ctx.rect(front - 6, 440, xr - front + 40, 260); ctx.clip();
    ctx.shadowColor = 'rgba(42,29,20,.55)'; ctx.shadowBlur = 10 * (1 - rp) + 3; ctx.fillStyle = P.ink; ctx.fillText(n2, xr, 640); ctx.shadowBlur = 0; ctx.fillText(n2, xr, 640); ctx.restore();
    if (rp < 1) { pen = [front, 600 + Math.sin(lt * 18) * 20]; for (let k = 0; k < 8; k++) { ctx.fillStyle = rgba(P.ink, .5 * h2(k, Math.floor(lt * 30))); ctx.beginPath(); ctx.arc(front + (h2(k, 3) - .5) * 20, 520 + h2(k, 9) * 140, 1 + h2(k, 5) * 3, 0, TAU); ctx.fill(); } } }
  // 芦苇笔
  if (pen) { ctx.save(); ctx.translate(pen[0], pen[1]); ctx.rotate(-.75); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(20, 18, 340, 14); ctx.fillStyle = '#6B4A2E'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(40, -9); ctx.lineTo(380, -12); ctx.lineTo(380, 12); ctx.lineTo(40, 9); ctx.closePath(); ctx.fill(); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, -6); ctx.lineTo(26, 6); ctx.fill(); ctx.restore(); }
  // 中文释义 + 印章
  { const a = sstep(4.8, 5.6, lt); if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.font = `900 76px ${F_SERIF}`; ctx.fillStyle = P.ink; ctx.textAlign = 'right'; ctx.fillText('可憎之人', 1600, 790); ctx.font = `italic 500 30px ${F_SERIF}`; ctx.fillStyle = rgba(P.ink, .75); ctx.fillText('al-khabīth', 1240, 788); ctx.restore(); stamp(ctx, 1660, 770, '贬', 'fact', 40, a); } }
  stamp(ctx, 470, 740, '叙事手法', 'device', 36, sstep(5.5, 6.1, lt));
  { const a = sstep(5.8, 6.5, lt); if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.font = `500 22px ${F_SANS}`; ctx.fillStyle = rgba(P.ink, .8); ctx.textAlign = 'center'; ctx.fillText('塔巴里全书皆以此称之 · 划改为视觉隐喻', 470, 810); ctx.restore(); } }
  ctx.restore();
  // 油灯光
  const fl = .9 + .1 * vn(lt * 3, 1); const lg = ctx.createRadialGradient(260, 140, 0, 260, 140, 1500); lg.addColorStop(0, `rgba(255,170,80,${.22 * fl})`); lg.addColorStop(.5, 'rgba(255,140,60,.06)'); lg.addColorStop(1, 'rgba(0,0,0,.35)');
  ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
  finish(ctx, lt, .6, .05);
}
G.drawScene6b = drawScene6b;
G.ZJ = { W, H, P, POSE, figure, fig, drawBarge, stamp, get S4_CAPSIZE_T() { if (!s4sim) s4sim = s4Sim(); return s4sim.tCap; }, S1, S5, S6 };
})(typeof window !== 'undefined' ? window : globalThis);
```
</content>
</page>