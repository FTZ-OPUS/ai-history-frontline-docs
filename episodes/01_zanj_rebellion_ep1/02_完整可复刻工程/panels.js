const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const stage = document.getElementById('stage');
const el = (tag, cls, parent, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html !== undefined) e.innerHTML = html;
  (parent || stage).appendChild(e);
  return e;
};

function mkChar(parent, src, x, h = 970, flip = false) {
  const c = el('div', 'char', parent);
  c.style.left = x + 'px';
  c.style.height = h + 'px';
  c.innerHTML = `<img src="img/${src}_cut2.png"><img class="wind" src="img/${src}_cut2.png">`;
  c.flip = flip;
  return c;
}

function bolt(seed, x0 = 960) {
  let s = seed;
  const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    pts.push([x0 + (r() - 0.5) * 145 + (i % 2 ? 52 : -52) * r(), (i / 14) * 1080]);
  }
  pts[0][1] = -20; pts[14][1] = 1100;
  return pts;
}

function VS(cfg) {
  const sc = el('div', 'scene');
  sc.cfg = cfg;
  const pts = bolt(cfg.seed);
  const L = el('div', 'half', sc), R = el('div', 'half', sc);
  L.style.clipPath = `polygon(0 0,${pts.map(p => p[0] + 'px ' + p[1] + 'px').join(',')},0 1080px)`;
  R.style.clipPath = `polygon(1920px 0,${pts.map(p => p[0] + 'px ' + p[1] + 'px').join(',')},1920px 1080px)`;

  for (const [H, side] of [[L, 'l'], [R, 'r']]) {
    const bg = el('div', 'bg', H);
    bg.style.backgroundImage = `url(img/${cfg.bg})`;
    bg.style.filter = side === 'l' ? 'brightness(0.72) saturate(1.12)' : 'brightness(0.60) saturate(1.18)';
    const t = el('div', 'tint', H);
    t.style.background = side === 'l'
      ? `linear-gradient(90deg, ${cfg.lc}70, transparent 68%)`
      : `linear-gradient(270deg, ${cfg.rc}80, transparent 68%)`;
    t.style.mixBlendMode = 'overlay';
    const t2 = el('div', 'tint', H);
    t2.style.background = 'linear-gradient(to top, rgba(0,0,0,0.88), transparent 44%)';
    H.bg = bg; H.chars = [];
  }

  L.chars.push(mkChar(L, cfg.l, cfg.lx ?? 115, 980, false));
  R.chars.push(mkChar(R, cfg.r, cfg.rx ?? 1070, 980, false));

  const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  sv.setAttribute('width', 1920); sv.setAttribute('height', 1080);
  sv.style.position = 'absolute'; sv.style.left = 0; sv.style.top = 0;
  sc.appendChild(sv);
  const d = 'M' + pts.map(p => p.join(',')).join(' L');
  sv.innerHTML = `<path d="${d}" stroke="#fff" stroke-width="6" fill="none" style="filter:drop-shadow(0 0 10px #fff) drop-shadow(0 0 28px ${cfg.boltc}) drop-shadow(0 0 56px ${cfg.boltc})"/>`;

  const vs = el('div', 'vs', sc, cfg.symbol || 'VS');
  if (cfg.symbolSize) vs.style.fontSize = cfg.symbolSize + 'px';
  const pl = el('div', 'plate', sc, `<div class="bar" style="background:${cfg.lc};color:${cfg.lc}"></div><div class="nm">${cfg.ln}</div><div class="sb">${cfg.ls}</div>`);
  pl.style.left = '72px';
  const pr = el('div', 'plate right', sc, `<div class="bar" style="background:${cfg.rc};color:${cfg.rc};margin-left:auto"></div><div class="nm">${cfg.rn}</div><div class="sb">${cfg.rs}</div>`);
  pr.style.right = '72px';
  const tag = el('div', 'tag', sc, `<span>${cfg.tag}</span>`);
  let extraEl = null;
  if (cfg.extraHtml) {
    extraEl = el('div', '', sc, cfg.extraHtml);
    extraEl.style.position = 'absolute'; extraEl.style.inset = '0'; extraEl.style.pointerEvents = 'none';
  }

  sc.update = (t) => {
    const u = t - cfg.t0, D = cfg.t1 - cfg.t0;
    const slide = 1 - Math.pow(1 - clamp(u / 0.72, 0, 1), 3);
    const freeze = cfg.freeze - cfg.t0;
    const uu = Math.min(u, freeze) + Math.max(0, u - freeze) * 0.14;
    const out = sst(D - 0.45, D, u);

    L.style.transform = `translateX(${-(1 - slide) * 980 - out * 1100}px)`;
    R.style.transform = `translateX(${(1 - slide) * 980 + out * 1100}px)`;
    const drift = uu * 8;
    L.bg.style.transform = `translateX(${drift * 0.35}px) scale(1.06)`;
    R.bg.style.transform = `translateX(${-drift * 0.35}px) scale(1.06)`;

    L.chars.forEach(c => {
      c.style.transform = `translateX(${drift}px) scale(${1 + uu * 0.004})`;
      c.style.filter = `blur(${(1 - slide) * 10}px) brightness(1.04)`;
    });
    R.chars.forEach(c => {
      c.style.transform = `translateX(${-drift}px) scale(${1 + uu * 0.004})`;
      c.style.filter = `blur(${(1 - slide) * 10}px)`;
    });

    const hit = clamp((u - 0.72) / 0.25, 0, 1);
    const vsS = u < 0.72 ? 0 : 1 + 1.8 * Math.pow(1 - hit, 3);
    vs.style.opacity = u < 0.72 ? 0 : (1 - out) * (cfg.hideVsAfter ? (1 - sst(cfg.hideVsAfter - cfg.t0, cfg.hideVsAfter - cfg.t0 + 0.5, u)) : 1);
    vs.style.transform = `scale(${vsS}) rotate(-5deg)`;
    sv.style.opacity = (u < 0.68 ? 0 : (0.78 + 0.22 * Math.sin(u * 43) * Math.sin(u * 15))) * (1 - out);

    pl.style.opacity = sst(0.92, 1.45, u) * (1 - out);
    pr.style.opacity = sst(1.02, 1.55, u) * (1 - out);
    pl.style.transform = `translateX(${(1 - sst(0.92, 1.45, u)) * -70}px)`;
    pr.style.transform = `translateX(${(1 - sst(1.02, 1.55, u)) * 70}px)`;
    tag.style.opacity = sst(0.25, 0.85, u) * (1 - out);

    let extraShake = 0, extraFlash = 0;
    if (cfg.whipAt) {
      const wt = t - cfg.whipAt;
      if (wt >= 0) {
        extraShake = Math.exp(-wt * 4.5) * 34;
        extraFlash = Math.exp(-wt * 9.0) * 0.92;
      }
    }
    if (cfg.stampAt) {
      const st = t - cfg.stampAt;
      if (st >= 0) {
        extraShake = Math.max(extraShake, Math.exp(-st * 4.8) * 26);
        extraFlash = Math.max(extraFlash, Math.exp(-st * 9.0) * 0.68);
      }
    }
    if (cfg.onExtra && extraEl) cfg.onExtra(extraEl, t, u, out);

    const fz = u > freeze ? Math.exp(-(u - freeze) * 5) : 0;
    return {
      shake: (u > 0.72 ? Math.exp(-(u - 0.72) * 4.5) * 18 : 0) + fz * 14 + extraShake,
      flash: (u < 0.18 ? (1 - u / 0.18) * 0.50 : 0) + (u > 0.72 ? Math.exp(-(u - 0.72) * 8) * 0.62 : 0) + fz * 0.42 + extraFlash,
      emb: cfg.emb ?? 1.0,
      dust: cfg.dust ?? 0.85,
      sand: cfg.sand ?? 0,
      black: sst(D - 0.40, D, u) * 0.90
    };
  };
  return sc;
}

