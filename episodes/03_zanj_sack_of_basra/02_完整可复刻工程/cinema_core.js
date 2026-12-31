/* ============================================================================
 * 《赞吉之主》第三集《血洗巴士拉》 — 统一黑暗史诗视觉核心引擎 (cinema_core.js)
 * 1920x1080 @ 30fps · 纯确定性渲染 · 零卡通扁平感 · 严格 y<=875 字幕安全区
 * ============================================================================ */
(function(global) {
  'use strict';

  const W = 1920, H = 1080;

  // Unified Opus 5.5-Inspired Luminous Historical Palette (NEVER muddy black-on-black!)
  const C = {
    bgDeep:      '#0E1220',
    bgNight:     '#18223C',
    bgWarm:      '#231614',
    bgAsh:       '#1E1A18',
    gold:        '#E5B24A',
    goldBright:  '#FFE08A',
    goldDim:     '#A87B32',
    tassel:      '#FFD83D',
    crimson:     '#D9362C',
    crimsonDeep: '#7C1A16',
    ember:       '#F26B2E',
    bloodMoon:   '#C83B28',
    abbasidBlue: '#3F86E0',
    abbasidLight:'#96CCFF',
    teal:        '#2EC4B6',
    deepTeal:    '#184E5A',
    violet:      '#2B1B5A',
    magenta:     '#A63472',
    parchment:   '#EFE0BE',
    parchmentDk: '#3B2C1E',
    ink:         '#1B1224',
    ashWhite:    '#FAF0DC',
    muted:       '#C4B496',
  };

  // Opus 5.5 Vibrant Robe & Faction Swatches (high legibility against any sky/courtyard!)
  const ROBES = ['#F2E2C4', '#FFB547', '#2EC4B6', '#E04338', '#4A90E2', '#F4C96B', '#D96B43', '#C95B82'];
  const FACTION_ROBES = {
    zanj:    ['#D93A2B', '#E88B2E', '#B82E28', '#F2C14E', '#C94E2C'],
    abbasid: ['#3A7BD5', '#5BA4E6', '#2D5FA8', '#DCE6F2', '#4F8CC9'],
    basra:   ['#F2E2C4', '#E5B45C', '#2EC4B6', '#D4A574', '#E0C89E', '#C97B4B'],
    bedouin: ['#F0C86E', '#D98E32', '#F5E4BE', '#C96E28'],
  };

  const FONT_SERIF = '"Songti SC", "STSong", "Noto Serif CJK SC", "Hiragino Mincho ProN", serif';
  const FONT_SANS  = '"PingFang SC", "STHeiti", "Hiragino Sans GB", sans-serif';
  const FONT_ARAB  = '"Geeza Pro", "Times New Roman", serif';

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sst = (a, b, x) => {
    const t = clamp((x - a) / Math.max(1e-6, b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const easeOut3 = u => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
  const easeIn3  = u => Math.pow(clamp(u, 0, 1), 3);
  const easeInOut3 = u => {
    const x = clamp(u, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const easeOutBack = u => {
    const x = clamp(u, 0, 1), c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  // Deterministic Mulberry32 PRNG
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    return function() {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  // Pre-bake true-random grain tile (256x256) for fast non-striped organic film grain
  const grainTile = document.createElement('canvas');
  grainTile.width = grainTile.height = 256;
  {
    const gctx = grainTile.getContext('2d');
    const id = gctx.createImageData(256, 256);
    const r = rng(8710907);
    for (let i = 0; i < id.data.length; i += 4) {
      const v = Math.floor(r() * 255);
      id.data[i] = v; id.data[i + 1] = v; id.data[i + 2] = v; id.data[i + 3] = 16;
    }
    gctx.putImageData(id, 0, 0);
  }

  // Pre-bake soft radial smoke puff (128x128)
  const smokePuff = document.createElement('canvas');
  smokePuff.width = smokePuff.height = 128;
  {
    const sctx = smokePuff.getContext('2d');
    const g = sctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(220,210,198,0.52)');
    g.addColorStop(0.45, 'rgba(120,108,96,0.22)');
    g.addColorStop(1, 'rgba(30,24,20,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 128, 128);
  }

  // Pre-bake textured lunar surface (400x400) for Blood Moon & Eclipse
  const moonTex = document.createElement('canvas');
  moonTex.width = moonTex.height = 400;
  {
    const mctx = moonTex.getContext('2d');
    const r = rng(8710904);
    mctx.save();
    mctx.beginPath(); mctx.arc(200, 200, 196, 0, Math.PI * 2); mctx.clip();
    const bg = mctx.createRadialGradient(165, 165, 15, 200, 200, 200);
    bg.addColorStop(0, '#f5e4c2');
    bg.addColorStop(0.55, '#d2b488');
    bg.addColorStop(0.88, '#937452');
    bg.addColorStop(1, '#4f3825');
    mctx.fillStyle = bg; mctx.fillRect(0, 0, 400, 400);
    // Maria (soft dark basalt plains — organic cloudy lunar seas, zero hard polka-dots!)
    for (let i = 0; i < 36; i++) {
      const mx = 45 + r() * 310, my = 45 + r() * 310, mr = 28 + r() * 76;
      const mg = mctx.createRadialGradient(mx, my, 4, mx, my, mr);
      mg.addColorStop(0, `rgba(62,40,26,${0.18 + r() * 0.16})`);
      mg.addColorStop(0.55, `rgba(74,48,32,${0.09 + r() * 0.08})`);
      mg.addColorStop(1, 'rgba(68,46,32,0)');
      mctx.fillStyle = mg;
      mctx.beginPath(); mctx.arc(mx, my, mr, 0, Math.PI * 2); mctx.fill();
    }
    // Subtle soft atmospheric craters (radial gradient only, zero hard borders)
    for (let i = 0; i < 48; i++) {
      const cx = 35 + r() * 330, cy = 35 + r() * 330, cr = 6 + r() * 20;
      const cg = mctx.createRadialGradient(cx, cy, 1, cx, cy, cr);
      cg.addColorStop(0, `rgba(52,32,20,${0.12 + r() * 0.10})`);
      cg.addColorStop(0.7, `rgba(52,32,20,${0.04 + r() * 0.04})`);
      cg.addColorStop(1, 'rgba(52,32,20,0)');
      mctx.fillStyle = cg;
      mctx.beginPath(); mctx.arc(cx, cy, cr, 0, Math.PI * 2); mctx.fill();
    }
    mctx.restore();
  }

  // Image store populated by cinema.html
  const IMG = {};

  // ---- 1. Ken Burns Painted Background + Luminous Grading (NEVER pitch-black mud!) ----
  function drawBgCover(ctx, imgKey, opts = {}) {
    const img = typeof imgKey === 'string' ? IMG[imgKey] : imgKey;
    const zoom = opts.zoom || 1.04;
    const panX = opts.panX || 0;
    const panY = opts.panY || 0;
    // Cap heavy dimming so rich paintings remain clearly visible & vivid!
    const rawDim = opts.dim !== undefined ? opts.dim : 0.26;
    const dim  = Math.min(rawDim, 0.42);
    const tint = opts.tint || null;
    const subShade = opts.subShade !== undefined ? Math.min(opts.subShade, 0.62) : 0.56;

    if (img && img.naturalWidth > 0) {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const sc = Math.max(W / iw, H / ih) * zoom;
      const dw = iw * sc, dh = ih * sc;
      const dx = (W - dw) * 0.5 + panX;
      const dy = (H - dh) * 0.5 + panY;
      ctx.save();
      if (opts.alpha !== undefined) ctx.globalAlpha = clamp(opts.alpha, 0, 1);
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    } else {
      drawSky(ctx, 'dawn', 780, 0);
    }

    if (dim > 0) {
      ctx.fillStyle = `rgba(14, 14, 28, ${clamp(dim, 0, 1)})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, W, H);
    }
    if (subShade > 0) {
      const g = ctx.createLinearGradient(0, 810, 0, H);
      g.addColorStop(0, 'rgba(8,8,16,0)');
      g.addColorStop(0.55, `rgba(8,8,16,${(subShade * 0.48).toFixed(3)})`);
      g.addColorStop(1, `rgba(8,8,16,${subShade.toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 810, W, 270);
    }
  }

  // ---- 1B. Opus 5.5 Luminous Atmospheric Skies (Vibrant Sunset / Dawn / Twilight / Parchment!) ----
  function drawSky(ctx, theme = 'sunset', hz = 680, t = 0) {
    const g = ctx.createLinearGradient(0, 0, 0, hz + 2);
    if (theme === 'sunset') {
      g.addColorStop(0, '#261854'); g.addColorStop(0.36, '#882E7A');
      g.addColorStop(0.66, '#E8533A'); g.addColorStop(0.88, '#FF9A3D'); g.addColorStop(1, '#FFD983');
    } else if (theme === 'dawn') {
      g.addColorStop(0, '#2E3A78'); g.addColorStop(0.32, '#4E4694');
      g.addColorStop(0.58, '#825692'); g.addColorStop(0.80, '#BF6C74'); g.addColorStop(1, '#EB9B5C');
    } else if (theme === 'crimsonDusk') {
      g.addColorStop(0, '#221844'); g.addColorStop(0.38, '#6B244C');
      g.addColorStop(0.72, '#C84232'); g.addColorStop(1, '#F29A4B');
    } else if (theme === 'goldenDay') {
      g.addColorStop(0, '#265480'); g.addColorStop(0.45, '#5E92B2');
      g.addColorStop(0.80, '#D8A266'); g.addColorStop(1, '#F7D994');
    } else if (theme === 'twilightMarsh') {
      g.addColorStop(0, '#1D2D56'); g.addColorStop(0.45, '#3A4F7C');
      g.addColorStop(0.78, '#7A6882'); g.addColorStop(1, '#D89660');
    } else { // parchment
      g.addColorStop(0, '#EFE0BE'); g.addColorStop(1, '#D4BA8B');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, hz + 2);

    if (theme !== 'parchment') {
      // Soft illuminated clouds & horizon sun-glow so foreground characters pop clearly!
      const sx = theme === 'dawn' ? 1280 : 960;
      const sg = ctx.createRadialGradient(sx, hz - 30, 30, sx, hz - 30, 760);
      sg.addColorStop(0, 'rgba(255,232,175,0.44)');
      sg.addColorStop(0.45, 'rgba(255,168,90,0.18)');
      sg.addColorStop(1, 'rgba(255,140,70,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, W, hz + 2);

      for (let i = 0; i < 10; i++) {
        const cy = 70 + hash(i * 19 + 3) * (hz - 210);
        const cx = ((hash(i * 31 + 7) * 2400 + t * (10 + 12 * hash(i * 13))) % 2400) - 240;
        const cw = 210 + 340 * hash(i * 23);
        ctx.fillStyle = `rgba(255, 206, 152, ${(0.12 + 0.12 * hash(i * 41)).toFixed(3)})`;
        ctx.beginPath(); ctx.ellipse(cx, cy, cw, 11 + 10 * hash(i * 47), 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // ---- 2. Feathered Museum Oil Portrait Cutout ----
  // Renders *_cut2.png with soft rim light & bottom fade so torso blends seamlessly into dark cinema
  const _pCache = {};
  function getFeatheredPortrait(key) {
    if (_pCache[key]) return _pCache[key];
    const cut = IMG[key + '_cut'] || IMG[key];
    if (!cut || !cut.naturalWidth) return null;
    const cw = cut.naturalWidth, ch = cut.naturalHeight;
    const oc = document.createElement('canvas');
    oc.width = cw; oc.height = ch;
    const octx = oc.getContext('2d');
    octx.drawImage(cut, 0, 0);
    // Feather bottom 18% smoothly to transparent so there is never a hard cut line
    octx.globalCompositeOperation = 'destination-in';
    const fg = octx.createLinearGradient(0, ch * 0.78, 0, ch);
    fg.addColorStop(0, 'rgba(255,255,255,1)');
    fg.addColorStop(0.65, 'rgba(255,255,255,0.55)');
    fg.addColorStop(1, 'rgba(255,255,255,0)');
    octx.fillStyle = fg;
    octx.fillRect(0, 0, cw, ch);
    // If fallback non-cutout jpg, feather sides/top too
    if (!IMG[key + '_cut']) {
      const rg = octx.createRadialGradient(cw * 0.5, ch * 0.44, cw * 0.25, cw * 0.5, ch * 0.46, cw * 0.52);
      rg.addColorStop(0, 'rgba(255,255,255,1)');
      rg.addColorStop(0.72, 'rgba(255,255,255,0.85)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      octx.fillStyle = rg;
      octx.fillRect(0, 0, cw, ch);
    }
    _pCache[key] = oc;
    return oc;
  }

  function drawPortrait(ctx, key, opts = {}) {
    const oc = getFeatheredPortrait(key);
    if (!oc) return;
    const x = opts.x !== undefined ? opts.x : 960;
    const y = opts.y !== undefined ? opts.y : 520;
    const h = opts.h || 720;
    const w = h * (oc.width / oc.height);
    const alpha = opts.alpha !== undefined ? clamp(opts.alpha, 0, 1) : 1;
    if (alpha <= 0.005) return;
    const flip = !!opts.flip;
    const rim = opts.rimColor || null;
    const breath = opts.breath ? Math.sin(opts.breath * 1.6) * 3.5 : 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    // Soft ambient backlight aura behind figure
    if (rim) {
      const ag = ctx.createRadialGradient(x, y - h * 0.08, h * 0.08, x, y - h * 0.04, h * 0.52);
      ag.addColorStop(0, rim);
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag;
      ctx.beginPath(); ctx.arc(x, y - h * 0.04, h * 0.52, 0, Math.PI * 2); ctx.fill();
    }
    ctx.translate(x, y + breath);
    if (flip) ctx.scale(-1, 1);
    if (opts.shadow !== false) {
      ctx.shadowColor = 'rgba(0,0,0,0.82)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 12;
    }
    ctx.drawImage(oc, -w * 0.5, -h * 0.5, w, h);
    ctx.restore();
  }

  // ---- 3. Faction Nameplate (Strictly clamped y <= 858 so NEVER overlaps subtitles at y=940!) ----
  function drawNameCard(ctx, x, y, name, title, faction = 'gold', alpha = 1) {
    const a = clamp(alpha, 0, 1);
    if (a <= 0.01) return;
    const safeY = Math.min(y, 855);
    const colors = {
      zanj:    { bar: '#D93822', border: 'rgba(217,56,34,0.58)',  tag: '#FFB2A4' },
      abbasid: { bar: '#3A7BD5', border: 'rgba(84,154,242,0.58)', tag: '#A6D0FF' },
      basra:   { bar: '#D9A441', border: 'rgba(217,164,65,0.60)', tag: '#F5D487' },
      gold:    { bar: '#D9A441', border: 'rgba(217,164,65,0.58)', tag: '#F5D487' },
      neutral: { bar: '#B8AA92', border: 'rgba(214,200,174,0.45)',tag: '#DED2BC' },
    }[faction] || { bar: '#D9A441', border: 'rgba(217,164,65,0.58)', tag: '#F5D487' };

    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `700 32px ${FONT_SERIF}`;
    const nw = ctx.measureText(name).width;
    ctx.font = `500 18px ${FONT_SANS}`;
    const tw = title ? ctx.measureText(title).width : 0;
    const bw = Math.max(nw, tw) + 52;
    const bh = title ? 82 : 54;
    const bx = clamp(x, 42, W - bw - 42);
    const by = clamp(safeY - bh, 36, 868 - bh);

    // Smoked glass panel
    const bg = ctx.createLinearGradient(bx, by, bx + bw, by);
    bg.addColorStop(0, 'rgba(9, 11, 16, 0.90)');
    bg.addColorStop(1, 'rgba(14, 16, 22, 0.72)');
    ctx.fillStyle = bg;
    ctx.fillRect(bx, by, bw, bh);

    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx, by, bw, bh);

    // Left vertical faction bar
    ctx.fillStyle = colors.bar;
    ctx.fillRect(bx, by, 5, bh);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 30px ${FONT_SERIF}`;
    ctx.fillStyle = C.ashWhite;
    ctx.fillText(name, bx + 20, by + 11);

    if (title) {
      ctx.font = `500 17px ${FONT_SANS}`;
      ctx.fillStyle = colors.tag;
      ctx.fillText(title, bx + 20, by + 50);
    }
    ctx.restore();
  }

  // ---- 4. Top-Right Documentary Truth Stamp (`史实` / `推演`) ----
  function drawTruthStamp(ctx, mode = '史实', alpha = 1) {
    const a = clamp(alpha, 0, 1);
    if (a <= 0.01) return;
    const isHist = mode === '史实' || mode.startsWith('史实');
    const col = isHist ? '#E0B55E' : '#9EB2C8';
    const dot = isHist ? '#D93822' : '#5E8AB8';
    const label = isHist ? (mode === '史实' ? '史实 · 塔巴里《历代先知与帝王史》' : mode) : (mode === '推演' ? '历史情境推演' : mode);

    ctx.save();
    ctx.globalAlpha = a * 0.92;
    ctx.font = `600 16px ${FONT_SANS}`;
    const tw = ctx.measureText(label).width;
    const bw = tw + 38, bh = 34;
    const bx = W - bw - 42, by = 36;

    ctx.fillStyle = 'rgba(7, 9, 14, 0.78)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = isHist ? 'rgba(217,164,65,0.45)' : 'rgba(130,165,204,0.42)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, bw, bh);

    ctx.fillStyle = dot;
    ctx.beginPath(); ctx.arc(bx + 15, by + bh * 0.5, 4.2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = col;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + 27, by + bh * 0.5 + 0.5);
    ctx.restore();
  }

  // ---- 5. Chapter / Location Corner Header ----
  function drawChapterHeader(ctx, sub, title, alpha = 1, align = 'left') {
    const a = clamp(alpha, 0, 1);
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = a;
    if (align === 'center') {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = `600 20px ${FONT_SANS}`;
      ctx.fillStyle = C.gold;
      ctx.shadowColor = '#000'; ctx.shadowBlur = 14;
      ctx.fillText(sub, W * 0.5, 44);
      ctx.font = `900 48px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.fillText(title, W * 0.5, 74);
    } else {
      const bx = 48, by = 36;
      ctx.fillStyle = C.crimson;
      ctx.fillRect(bx, by + 3, 4, 58);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.shadowColor = 'rgba(0,0,0,0.92)'; ctx.shadowBlur = 12;
      ctx.font = `600 17px ${FONT_SANS}`;
      ctx.fillStyle = C.gold;
      ctx.fillText(sub, bx + 16, by + 2);
      ctx.font = `800 34px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.fillText(title, bx + 16, by + 26);
    }
    ctx.restore();
  }

  // ---- 6. Volumetric Wind-Blown Embers ----
  function drawEmbers(ctx, t, count = 65, opts = {}) {
    const seed = opts.seed || 8711;
    const windX = opts.windX !== undefined ? opts.windX : 120;
    const speedY = opts.speedY !== undefined ? opts.speedY : 130;
    const alpha = opts.alpha !== undefined ? opts.alpha : 0.9;
    const yMin = opts.yMin !== undefined ? opts.yMin : 0;
    const yMax = opts.yMax !== undefined ? opts.yMax : H;
    const colA = opts.colA || [255, 196, 86];
    const colB = opts.colB || [236, 72, 28];
    const r = rng(seed);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const x0 = r() * W;
      const y0 = r() * (yMax - yMin);
      const sp = 0.55 + r() * 1.15;
      const sz = 1.4 + r() * 3.4;
      const ph = r() * 6.283;
      const hot = r();
      const spanY = Math.max(120, yMax - yMin);
      const yy = yMax - ((y0 + t * speedY * sp) % spanY);
      const xx = ((x0 + t * windX * sp + Math.sin(t * 2.4 + ph) * 28) % (W + 80) + (W + 80)) % (W + 80) - 40;
      const life = Math.sin(clamp((yy - yMin) / spanY, 0, 1) * Math.PI);
      const flick = 0.62 + 0.38 * Math.sin(t * (7 + hot * 9) + ph);
      const a = life * flick * alpha;
      if (a <= 0.02) continue;

      const cr = Math.round(lerp(colB[0], colA[0], hot));
      const cg = Math.round(lerp(colB[1], colA[1], hot));
      const cb = Math.round(lerp(colB[2], colA[2], hot));

      // Streak tail
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},${(a * 0.45).toFixed(3)})`;
      ctx.lineWidth = sz * 0.7;
      ctx.beginPath();
      ctx.moveTo(xx, yy);
      ctx.lineTo(xx - windX * 0.032 * sp, yy + speedY * 0.032 * sp);
      ctx.stroke();

      // Core glow
      const g = ctx.createRadialGradient(xx, yy, 0, xx, yy, sz * 3.2);
      g.addColorStop(0, `rgba(255,244,210,${a.toFixed(3)})`);
      g.addColorStop(0.35, `rgba(${cr},${cg},${cb},${(a * 0.75).toFixed(3)})`);
      g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(xx, yy, sz * 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // ---- 7. Translucent Drifting Smoke Plumes ----
  function drawSmokeLayer(ctx, t, yBase = 760, spreadH = 420, alpha = 0.35, seed = 421) {
    const r = rng(seed);
    ctx.save();
    for (let i = 0; i < 24; i++) {
      const bx = r() * (W + 300) - 150;
      const spd = 16 + r() * 34;
      const rad = 110 + r() * 190;
      const ph = r() * 10;
      const prog = ((t * 0.08 * (0.6 + r() * 0.8) + ph) % 1);
      const sx = bx + t * spd * 0.55 + Math.sin(t * 0.6 + ph) * 35;
      const wx = ((sx + 300) % (W + 600)) - 300;
      const sy = yBase - prog * spreadH;
      const a = Math.sin(prog * Math.PI) * alpha * (0.55 + 0.45 * r());
      if (a <= 0.01) continue;
      ctx.globalAlpha = a;
      const sc = rad * (0.75 + prog * 0.9);
      ctx.drawImage(smokePuff, wx - sc, sy - sc, sc * 2, sc * 2);
    }
    ctx.restore();
  }

  // ---- 8. Volumetric City Skyline Fire Horizon (Pure soft additive glow — ZERO hard triangles!) ----
  function drawFireHorizon(ctx, t, yBase = 760, intensity = 1.0, seed = 907) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Wide atmospheric firelight wash
    const g = ctx.createLinearGradient(0, yBase - 420 * intensity, 0, yBase + 180);
    g.addColorStop(0, 'rgba(180,32,12,0)');
    g.addColorStop(0.45, `rgba(210,56,16,${(0.18 * intensity).toFixed(3)})`);
    g.addColorStop(0.75, `rgba(248,112,28,${(0.32 * intensity).toFixed(3)})`);
    g.addColorStop(0.92, `rgba(180,44,12,${(0.14 * intensity).toFixed(3)})`);
    g.addColorStop(1, 'rgba(20,8,5,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, yBase - 420 * intensity, W, 600 * intensity);

    // Organic rising soft radial fire-plume blobs (no polygonal edges or flat base lines!)
    const r = rng(seed);
    for (let i = 0; i < 38; i++) {
      const fx = r() * (W + 160) - 80;
      const rx = 55 + r() * 140;
      const ry = (70 + r() * 185) * intensity;
      const ph = r() * 6.283;
      const sway = Math.sin(t * (2.6 + r() * 2.8) + ph) * 32;
      const rise = ((t * (18 + r() * 26) + ph * 40) % 130);
      const pulse = 0.65 + 0.35 * Math.sin(t * (4.8 + r() * 4.5) + ph * 1.9);
      const cy = yBase - ry * 0.25 - rise * 0.45;
      const a = 0.19 * pulse * intensity * (1 - rise / 175);
      if (a <= 0.008) continue;

      ctx.save();
      ctx.translate(fx + sway, cy);
      ctx.scale(1.0, ry / rx);
      const fg = ctx.createRadialGradient(0, 0, rx * 0.05, 0, 0, rx);
      fg.addColorStop(0, `rgba(255,214,112,${(a * 1.15).toFixed(3)})`);
      fg.addColorStop(0.38, `rgba(236,86,20,${(a * 0.85).toFixed(3)})`);
      fg.addColorStop(0.74, `rgba(162,24,8,${(a * 0.32).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(120,14,4,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // ---- 9. Opus 5.5 Luminous Colored & Rim-Lit Galloping Horseman (CRYSTAL-CLEAR VISIBILITY!) ----
  function drawHorseman(ctx, x, y, scale = 1.0, dir = 1, phase = 0, opts = {}) {
    // Rich visible horse coat + bright faction cloak/tunic + crisp ink outline + golden rim light!
    const horseCol = opts.horseColor || (opts.bodyColor && opts.bodyColor !== '#0D0B0C' && opts.bodyColor !== '#0C090A' ? opts.bodyColor : '#6B4226');
    const horseFar = '#3E2414';
    const cloakCol = opts.cloakColor && opts.cloakColor !== '#140F10' && opts.cloakColor !== '#151012'
      ? opts.cloakColor
      : (opts.faction === 'abbasid' ? '#3B7EDB' : opts.faction === 'bedouin' ? '#E8B852' : '#C83428');
    const tunicCol = opts.tunicColor || (opts.faction === 'abbasid' ? '#D6E4F2' : '#E8C58E');
    const turbanCol = opts.turbanColor || (opts.faction === 'abbasid' ? '#B8C8D8' : '#F6E8CC');
    const rimCol   = opts.rimColor || '#FFE5A0';
    const outline  = '#160E1E';
    const lance    = opts.lance !== false;
    const tassel   = !!opts.yellowTassel;
    const bob = Math.sin(phase * 2) * 5.0;
    const pitch = Math.cos(phase * 2) * 0.035;

    ctx.save();
    ctx.translate(x, y + bob * scale);
    ctx.scale(scale * dir, scale);
    ctx.rotate(pitch);

    // Soft feathered ground gallop shadow
    const sh = ctx.createRadialGradient(0, 74 - bob, 10, 0, 74 - bob, 86);
    sh.addColorStop(0, 'rgba(12,8,18,0.42)');
    sh.addColorStop(1, 'rgba(12,8,18,0)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.ellipse(0, 74 - bob, 86, 15, 0, 0, Math.PI * 2); ctx.fill();

    function drawHorseLeg(hipX, hipY, ph, isRear, fillC) {
      const swing = Math.sin(ph) * (isRear ? 0.62 : 0.72) + (isRear ? 0.22 : -0.18);
      const bend = Math.max(0, Math.sin(ph + (isRear ? -0.9 : 1.1))) * (isRear ? -0.92 : 1.05);
      const uLen = isRear ? 34 : 31, lLen = isRear ? 36 : 35;
      const kX = hipX + Math.sin(swing) * uLen, kY = hipY + Math.cos(swing) * uLen;
      const hX = kX + Math.sin(swing + bend) * lLen, hY = kY + Math.cos(swing + bend) * lLen;
      const n1x = Math.cos(swing), n1y = -Math.sin(swing);
      const n2x = Math.cos(swing + bend), n2y = -Math.sin(swing + bend);
      const wTop = isRear ? 12.5 : 10.5, wMid = 5.6, wBot = 3.6;
      ctx.fillStyle = fillC;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(hipX - n1x * wTop, hipY - n1y * wTop);
      ctx.lineTo(kX - n1x * wMid, kY - n1y * wMid);
      ctx.lineTo(hX - n2x * wBot, hY - n2y * wBot);
      ctx.lineTo(hX + n2x * (wBot + 2.5), hY + n2y * wBot + 3);
      ctx.lineTo(kX + n1x * wMid, kY + n1y * wMid);
      ctx.lineTo(hipX + n1x * wTop, hipY + n1y * wTop);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // Far legs
    drawHorseLeg(-34, 8, phase + 2.55, true, horseFar);
    drawHorseLeg(34, 10, phase + 0.45, false, horseFar);

    // Lush wind-swept horse tail
    ctx.fillStyle = '#2A180E';
    ctx.beginPath();
    ctx.moveTo(-48, -14);
    ctx.bezierCurveTo(-74, -22 + Math.sin(phase * 1.4) * 8, -104, -4 + Math.cos(phase * 1.4) * 10, -116, 18 + Math.sin(phase * 1.6) * 8);
    ctx.bezierCurveTo(-96, 12, -74, 4 + Math.sin(phase * 1.4) * 6, -50, -2);
    ctx.closePath();
    ctx.fill();

    // Sculpted Arabian warhorse body with warm illuminated gradient + crisp ink outline!
    const hg = ctx.createLinearGradient(0, -72, 0, 26);
    hg.addColorStop(0, '#96623B');
    hg.addColorStop(0.45, horseCol);
    hg.addColorStop(1, '#3D2314');
    ctx.fillStyle = hg;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-50, -10);
    ctx.bezierCurveTo(-46, -28, -22, -26, 8, -22);
    ctx.bezierCurveTo(28, -22, 48, -56, 72, -64);
    ctx.lineTo(77, -75); ctx.lineTo(82, -63); ctx.lineTo(88, -73); ctx.lineTo(89, -59);
    ctx.quadraticCurveTo(99, -51, 109, -39);
    ctx.lineTo(104, -30);
    ctx.quadraticCurveTo(94, -32, 85, -36);
    ctx.bezierCurveTo(72, -20, 62, 6, 46, 18);
    ctx.bezierCurveTo(20, 23, -16, 22, -36, 18);
    ctx.bezierCurveTo(-52, 16, -56, 2, -50, -10);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Saddle cloth (bright gold-crimson trim)
    ctx.fillStyle = opts.faction === 'abbasid' ? '#2A5EA8' : '#A8261E';
    ctx.fillRect(-26, -25, 42, 18);
    ctx.strokeStyle = '#FFD978'; ctx.lineWidth = 2; ctx.strokeRect(-26, -25, 42, 18);

    // Flowing wind-blown mane
    ctx.fillStyle = '#2B1910';
    for (let m = 0; m < 5; m++) {
      const mx = 34 + m * 8.5, my = -28 - m * 7.5;
      const fl = Math.sin(phase * 2.2 + m * 0.9) * 5;
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.quadraticCurveTo(mx - 14, my - 5 + fl, mx - 26, my + 4 + fl);
      ctx.quadraticCurveTo(mx - 12, my + 6 + fl * 0.5, mx - 2, my + 6);
      ctx.closePath();
      ctx.fill();
    }

    // Near legs
    drawHorseLeg(-26, 10, phase + 3.35, true, horseCol);
    drawHorseLeg(40, 11, phase + 1.25, false, horseCol);

    // Rider billowing colorful cloak (HIGH CONTRAST!)
    ctx.fillStyle = cloakCol;
    ctx.strokeStyle = outline; ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-6, -66);
    ctx.bezierCurveTo(-36, -62 + Math.sin(phase * 1.6) * 8, -78, -46 + Math.cos(phase * 1.6) * 11, -108, -20 + Math.sin(phase * 1.8) * 10);
    ctx.bezierCurveTo(-78, -14, -44, -18, -18, -16);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Rider torso & armor tunic
    ctx.fillStyle = tunicCol;
    ctx.beginPath();
    ctx.moveTo(-18, -16);
    ctx.bezierCurveTo(-18, -42, -14, -62, -4, -70);
    ctx.lineTo(18, -68);
    ctx.quadraticCurveTo(22, -62, 22, -52);
    ctx.lineTo(34, -44); ctx.lineTo(28, -34); ctx.lineTo(16, -40);
    ctx.lineTo(18, -16);
    ctx.lineTo(26, 2); ctx.lineTo(16, 24); ctx.lineTo(4, 22); ctx.lineTo(10, 2); ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Rider face (warm skin tone) + wrapped turban or steel conical helmet
    ctx.fillStyle = '#D99E6C';
    ctx.beginPath(); ctx.arc(6, -79, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = turbanCol;
    if (opts.faction === 'abbasid') {
      // Conical steel helmet
      ctx.beginPath();
      ctx.moveTo(-6, -80); ctx.quadraticCurveTo(6, -106, 18, -80); ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else {
      // Wrapped turban with flowing tail
      ctx.beginPath(); ctx.ellipse(4, -86, 13.5, 8.5, -0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Bright Opus 5.5 golden rim-light along horse crest, muzzle & rider back
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -90); ctx.quadraticCurveTo(10, -96, 18, -82);
    ctx.moveTo(22, -54); ctx.lineTo(34, -44);
    ctx.moveTo(38, -34); ctx.bezierCurveTo(54, -56, 68, -64, 86, -60);
    ctx.quadraticCurveTo(99, -51, 108, -39);
    ctx.stroke();

    // Cavalry Lance + SIGNATURE BLAZING YELLOW SILK TASSEL
    if (lance) {
      const lx0 = -62, ly0 = -24, lx1 = 158, ly1 = -96;
      ctx.strokeStyle = '#6B4828';
      ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(lx0, ly0); ctx.lineTo(lx1, ly1); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,232,168,0.68)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(lx0, ly0 - 1.5); ctx.lineTo(lx1, ly1 - 1.5); ctx.stroke();

      ctx.fillStyle = '#F2F7FC'; ctx.strokeStyle = outline; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lx1, ly1); ctx.lineTo(lx1 + 10, ly1 - 6.5);
      ctx.lineTo(lx1 + 34, ly1 - 10.5); ctx.lineTo(lx1 + 12, ly1 + 3.5);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      if (tassel) {
        const tx = lx1 - 10, ty = ly1 + 3.5;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const tg = ctx.createRadialGradient(tx - 20, ty + 8, 4, tx - 24, ty + 10, 68);
        tg.addColorStop(0, 'rgba(255,224,78,0.85)');
        tg.addColorStop(0.45, 'rgba(248,176,34,0.38)');
        tg.addColorStop(1, 'rgba(245,168,28,0)');
        ctx.fillStyle = tg;
        ctx.beginPath(); ctx.arc(tx - 20, ty + 8, 68, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        const strands = [
          { len: 80, amp: 13, w: 8.0, col: '#FFE048', off: 0.0 },
          { len: 66, amp: 16, w: 5.5, col: '#F5B428', off: 0.85 },
          { len: 54, amp: 11, w: 3.8, col: '#FFF5BE', off: 1.7 },
        ];
        for (const s of strands) {
          ctx.strokeStyle = s.col; ctx.lineWidth = s.w; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(tx, ty);
          const w1 = Math.sin(phase * 2.5 + s.off) * s.amp;
          const w2 = Math.cos(phase * 2.5 + s.off + 1.1) * s.amp * 1.25;
          ctx.bezierCurveTo(tx - s.len * 0.35, ty + 6 + w1, tx - s.len * 0.7, ty + 15 + w2, tx - s.len, ty + 20 + w1 * 0.8);
          ctx.stroke();
        }
        ctx.fillStyle = '#FFF0A0';
        ctx.beginPath(); ctx.arc(tx, ty, 6.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  // ---- 10. OPUS 5.5 ARTICULATED COLORED CHARACTER ENGINE (IK + Tapered Limbs + Outlined Rim-Lit Robes!) ----
  function _seg(o, a, L) { return [o[0] + Math.sin(a) * L, o[1] + Math.cos(a) * L]; }
  function _taper(ctx, a, b, wa, wb) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-6;
    const nx = -dy / l, ny = dx / l, tn = Math.atan2(ny, nx);
    ctx.beginPath();
    ctx.moveTo(a[0] + nx * wa * 0.5, a[1] + ny * wa * 0.5);
    ctx.lineTo(b[0] + nx * wb * 0.5, b[1] + ny * wb * 0.5);
    ctx.arc(b[0], b[1], wb * 0.5, tn, tn + Math.PI, true);
    ctx.lineTo(a[0] - nx * wa * 0.5, a[1] - ny * wa * 0.5);
    ctx.arc(a[0], a[1], wa * 0.5, tn + Math.PI, tn, true);
    ctx.closePath(); ctx.fill();
  }

  const POSE = {
    stand:  ph => ({ lean: 0.03 * Math.sin(ph), legB: [-0.08, 0.02], legF: [0.08, -0.02], armB: [-0.15, 0.2], armF: [0.18 + 0.06 * Math.sin(ph), 0.24] }),
    march:  ph => { const s = Math.sin(ph), c = Math.cos(ph); return { lean: 0.14, bob: 0.018 * Math.abs(c), legF: [0.08 + 0.52 * s, -0.12 - 0.5 * Math.max(0, -c)], legB: [0.08 - 0.52 * s, -0.12 - 0.5 * Math.max(0, c)], armF: [-0.4 * s + 0.22, 0.7], armB: [0.4 * s + 0.15, 0.7], tail: s * 0.6 }; },
    run:    (ph, k = 1) => { const s = Math.sin(ph), c = Math.cos(ph); return { lean: 0.30 * k, bob: 0.028 * Math.abs(c) * k, flare: 0.14, sway: -0.04 * k, legF: [0.12 + 0.82 * s * k, -0.22 - 0.95 * Math.max(0, -c) * k], legB: [0.12 - 0.82 * s * k, -0.22 - 0.95 * Math.max(0, c) * k], armF: [-0.72 * s * k + 0.3, 1.15], armB: [0.72 * s * k + 0.3, 1.15], tail: s }; },
    cheer:  ph => ({ lean: -0.08, bob: 0.015 * Math.abs(Math.sin(ph * 1.5)), legB: [-0.16, 0.04], legF: [0.18, -0.05], armF: [2.75 + 0.22 * Math.sin(ph * 2), 0.25], armB: [-2.45 - 0.18 * Math.cos(ph * 2), -0.22], tail: Math.sin(ph * 2) }),
    dig:    ph => { const s = Math.sin(ph); return { lean: 0.32 + 0.24 * s, legB: [-0.26, 0.12], legF: [0.28, -0.15], armF: [1.45 - 1.15 * s, 0.55], armB: [1.15 - 0.95 * s, 0.45] }; },
    clash:  ph => { const s = Math.sin(ph * 1.6); return { lean: 0.22 + 0.14 * s, legB: [-0.34, 0.10], legF: [0.36, -0.16], armF: [1.85 + 0.85 * s, 0.35], armB: [-0.45, 0.55], tail: s }; },
    carry:  ph => { const s = Math.sin(ph), c = Math.cos(ph); return { lean: 0.05, bob: 0.014 * Math.abs(c), legF: [0.05 + 0.42 * s, -0.1 - 0.4 * Math.max(0, -c)], legB: [0.05 - 0.42 * s, -0.1 - 0.4 * Math.max(0, c)], armF: [2.58, -0.68], armB: [-2.58, 0.68] }; },
    flee:   ph => { const s = Math.sin(ph), c = Math.cos(ph); return { lean: 0.36, bob: 0.03 * Math.abs(c), flare: 0.18, legF: [0.15 + 0.86 * s, -0.25 - 0.9 * Math.max(0, -c)], legB: [0.15 - 0.86 * s, -0.25 - 0.9 * Math.max(0, c)], armF: [1.2 + 0.6 * s, 0.9], armB: [-0.7 * s, 0.9], tail: s }; },
  };

  function _drawCharShape(ctx, x, y, s, p, opts, passCol) {
    ctx.save();
    ctx.translate(x, y);
    if (p.rot) ctx.rotate(p.rot);
    ctx.scale(p.face || 1, 1);

    const robeCol   = passCol || opts.robe || '#E8A63C';
    const skinCol   = passCol || opts.skin || '#DC9F6E';
    const turbCol   = passCol || opts.turban || '#F6EBD5';
    const sashCol   = passCol || opts.sash || '#FAF0DC';
    const legCol    = passCol || opts.legColor || '#3B2820';

    const lean = p.lean || 0;
    const hip = [0, -0.46 * s - (p.bob || 0) * s];
    const sp = [Math.sin(lean), -Math.cos(lean)], pr = [Math.cos(lean), Math.sin(lean)];
    const sh = [hip[0] + sp[0] * 0.36 * s, hip[1] + sp[1] * 0.36 * s];
    const L = 0.24 * s, lw = 0.072 * s, aw = 0.052 * s, AL = 0.185 * s;

    // Legs
    ctx.fillStyle = legCol;
    const legs = [p.legB || [-0.06, 0], p.legF || [0.06, 0]];
    if (!p.noLegs) {
      for (const q of legs) {
        const k = _seg(hip, q[0], L), f = _seg(k, q[0] + q[1], L);
        _taper(ctx, hip, k, lw * 1.15, lw * 0.8);
        _taper(ctx, k, f, lw * 0.8, lw * 0.5);
        ctx.beginPath(); ctx.ellipse(f[0] + 0.032 * s, f[1] - 0.01 * s, 0.048 * s, 0.02 * s, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    const shB = [sh[0] - pr[0] * 0.03 * s, sh[1] - pr[1] * 0.03 * s];
    const shF = [sh[0] + pr[0] * 0.03 * s, sh[1] + pr[1] * 0.03 * s];
    const mkArm = (q, o) => { const e = _seg(o, q[0], AL), h = _seg(e, q[0] + q[1], AL); return [o, e, h]; };
    const aB = mkArm(p.armB || [-0.12, 0.2], shB);
    const aF = mkArm(p.armF || [0.16, 0.24], shF);

    const drawArm = a => {
      ctx.fillStyle = robeCol;
      _taper(ctx, a[0], a[1], aw, aw * 0.82);
      _taper(ctx, a[1], a[2], aw * 0.80, aw * 0.56);
      ctx.fillStyle = skinCol;
      ctx.beginPath(); ctx.arc(a[2][0], a[2][1], aw * 0.44, 0, Math.PI * 2); ctx.fill();
    };
    drawArm(aB);

    // Flowing robe torso
    const sw = 0.118 * s, ww = 0.088 * s;
    const sL = [sh[0] - pr[0] * sw, sh[1] - pr[1] * sw], sR = [sh[0] + pr[0] * sw, sh[1] + pr[1] * sw];
    const wL = [hip[0] - pr[0] * ww, hip[1] - pr[1] * ww], wR = [hip[0] + pr[0] * ww, hip[1] + pr[1] * ww];
    const fl = 1 + (p.flare || 0), sw2 = (p.sway || 0) * s;
    const hR = [hip[0] + 0.16 * s * fl + sw2, -0.10 * s], hL = [hip[0] - 0.13 * s * fl + sw2, -0.10 * s];
    ctx.fillStyle = robeCol;
    ctx.beginPath();
    ctx.moveTo(sL[0], sL[1]);
    ctx.quadraticCurveTo(sh[0] + sp[0] * 0.055 * s, sh[1] + sp[1] * 0.055 * s, sR[0], sR[1]);
    ctx.quadraticCurveTo(wR[0] + 0.015 * s, wR[1], hR[0], hR[1]);
    ctx.quadraticCurveTo((hR[0] + hL[0]) * 0.5, hR[1] + 0.03 * s, hL[0], hL[1]);
    ctx.quadraticCurveTo(wL[0] - 0.015 * s, wL[1], sL[0], sL[1]);
    ctx.closePath(); ctx.fill();

    // Diagonal waist sash (only on main color pass!)
    if (!passCol) {
      ctx.strokeStyle = sashCol;
      ctx.lineWidth = Math.max(2, 0.032 * s);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(wL[0], wL[1] + 0.02 * s); ctx.lineTo(wR[0], wR[1] - 0.02 * s); ctx.stroke();
    }

    // Neck + Head + Turban / Conical Helmet
    const hc = [sh[0] + sp[0] * 0.13 * s, sh[1] + sp[1] * 0.13 * s];
    ctx.fillStyle = skinCol;
    _taper(ctx, sh, hc, 0.062 * s, 0.048 * s);
    ctx.beginPath(); ctx.arc(hc[0], hc[1], 0.068 * s, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = turbCol;
    if (opts.helm) {
      ctx.beginPath();
      ctx.moveTo(hc[0] - 0.078 * s, hc[1] - 0.01 * s);
      ctx.quadraticCurveTo(hc[0] - 0.055 * s, hc[1] - 0.10 * s, hc[0] + 0.01 * s, hc[1] - 0.16 * s);
      ctx.quadraticCurveTo(hc[0] + 0.065 * s, hc[1] - 0.09 * s, hc[0] + 0.078 * s, hc[1] - 0.01 * s);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.beginPath(); ctx.ellipse(hc[0] - 0.004 * s, hc[1] - 0.042 * s, 0.086 * s, 0.054 * s, lean * 0.4, 0, Math.PI * 2); ctx.fill();
      if (p.tail != null) {
        const tl = p.tail;
        ctx.beginPath();
        ctx.moveTo(hc[0] - 0.06 * s, hc[1] - 0.04 * s);
        ctx.quadraticCurveTo(hc[0] - 0.17 * s, hc[1] + tl * 0.05 * s, hc[0] - 0.22 * s, hc[1] + 0.07 * s + tl * 0.03 * s);
        ctx.lineTo(hc[0] - 0.15 * s, hc[1] + 0.07 * s);
        ctx.quadraticCurveTo(hc[0] - 0.09 * s, hc[1] + 0.01 * s, hc[0] - 0.04 * s, hc[1]);
        ctx.closePath(); ctx.fill();
      }
    }

    drawArm(aF);

    // Optional held props (only on main pass!)
    if (!passCol) {
      const hand = aF[2];
      if (opts.spear) {
        const ang = typeof opts.spear === 'number' ? opts.spear : 0.08;
        ctx.strokeStyle = '#6E4C2A'; ctx.lineWidth = Math.max(2, 0.022 * s); ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hand[0] - Math.sin(ang) * 0.35 * s, hand[1] + Math.cos(ang) * 0.35 * s);
        ctx.lineTo(hand[0] + Math.sin(ang) * 0.85 * s, hand[1] - Math.cos(ang) * 0.85 * s);
        ctx.stroke();
        const tipX = hand[0] + Math.sin(ang) * 0.92 * s, tipY = hand[1] - Math.cos(ang) * 0.92 * s;
        ctx.fillStyle = '#E8F2FC';
        ctx.beginPath(); ctx.arc(tipX, tipY, 0.024 * s, 0, Math.PI * 2); ctx.fill();
      }
      if (opts.banner) {
        const bx = hand[0], by = hand[1];
        ctx.strokeStyle = '#4E331A'; ctx.lineWidth = Math.max(2.5, 0.024 * s);
        ctx.beginPath(); ctx.moveTo(bx, by + 0.25 * s); ctx.lineTo(bx, by - 0.95 * s); ctx.stroke();
        ctx.fillStyle = opts.bannerColor || '#E03828';
        ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(bx, by - 0.95 * s);
        const tWave = opts.t || 0;
        for (let k = 0; k <= 8; k++) {
          const u = k / 8;
          ctx.lineTo(bx - u * 0.52 * s, by - 0.95 * s + Math.sin(tWave * 6 - u * 5) * 0.04 * s * u);
        }
        ctx.lineTo(bx - 0.44 * s, by - 0.72 * s);
        ctx.lineTo(bx, by - 0.68 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      if (opts.sword) {
        ctx.strokeStyle = '#EAF2FA'; ctx.lineWidth = Math.max(2.5, 0.026 * s); ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(hand[0], hand[1]);
        ctx.quadraticCurveTo(hand[0] + 0.24 * s, hand[1] - 0.14 * s, hand[0] + 0.42 * s, hand[1] - 0.34 * s);
        ctx.stroke();
      }
      if (opts.torch) {
        ctx.strokeStyle = '#5B3A1E'; ctx.lineWidth = Math.max(2.5, 0.024 * s);
        ctx.beginPath(); ctx.moveTo(hand[0], hand[1]); ctx.lineTo(hand[0] + 0.06 * s, hand[1] - 0.32 * s); ctx.stroke();
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const tx = hand[0] + 0.06 * s, ty = hand[1] - 0.36 * s;
        const fl = 0.85 + 0.15 * Math.sin((opts.t || 0) * 8 + x);
        const tg = ctx.createRadialGradient(tx, ty, 2, tx, ty, 0.26 * s * fl);
        tg.addColorStop(0, 'rgba(255,244,180,0.98)');
        tg.addColorStop(0.4, 'rgba(255,126,38,0.68)');
        tg.addColorStop(1, 'rgba(255,80,18,0)');
        ctx.fillStyle = tg;
        ctx.beginPath(); ctx.arc(tx, ty, 0.26 * s * fl, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      if (opts.pickaxe) {
        ctx.strokeStyle = '#6A4728'; ctx.lineWidth = Math.max(2.5, 0.024 * s);
        const px1 = hand[0] + 0.28 * s, py1 = hand[1] - 0.22 * s;
        ctx.beginPath(); ctx.moveTo(hand[0] - 0.12 * s, hand[1] + 0.12 * s); ctx.lineTo(px1, py1); ctx.stroke();
        ctx.strokeStyle = '#C8D4E0'; ctx.lineWidth = Math.max(3, 0.03 * s);
        ctx.beginPath(); ctx.moveTo(px1 - 0.10 * s, py1 - 0.08 * s); ctx.quadraticCurveTo(px1 + 0.04 * s, py1, px1 + 0.10 * s, py1 + 0.10 * s); ctx.stroke();
      }
      if (opts.bundle) {
        const bx = aB[2][0] - 0.04 * s, by = aB[2][1] + 0.02 * s;
        ctx.fillStyle = '#C99658'; ctx.strokeStyle = '#1B1224'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(bx, by, 0.10 * s, 0.08 * s, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawArticulatedChar(ctx, x, y, height = 160, pose = null, opts = {}) {
    const p = pose || POSE.stand(opts.t || 0);
    const o = Math.max(1.8, height * 0.016);
    const lineCol = opts.outline || '#140C1E';
    const rimCol  = opts.rim || '#FFF0C8';
    // 1. Crisp 4-way dark ink outline (Opus 5.5 ofig secret!)
    for (const d of [[o, 0], [-o, 0], [0, o], [0, -o]]) {
      _drawCharShape(ctx, x + d[0], y + d[1], height, p, opts, lineCol);
    }
    // 2. Bright rim-light glow offset
    if (rimCol) {
      _drawCharShape(ctx, x + o * 1.25 * (p.face || 1), y - o * 0.55, height, p, opts, rimCol);
    }
    // 3. Vibrant colored garment + skin + turban + props!
    _drawCharShape(ctx, x, y, height, p, opts, null);
  }

  // Upgrade legacy Z3.drawFigure calls automatically to Opus 5.5 vibrant articulated characters!
  function drawFigure(ctx, x, y, scale = 1.0, phase = 0, opts = {}) {
    const idx = Math.abs(Math.floor(x * 0.13 + y * 0.07)) % ROBES.length;
    const isDarkPassed = !opts.color || opts.color === '#100D0D' || opts.color.startsWith('#0') || opts.color.startsWith('#1');
    const robe = opts.robe || (isDarkPassed ? ROBES[idx] : opts.color);
    const pose = opts.pose || POSE.march(phase);
    const pObj = Object.assign({}, pose, { face: opts.dir || 1 });
    drawArticulatedChar(ctx, x, y, 108 * scale, pObj, {
      robe,
      turban: opts.turban || '#F5E8CE',
      helm: !!opts.helm,
      spear: opts.spear ? 0.08 : false,
      torch: !!opts.torch,
      banner: !!opts.banner,
      bannerColor: opts.bannerColor,
      sword: !!opts.sword,
      pickaxe: !!opts.pickaxe,
      rim: '#FFE8B0',
      t: phase,
    });
  }

  // ---- 11. Procedural Textured Blood Moon & Lunar Eclipse ----
  function drawBloodMoon(ctx, cx, cy, r, eclipseProg = 0.85, t = 0) {
    ctx.save();
    // Outer atmospheric crimson/amber corona
    const cor = ctx.createRadialGradient(cx, cy, r * 0.82, cx, cy, r * 2.15);
    cor.addColorStop(0, `rgba(210, 62, 34, ${(0.45 * eclipseProg + 0.12).toFixed(3)})`);
    cor.addColorStop(0.45, `rgba(140, 28, 18, ${(0.24 * eclipseProg + 0.05).toFixed(3)})`);
    cor.addColorStop(1, 'rgba(20, 6, 8, 0)');
    ctx.fillStyle = cor;
    ctx.beginPath(); ctx.arc(cx, cy, r * 2.15, 0, Math.PI * 2); ctx.fill();

    // Moon disc clipped
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(moonTex, cx - r, cy - r, r * 2, r * 2);

    // Coppery blood-red umbra shadow creeping across moon
    const umbraX = lerp(cx + r * 2.15, cx - r * 0.06, clamp(eclipseProg, 0, 1));
    const umbraY = lerp(cy - r * 0.35, cy + r * 0.04, clamp(eclipseProg, 0, 1));
    const ug = ctx.createRadialGradient(umbraX, umbraY, r * 0.18, umbraX, umbraY, r * 1.38);
    ug.addColorStop(0, 'rgba(42, 8, 8, 0.90)');
    ug.addColorStop(0.58, 'rgba(138, 24, 14, 0.78)');
    ug.addColorStop(0.84, 'rgba(196, 56, 22, 0.52)');
    ug.addColorStop(1, 'rgba(196, 56, 22, 0)');
    ctx.fillStyle = ug;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Bright thin sliver rim glow when nearing totality
    const sliver = 1 - Math.abs(eclipseProg - 0.85) * 1.6;
    if (sliver > 0) {
      ctx.strokeStyle = `rgba(255, 210, 150, ${(clamp(sliver, 0, 1) * 0.55).toFixed(3)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r - 2, Math.PI * 0.75, Math.PI * 1.45);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- 12. Tactile Arab Flatbread Metaphor ("巴士拉如一块面包") ----
  function drawBreadCity(ctx, cx, cy, r, biteProg = 0, crackProg = 0, t = 0) {
    ctx.save();
    // Subtle dark pedestal shadow
    const sh = ctx.createRadialGradient(cx, cy + r * 0.12, r * 0.4, cx, cy + r * 0.12, r * 1.45);
    sh.addColorStop(0, 'rgba(0,0,0,0.68)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.12, r * 1.45, 0, Math.PI * 2); ctx.fill();

    // Draw two halves if cracking apart
    const sep = easeOut3(crackProg) * r * 0.18;
    const drawHalf = (side) => {
      ctx.save();
      ctx.translate(side * sep, side * sep * 0.25);
      ctx.rotate(side * easeOut3(crackProg) * 0.08);
      if (crackProg > 0.01) {
        ctx.beginPath();
        if (side < 0) {
          ctx.moveTo(cx - r * 1.4, cy - r * 1.4);
          ctx.lineTo(cx + 8, cy - r * 1.4);
          ctx.lineTo(cx - 14, cy - r * 0.42);
          ctx.lineTo(cx + 12, cy + r * 0.08);
          ctx.lineTo(cx - 10, cy + r * 0.52);
          ctx.lineTo(cx + 6, cy + r * 1.4);
          ctx.lineTo(cx - r * 1.4, cy + r * 1.4);
        } else {
          ctx.moveTo(cx + r * 1.4, cy - r * 1.4);
          ctx.lineTo(cx + 8, cy - r * 1.4);
          ctx.lineTo(cx - 14, cy - r * 0.42);
          ctx.lineTo(cx + 12, cy + r * 0.08);
          ctx.lineTo(cx - 10, cy + r * 0.52);
          ctx.lineTo(cx + 6, cy + r * 1.4);
          ctx.lineTo(cx + r * 1.4, cy + r * 1.4);
        }
        ctx.closePath();
        ctx.clip();
      }

      // Bread irregular round silhouette minus progressive bites from edges
      ctx.beginPath();
      const N = 96;
      for (let i = 0; i <= N; i++) {
        const ang = (i / N) * Math.PI * 2;
        let rad = r * (0.96 + 0.04 * Math.sin(ang * 5 + 0.7) + 0.025 * Math.cos(ang * 9));
        // Bite 1 (Ubulla - SE), Bite 2 (Jubba - E), Bite 3 (Ahwaz - NE), Bite 4 (S rim)
        const bites = [
          { a: 0.45,  w: 0.58, d: 0.34, p0: 0.05, p1: 0.35 },
          { a: -0.35, w: 0.62, d: 0.38, p0: 0.25, p1: 0.62 },
          { a: -1.15, w: 0.55, d: 0.32, p0: 0.48, p1: 0.85 },
          { a: 1.25,  w: 0.60, d: 0.30, p0: 0.65, p1: 1.00 },
        ];
        for (const b of bites) {
          const bp = sst(b.p0, b.p1, biteProg);
          if (bp <= 0) continue;
          let da = Math.atan2(Math.sin(ang - b.a), Math.cos(ang - b.a));
          if (Math.abs(da) < b.w) {
            const notch = Math.cos((da / b.w) * Math.PI * 0.5);
            const serration = 0.86 + 0.14 * Math.sin(da * 26);
            rad -= r * b.d * bp * notch * notch * serration;
          }
        }
        const px = cx + Math.cos(ang) * rad, py = cy + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();

      // Baked golden-ochre crust gradient
      const bg = ctx.createRadialGradient(cx - r * 0.22, cy - r * 0.22, r * 0.1, cx, cy, r * 1.05);
      bg.addColorStop(0, '#E3BC74');
      bg.addColorStop(0.55, '#B6813B');
      bg.addColorStop(0.86, '#704318');
      bg.addColorStop(1, '#3A1E0A');
      ctx.fillStyle = bg;
      ctx.fill();

      // Charred oven blisters & subtle Basra canal/city lines etched in flour
      ctx.save();
      ctx.clip();
      const rr = rng(87105);
      for (let i = 0; i < 42; i++) {
        const bx = cx + (rr() - 0.5) * r * 1.75;
        const by = cy + (rr() - 0.5) * r * 1.75;
        const br = 4 + rr() * 20;
        const bl = ctx.createRadialGradient(bx, by, 1, bx, by, br);
        bl.addColorStop(0, rr() > 0.45 ? 'rgba(54,26,8,0.48)' : 'rgba(248,224,168,0.22)');
        bl.addColorStop(1, 'rgba(54,26,8,0)');
        ctx.fillStyle = bl;
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      }
      // Subtle engraved Basra street/canal grid
      ctx.strokeStyle = 'rgba(255,224,158,0.18)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.42, 0, Math.PI * 2);
      ctx.moveTo(cx - r * 0.85, cy); ctx.lineTo(cx + r * 0.85, cy);
      ctx.moveTo(cx, cy - r * 0.85); ctx.lineTo(cx, cy + r * 0.85);
      ctx.stroke();
      ctx.restore();

      // Scorched crimson rim glow along bitten edge
      ctx.strokeStyle = biteProg > 0.05 ? `rgba(232,82,28,${(0.35 + 0.35 * biteProg).toFixed(3)})` : 'rgba(245,204,122,0.35)';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    };

    if (crackProg > 0.01) {
      drawHalf(-1);
      drawHalf(1);
      // Glowing molten fissure between the halves
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 118, 36, ${(clamp(crackProg * 1.4, 0, 1) * 0.85).toFixed(3)})`;
      ctx.shadowColor = '#FF4518'; ctx.shadowBlur = 24;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + 4, cy - r * 0.92);
      ctx.lineTo(cx - 14, cy - r * 0.42);
      ctx.lineTo(cx + 12, cy + r * 0.08);
      ctx.lineTo(cx - 10, cy + r * 0.52);
      ctx.lineTo(cx + 4, cy + r * 0.92);
      ctx.stroke();
      ctx.restore();
    } else {
      drawHalf(0);
    }
    ctx.restore();
  }

  // ---- 13. Antique Tabari Parchment Scroll Card ----
  function drawScrollQuote(ctx, x, y, w, h, quoteLines, source, alpha = 1) {
    const a = clamp(alpha, 0, 1);
    if (a <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, 'rgba(34, 26, 18, 0.92)');
    g.addColorStop(1, 'rgba(20, 15, 11, 0.94)');
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(0,0,0,0.82)'; ctx.shadowBlur = 26;
    ctx.fillRect(x, y, w, h);

    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.52)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.20)';
    ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);

    // Decorative top quote mark
    ctx.fillStyle = C.crimson;
    ctx.fillRect(x + 24, y + 22, 4, h - 44);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `600 26px ${FONT_SERIF}`;
    ctx.fillStyle = C.parchment;
    const lines = Array.isArray(quoteLines) ? quoteLines : [quoteLines];
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, x + 44, y + 26 + idx * 40);
    });

    if (source) {
      ctx.font = `500 17px ${FONT_SANS}`;
      ctx.fillStyle = C.gold;
      ctx.textAlign = 'right';
      ctx.fillText(`—— ${source}`, x + w - 26, y + h - 34);
    }
    ctx.restore();
  }

  // ---- 14. Kinetic Slam Stamp Seal ----
  function drawStampSeal(ctx, x, y, text, subtext, prog = 1, color = '#E03422') {
    const p = clamp(prog, 0, 1);
    if (p <= 0.01) return;
    const sc = lerp(2.15, 1.0, easeOut3(p));
    const a = sst(0, 0.22, p);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.rotate(-0.08);
    ctx.scale(sc, sc);

    ctx.font = `900 48px ${FONT_SERIF}`;
    const tw = ctx.measureText(text).width;
    const bw = tw + 56, bh = subtext ? 98 : 74;

    ctx.fillStyle = 'rgba(26, 4, 4, 0.84)';
    ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-bw * 0.5 + 6, -bh * 0.5 + 6, bw - 12, bh - 12);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.shadowColor = color; ctx.shadowBlur = 16;
    ctx.fillText(text, 0, subtext ? -11 : 2);

    if (subtext) {
      ctx.shadowBlur = 0;
      ctx.font = `600 18px ${FONT_SANS}`;
      ctx.fillStyle = C.parchment;
      ctx.fillText(subtext, 0, 28);
    }
    ctx.restore();
  }

  // ---- 15. Unified Cinema Finishing (Lighter Airy Vignette + Deterministic Grain + EDL Dissolves) ----
  function postProcess(ctx, t, windows, totalDur) {
    // 1. Subtle 12% radial cinema vignette (keeps scene bright & legible!)
    ctx.save();
    const vg = ctx.createRadialGradient(W * 0.5, H * 0.48, H * 0.42, W * 0.5, H * 0.5, W * 0.68);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.78, 'rgba(0,0,0,0.14)');
    vg.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    // 2. Fast deterministic tiled film grain
    const fIdx = Math.round(t * 30);
    const ox = -Math.floor(hash(fIdx * 1.37) * 256);
    const oy = -Math.floor(hash(fIdx * 2.91 + 17) * 256);
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = 0.20;
    const pat = ctx.createPattern(grainTile, 'repeat');
    ctx.translate(ox, oy);
    ctx.fillStyle = pat;
    ctx.fillRect(-ox, -oy, W, H);
    ctx.restore();

    // 3. Smooth theatrical fades at EDL boundaries (Frame 0 starts 100% INSTANTLY BRIGHT — zero black frame 0!)
    const endT = totalDur || 290;
    let bk = 0;
    for (const [w0, w1] of windows) {
      if (t >= w0 - 0.05 && t <= w1 + 0.05) {
        const fin = w0 === 0 ? 0.0 : 0.28;
        const fout = w1 >= endT - 0.5 ? 0.90 : 0.28;
        const fInA = fin > 0 ? (1 - sst(w0, w0 + fin, t)) : 0;
        bk = Math.max(fInA, sst(w1 - fout, w1, t));
      }
    }
    if (bk > 0.005) {
      ctx.fillStyle = `rgba(6,7,14,${clamp(bk, 0, 1).toFixed(4)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  global.Z3 = {
    W, H, C, IMG, ROBES, FACTION_ROBES, POSE,
    FONT_SERIF, FONT_SANS, FONT_ARAB,
    clamp, lerp, sst, easeOut3, easeIn3, easeInOut3, easeOutBack, rng, hash,
    drawBgCover, drawSky, drawPortrait, drawNameCard, drawTruthStamp, drawChapterHeader,
    drawEmbers, drawSmokeLayer, drawFireHorizon, drawHorseman, drawFigure, drawArticulatedChar,
    drawBloodMoon, drawBreadCity, drawScrollQuote, drawStampSeal, postProcess,
  };
})(window);