const SC = [];

// 1. P0a (0.00 -> 7.60s): Upgraded Cold Open Hook
{
  const sc = el('div', 'scene'); sc.cfg = { t0: 0.0, t1: 7.60 };
  const bg = el('div', 'bg', sc);
  bg.style.backgroundImage = 'url(img/bg_marsh_uprising.jpg)';
  bg.style.filter = 'brightness(0.42) contrast(1.20) saturate(0.84)';
  const tn = el('div', 'tint', sc);
  tn.style.background = 'linear-gradient(90deg, rgba(6,6,10,0.92) 0%, rgba(12,6,4,0.42) 55%, rgba(6,6,10,0.82) 100%), linear-gradient(to top, rgba(0,0,0,0.90), transparent 36%)';
  const ch = mkChar(sc, 'ali_rebel', 1110, 960);
  const tag = el('div', 'tag', sc, '<span>公 元 863 — 869 · 阿 拔 斯 帝 国 危 机</span>');
  const title = el('div', 'big', sc, '四败 · 死牢 · 一成');
  title.style.top = '246px'; title.style.left = '96px'; title.style.width = '1060px'; title.style.textAlign = 'left';
  title.style.fontSize = '88px'; title.style.letterSpacing = '10px'; title.style.color = '#ffd58c'; title.style.whiteSpace = 'nowrap';
  const sub = el('div', 'big subline', sc, '四次惨败、锁进死牢，却凭一张嘴脱身并点燃赞吉烈火');
  sub.style.top = '382px'; sub.style.left = '102px'; sub.style.width = '1020px'; sub.style.textAlign = 'left';
  sub.style.fontSize = '30px'; sub.style.letterSpacing = '4px';

  sc.update = (t) => {
    const u = t, D = 7.60;
    bg.style.transform = `scale(${1.04 + u * 0.008}) translateX(${-u * 2.5}px)`;
    ch.style.transform = `translateX(${(1 - sst(0, 1.3, u)) * 60 - u * 2.2}px) scale(${1 + u * 0.004})`;
    const fo = 1 - sst(D - 0.45, D - 0.05, u);
    tag.style.opacity = sst(0.3, 1.0, u) * fo;
    title.style.opacity = sst(0.55, 1.3, u) * fo;
    title.style.transform = `translateY(${(1 - sst(0.55, 1.3, u)) * 22}px)`;
    sub.style.opacity = sst(1.35, 2.2, u) * fo;
    return {
      shake: u < 0.7 ? Math.exp(-u * 6) * 14 : 0,
      flash: u < 0.30 ? Math.exp(-u * 9) * 0.5 : 0,
      emb: 1.0, dust: 0.7,
      black: (1 - sst(0, 0.55, u)) + sst(D - 0.3, D, u) * 0.90
    };
  };
  SC.push(sc);
}

// 2. P0p (19.60 -> 34.00s): NEW Cold Open Wasit Prison Silver-Tongue Teaser (hits right after beat drop @19.03s!)
SC.push(VS({
  t0: 19.60, t1: 34.00, freeze: 26.80, stampAt: 30.80, seed: 29,
  symbol: '死 牢', symbolSize: 136, hideVsAfter: 26.5,
  bg: 'bg_wasit_prison.jpg',
  l: 'ali_poet', r: 'abbasid_lord', lx: 115, rx: 1095,
  lc: '#f2b046', rc: '#3b9eff', boltc: '#ffbe55',
  ln: '阿里 · 铁链死囚', ls: '妻儿下狱 · 却无半分求饶',
  rn: '瓦西特总督', rs: '握生杀大权 · 偏被一言说动',
  tag: '868 年 · 传 奇 脱 险 绝 境 逆 袭',
  emb: 0.25, dust: 1.0,
  extraHtml: `
    <div class="oath-box" id="p0pq" style="top:156px;border-color:#f0b24a;font-size:36px">凭一张利嘴 · 公堂之上硬生生说动总督放人</div>
    <div class="stamp-big" id="p0ps" style="top:56%;border-color:#ffaa2c;color:#ffe69c;font-size:84px;transform:translate(-50%,-50%) rotate(-7deg)">当堂 · 解链</div>
  `,
  onExtra: (ex, t, u, out) => {
    const q = ex.querySelector('#p0pq');
    q.style.opacity = sst(26.9, 27.6, t) * (1 - out);
    const st = ex.querySelector('#p0ps');
    const dt = t - 30.80;
    st.style.opacity = dt < 0 ? 0 : (1 - out);
    const scS = dt < 0 ? 2 : 1 + 1.05 * Math.pow(1 - clamp(dt / 0.22, 0, 1), 3);
    st.style.transform = `translate(-50%,-50%) rotate(-7deg) scale(${scS})`;
  }
}));

// 3. P0b (34.00 -> 51.90s): Marshland Epiphany -> Raising the Fist -> Epic Title Slam!
{
  const sc = el('div', 'scene'); sc.cfg = { t0: 34.00, t1: 51.90 };
  const bg = el('div', 'bg', sc);
  bg.style.backgroundImage = 'url(img/bg_marsh_uprising.jpg)';
  const tn = el('div', 'tint', sc);
  tn.style.background = 'linear-gradient(to bottom, rgba(6,4,4,0.68) 0%, transparent 26%, transparent 64%, rgba(4,4,6,0.92) 100%)';

  const epi = el('div', 'big', sc, '只有一无所有、被踩进泥里的人');
  epi.style.top = '390px'; epi.style.fontSize = '58px'; epi.style.letterSpacing = '12px'; epi.style.color = '#ffdfb0';
  const epi2 = el('div', 'big subline', sc, '才愿意拿命，去换一场掀桌子的大火');
  epi2.style.top = '482px'; epi2.style.fontSize = '30px'; epi2.style.letterSpacing = '8px';

  const tag = el('div', 'tag', sc, '<span>869 年 九 月 · 巴 士 拉 城 外 盐 碱 沼 泽</span>');
  tag.style.top = '32px';
  const title = el('div', 'big', sc, '赞 吉 之 主');
  title.style.top = '188px'; title.style.fontSize = '126px'; title.style.letterSpacing = '28px'; title.style.color = '#ffe29c';
  title.style.textShadow = '0 5px 0 #5c1606, 0 8px 34px #000, 0 0 70px rgba(255,95,20,0.72)';
  const sub = el('div', 'big subline', sc, '第一集：四败一成 · 死牢舌辩 · 沼泽星火（863—869）');
  sub.style.top = '352px'; sub.style.fontSize = '29px'; sub.style.letterSpacing = '6px'; sub.style.color = '#ffe2d0';
  sub.style.textShadow = '0 2px 14px #000, 0 0 28px rgba(0,0,0,0.95), 0 0 42px rgba(0,0,0,0.9)';

  sc.update = (t) => {
    const u = t - 34.00, D = 17.90;
    const isBlaze = sst(6.8, 8.4, u); // ignites around t=41.3s when L07 starts!
    bg.style.transform = `scale(${1.02 + u * 0.005}) translateY(${(1 - isBlaze) * 18}px)`;
    bg.style.filter = `brightness(${0.30 + 0.72 * isBlaze}) contrast(1.12) saturate(${0.75 + 0.45 * isBlaze})`;

    epi.style.opacity = sst(0.5, 1.4, u) * (1 - sst(6.0, 6.8, u));
    epi2.style.opacity = sst(1.8, 2.7, u) * (1 - sst(6.0, 6.8, u));

    const hitT = t - 46.39; // Title slams on L08 "就此点燃!"
    const slam = hitT < 0 ? 0 : 1 + 1.15 * Math.pow(1 - clamp(hitT / 0.28, 0, 1), 3);
    const fo = 1 - sst(D - 1.1, D - 0.15, u);
    tag.style.opacity = sst(7.2, 8.2, u) * fo;
    title.style.opacity = hitT < 0 ? 0 : fo;
    title.style.transform = `scale(${slam})`;
    sub.style.opacity = hitT < 0.25 ? 0 : sst(0.25, 0.9, hitT) * fo;

    return {
      shake: hitT >= 0 && hitT < 0.9 ? Math.exp(-hitT * 4.2) * 28 : 0,
      flash: hitT >= 0 && hitT < 0.45 ? Math.exp(-hitT * 8.0) * 0.78 : (u > 7.0 && u < 7.6 ? (u - 7.0) * 0.3 : 0),
      emb: 0.6 + 1.0 * isBlaze,
      dust: 0.9,
      black: (1 - sst(0, 0.35, u)) * 0.85 + sst(D - 0.65, D, u)
    };
  };
  SC.push(sc);
}

// 4. P1 (98.60 -> 126.10s): Samarra Court Poet Rejection (Ali Poet VS Abbasid Lord)
SC.push(VS({
  t0: 98.60, t1: 126.10, freeze: 120.22, seed: 17,
  symbol: '折 笔', symbolSize: 132, hideVsAfter: 116.5,
  bg: 'bg_samarra_court.jpg',
  l: 'ali_poet', r: 'abbasid_lord', lx: 115, rx: 1095,
  lc: '#f2b046', rc: '#3b9eff', boltc: '#ffbe55',
  ln: '阿里 · 失意诗人', ls: '雷伊才子 · 颂诗换来几枚施舍银币',
  rn: '阿拔斯权贵', rs: '突厥近卫操弄皇权 · 金玉其外',
  tag: '公 元 860 年 代 · 萨 马 拉 宫 廷',
  extraHtml: `<div class="oath-box" id="p1quote" style="top:392px;border-color:#f0b24a">写诗跪不出前程 · 就改写帝国规矩</div>`,
  onExtra: (ex, t, u, out) => {
    const q = ex.querySelector('#p1quote');
    q.style.opacity = sst(116.6, 117.8, t) * (1 - out);
  }
}));

// 5. P2 (176.70 -> 197.70s): Desert Sandstorm Betrayal
{
  const sc = el('div', 'scene'); sc.cfg = { t0: 176.70, t1: 197.70 };
  const bg = el('div', 'bg', sc);
  bg.style.backgroundImage = 'url(img/bg_desert_retreat.jpg), linear-gradient(160deg, #5d2b16 0%, #9b4f21 48%, #21100a 100%)';
  bg.style.filter = 'brightness(0.76) contrast(1.12) saturate(1.18)';
  const tn = el('div', 'tint', sc);
  tn.style.background = 'linear-gradient(90deg, rgba(16,6,3,0.84) 0%, rgba(28,12,4,0.22) 55%, rgba(16,6,3,0.78) 100%), linear-gradient(to top, rgba(0,0,0,0.88), transparent 40%)';
  const ch = mkChar(sc, 'ali_poet', 160, 930);
  const tag = el('div', 'tag', sc, '<span>第 二 次 惨 败 · 阿 拉 伯 荒 漠</span>');
  const title = el('div', 'big', sc, '部 落 散 伙');
  title.style.top = '230px'; title.style.left = '860px'; title.style.width = '900px'; title.style.textAlign = 'left';
  title.style.fontSize = '92px'; title.style.letterSpacing = '16px'; title.style.color = '#ffc990';
  const sub = el('div', 'big subline', sc, '有肉就聚，管严就掀桌 · 沙漠的刀砍不断哈里发的铁锁');
  sub.style.top = '360px'; sub.style.left = '865px'; sub.style.width = '900px'; sub.style.textAlign = 'left';
  sub.style.fontSize = '28px'; sub.style.letterSpacing = '4px';

  sc.update = (t) => {
    const u = t - 176.70, D = 21.0;
    bg.style.transform = `scale(${1.04 + u * 0.004}) translateX(${-u * 2.2}px)`;
    ch.style.transform = `translateX(${u * 1.5}px)`;
    ch.style.filter = 'brightness(0.78) sepia(0.28) contrast(1.12)';
    const fo = 1 - sst(D - 0.8, D - 0.1, u);
    tag.style.opacity = sst(0.4, 1.2, u) * fo;
    title.style.opacity = sst(0.9, 1.8, u) * fo;
    sub.style.opacity = sst(2.2, 3.3, u) * fo;
    return {
      shake: u > 4.6 && u < 5.4 ? Math.exp(-(u - 4.6) * 5) * 14 : 0,
      flash: u < 0.25 ? (1 - u / 0.25) * 0.35 : 0,
      emb: 0.35, dust: 1.0, sand: 1.0,
      black: (1 - sst(0, 0.45, u)) * 0.85 + sst(D - 0.55, D, u)
    };
  };
  SC.push(sc);
}

// 6. P3a (221.50 -> 243.80s): 4th Revolt — Abbad Mosque Dead Silence + Family Arrested!
{
  const sc = el('div', 'scene'); sc.cfg = { t0: 221.50, t1: 243.80 };
  const bg = el('div', 'bg', sc);
  bg.style.backgroundImage = 'url(img/bg_basra_mosque.jpg), linear-gradient(180deg, #1b1714 0%, #3d2a1b 55%, #0c0d12 100%)';
  bg.style.filter = 'brightness(0.68) contrast(1.14)';
  const tn = el('div', 'tint', sc);
  tn.style.background = 'linear-gradient(90deg, rgba(6,8,14,0.88) 0%, rgba(0,0,0,0.22) 55%, rgba(16,8,6,0.78) 100%), linear-gradient(to top, rgba(0,0,0,0.90), transparent 40%)';
  const ch = mkChar(sc, 'ali_poet', 120, 940);
  const tag = el('div', 'tag', sc, '<span>868 年 · 巴 士 拉 阿 巴 德 清 真 寺</span>');
  const title = el('div', 'big', sc, '破 釜 沉 舟');
  title.style.top = '200px'; title.style.left = '860px'; title.style.width = '920px'; title.style.textAlign = 'left';
  title.style.fontSize = '88px'; title.style.letterSpacing = '14px'; title.style.color = '#f5dc9c';
  const sub = el('div', 'big subline', sc, '老兄弟登台呐喊起义 · 换来满堂死寂与全城搜捕');
  sub.style.top = '325px'; sub.style.left = '866px'; sub.style.width = '920px'; sub.style.textAlign = 'left';
  sub.style.fontSize = '28px'; sub.style.letterSpacing = '4px';
  const stamp = el('div', 'stamp-big', sc, '第四败 · 死寂');
  stamp.style.left = '63%'; stamp.style.top = '45%'; stamp.style.fontSize = '84px';
  const famPill = el('div', 'oath-box', sc, '总督伊本·拉贾下令搜捕：妻儿与怀孕侍女悉数入狱');
  famPill.style.top = '660px'; famPill.style.left = '63%'; famPill.style.fontSize = '28px'; famPill.style.letterSpacing = '4px';
  famPill.style.padding = '12px 34px'; famPill.style.borderColor = '#ff5242';

  sc.update = (t) => {
    const u = t - 221.50, D = 22.30;
    const hitT = t - 235.04;
    bg.style.transform = `scale(${1.03 + u * 0.004})`;
    ch.style.filter = `brightness(${hitT > 0 ? 0.50 : 0.88}) saturate(${hitT > 0 ? 0.58 : 1.0})`;
    const fo = 1 - sst(D - 0.7, D - 0.1, u);
    tag.style.opacity = sst(0.3, 1.1, u) * fo;
    title.style.opacity = sst(0.7, 1.5, u) * (1 - sst(12.6, 13.3, u));
    sub.style.opacity = sst(1.6, 2.5, u) * (1 - sst(12.6, 13.3, u));
    stamp.style.opacity = hitT < 0 ? 0 : fo;
    const scS = hitT < 0 ? 2 : 1 + 1.1 * Math.pow(1 - clamp(hitT / 0.22, 0, 1), 3);
    stamp.style.transform = `translate(-50%,-50%) rotate(-9deg) scale(${scS})`;
    famPill.style.opacity = sst(237.4, 238.2, t) * fo;
    return {
      shake: hitT >= 0 && hitT < 0.7 ? Math.exp(-hitT * 5) * 24 : 0,
      flash: hitT >= 0 && hitT < 0.35 ? Math.exp(-hitT * 9) * 0.65 : 0,
      emb: 0.4, dust: 0.8,
      black: (1 - sst(0, 0.4, u)) * 0.85 + sst(D - 0.45, D, u)
    };
  };
  SC.push(sc);
}

// 7. P3b (257.60 -> 270.90s): Wasit Dungeon Part 1 — Calm in Chains!
{
  const sc = el('div', 'scene'); sc.cfg = { t0: 257.60, t1: 270.90 };
  const bg = el('div', 'bg', sc);
  bg.style.backgroundImage = 'url(img/bg_wasit_prison.jpg)';
  bg.style.filter = 'brightness(0.84) contrast(1.14)';
  const tn = el('div', 'tint', sc);
  tn.style.background = 'linear-gradient(90deg, rgba(8,6,5,0.86) 0%, rgba(10,8,6,0.22) 48%, rgba(8,6,5,0.72) 100%), linear-gradient(to top, rgba(0,0,0,0.90), transparent 36%)';
  const ch = mkChar(sc, 'ali_poet', 1020, 940);
  const tag = el('div', 'tag', sc, '<span>868 年 末 · 瓦 西 特 死 牢 审 讯</span>');
  const title = el('div', 'big', sc, '铁 链 难 锁');
  title.style.top = '230px'; title.style.left = '112px'; title.style.width = '840px'; title.style.textAlign = 'left';
  title.style.fontSize = '96px'; title.style.letterSpacing = '16px'; title.style.color = '#ffd992';
  const sub = el('div', 'big subline', sc, '四败泥泞、家破人散 · 面对瓦西特总督却无半分求饶');
  sub.style.top = '365px'; sub.style.left = '116px'; sub.style.width = '840px'; sub.style.textAlign = 'left';
  sub.style.fontSize = '29px'; sub.style.letterSpacing = '3px';
  const gov = el('div', 'ration-strip', sc, `<div class="rpill" style="border-left-color:#3b9eff">瓦西特总督 · 穆罕默德·伊本·阿比·奥恩</div>`);
  gov.style.bottom = '465px'; gov.style.left = '116px';

  sc.update = (t) => {
    const u = t - 257.60, D = 13.30;
    bg.style.transform = `scale(${1.02 + u * 0.006})`;
    ch.style.transform = `translateX(${-u * 2.2}px)`;
    const fo = 1 - sst(D - 0.55, D - 0.1, u);
    tag.style.opacity = sst(0.3, 1.0, u) * fo;
    title.style.opacity = sst(0.6, 1.4, u) * fo;
    sub.style.opacity = sst(1.5, 2.3, u) * fo;
    gov.style.opacity = sst(5.2, 6.2, u) * fo;
    return {
      shake: 0, flash: u < 0.2 ? (1 - u / 0.2) * 0.35 : 0,
      emb: 0.18, dust: 1.0,
      black: (1 - sst(0, 0.4, u)) * 0.85 + sst(D - 0.45, D, u)
    };
  };
  SC.push(sc);
}

// 8. P3c (270.90 -> 308.70s): LEGENDARY CENTERPIECE — Wasit Courtroom Silver-Tongue Persuasion!
SC.push(VS({
  t0: 270.90, t1: 308.70, freeze: 294.20, stampAt: 296.68, seed: 53,
  symbol: '舌 辩', symbolSize: 138, hideVsAfter: 284.2,
  bg: 'bg_wasit_prison.jpg',
  l: 'ali_poet', r: 'abbasid_lord', lx: 95, rx: 1110,
  lc: '#f2b046', rc: '#3b9eff', boltc: '#ffd26a',
  ln: '阿里 · 阶下死囚', ls: '洞穿人心 · 以退为进拆解杀局',
  rn: '伊本·阿比·奥恩', rs: '瓦西特总督 · 握生杀大权',
  tag: '瓦 西 特 公 堂 攻 心 · 舌 辩 生 还',
  emb: 0.30, dust: 1.0,
  extraHtml: `
    <div id="histNote" class="oath-box" style="top:148px;font-size:24px;letter-spacing:4px;padding:10px 30px;border-color:#d8b26a;color:#eedbb4;font-family:'PingFang SC','STHeiti',sans-serif;font-weight:500">《塔巴里史》实录：凭口才说动总督释囚 · 以下为官场利害推演</div>
    <div id="arg1" style="position:absolute;left:50%;top:476px;transform:translateX(-50%);white-space:nowrap;background:rgba(10,18,32,0.93);border:2px solid #3b9eff;border-left:8px solid #3b9eff;border-radius:6px;padding:15px 38px;font-size:32px;font-weight:900;letter-spacing:4px;color:#d6ebff;box-shadow:0 14px 36px rgba(0,0,0,0.90)">① 杀我之功 → 尽归巴士拉总督伊本·拉贾</div>
    <div id="arg2" style="position:absolute;left:50%;top:572px;transform:translateX(-50%);white-space:nowrap;background:rgba(36,12,8,0.93);border:2px solid #ff6438;border-left:8px solid #ff6438;border-radius:6px;padding:15px 38px;font-size:32px;font-weight:900;letter-spacing:4px;color:#ffe0c8;box-shadow:0 14px 36px rgba(0,0,0,0.90)">② 激变黑锅 → 全由瓦西特总督自己背</div>
    <div id="dealBox" class="oath-box" style="top:672px;border-color:#ffbe48;font-size:34px;letter-spacing:5px;padding:12px 44px">杀我替他人背锅 · 放我换一份清静</div>
    <div id="unlockStamp" class="stamp-big" style="top:54%;border-color:#ffae2c;color:#ffe69c;font-size:88px;transform:translate(-50%,-50%) rotate(-6deg)">解链 · 放虎</div>
    <div id="freePill" class="oath-box" style="top:700px;border-color:#f2c060;font-size:28px;letter-spacing:6px;padding:10px 36px">阿里与同行诸人 · 当堂悉数释放</div>
  `,
  onExtra: (ex, t, u, out) => {
    const hn = ex.querySelector('#histNote');
    hn.style.opacity = sst(271.5, 272.5, t) * (1 - sst(284.0, 284.6, t));
    const a1 = ex.querySelector('#arg1');
    const a2 = ex.querySelector('#arg2');
    const db = ex.querySelector('#dealBox');
    const fadeArgs = 1 - sst(295.9, 296.5, t);
    a1.style.opacity = sst(285.2, 286.0, t) * fadeArgs;
    a1.style.transform = `translate(-50%, ${(1 - sst(285.2, 286.0, t)) * 24}px)`;
    a2.style.opacity = sst(289.2, 290.0, t) * fadeArgs;
    a2.style.transform = `translate(-50%, ${(1 - sst(289.2, 290.0, t)) * 24}px)`;
    db.style.opacity = sst(292.2, 293.0, t) * fadeArgs;

    const us = ex.querySelector('#unlockStamp');
    const dt = t - 296.68;
    us.style.opacity = dt < 0 ? 0 : (1 - out);
    const scS = dt < 0 ? 2 : 1 + 1.15 * Math.pow(1 - clamp(dt / 0.22, 0, 1), 3);
    us.style.transform = `translate(-50%,-50%) rotate(-6deg) scale(${scS})`;

    const fp = ex.querySelector('#freePill');
    fp.style.opacity = sst(299.6, 300.5, t) * (1 - out);
  }
}));

// 9. P4a (319.60 -> 341.80s): The 4-Failure Epiphany Ledger!
{
  const sc = el('div', 'scene'); sc.cfg = { t0: 319.60, t1: 341.80 };
  const bg = el('div', 'bg', sc);
  bg.style.backgroundImage = 'url(img/bg_samarra_court.jpg)';
  bg.style.filter = 'brightness(0.26) blur(5px) saturate(0.75)';
  const tn = el('div', 'tint', sc);
  tn.style.background = 'radial-gradient(ellipse at center, rgba(35,20,10,0.45), rgba(4,5,8,0.95) 85%)';
  const tag = el('div', 'tag', sc, '<span>869 年 · 六 年 惨 败 复 盘 清 单</span>');

  const grid = el('div', 'ledger-grid', sc);
  const items = [
    ['第 一 类', '权 贵', '萨马拉宫廷', '门第森严<br>只施舍残羹', 324.87],
    ['第 二 类', '宗 族', '巴林 · 海杰尔', '山头林立<br>拔刀就内讧', 326.31],
    ['第 三 类', '部 落', '阿哈萨 · 沙马斯', '逐利散漫<br>管严就掀桌', 327.71],
    ['第 四 类', '市 民', '巴士拉城内', '有产怕输<br>冷眼反报官', 329.20],
  ];
  const cards = items.map(([idx, who, loc, why, stampT]) => {
    const c = el('div', 'lcard', grid, `<div class="idx">${idx}</div><div class="who">${who}</div><div class="loc">${loc}</div><div class="why">${why}</div><div class="seal">无效</div>`);
    c.stampT = stampT;
    c.sealEl = c.querySelector('.seal');
    return c;
  });

  const reveal = el('div', 'big', sc, '他们，都还有东西可输！');
  reveal.style.top = '665px'; reveal.style.fontSize = '72px'; reveal.style.letterSpacing = '12px'; reveal.style.color = '#ffd884';
  const rsub = el('div', 'big subline', sc, '唯有被踩进泥里、一无所有的人，才敢拿命掀桌子');
  rsub.style.top = '770px'; rsub.style.fontSize = '30px'; rsub.style.letterSpacing = '6px'; rsub.style.color = '#ffb9a6';

  sc.update = (t) => {
    const u = t - 319.60, D = 22.20;
    const fo = 1 - sst(D - 0.7, D - 0.1, u);
    tag.style.opacity = sst(0.3, 1.0, u) * fo;
    cards.forEach((c, i) => {
      const a = sst(0.5 + i * 0.5, 1.1 + i * 0.5, u) * fo;
      c.style.opacity = a;
      c.style.transform = `translateY(${(1 - sst(0.5 + i * 0.5, 1.1 + i * 0.5, u)) * 32}px)`;
      const st = t - c.stampT;
      c.sealEl.style.opacity = st < 0 ? 0 : 1;
      const ss = st < 0 ? 2 : 1 + 0.9 * Math.pow(1 - clamp(st / 0.18, 0, 1), 3);
      c.sealEl.style.transform = `rotate(-14deg) scale(${ss})`;
    });
    reveal.style.opacity = sst(330.65, 331.45, t) * fo;
    rsub.style.opacity = sst(333.0, 334.2, t) * fo;
    return {
      shake: cards.some(c => t >= c.stampT && t < c.stampT + 0.25) ? 9 : 0,
      flash: 0, emb: 0.45, dust: 0.75,
      black: (1 - sst(0, 0.45, u)) * 0.85 + sst(D - 0.5, D, u)
    };
  };
  SC.push(sc);
}

// 10. P4b (341.80 -> 363.60s): Hell in the Salt Marshes & Rayhan Emerges
{
  const sc = el('div', 'scene'); sc.cfg = { t0: 341.80, t1: 363.60 };
  const bg = el('div', 'bg', sc);
  bg.style.backgroundImage = 'url(img/bg_salt_marshes.jpg), linear-gradient(170deg, #6e634e 0%, #9b8c6e 48%, #28241d 100%)';
  bg.style.filter = 'brightness(0.74) contrast(1.12) sepia(0.18)';
  const tn = el('div', 'tint', sc);
  tn.style.background = 'linear-gradient(90deg, rgba(12,10,8,0.86) 0%, rgba(12,10,8,0.22) 55%, rgba(12,10,8,0.72) 100%), linear-gradient(to top, rgba(0,0,0,0.90), transparent 42%)';
  const ch = mkChar(sc, 'rayhan', 1120, 960);
  const tag = el('div', 'tag', sc, '<span>869 年 夏 · 巴 士 拉 盐 碱 沼 泽</span>');
  const title = el('div', 'big', sc, '赞 吉 奴 隶');
  title.style.top = '195px'; title.style.left = '106px'; title.style.width = '920px'; title.style.textAlign = 'left';
  title.style.fontSize = '98px'; title.style.letterSpacing = '14px'; title.style.color = '#ffe09c';
  const sub = el('div', 'big subline', sc, '酷暑毒水赤脚铲硝土 · 每日配给仅此三物：');
  sub.style.top = '335px'; sub.style.left = '112px'; sub.style.width = '920px'; sub.style.textAlign = 'left';
  sub.style.fontSize = '30px'; sub.style.letterSpacing = '4px';

  const rstrip = el('div', 'ration-strip', sc,
    `<div class="rpill">一 把 面 粉</div><div class="rpill">粗 麦 粉</div><div class="rpill">几 颗 枣 子</div>`
  );
  rstrip.style.bottom = '545px';

  const epiphany = el('div', 'big', sc, '火药桶，终于找到了！');
  epiphany.style.top = '638px'; epiphany.style.left = '112px'; epiphany.style.width = '920px'; epiphany.style.textAlign = 'left';
  epiphany.style.fontSize = '58px'; epiphany.style.letterSpacing = '8px'; epiphany.style.color = '#ff8b5a';

  sc.update = (t) => {
    const u = t - 341.80, D = 21.80;
    bg.style.transform = `scale(${1.02 + u * 0.004})`;
    ch.style.opacity = sst(2.2, 4.2, u);
    ch.style.transform = `translateX(${(1 - sst(2.2, 4.5, u)) * 55 - u * 1.4}px)`;
    const fo = 1 - sst(D - 0.7, D - 0.1, u);
    tag.style.opacity = sst(0.3, 1.0, u) * fo;
    title.style.opacity = sst(0.6, 1.4, u) * fo;
    sub.style.opacity = sst(2.0, 3.0, u) * fo;
    rstrip.style.opacity = sst(6.2, 7.2, u) * fo;
    epiphany.style.opacity = sst(357.48, 358.2, t) * fo;
    return {
      shake: t > 357.48 && t < 358.0 ? Math.exp(-(t - 357.48) * 6) * 12 : 0,
      flash: 0, emb: 0.55, dust: 1.0, sand: 0.35,
      black: (1 - sst(0, 0.45, u)) * 0.85 + sst(D - 0.45, D, u)
    };
  };
  SC.push(sc);
}

// 11. P5 (389.90 -> 418.90s): Split-Lightning Oath & THE FIRST WHIP!!
SC.push(VS({
  t0: 389.90, t1: 418.90, freeze: 402.00, whipAt: 409.03, seed: 41,
  symbol: '破 枷', symbolSize: 138, hideVsAfter: 401.6,
  bg: 'bg_marsh_uprising.jpg',
  l: 'ali_rebel', r: 'rayhan', lx: 110, rx: 1085,
  lc: '#eb2a1c', rc: '#ff9e2c', boltc: '#ff9a38',
  ln: '阿里 · 赞吉之主', ls: '立誓绝不将你们交回主人手里',
  rn: '雷汉 · 先锋内应', rs: '打通运粮线 · 砸碎脚镣率先举刀',
  tag: '同 声 传 译 · 毒 誓 破 冰 · 第 一 鞭',
  extraHtml: `
    <div class="oath-box" id="oathBox">我赐你们自由 · 绝不把你们交回主人手里！</div>
    <div class="stamp-big" id="whipBox" style="top:40%;border-color:#ff9e2c;color:#ffe69c;font-size:80px;transform:translate(-50%,-50%) rotate(-4deg)">第一鞭 · 无需翻译</div>
  `,
  onExtra: (ex, t, u, out) => {
    const ob = ex.querySelector('#oathBox');
    ob.style.opacity = sst(393.5, 394.6, t) * (1 - sst(400.4, 401.3, t));
    const wb = ex.querySelector('#whipBox');
    const wt = t - 409.03;
    wb.style.opacity = wt < 0 ? 0 : (1 - out);
    const scS = wt < 0 ? 2 : 1 + 1.1 * Math.pow(1 - clamp(wt / 0.22, 0, 1), 3);
    wb.style.transform = `translate(-50%,-50%) rotate(-4deg) scale(${scS})`;
  }
}));

// 12. P6 (442.60 -> 449.10s): Epilogue Title Card
{
  const sc = el('div', 'scene'); sc.cfg = { t0: 442.60, t1: 449.10 };
  const bg = el('div', 'bg', sc);
  bg.style.backgroundImage = 'url(img/bg_marsh_uprising.jpg)';
  bg.style.filter = 'brightness(0.45) contrast(1.12)';
  const tn = el('div', 'tint', sc);
  tn.style.background = 'radial-gradient(ellipse at center, rgba(25,8,4,0.35), rgba(2,2,4,0.92) 82%)';
  const tag = el('div', 'tag', sc, '<span>赞 吉 之 主 · 第 一 集 完 （ 升 级 版 ）</span>');
  tag.style.top = '295px';
  const title = el('div', 'big', sc, '死牢脱身 · 沼泽星火');
  title.style.top = '398px'; title.style.fontSize = '88px'; title.style.letterSpacing = '16px'; title.style.color = '#ffe09c';
  const sub = el('div', 'big subline', sc, '下集预告：谢坦运河 · 船舶日之战（869.10.24）');
  sub.style.top = '542px'; sub.style.fontSize = '30px'; sub.style.letterSpacing = '8px'; sub.style.color = '#ffb9a6';

  sc.update = (t) => {
    const u = t - 442.60, D = 6.50;
    bg.style.transform = `scale(${1.02 + u * 0.004})`;
    tag.style.opacity = sst(0.3, 1.0, u);
    title.style.opacity = sst(0.5, 1.3, u);
    sub.style.opacity = sst(1.2, 2.0, u);
    return {
      shake: 0, flash: 0, emb: 0.9, dust: 0.7,
      black: (1 - sst(0, 0.5, u)) * 0.85 + sst(D - 1.8, D, u)
    };
  };
  SC.push(sc);
}

// Particles Canvas (Embers + Dust + Sandstorm!)
const fx = document.getElementById('fx').getContext('2d');
const grainCanvas = document.getElementById('grain');
const gr = grainCanvas.getContext('2d');
const flashEl = document.getElementById('flash');
const blackEl = document.getElementById('black');
const toff = document.getElementById('toff');

const PARTS = Array.from({ length: 160 }, (_, i) => {
  const s = (n) => Math.abs(Math.sin(i * n + 1.37) * 43758.5453 % 1);
  return { x: s(12.98), y: s(78.23), r: 1.5 + s(45.16) * 3.8, vy: 0.04 + s(91.7) * 0.14, vx: (s(33.3) - 0.5) * 0.05, ph: s(19.1) * 6.28 };
});

// Pure organic white-noise grain buffer (zero diagonal moiré!)
const gid = gr.createImageData(1040, 1200);
let gs = 133742;
for (let i = 0; i < gid.data.length; i += 4) {
  gs = (gs * 16807) % 2147483647;
  const v = (gs / 2147483647 * 255) | 0;
  gid.data[i] = gid.data[i + 1] = gid.data[i + 2] = v; gid.data[i + 3] = 255;
}
gr.putImageData(gid, 0, 0);

window.renderFrame = function(t) {
  let active = null;
  for (const sc of SC) {
    if (t >= sc.cfg.t0 - 0.05 && t <= sc.cfg.t1 + 0.05) active = sc;
    sc.style.display = 'none';
  }
  if (!active) return false;
  active.style.display = 'block';
  const res = active.update(t) || {};

  toff.setAttribute('dx', (t * 28).toFixed(1));
  toff.setAttribute('dy', (Math.sin(t * 1.4) * 6).toFixed(1));

  const sh = res.shake || 0;
  const sx = sh > 0.2 ? Math.sin(t * 97.3) * sh : 0;
  const sy = sh > 0.2 ? Math.cos(t * 81.1) * sh * 0.7 : 0;
  stage.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`;

  fx.clearRect(0, 0, 1920, 1080);
  const emb = res.emb || 0;
  const sand = res.sand || 0;
  if (emb > 0.05 || sand > 0.05) {
    for (const p of PARTS) {
      if (sand > 0.1) {
        const x = ((p.x + t * (0.28 + p.vy * 1.6)) % 1.15 - 0.05) * 1920;
        const y = ((p.y + Math.sin(t * 2 + p.ph) * 0.04) % 1) * 1080;
        fx.fillStyle = `rgba(235,178,108,${(0.18 + 0.22 * Math.sin(t * 5 + p.ph)) * sand})`;
        fx.fillRect(x, y, p.r * 9.0, Math.max(1.5, p.r * 0.5));
      }
      if (emb > 0.05) {
        const y = (1 - ((p.y + t * p.vy) % 1)) * 1120 - 20;
        const x = ((p.x + Math.sin(t * 1.6 + p.ph) * 0.025 + t * p.vx + 10) % 1) * 1920;
        const al = (0.35 + 0.45 * Math.sin(t * 6 + p.ph)) * emb;
        fx.beginPath();
        fx.fillStyle = `rgba(255,${Math.round(125 + 90 * (p.r / 5.5))},42,${clamp(al, 0, 0.9)})`;
        fx.arc(x, y, p.r, 0, Math.PI * 2);
        fx.fill();
      }
    }
  }

  grainCanvas.style.transform = `translate(${((t * 317) % 50) - 25}px, ${((t * 241) % 50) - 25}px)`;
  flashEl.style.opacity = clamp(res.flash || 0, 0, 1);
  blackEl.style.opacity = clamp(res.black || 0, 0, 1);
  return true;
};

window.READY = true;
