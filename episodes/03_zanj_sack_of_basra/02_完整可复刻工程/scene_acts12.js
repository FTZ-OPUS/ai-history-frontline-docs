/* ============================================================================
 * 《赞吉之主》第三集《血洗巴士拉》 — 第一幕 & 第二幕电影化渲染引擎 (scene_acts12.js)
 * Exports:
 *   window.drawAct1(ctx, t, TL)  — Act 1a (21.083..38.70s) & Act 1b (54.9333..60.235s)
 *   window.drawAct2(ctx, t, TL)  — Act 2a (60.235..91.50s) & Act 2b (98.70..107.227s)
 * 1920x1080 @ 30fps · 100% Deterministic (Z3.rng / Z3.hash) · Strict y <= 875 Safe Zone
 * ============================================================================ */
(function(global) {
  'use strict';

  const Z = global.Z3;
  const W = Z.W, H = Z.H, C = Z.C;
  const clamp = Z.clamp, lerp = Z.lerp, sst = Z.sst;
  const easeOut3 = Z.easeOut3, easeIn3 = Z.easeIn3, easeInOut3 = Z.easeInOut3;
  const rng = Z.rng, hash = Z.hash;
  const FONT_SERIF = Z.FONT_SERIF, FONT_SANS = Z.FONT_SANS, FONT_ARAB = Z.FONT_ARAB;

  // ============================================================================
  // Pre-computed Deterministic Scene Data (Zero per-frame allocation)
  // ============================================================================

  // Subtle nocturnal starfield for eclipse & night canal skies
  const STARS = (() => {
    const r = rng(87109041);
    const out = [];
    for (let i = 0; i < 110; i++) {
      out.push({
        x: r() * W,
        y: r() * 520,
        rad: 0.7 + r() * 1.7,
        ph: r() * 6.283,
        spd: 1.2 + r() * 2.6,
        warm: r() > 0.68,
      });
    }
    return out;
  })();

  // Act 1 Salt-Marsh flashback rebels (869 uprising — 22 vibrant articulated Zanj rebels!)
  const MARSH_WORKERS = (() => {
    const r = rng(8690905);
    const robes = ['#D93A2B', '#E88B2E', '#F4C96B', '#F2E2C4', '#B82E28', '#E05A34'];
    const turbans = ['#FAF0DC', '#FFE08A', '#F2C14E', '#E8D5B7'];
    const arr = [];
    for (let i = 0; i < 22; i++) {
      const row = i % 2;
      arr.push({
        x: 75 + i * 85 + (r() - 0.5) * 34,
        y: (row === 0 ? 748 : 815) + (r() - 0.5) * 34,
        h: (row === 0 ? 104 : 134) + r() * 22,
        ph: r() * 6.283,
        spd: 2.6 + r() * 1.8,
        dir: i < 14 ? 1 : -1,
        robe: robes[i % robes.length],
        turban: turbans[i % turbans.length],
        sash: i % 2 === 0 ? '#FFE29A' : '#B8261E',
        torch: i % 2 === 0,
        spear: i % 3 === 1,
        banner: i === 3 || i === 9 || i === 15 || i === 19,
        cheer: i % 4 === 0 || i === 3 || i === 15,
      });
    }
    arr.sort((a, b) => a.y - b.y);
    return arr;
  })();

  // Act 1 Mukhtara marching Zanj army (871 new capital — 20 vibrant articulated Zanj warriors!)
  const MUKHTARA_TROOPS = (() => {
    const r = rng(8710906);
    const robes = ['#D93A2B', '#E88B2E', '#F2C14E', '#F2E2C4', '#C43226', '#E59F38'];
    const turbans = ['#FAF0DC', '#FFE08A', '#F5E4BE', '#FFD278'];
    const arr = [];
    for (let i = 0; i < 20; i++) {
      const depth = i % 2 === 0 ? 0 : 1;
      arr.push({
        x0: 885 + i * 54 + (r() - 0.5) * 18,
        y: depth === 0 ? 746 + (r() - 0.5) * 16 : 806 + (r() - 0.5) * 20,
        h: depth === 0 ? 94 + r() * 16 : 122 + r() * 20,
        ph: r() * 6.283,
        spd: 3.4 + r() * 0.9,
        robe: robes[i % robes.length],
        turban: turbans[i % turbans.length],
        sash: i % 2 === 0 ? '#FFE08A' : '#FAF0DC',
        torch: i % 3 === 0,
        spear: i % 3 === 1,
        sword: i % 5 === 2,
        banner: i === 1 || i === 6 || i === 11 || i === 16,
        cheer: i === 6 || i === 16,
      });
    }
    arr.sort((a, b) => a.y - b.y);
    return arr;
  })();

  // Act 2 Bughraj 50 Regular Horsemen tactical dots (EXACTLY 50!)
  const BUGHRAJ_50 = (() => {
    const out = [];
    // Tight disciplined 5-column x 10-row Abbasid defensive wedge facing right
    for (let col = 0; col < 5; col++) {
      for (let row = 0; row < 10; row++) {
        const idx = col * 10 + row;
        const chevron = Math.abs(row - 4.5) * 7.5;
        out.push({
          x: 932 + col * 36 - chevron * 0.72,
          y: 416 + row * 25 + (col % 2) * 3,
          ph: hash(idx * 3.1) * 6.283,
          idx,
        });
      }
    }
    return out;
  })();

  // Act 2 Encroaching Zanj + Bedouin Swarm (360 crimson markers sweeping inward!)
  const ZANJ_SWARM = (() => {
    const r = rng(87109072);
    const out = [];
    for (let i = 0; i < 360; i++) {
      const layer = i / 360;
      const ang = lerp(-1.28, 1.28, r());
      const dist = lerp(215, 595, Math.pow(r(), 0.78));
      const bx = 1095 + Math.cos(ang) * dist;
      const by = 528 + Math.sin(ang) * dist * 0.56;
      if (bx < 1215 || bx > 1802 || by < 382 || by > 672) {
        // Clamp neatly into the right tactical half
        const fx = lerp(1245, 1796, r());
        const fy = lerp(388, 668, r());
        out.push({ x: fx, y: fy, ph: r() * 6.283, spd: 12 + r() * 24, sz: 2.3 + r() * 2.2, layer });
      } else {
        out.push({ x: bx, y: by, ph: r() * 6.283, spd: 14 + r() * 28, sz: 2.4 + r() * 2.3, layer });
      }
    }
    return out;
  })();

  // Act 2 Burayh's hastily assembled militia digging trench (16 colorful articulated figures!)
  const MILITIA_DIGGERS = (() => {
    const r = rng(8710831);
    const robes = ['#F2E2C4', '#2EC4B6', '#FFB547', '#4A90E2', '#E5B45C', '#D96B43', '#F4C96B', '#5BA4E6'];
    const turbans = ['#FFF4DF', '#F2E2C4', '#FFE29A', '#E0ECFA'];
    const out = [];
    for (let i = 0; i < 16; i++) {
      const row = i % 2;
      out.push({
        x: 130 + i * 110 + (r() - 0.5) * 34,
        y: (row === 0 ? 724 : 786) + (r() - 0.5) * 28,
        h: (row === 0 ? 112 : 136) + r() * 18,
        ph: r() * 6.283,
        dir: i % 3 === 0 ? -1 : 1,
        robe: robes[i % robes.length],
        turban: turbans[i % turbans.length],
        sash: i % 2 === 0 ? '#D96B43' : '#FAF0DC',
        pickaxe: i % 5 !== 4,
        bundle: i % 5 === 4,
        spear: i === 2 || i === 13,
      });
    }
    out.sort((a, b) => a.y - b.y);
    return out;
  })();

  // Act 2 Part B Militia fleeing at the trench (14 brightly-robed articulated figures!)
  const FLEEING_MILITIA = (() => {
    const r = rng(87109069);
    const robes = ['#F2E2C4', '#2EC4B6', '#FFB547', '#4A90E2', '#E5B45C', '#D96B43', '#F4C96B'];
    const turbans = ['#FFF4DF', '#F2E2C4', '#FFE08A'];
    const out = [];
    for (let i = 0; i < 14; i++) {
      const row = i % 2;
      out.push({
        x0: 1050 + i * 44 + (r() - 0.5) * 24,
        y: (row === 0 ? 688 : 762) + (r() - 0.5) * 44,
        h: (row === 0 ? 104 : 132) + r() * 18,
        spd: 145 + r() * 125,
        delay: r() * 0.48,
        ph: r() * 6.283,
        robe: robes[i % robes.length],
        turban: turbans[i % turbans.length],
        sash: i % 2 === 0 ? '#2B5B84' : '#C95A2B',
        spear: i % 3 === 0,
        pickaxe: i % 3 === 1,
      });
    }
    out.sort((a, b) => a.y - b.y);
    return out;
  })();

  // ============================================================================
  // Shared Chiaroscuro & Architectural Drawing Helpers
  // ============================================================================

  /**
   * Draws bg_eclipse with Ken Burns motion AND seamlessly veils the static painted
   * moon at (705, 235) with layered dark nocturnal storm clouds so our animated
   * Z3.drawBloodMoon is ALWAYS the single true moon in the sky.
   */
  function drawEclipseBg(ctx, t, opts = {}) {
    const zoom = opts.zoom !== undefined ? opts.zoom : 1.05;
    const panX = opts.panX || 0;
    const panY = opts.panY || 0;
    const dim  = opts.dim !== undefined ? opts.dim : 0.36;
    const tint = opts.tint || null;
    const veilMoon = opts.veilMoon !== undefined ? opts.veilMoon : 1.0;

    Z.drawBgCover(ctx, 'bg_eclipse', {
      zoom, panX, panY, dim, tint,
      subShade: opts.subShade !== undefined ? opts.subShade : 0.76,
      alpha: opts.alpha,
    });

    // Cover static painted blood moon (~705, 235 in 1920x1080 source) with organic storm clouds
    if (veilMoon > 0.01) {
      const mx = W * 0.5 + (705 - W * 0.5) * zoom + panX;
      const my = H * 0.5 + (235 - H * 0.5) * zoom + panY;
      const mr = 175 * zoom;

      ctx.save();
      ctx.globalAlpha = clamp(veilMoon, 0, 1) * (opts.alpha !== undefined ? opts.alpha : 1);
      // Primary deep storm cloud cover
      const cg = ctx.createRadialGradient(mx, my, mr * 0.15, mx, my, mr * 1.45);
      cg.addColorStop(0, 'rgba(11, 16, 24, 0.99)');
      cg.addColorStop(0.55, 'rgba(12, 18, 28, 0.94)');
      cg.addColorStop(0.82, 'rgba(14, 21, 32, 0.62)');
      cg.addColorStop(1, 'rgba(14, 21, 32, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.ellipse(mx + 12, my - 4, mr * 1.55, mr * 1.25, -0.12, 0, Math.PI * 2);
      ctx.fill();

      // Secondary drifting cloud wisps across masked sky patch so it looks 100% painted
      for (let i = 0; i < 4; i++) {
        const drift = Math.sin(t * 0.22 + i * 1.7) * 24;
        const cx = mx - 90 + i * 74 + drift;
        const cy = my - 35 + (i % 2) * 58;
        const rx = (115 + i * 22) * zoom;
        const ry = (54 + (i % 2) * 20) * zoom;
        const wg = ctx.createRadialGradient(cx, cy, 8, cx, cy, rx);
        wg.addColorStop(0, 'rgba(17, 25, 36, 0.65)');
        wg.addColorStop(0.6, 'rgba(11, 16, 24, 0.34)');
        wg.addColorStop(1, 'rgba(11, 16, 24, 0)');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, -0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Subtle animated firelight pulse on the Mukhtara terrace braziers (left foreground)
    if (opts.brazierGlow !== false) {
      const bx1 = W * 0.5 + (242 - W * 0.5) * zoom + panX;
      const by1 = H * 0.5 + (822 - H * 0.5) * zoom + panY;
      const bx2 = W * 0.5 + (522 - W * 0.5) * zoom + panX;
      const by2 = H * 0.5 + (756 - H * 0.5) * zoom + panY;
      const fl1 = 0.78 + 0.22 * Math.sin(t * 7.4 + 0.6);
      const fl2 = 0.78 + 0.22 * Math.sin(t * 6.3 + 2.1);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (opts.alpha !== undefined ? opts.alpha : 1) * 0.38;
      for (const [bx, by, rad, fl] of [[bx1, by1, 170, fl1], [bx2, by2, 115, fl2]]) {
        const fg = ctx.createRadialGradient(bx, by, 6, bx, by, rad * fl);
        fg.addColorStop(0, 'rgba(255, 196, 86, 0.62)');
        fg.addColorStop(0.45, 'rgba(228, 92, 24, 0.25)');
        fg.addColorStop(1, 'rgba(228, 92, 24, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(bx, by, rad * fl, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  /** Subtle twinkling stars in upper sky */
  function drawStars(ctx, t, alpha = 0.55, yMax = 480) {
    if (alpha <= 0.01) return;
    ctx.save();
    for (const s of STARS) {
      if (s.y > yMax) continue;
      const tw = 0.45 + 0.55 * Math.sin(t * s.spd + s.ph);
      const a = alpha * tw * (1 - s.y / (yMax + 80));
      if (a <= 0.01) continue;
      ctx.fillStyle = s.warm
        ? `rgba(255, 224, 176, ${a.toFixed(3)})`
        : `rgba(205, 224, 255, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Animated liquid water reflection ripples (crimson blood-moon or firelit night canal) */
  function drawWaterRipples(ctx, t, x, y, w, h, lightX, opts = {}) {
    const col = opts.color || [215, 58, 34];
    const colHot = opts.hotColor || [255, 152, 92];
    const intensity = opts.intensity !== undefined ? opts.intensity : 0.75;
    const rows = opts.rows || 28;
    const seed = opts.seed || 7731;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < rows; i++) {
      const frac = i / (rows - 1);
      const yy = y + Math.pow(frac, 1.32) * h;
      const spread = lerp(65, 290, frac);
      const sway = Math.sin(t * (2.1 + frac * 1.4) + i * 0.92) * (12 + frac * 28);
      const len = (42 + hash(seed + i * 3.7) * 125) * (0.55 + frac * 0.95);
      const cx = lightX + sway + (hash(seed + i * 7.1) - 0.5) * spread * 0.65;
      const flick = 0.58 + 0.42 * Math.sin(t * (4.2 + hash(seed + i) * 3.0) + i * 1.7);
      const a = intensity * flick * (0.14 + 0.30 * Math.sin(frac * Math.PI));
      const hot = frac < 0.45 ? 0.55 : 0.25;
      const cr = Math.round(lerp(col[0], colHot[0], hot));
      const cg = Math.round(lerp(col[1], colHot[1], hot));
      const cb = Math.round(lerp(col[2], colHot[2], hot));

      const rg = ctx.createLinearGradient(cx - len, yy, cx + len, yy);
      rg.addColorStop(0, `rgba(${cr},${cg},${cb},0)`);
      rg.addColorStop(0.5, `rgba(${cr},${cg},${cb},${a.toFixed(3)})`);
      rg.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = rg;
      ctx.fillRect(cx - len, yy - (1.2 + frac * 2.2), len * 2, 2.4 + frac * 4.4);
    }
    ctx.restore();
  }

  /** Smoked museum glass card with fine architectural gold/faction framing */
  function drawGlassPanel(ctx, x, y, w, h, opts = {}) {
    const a = clamp(opts.alpha !== undefined ? opts.alpha : 1, 0, 1);
    if (a <= 0.01) return;
    const accent = opts.accent || C.gold;
    const border = opts.border || 'rgba(217, 164, 65, 0.42)';
    const bg0 = opts.bg0 || 'rgba(10, 11, 15, 0.88)';
    const bg1 = opts.bg1 || 'rgba(15, 13, 14, 0.78)';

    ctx.save();
    ctx.globalAlpha = a;
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, bg0);
    g.addColorStop(1, bg1);
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(0,0,0,0.78)';
    ctx.shadowBlur = 28;
    ctx.fillRect(x, y, w, h);

    ctx.shadowBlur = 0;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.3;
    ctx.strokeRect(x, y, w, h);

    // Subtle inner museum hairline
    ctx.strokeStyle = 'rgba(255, 232, 185, 0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 7, y + 7, w - 14, h - 14);

    // Accent bar
    if (opts.leftBar !== false) {
      ctx.fillStyle = accent;
      ctx.fillRect(x, y, 4.5, h);
    }

    // Subtle corner L-brackets
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    const cl = 14;
    ctx.beginPath();
    ctx.moveTo(x + w - cl, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + cl);
    ctx.moveTo(x + w - cl, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - cl);
    ctx.stroke();

    ctx.restore();
  }

  /** Rich Abbasid architectural skyline silhouette (domes, minarets, battlements, palms) */
  function drawSkylineSilhouette(ctx, x0, x1, yBase, t, opts = {}) {
    const col = opts.color || '#0B090C';
    const rim = opts.rim || 'rgba(235, 118, 48, 0.34)';
    const scale = opts.scale || 1.0;
    const seed = opts.seed || 871;
    const r = rng(seed);

    ctx.save();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x0, yBase + 160);
    ctx.lineTo(x0, yBase);

    let cx = x0;
    const arches = [];
    while (cx < x1) {
      const type = r();
      if (type < 0.24) {
        // Pointed Abbasid dome on drum
        const dw = (58 + r() * 44) * scale;
        const dh = (48 + r() * 46) * scale;
        const baseH = (26 + r() * 24) * scale;
        ctx.lineTo(cx, yBase - baseH);
        ctx.lineTo(cx + dw * 0.14, yBase - baseH);
        ctx.quadraticCurveTo(cx + dw * 0.18, yBase - baseH - dh * 0.85, cx + dw * 0.5, yBase - baseH - dh);
        ctx.quadraticCurveTo(cx + dw * 0.82, yBase - baseH - dh * 0.85, cx + dw * 0.86, yBase - baseH);
        ctx.lineTo(cx + dw, yBase - baseH);
        arches.push({ x: cx + dw * 0.5, y: yBase - baseH - dh, type: 'finial' });
        cx += dw;
      } else if (type < 0.42) {
        // Slender minaret / watchtower
        const mw = (18 + r() * 14) * scale;
        const mh = (82 + r() * 68) * scale;
        ctx.lineTo(cx, yBase - mh * 0.72);
        ctx.lineTo(cx - 4 * scale, yBase - mh * 0.72);
        ctx.lineTo(cx - 4 * scale, yBase - mh * 0.78);
        ctx.lineTo(cx + 2 * scale, yBase - mh * 0.78);
        ctx.lineTo(cx + mw * 0.5, yBase - mh);
        ctx.lineTo(cx + mw - 2 * scale, yBase - mh * 0.78);
        ctx.lineTo(cx + mw + 4 * scale, yBase - mh * 0.78);
        ctx.lineTo(cx + mw + 4 * scale, yBase - mh * 0.72);
        ctx.lineTo(cx + mw, yBase - mh * 0.72);
        ctx.lineTo(cx + mw, yBase - 14 * scale);
        cx += mw + 10 * scale;
      } else {
        // Crenellated mud-brick bastion wall
        const bw = (70 + r() * 90) * scale;
        const bh = (28 + r() * 34) * scale;
        const steps = Math.max(3, Math.floor(bw / (16 * scale)));
        const sw = bw / steps;
        ctx.lineTo(cx, yBase - bh);
        for (let s = 0; s < steps; s++) {
          const sx = cx + s * sw;
          ctx.lineTo(sx + sw * 0.25, yBase - bh);
          ctx.lineTo(sx + sw * 0.25, yBase - bh - 7 * scale);
          ctx.lineTo(sx + sw * 0.75, yBase - bh - 7 * scale);
          ctx.lineTo(sx + sw * 0.75, yBase - bh);
        }
        ctx.lineTo(cx + bw, yBase - bh);
        cx += bw;
      }
    }
    ctx.lineTo(x1, yBase);
    ctx.lineTo(x1, yBase + 160);
    ctx.closePath();
    ctx.fill();

    // Subtle glowing firelight/moonlight rim along roof crest
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Spire finials
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    for (const a of arches) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(a.x, a.y - 12 * scale);
      ctx.stroke();
    }

    // Optional warm lit windows along city wall
    if (opts.litWindows) {
      const wr = rng(seed + 99);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 24; i++) {
        const wx = lerp(x0 + 20, x1 - 20, wr());
        const wy = yBase - (8 + wr() * 24) * scale;
        const fl = 0.55 + 0.45 * Math.sin(t * (3.5 + wr() * 4) + i * 1.9);
        ctx.fillStyle = `rgba(255, 174, 68, ${(0.45 * fl).toFixed(3)})`;
        ctx.fillRect(wx, wy, 4 * scale, 7 * scale);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /** Fluttering vertical Arab war banner */
  function drawWarBanner(ctx, x, y, h, t, opts = {}) {
    const col = opts.color || '#A61F18';
    const trim = opts.trim || '#E4B14C';
    const dir = opts.dir || 1;
    const wave1 = Math.sin(t * 4.4 + x * 0.03) * 14 * dir;
    const wave2 = Math.cos(t * 5.2 + x * 0.04) * 18 * dir;

    ctx.save();
    // Pole
    ctx.strokeStyle = '#3E2B1B';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
    // Brass finial
    ctx.fillStyle = trim;
    ctx.beginPath(); ctx.arc(x, y - h - 4, 4.2, 0, Math.PI * 2); ctx.fill();
    // Pennant silk
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y - h + 6);
    ctx.bezierCurveTo(x + 28 * dir, y - h + 10 + wave1 * 0.4, x + 56 * dir, y - h + 2 + wave2 * 0.5, x + 84 * dir, y - h + 16 + wave1);
    ctx.lineTo(x + 66 * dir, y - h + 28 + wave2 * 0.7);
    ctx.lineTo(x + 80 * dir, y - h + 40 + wave1 * 0.8);
    ctx.bezierCurveTo(x + 48 * dir, y - h + 38 + wave2 * 0.4, x + 22 * dir, y - h + 36, x, y - h + 38);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  /** Dramatic Ceremonial Lance + Blazing Yellow Silk Tassel Showcase (Ali ibn Aban motif) */
  function drawTasselLanceMotif(ctx, x0, y0, x1, y1, t, alpha = 1) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);

    // Lance wooden shaft
    const sg = ctx.createLinearGradient(x0, y0, x1, y1);
    sg.addColorStop(0, '#2A1B10');
    sg.addColorStop(0.65, '#6B492A');
    sg.addColorStop(1, '#4C331C');
    ctx.strokeStyle = sg;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();

    // Steel blade direction unit vector
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    const nx = -uy, ny = ux;

    // Socket & Gleaming Steel Leaf Spearhead
    const bx = x1 + ux * 68, by = y1 + uy * 68;
    const bg = ctx.createLinearGradient(x1, y1, bx, by);
    bg.addColorStop(0, '#8A96A4');
    bg.addColorStop(0.5, '#EBF2FA');
    bg.addColorStop(1, '#B8C4D4');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(x1 - ux * 6, y1 - uy * 6);
    ctx.lineTo(x1 + ux * 18 + nx * 11, y1 + uy * 18 + ny * 11);
    ctx.lineTo(bx, by);
    ctx.lineTo(x1 + ux * 18 - nx * 11, y1 + uy * 18 - ny * 11);
    ctx.closePath();
    ctx.fill();
    // Midrib highlight
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x1 + ux * 4, y1 + uy * 4); ctx.lineTo(bx - ux * 4, by - uy * 4); ctx.stroke();

    // Knot position just behind spearhead
    const kx = x1 - ux * 16, ky = y1 - uy * 16;

    // Luminous golden aura behind yellow silk tassel
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(kx - 42, ky + 22, 6, kx - 52, ky + 24, 118);
    aura.addColorStop(0, 'rgba(255, 214, 62, 0.56)');
    aura.addColorStop(0.45, 'rgba(235, 158, 28, 0.22)');
    aura.addColorStop(1, 'rgba(235, 158, 28, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(kx - 48, ky + 22, 118, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Flowing multi-ribbon yellow silk tassel (vivid historical signature!)
    const ribbons = [
      { L: 148, amp: 18, w: 10.5, col: '#FFD43B', off: 0.0, drop: 26 },
      { L: 126, amp: 22, w: 7.5,  col: '#EFA91E', off: 0.85, drop: 42 },
      { L: 108, amp: 14, w: 5.5,  col: '#FFF0A0', off: 1.75, drop: 18 },
      { L: 92,  amp: 20, w: 4.0,  col: '#D88E14', off: 2.55, drop: 52 },
    ];
    for (const r of ribbons) {
      const w1 = Math.sin(t * 4.8 + r.off) * r.amp;
      const w2 = Math.cos(t * 4.4 + r.off + 1.2) * r.amp * 1.25;
      ctx.strokeStyle = r.col;
      ctx.lineWidth = r.w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx, ky);
      ctx.bezierCurveTo(
        kx - r.L * 0.34, ky + r.drop * 0.35 + w1,
        kx - r.L * 0.68, ky + r.drop * 0.72 + w2,
        kx - r.L,        ky + r.drop + w1 * 0.7
      );
      ctx.stroke();
    }

    // Wrapped gold collar knot
    ctx.fillStyle = '#FFE374';
    ctx.beginPath(); ctx.arc(kx, ky, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#996210';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.restore();
  }

  /** Mesopotamian marsh war-skiff (mashhuf curved prow) in warm sunlit wood + colored articulated Zanj crew! */
  function drawWarSkiff(ctx, x, y, scale, dir, t, opts = {}) {
    const ph = opts.phase || 0;
    const bob = Math.sin(t * 2.8 + ph) * 3.5;
    const pitch = Math.sin(t * 2.2 + ph + 0.8) * 0.025;
    const zRobes = Z.FACTION_ROBES.zanj;
    ctx.save();
    ctx.translate(x, y + bob * scale);
    ctx.rotate(pitch);
    ctx.scale(scale * dir, scale);

    // Warm golden reflection on teal canal water beneath sunlit wooden hull
    if (opts.torch !== false) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fl = 0.82 + 0.18 * Math.sin(t * 7.6 + ph);
      const rg = ctx.createRadialGradient(22, 20, 4, 22, 22, 94 * fl);
      rg.addColorStop(0, 'rgba(255, 210, 102, 0.50)');
      rg.addColorStop(0.5, 'rgba(235, 118, 42, 0.22)');
      rg.addColorStop(1, 'rgba(235, 118, 42, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.ellipse(16, 20, 98 * fl, 24 * fl, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 3 Vivid Colored Articulated Zanj Crew (Stern Rower, Mid Archer, Prow Torch/Spear Raider!)
    const rowPh = t * 4.4 + ph;
    // Stern rower paddling energetically
    Z.drawArticulatedChar(ctx, -44, 22, 74, Object.assign(Z.POSE.dig(rowPh), { face: 1, noLegs: true }), {
      robe: zRobes[Math.floor(ph * 3) % zRobes.length],
      turban: '#FAF0DC',
      sash: '#FFE08A',
      rim: '#FFE8A6',
      t,
    });
    // Animated wooden rowing oar dipping into the teal canal
    ctx.strokeStyle = '#6E4520';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    const oarS = Math.sin(rowPh) * 14;
    ctx.beginPath();
    ctx.moveTo(-40, -14);
    ctx.lineTo(-56 + oarS, 26);
    ctx.stroke();

    // Mid-hull Zanj archer aiming upward with curved bow & glowing arrow
    Z.drawArticulatedChar(ctx, -2, 20, 78, Object.assign(Z.POSE.clash(t * 2.2 + ph), { face: 1, noLegs: true }), {
      robe: zRobes[(Math.floor(ph * 3) + 1) % zRobes.length],
      turban: '#FFE4A2',
      sash: '#B8261E',
      rim: '#FFE8A6',
      t,
    });
    // Curved bow + blazing arrow tip
    ctx.strokeStyle = '#E8B868';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(16, -34, 18, -1.15, 0.72);
    ctx.stroke();
    ctx.strokeStyle = '#FFE496';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(4, -30); ctx.lineTo(36, -46); ctx.stroke();

    // Prow warrior raising torch / banner & spear
    Z.drawArticulatedChar(ctx, 36, 20, 78, Object.assign(Z.POSE.cheer(t * 2.6 + ph), { face: 1, noLegs: true }), {
      robe: zRobes[(Math.floor(ph * 3) + 3) % zRobes.length],
      turban: '#FAF0DC',
      sash: '#E03828',
      torch: opts.torch !== false,
      spear: !opts.torch ? 0.16 : false,
      rim: '#FFF0B8',
      t,
    });

    // Warm Sunlit Wooden Marsh Skiff Hull (#A06A34 -> #5C3818) + Crisp Ink Outline!
    const hg = ctx.createLinearGradient(0, -24, 0, 18);
    hg.addColorStop(0, '#C48844');
    hg.addColorStop(0.42, '#A06A34');
    hg.addColorStop(1, '#583416');
    ctx.fillStyle = hg;
    ctx.strokeStyle = '#18101E';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-102, -24);
    ctx.quadraticCurveTo(-76, 15, -44, 17);
    ctx.lineTo(50, 17);
    ctx.quadraticCurveTo(84, 15, 114, -28);
    ctx.quadraticCurveTo(86, 2, 52, 4);
    ctx.lineTo(-48, 4);
    ctx.quadraticCurveTo(-78, 2, -102, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Horizontal timber plank seam line
    ctx.strokeStyle = 'rgba(42, 22, 10, 0.58)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-78, 4);
    ctx.quadraticCurveTo(0, 12, 82, 3);
    ctx.stroke();

    // Bright Golden Gunwale Rail Highlight!
    ctx.strokeStyle = '#FFD978';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-99, -22);
    ctx.quadraticCurveTo(-74, 2, -46, 4);
    ctx.lineTo(52, 4);
    ctx.quadraticCurveTo(86, 2, 110, -25);
    ctx.stroke();

    // Luminous golden-teal waterline wake
    ctx.strokeStyle = 'rgba(255, 228, 152, 0.52)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-118, 18);
    ctx.quadraticCurveTo(-48, 14 + Math.sin(t * 5 + ph) * 2.5, 74, 18);
    ctx.stroke();

    ctx.restore();
  }

  /** Parabolic flaming arrow trail for night canal raids */
  function drawFlamingArrow(ctx, x0, y0, x1, y1, peakH, prog) {
    const p = clamp(prog, 0, 1);
    if (p <= 0.01 || p >= 0.99) return;
    const pt = (u) => ({
      x: lerp(x0, x1, u),
      y: lerp(y0, y1, u) - Math.sin(u * Math.PI) * peakH,
    });
    const head = pt(p);
    const tail = pt(Math.max(0, p - 0.24));

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
    g.addColorStop(0, 'rgba(235, 70, 20, 0)');
    g.addColorStop(0.65, 'rgba(255, 132, 34, 0.65)');
    g.addColorStop(1, 'rgba(255, 242, 180, 0.96)');
    ctx.strokeStyle = g;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const steps = 10;
    for (let s = 0; s <= steps; s++) {
      const u = lerp(Math.max(0, p - 0.24), p, s / steps);
      const q = pt(u);
      if (s === 0) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
    }
    ctx.stroke();

    const hg = ctx.createRadialGradient(head.x, head.y, 1, head.x, head.y, 14);
    hg.addColorStop(0, 'rgba(255, 250, 215, 0.95)');
    hg.addColorStop(0.45, 'rgba(255, 118, 28, 0.55)');
    hg.addColorStop(1, 'rgba(255, 60, 12, 0)');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(head.x, head.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /**
   * Monumental Abbasid City Gate of Basra — massive mud-brick pointed archway
   * whose two iron-studded timber doors slowly swing wide open (openProg: 0 -> 1),
   * spilling golden interior city light across the dark threshold.
   */
  function drawBasraGate(ctx, t, openProg, alpha = 1) {
    const op = clamp(openProg, 0, 1);
    const cx = 960;
    const archW = 580; // aperture x: 670..1250
    const archL = cx - archW * 0.5;
    const archR = cx + archW * 0.5;
    const springY = 420;
    const apexY = 175;
    const floorY = 855;

    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);

    // 1. Interior view through the open gate (warm golden-amber vulnerable city street!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(archL, floorY);
    ctx.lineTo(archL, springY);
    ctx.quadraticCurveTo(archL + 15, apexY + 42, cx, apexY);
    ctx.quadraticCurveTo(archR - 15, apexY + 42, archR, springY);
    ctx.lineTo(archR, floorY);
    ctx.closePath();
    ctx.clip();

    // Inner painted mosque/street bathed in warm vulnerable golden light
    const innerZoom = lerp(1.06, 1.18, op);
    Z.drawBgCover(ctx, 'bg_mosque', {
      zoom: innerZoom,
      panY: -20,
      dim: lerp(0.58, 0.22, op),
      tint: `rgba(215, 134, 42, ${(0.22 + op * 0.24).toFixed(3)})`,
      subShade: 0.28,
    });

    // Golden atmospheric light haze radiating from deep within Basra
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ig = ctx.createRadialGradient(cx, 620, 30, cx, 560, 420);
    ig.addColorStop(0, `rgba(255, 206, 108, ${(0.18 + op * 0.44).toFixed(3)})`);
    ig.addColorStop(0.55, `rgba(232, 118, 36, ${(0.10 + op * 0.22).toFixed(3)})`);
    ig.addColorStop(1, 'rgba(180, 52, 12, 0)');
    ctx.fillStyle = ig;
    ctx.fillRect(archL, apexY, archW, floorY - apexY);
    ctx.restore();

    // Distant interior Basra mosque dome & street lanterns silhouetted in golden mist
    drawSkylineSilhouette(ctx, archL - 20, archR + 20, 742, t, {
      color: 'rgba(34, 20, 12, 0.72)',
      rim: 'rgba(255, 206, 112, 0.42)',
      scale: 0.76,
      seed: 871907,
      litWindows: true,
    });

    // Perspective stone street leading inside
    const sg = ctx.createLinearGradient(cx, 735, cx, floorY);
    sg.addColorStop(0, 'rgba(195, 138, 62, 0.35)');
    sg.addColorStop(1, 'rgba(42, 24, 14, 0.88)');
    ctx.fillStyle = sg;
    ctx.fillRect(archL, 735, archW, floorY - 735);

    // 2. Massive Iron-Studded Timber Doors swinging INWARD in true 3D foreshortening
    const ang = lerp(0.05, 1.24, op); // radians swung open inward
    const leafW = archW * 0.5;
    const drawDoorLeaf = (side) => {
      // side = -1 (left hinge at archL), +1 (right hinge at archR)
      const hingeX = side < 0 ? archL : archR;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const projW = Math.max(14, leafW * cosA);
      const innerEdgeX = hingeX - side * projW;
      const perspShift = sinA * 46; // inward top/bottom convergence!
      const topOuterY = apexY + 8;
      const topInnerY = apexY + 8 + perspShift * 0.95;
      const botOuterY = floorY;
      const botInnerY = floorY - perspShift * 0.72;

      ctx.save();
      // Door leaf wood gradient (darkens as it turns edge-on, lit on inner rim by golden street!)
      const dg = ctx.createLinearGradient(hingeX, 0, innerEdgeX, 0);
      dg.addColorStop(0, '#1B110A');
      dg.addColorStop(0.68, '#2C1B10');
      dg.addColorStop(0.92, '#4A2C16');
      dg.addColorStop(1, `rgba(248, 186, 86, ${(0.35 + op * 0.52).toFixed(3)})`);
      ctx.fillStyle = dg;

      ctx.beginPath();
      ctx.moveTo(hingeX, topOuterY);
      ctx.lineTo(innerEdgeX, topInnerY);
      ctx.lineTo(innerEdgeX, botInnerY);
      ctx.lineTo(hingeX, botOuterY);
      ctx.closePath();
      ctx.fill();

      // Heavy vertical timber planks
      ctx.strokeStyle = 'rgba(10, 6, 4, 0.72)';
      ctx.lineWidth = 2;
      for (let p = 1; p < 5; p++) {
        const u = p / 5;
        const px = lerp(hingeX, innerEdgeX, u);
        const py0 = lerp(topOuterY, topInnerY, u);
        const py1 = lerp(botOuterY, botInnerY, u);
        ctx.beginPath(); ctx.moveTo(px, py0); ctx.lineTo(px, py1); ctx.stroke();
      }

      // 3 Forged iron horizontal cross-bands + bosses/studs
      for (const frac of [0.34, 0.58, 0.80]) {
        const y0 = lerp(topOuterY, botOuterY, frac);
        const y1 = lerp(topInnerY, botInnerY, frac);
        ctx.strokeStyle = '#151418';
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.moveTo(hingeX, y0); ctx.lineTo(innerEdgeX, y1); ctx.stroke();
        ctx.strokeStyle = 'rgba(180, 146, 98, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(hingeX, y0 - 4); ctx.lineTo(innerEdgeX, y1 - 4); ctx.stroke();

        // Iron rivets
        for (let s = 1; s <= 4; s++) {
          const u = s / 5;
          const sx = lerp(hingeX, innerEdgeX, u);
          const sy = lerp(y0, y1, u);
          ctx.fillStyle = '#3B3530';
          ctx.beginPath(); ctx.ellipse(sx, sy, Math.max(1.5, 4.2 * cosA), 4.2, 0, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Heavy bronze door-ring knocker
      const rX = lerp(hingeX, innerEdgeX, 0.72);
      const rY = lerp(topOuterY, botOuterY, 0.64) - perspShift * 0.22;
      ctx.strokeStyle = 'rgba(218, 166, 76, 0.78)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(rX, rY, Math.max(3, 18 * cosA), 18, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Thick edge thickness of swinging door
      ctx.fillStyle = '#52341C';
      ctx.fillRect(innerEdgeX - (side < 0 ? 0 : 7), topInnerY, 7, botInnerY - topInnerY);

      ctx.restore();
    };
    drawDoorLeaf(-1);
    drawDoorLeaf(1);

    ctx.restore(); // end archway interior clip

    // 3. Monumental Mud-Brick Fortress Wall & Pointed Arch Masonry Surrounding Aperture
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    // Punch out archway opening (counter-clockwise evenodd)
    ctx.moveTo(archL, floorY);
    ctx.lineTo(archL, springY);
    ctx.quadraticCurveTo(archL + 15, apexY + 42, cx, apexY);
    ctx.quadraticCurveTo(archR - 15, apexY + 42, archR, springY);
    ctx.lineTo(archR, floorY);
    ctx.closePath();

    // Warm sunlit-twilight weathered adobe-brick masonry gradient (crisp relief, never pitch black!)
    const wg = ctx.createRadialGradient(cx, 520, 240, cx, 500, 1080);
    wg.addColorStop(0, '#543D2C');
    wg.addColorStop(0.45, '#382924');
    wg.addColorStop(0.85, '#241B22');
    wg.addColorStop(1, '#16111B');
    ctx.fillStyle = wg;
    ctx.fill('evenodd');

    // Architectural masonry brick courses & flanking fortress towers
    ctx.save();
    ctx.clip('evenodd');

    // Subtle mud-brick courses
    ctx.strokeStyle = 'rgba(218, 178, 122, 0.06)';
    ctx.lineWidth = 1.2;
    for (let y = 80; y < floorY; y += 28) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Flanking monumental bastion pillars (left x=420..625, right x=1295..1500)
    for (const [bx, bw] of [[410, 215], [1295, 215]]) {
      const bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      bg.addColorStop(0, 'rgba(6, 5, 7, 0.82)');
      bg.addColorStop(0.5, 'rgba(54, 40, 28, 0.34)');
      bg.addColorStop(1, 'rgba(6, 5, 7, 0.86)');
      ctx.fillStyle = bg;
      ctx.fillRect(bx, 60, bw, floorY - 60);
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.16)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, 60, bw, floorY - 60);

      // Narrow vertical arrow-slit embrasures on flanking bastions
      for (const sy of [235, 445]) {
        ctx.fillStyle = '#040406';
        ctx.fillRect(bx + bw * 0.5 - 6, sy, 12, 74);
        ctx.strokeStyle = 'rgba(220, 165, 86, 0.22)';
        ctx.strokeRect(bx + bw * 0.5 - 6, sy, 12, 74);
      }
    }

    // Carved decorative spandrel medallion circles above arch shoulders
    for (const mx of [cx - 265, cx + 265]) {
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx, 232, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(mx, 232, 22, 0, Math.PI * 2); ctx.stroke();
    }

    // Stepped Abbasid crenellation parapet shadow along top
    ctx.fillStyle = '#070609';
    for (let px = 0; px < W; px += 96) {
      ctx.fillRect(px, 0, 56, 56);
      ctx.fillRect(px + 10, 56, 36, 18);
    }
    ctx.restore(); // end wall clip

    // Illuminated carved voussoir rim around the pointed arch opening!
    ctx.strokeStyle = `rgba(245, 192, 102, ${(0.28 + op * 0.44).toFixed(3)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(archL, floorY);
    ctx.lineTo(archL, springY);
    ctx.quadraticCurveTo(archL + 15, apexY + 42, cx, apexY);
    ctx.quadraticCurveTo(archR - 15, apexY + 42, archR, springY);
    ctx.lineTo(archR, floorY);
    ctx.stroke();

    // Outer recessed decorative arch molding
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(archL - 22, floorY);
    ctx.lineTo(archL - 22, springY - 6);
    ctx.quadraticCurveTo(archL - 4, apexY + 24, cx, apexY - 24);
    ctx.quadraticCurveTo(archR + 4, apexY + 24, archR + 22, springY - 6);
    ctx.lineTo(archR + 22, floorY);
    ctx.stroke();

    // 4. Dark Stone Threshold Floor + Spilling Golden Cone of Light!
    const fg = ctx.createLinearGradient(0, floorY - 8, 0, H);
    fg.addColorStop(0, '#17110D');
    fg.addColorStop(0.35, '#0C0908');
    fg.addColorStop(1, '#040406');
    ctx.fillStyle = fg;
    ctx.fillRect(0, floorY - 2, W, H - floorY + 2);

    // Growing golden light trapezoid spilling out through the parting doors!
    if (op > 0.04) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const gapHalf = lerp(18, archW * 0.46, easeOut3(op));
      const cone = ctx.createLinearGradient(cx, floorY - 10, cx, H);
      cone.addColorStop(0, `rgba(255, 198, 92, ${(0.42 * op).toFixed(3)})`);
      cone.addColorStop(0.55, `rgba(232, 128, 38, ${(0.18 * op).toFixed(3)})`);
      cone.addColorStop(1, 'rgba(180, 56, 14, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(cx - gapHalf, floorY - 2);
      ctx.lineTo(cx + gapHalf, floorY - 2);
      ctx.lineTo(cx + gapHalf * 2.15, H);
      ctx.lineTo(cx - gapHalf * 2.15, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  // ============================================================================
  // ACT 1: window.drawAct1(ctx, t, TL)
  //   Part A: 21.083 .. 38.70s  (Mukhtara Terrace · Blood Moon · 869 Flashback · New Capital)
  //   Part B: 54.9333 .. 60.235s (Command Chamber · Two Generals Step Forward)
  // ============================================================================
  global.drawAct1 = function(ctx, t, TL) {
    // ------------------------------------------------------------------------
    // PART B (54.9333 .. 60.235s): "这一次，他不亲自出征 / 前线，交给两个跟随他多年的大将。"
    // ------------------------------------------------------------------------
    if (t >= 54.5) {
      const pSeg = clamp((t - 54.9333) / (60.235 - 54.9333), 0, 1);
      const pGen = easeOut3(sst(56.85, 58.35, t)); // Generals emerge on L13
      const pAliRecede = easeInOut3(sst(56.75, 58.25, t));

      // Warm command chamber over luminous Mukhtara twilight terrace
      drawEclipseBg(ctx, t, {
        zoom: lerp(1.08, 1.15, pSeg),
        panX: lerp(-25, 10, pSeg),
        panY: -15,
        dim: 0.34,
        tint: 'rgba(46, 18, 12, 0.24)',
        veilMoon: 1.0,
        brazierGlow: true,
      });

      // Subtle distant blood-red crescent hint high behind Ali's throne shadow
      ctx.save();
      ctx.globalAlpha = 0.28;
      Z.drawBloodMoon(ctx, 960, 215, 118, 0.92, t);
      ctx.restore();

      // Atmospheric command-chamber incense & smoke
      Z.drawSmokeLayer(ctx, t, 820, 440, 0.24, 5491);

      // Center Mastermind: Ali ibn Muhammad stepping back into shadow behind the war table
      const aliH = lerp(745, 650, pAliRecede);
      const aliY = lerp(520, 488, pAliRecede);
      const aliAlpha = lerp(0.96, 0.46, pAliRecede) * sst(54.93, 55.45, t);
      Z.drawPortrait(ctx, 'ali_rebel', {
        x: 960,
        y: aliY,
        h: aliH,
        alpha: aliAlpha,
        rimColor: `rgba(218, 56, 32, ${(lerp(0.42, 0.18, pAliRecede)).toFixed(3)})`,
        breath: t,
      });

      // Glowing Bronze War Table Horizon in Lower-Center (y = 690..875)
      {
        const tblA = sst(55.05, 55.85, t);
        ctx.save();
        ctx.globalAlpha = tblA;
        const tg = ctx.createRadialGradient(960, 790, 20, 960, 810, 560);
        tg.addColorStop(0, 'rgba(225, 134, 42, 0.26)');
        tg.addColorStop(0.55, 'rgba(145, 42, 18, 0.14)');
        tg.addColorStop(1, 'rgba(10, 8, 12, 0)');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.ellipse(960, 800, 580, 110, 0, 0, Math.PI * 2);
        ctx.fill();

        // Subtle perspective tactical convergence lines on the table
        ctx.strokeStyle = 'rgba(217, 164, 65, 0.34)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(960, 790, 390, 56, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Two crimson pincer arrows aiming at Basra node in center of war table
        if (pGen > 0.05) {
          ctx.strokeStyle = `rgba(232, 68, 42, ${(0.72 * pGen).toFixed(3)})`;
          ctx.lineWidth = 2.8;
          ctx.setLineDash([10, 6]);
          ctx.lineDashOffset = -t * 36;
          // Left route (Ali ibn Aban from Jubba)
          ctx.beginPath();
          ctx.moveTo(645, 796);
          ctx.quadraticCurveTo(790, 756, 946, 788);
          ctx.stroke();
          // Right route (Yahya via Canal)
          ctx.beginPath();
          ctx.moveTo(1275, 796);
          ctx.quadraticCurveTo(1130, 756, 974, 788);
          ctx.stroke();
          ctx.setLineDash([]);

          // Central Basra pulsing target marker
          const pulse = 0.7 + 0.3 * Math.sin(t * 6.5);
          ctx.fillStyle = `rgba(245, 206, 112, ${(0.88 * pGen).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(960, 788, 6.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(232, 68, 42, ${(0.65 * pulse * pGen).toFixed(3)})`;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(960, 788, 14 + pulse * 8, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }

      // TWO GREAT GENERALS STEPPING FORWARD FROM DARKNESS (56.85..60.235s)
      if (pGen > 0.01) {
        // Left: Ali ibn Aban (golden lance rim glow)
        Z.drawPortrait(ctx, 'ali_aban', {
          x: lerp(290, 445, pGen),
          y: 545,
          h: 775,
          alpha: sst(56.85, 57.65, t),
          rimColor: 'rgba(255, 206, 56, 0.45)',
          breath: t + 0.6,
        });

        // Right: Yahya ibn Muhammad al-Azraq (cold steel-blue rim glow)
        Z.drawPortrait(ctx, 'yahya_azraq', {
          x: lerp(1630, 1475, pGen),
          y: 545,
          h: 775,
          alpha: sst(57.05, 57.85, t),
          rimColor: 'rgba(92, 174, 228, 0.45)',
          breath: t + 1.9,
        });

        // Twin compact role plates (strictly y <= 845!)
        const aPlate = sst(57.45, 58.15, t);
        Z.drawNameCard(ctx, 76, 845, '阿里·伊本·阿班', '东路大将 · 即将登场', 'zanj', aPlate);
        Z.drawNameCard(ctx, 1465, 845, '叶海亚·伊本·穆罕默德', '水路大将 · 封锁运河', 'zanj', aPlate);
      } else {
        // Sovereign title card during L12 ("这一次，他不亲自出征")
        const aMid = sst(55.15, 55.65, t) * (1 - sst(56.65, 57.15, t));
        Z.drawNameCard(ctx, 760, 845, '阿里·伊本·穆罕默德', '坐镇穆赫塔拉 · 不再亲征', 'zanj', aMid);
      }

      // Warm ascending embers
      Z.drawEmbers(ctx, t, 46, { seed: 5493, windX: 45, speedY: 90, alpha: 0.68, yMin: 180, yMax: 920 });

      // Corner header & stamp
      const aHdr = sst(54.98, 55.45, t);
      Z.drawChapterHeader(ctx, '第一幕 · 运筹帷幄', '穆赫塔拉分兵', aHdr);
      Z.drawTruthStamp(ctx, '史实', aHdr);
      return;
    }

    // ------------------------------------------------------------------------
    // PART A (21.083 .. 38.70s): Blood Moon -> Terrace Ali -> 869 Flashback -> New Capital
    // ------------------------------------------------------------------------
    // Smooth weight envelopes for the 4 beats of Act 1a
    const wFlash = sst(30.00, 30.68, t) * (1 - sst(33.75, 34.45, t)); // 869 Salt-Marsh Flashback (30.2..34.1s)
    const wReturn = sst(33.90, 34.65, t);                            // Grand Return to Mukhtara (34.1..38.7s)
    const wAli1   = sst(25.45, 26.25, t) * (1 - sst(29.95, 30.55, t)); // Terrace portrait beat (25.6..30.2s)

    // Base continuous Mukhtara night terrace world (visible whenever flashback < 1)
    if (wFlash < 0.995) {
      // Smooth continuous camera pan across Beats 1A-1, 1A-2, and 1A-4
      const pCam12 = clamp((t - 21.083) / (30.4 - 21.083), 0, 1);
      const pCam4  = clamp((t - 34.0) / (38.7 - 34.0), 0, 1);
      const zoom = t < 32.0 ? lerp(1.03, 1.14, pCam12) : lerp(1.07, 1.13, pCam4);
      const panX = t < 32.0 ? lerp(32, -56, easeInOut3(pCam12)) : lerp(-20, -68, pCam4);
      const dim  = t < 25.6 ? 0.24 : (t < 32.0 ? lerp(0.24, 0.32, sst(25.5, 26.4, t)) : 0.24);

      drawEclipseBg(ctx, t, {
        zoom, panX, panY: 0, dim,
        tint: wReturn > 0.05 ? 'rgba(44, 24, 28, 0.14)' : 'rgba(24, 10, 18, 0.12)',
        veilMoon: 1.0,
        brazierGlow: true,
      });

      drawStars(ctx, t, 0.62, 460);

      // Animated Lunar Eclipse Progression (21.1 -> 25.5s shadow visibly eats moon 0.15 -> 0.94!)
      const eclipseProg = t < 25.65
        ? lerp(0.15, 0.94, easeInOut3(sst(21.18, 25.52, t)))
        : 0.94 + 0.025 * Math.sin(t * 0.7);

      // Smoothly reposition blood moon across beats so it's always ONE single celestial body
      const pShift2 = easeInOut3(sst(25.45, 26.55, t));
      const moonX = t < 32.0 ? lerp(1180, 1365, pShift2) : 1310;
      const moonY = t < 32.0 ? lerp(320, 280, pShift2)   : 228;
      const moonR = t < 32.0 ? lerp(175, 136, pShift2)   : 104;

      Z.drawBloodMoon(ctx, moonX, moonY, moonR, eclipseProg, t);

      // Delicate Abbasid astrolabe ring ticks around the moon during Beat 1A-1 ("月亮被黑影一口口吞掉")
      const aAstro1 = sst(21.35, 22.15, t) * (1 - sst(25.40, 26.15, t));
      if (aAstro1 > 0.01) {
        ctx.save();
        ctx.globalAlpha = aAstro1 * 0.65;
        ctx.translate(moonX, moonY);
        ctx.rotate(t * 0.04);
        ctx.strokeStyle = 'rgba(217, 164, 65, 0.42)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, 0, moonR + 24, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([4, 12]);
        ctx.beginPath(); ctx.arc(0, 0, moonR + 42, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * Math.PI * 2;
          const r0 = moonR + 18, r1 = moonR + (k % 6 === 0 ? 32 : 25);
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
          ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
          ctx.stroke();
        }
        ctx.restore();

        // Astronomical date annotation strictly clear of moon & y<=875
        ctx.save();
        ctx.globalAlpha = aAstro1 * 0.90;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.font = `600 18px ${FONT_SANS}`;
        ctx.fillStyle = C.gold;
        ctx.shadowColor = '#000'; ctx.shadowBlur = 12;
        ctx.fillText('伊斯兰历 257 年闪瓦鲁月 · 月全食', moonX, moonY + moonR + 50);
        ctx.restore();
      }

      // Drifting dark nocturnal clouds brushing across lower lunar edge
      Z.drawSmokeLayer(ctx, t, 540, 260, 0.16, 2108);

      // Glowing Crimson Lunar Reflections Rippling on the Dark Marsh Canal Below
      const reflIntensity = lerp(0.45, 0.92, clamp(eclipseProg, 0, 1));
      drawWaterRipples(ctx, t, 680, 610, 1240, 310, moonX, {
        color: [204, 42, 24],
        hotColor: [255, 136, 78],
        intensity: reflIntensity * (1 - wReturn * 0.45),
        rows: 30,
        seed: 8710904,
      });

      // ---- BEAT 1A-2 (25.60..30.20s): Ali on Mukhtara Terrace + Ghost Eclipse Diagram ----
      if (wAli1 > 0.01) {
        const pSlide = easeOut3(sst(25.45, 26.55, t));
        // Ali portrait entering smoothly from left-center with blood-moon rim light
        Z.drawPortrait(ctx, 'ali_rebel', {
          x: lerp(410, 520, pSlide),
          y: 545,
          h: 760,
          alpha: wAli1,
          rimColor: 'rgba(214, 48, 30, 0.46)',
          breath: t,
        });

        // Right-side atmospheric ghost-diagram tracing the lunar eclipse over Basra (y=460..775)
        const aDiag = wAli1 * sst(26.10, 26.95, t);
        if (aDiag > 0.01) {
          drawGlassPanel(ctx, 1025, 472, 775, 295, {
            alpha: aDiag * 0.88,
            accent: C.crimson,
            border: 'rgba(217, 164, 65, 0.36)',
            bg0: 'rgba(11, 10, 16, 0.80)',
            bg1: 'rgba(18, 10, 12, 0.72)',
          });

          ctx.save();
          ctx.globalAlpha = aDiag;

          // Diagram header
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.font = `600 16px ${FONT_SANS}`;
          ctx.fillStyle = C.gold;
          ctx.fillText('天象占星 · 871年9月4日夜', 1054, 494);
          ctx.font = `700 28px ${FONT_SERIF}`;
          ctx.fillStyle = C.ashWhite;
          ctx.fillText('血月食甚 · 遥指巴士拉', 1054, 520);

          // Ghost lunar shadow trajectory arc across 3 phases
          const arcY = 638;
          ctx.strokeStyle = 'rgba(217, 164, 65, 0.32)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([6, 6]);
          ctx.beginPath();
          ctx.moveTo(1078, arcY + 12);
          ctx.quadraticCurveTo(1410, arcY - 56, 1748, arcY + 12);
          ctx.stroke();
          ctx.setLineDash([]);

          // 3 Eclipse phase mini-discs along the arc
          const phases = [
            { x: 1150, y: arcY - 6,  p: 0.25, lbl: '初亏 · 黑影侵月' },
            { x: 1412, y: arcY - 26, p: 0.94, lbl: '食甚 · 血月当空' },
            { x: 1672, y: arcY - 6,  p: 0.62, lbl: '预兆 · 城池将毁' },
          ];
          for (let i = 0; i < phases.length; i++) {
            const ph = phases[i];
            const reveal = sst(26.35 + i * 0.45, 26.85 + i * 0.45, t);
            if (reveal <= 0.01) continue;
            ctx.save();
            ctx.globalAlpha = aDiag * reveal;
            // Outer disc
            ctx.fillStyle = i === 1 ? '#B83222' : '#D8B782';
            ctx.beginPath(); ctx.arc(ph.x, ph.y, 22, 0, Math.PI * 2); ctx.fill();
            // Earth shadow bite
            ctx.fillStyle = 'rgba(22, 6, 8, 0.88)';
            ctx.beginPath();
            ctx.arc(ph.x + lerp(26, 2, ph.p), ph.y - 2, 22, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = i === 1 ? 'rgba(255, 168, 92, 0.85)' : 'rgba(217, 164, 65, 0.55)';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(ph.x, ph.y, 22, 0, Math.PI * 2); ctx.stroke();

            ctx.textAlign = 'center';
            ctx.font = `500 16px ${FONT_SANS}`;
            ctx.fillStyle = i === 1 ? '#FFB09C' : C.parchment;
            ctx.fillText(ph.lbl, ph.x, ph.y + 34);
            ctx.restore();
          }

          // Subtle Basra skyline horizon trace at bottom of diagram
          ctx.strokeStyle = 'rgba(217, 164, 65, 0.28)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(1054, 732); ctx.lineTo(1770, 732); ctx.stroke();
          ctx.font = `500 15px ${FONT_SANS}`;
          ctx.fillStyle = C.muted;
          ctx.textAlign = 'right';
          ctx.fillText('穆赫塔拉露台 → 巴士拉方向', 1770, 739);
          ctx.restore();
        }

        // Nameplate strictly y <= 845
        Z.drawNameCard(ctx, 78, 845, '阿里·伊本·穆罕默德', '赞吉之主 · 自称马赫迪', 'zanj', wAli1);
      }

      // ---- BEAT 1A-4 (34.10..38.70s): Grand Return to Mukhtara New Capital + Vibrant Zanj Army ----
      if (wReturn > 0.01) {
        const pIn4 = easeOut3(sst(34.05, 35.15, t));

        // Luminous Opus 5.5 Twilight-Amber Sky wash behind Mukhtara palace & marching Zanj army
        ctx.save();
        ctx.globalAlpha = wReturn * 0.56;
        Z.drawSky(ctx, 'twilightMarsh', 695, t);
        ctx.restore();

        // Right-horizon Mukhtara fortified palace silhouette illuminated by warm twilight-amber firelight
        ctx.save();
        ctx.globalAlpha = wReturn;
        // Horizon torch-glow behind the new capital
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const hg = ctx.createRadialGradient(1380, 690, 40, 1380, 660, 620);
        hg.addColorStop(0, 'rgba(255, 168, 66, 0.52)');
        hg.addColorStop(0.55, 'rgba(218, 84, 34, 0.24)');
        hg.addColorStop(1, 'rgba(182, 42, 18, 0)');
        ctx.fillStyle = hg;
        ctx.fillRect(760, 320, 1160, 560);
        ctx.restore();

        drawSkylineSilhouette(ctx, 820, W + 40, 678, t, {
          color: '#2F233A',
          rim: 'rgba(255, 206, 108, 0.80)',
          scale: 1.05,
          seed: 87134,
          litWindows: true,
        });

        // Torchlit sandstone embankment causeway for marching Zanj column (NEVER pitch black!)
        const eg = ctx.createLinearGradient(0, 678, 0, 900);
        eg.addColorStop(0, '#6A4432');
        eg.addColorStop(0.42, '#4A2E25');
        eg.addColorStop(1, '#271A1C');
        ctx.fillStyle = eg;
        ctx.fillRect(820, 678, 1100, 222);

        // Warm golden horizon lip separating sky/palace from causeway
        ctx.strokeStyle = 'rgba(255, 208, 112, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(820, 679); ctx.lineTo(W, 679); ctx.stroke();

        // 20 Brightly Colored Articulated Zanj Rebels waving torches, spears & crimson banners!
        const marchShift = (t - 34.0) * 38;
        for (const tr of MUKHTARA_TROOPS) {
          const tx = 860 + ((tr.x0 - 860 - marchShift) % 1080 + 1080) % 1080;
          if (tr.banner) {
            drawWarBanner(ctx, tx + 14, tr.y - tr.h * 0.42, tr.h * 1.15, t, {
              color: '#D92E22',
              trim: '#FFE07D',
              dir: 1,
            });
          }
          const poseObj = tr.cheer
            ? Object.assign(Z.POSE.cheer(t * tr.spd + tr.ph), { face: -1 })
            : Object.assign(Z.POSE.march(t * tr.spd + tr.ph), { face: -1 });
          Z.drawArticulatedChar(ctx, tx, tr.y, tr.h, poseObj, {
            robe: tr.robe,
            turban: tr.turban,
            sash: tr.sash,
            torch: tr.torch,
            spear: tr.spear ? 0.10 : false,
            sword: tr.sword,
            banner: tr.banner,
            bannerColor: '#E03424',
            rim: '#FFE6A0',
            t,
          });
        }

        // Right-top sculpted crest card: 穆赫塔拉新都 · 数万大军 (strictly y=170..390)
        const aCrest = wReturn * sst(34.55, 35.35, t);
        if (aCrest > 0.01) {
          drawGlassPanel(ctx, 1020, 175, 800, 218, {
            alpha: aCrest * 0.90,
            accent: C.gold,
            border: 'rgba(217, 164, 65, 0.48)',
          });
          ctx.save();
          ctx.globalAlpha = aCrest;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.font = `600 17px ${FONT_SANS}`;
          ctx.fillStyle = C.gold;
          ctx.fillText('871年 · 运河沼泽中的独立政权', 1052, 198);
          ctx.font = `800 36px ${FONT_SERIF}`;
          ctx.fillStyle = C.ashWhite;
          ctx.fillText('穆赫塔拉新都 · 数万大军', 1052, 226);

          // Divider
          ctx.strokeStyle = 'rgba(217, 164, 65, 0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(1052, 282); ctx.lineTo(1790, 282); ctx.stroke();

          // Two crisp pillar stats
          const pillars = [
            { x: 1052, tag: '自称马赫迪', desc: '铸造货币 · 建宫筑城（al-Mukhtāra）' },
            { x: 1435, tag: '赞吉铁军',   desc: '水陆并进 · 控下伊拉克盐沼水道' },
          ];
          for (const pl of pillars) {
            ctx.fillStyle = C.crimson;
            ctx.fillRect(pl.x, 300, 3.5, 66);
            ctx.font = `700 22px ${FONT_SERIF}`;
            ctx.fillStyle = C.goldBright;
            ctx.fillText(pl.tag, pl.x + 16, 298);
            ctx.font = `500 17px ${FONT_SANS}`;
            ctx.fillStyle = C.parchment;
            ctx.fillText(pl.desc, pl.x + 16, 334);
          }
          ctx.restore();
        }
        ctx.restore();

        // Hero Ali portrait left-center with commanding gold-crimson backlight
        Z.drawPortrait(ctx, 'ali_rebel', {
          x: lerp(430, 505, pIn4),
          y: 540,
          h: 765,
          alpha: wReturn,
          rimColor: 'rgba(235, 152, 52, 0.44)',
          breath: t,
        });

        Z.drawNameCard(ctx, 78, 845, '阿里·伊本·穆罕默德', '自称马赫迪 · 坐拥新都大军', 'zanj', wReturn);
      }

      // Subtle rising embers over terrace
      Z.drawEmbers(ctx, t, wReturn > 0.2 ? 58 : 30, {
        seed: 8711,
        windX: 85,
        speedY: 110,
        alpha: wReturn > 0.2 ? 0.78 : 0.42,
        yMin: 140,
        yMax: 920,
      });
    }

    // ---- BEAT 1A-3 (30.20..34.10s): Vibrant Opus 5.5 Twilight-Amber 869 Salt-Marsh Uprising ----
    if (wFlash > 0.005) {
      const pFl = clamp((t - 30.20) / (34.10 - 30.20), 0, 1);
      const marshBlend = sst(31.25, 32.85, t); // starts on luminous salt flats -> erupts into marsh uprising!

      ctx.save();
      ctx.globalAlpha = wFlash;

      // Luminous Opus 5.5 Twilight-Amber Sky base
      Z.drawSky(ctx, 'twilightMarsh', 625, t);

      // Layer 1: Sun-lit salt flats blended transparently over twilight-amber sky (dim: 0.22!)
      Z.drawBgCover(ctx, 'bg_salt', {
        zoom: lerp(1.04, 1.12, pFl),
        panX: lerp(28, -32, pFl),
        dim: 0.22,
        tint: 'rgba(110, 58, 22, 0.16)',
        subShade: 0.42,
        alpha: 0.62,
      });

      // Layer 2: Fiery Zanj marsh uprising blending smoothly with bright twilight-amber glow (dim: 0.24!)
      if (marshBlend > 0.01) {
        Z.drawBgCover(ctx, 'bg_marsh', {
          zoom: lerp(1.03, 1.11, pFl),
          panX: lerp(-24, 24, pFl),
          dim: 0.24,
          tint: 'rgba(118, 48, 18, 0.16)',
          subShade: 0.44,
          alpha: marshBlend * 0.74,
        });
      }

      // Luminous warm twilight marshland & sunlit reed-bank earth (y=645..H)
      const mg = ctx.createLinearGradient(0, 635, 0, H);
      mg.addColorStop(0, 'rgba(136, 86, 52, 0.45)');
      mg.addColorStop(0.32, 'rgba(84, 52, 38, 0.84)');
      mg.addColorStop(1, 'rgba(34, 22, 24, 0.94)');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 635, W, H - 635);

      // Warm golden-amber horizon glow along marsh reeds
      Z.drawFireHorizon(ctx, t, 790, lerp(0.38, 0.82, marshBlend), 8691);
      Z.drawSmokeLayer(ctx, t, 780, 340, 0.22, 8692);

      // 22 Brightly Colored Articulated Zanj Rebels in crimson/saffron/ivory robes waving torches, spears & banners!
      const walkOff = (t - 30.2) * 34;
      for (const wk of MARSH_WORKERS) {
        const wx = ((wk.x + wk.dir * walkOff * (0.45 + 0.002 * wk.h)) % (W + 140) + (W + 140)) % (W + 140) - 70;
        const poseObj = wk.cheer
          ? Object.assign(Z.POSE.cheer(t * wk.spd + wk.ph), { face: wk.dir })
          : Object.assign(Z.POSE.march(t * wk.spd + wk.ph), { face: wk.dir });
        Z.drawArticulatedChar(ctx, wx, wk.y, wk.h, poseObj, {
          robe: wk.robe,
          turban: wk.turban,
          sash: wk.sash,
          torch: wk.torch,
          spear: wk.spear ? 0.12 : false,
          banner: wk.banner,
          bannerColor: '#E03424',
          rim: '#FFE6A2',
          t,
        });
      }

      // Crimson sparks swirling upward from the ignited torches
      Z.drawEmbers(ctx, t, 72, {
        seed: 8699,
        windX: 110,
        speedY: 145,
        alpha: 0.88,
        yMin: 120,
        yMax: 900,
      });

      // Sculpted Memory Seal & Flashback Quote Card (top-left below header, strictly y<=330)
      const aSeal = sst(30.45, 31.15, t) * (1 - sst(33.55, 34.15, t));
      if (aSeal > 0.01) {
        drawGlassPanel(ctx, 74, 146, 590, 168, {
          alpha: aSeal * 0.90,
          accent: C.ember,
          border: 'rgba(234, 93, 36, 0.52)',
          bg0: 'rgba(22, 12, 8, 0.86)',
          bg1: 'rgba(14, 9, 8, 0.78)',
        });
        ctx.save();
        ctx.globalAlpha = aSeal;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.font = `600 16px ${FONT_SANS}`;
        ctx.fillStyle = '#FFAD6B';
        ctx.fillText('两年前 · 历史回溯', 102, 168);
        ctx.font = `800 34px ${FONT_SERIF}`;
        ctx.fillStyle = C.ashWhite;
        ctx.fillText('869年 · 盐沼起义', 102, 196);
        ctx.font = `500 19px ${FONT_SANS}`;
        ctx.fillStyle = C.parchment;
        ctx.fillText('向刮碱黑奴许诺自由、土地与财富', 102, 248);
        ctx.restore();
      }

      // Light warm amber flashback rim (keeps scene vibrant & bright!)
      const fv = ctx.createRadialGradient(W * 0.5, H * 0.5, H * 0.42, W * 0.5, H * 0.5, W * 0.66);
      fv.addColorStop(0, 'rgba(0,0,0,0)');
      fv.addColorStop(1, 'rgba(42, 18, 8, 0.28)');
      ctx.fillStyle = fv;
      ctx.fillRect(0, 0, W, H);

      ctx.restore();
    }

    // Persistent Act 1a Corner Header & Documentary Truth Stamp
    const aHdr = sst(21.18, 21.85, t);
    const hdrSub = wFlash > 0.55 ? '两年前 · 盐沼星火' : (wReturn > 0.55 ? '第一幕 · 穆赫塔拉新都' : '第一幕 · 血月神谕');
    const hdrTitle = wFlash > 0.55 ? '869年 · 盐沼起义' : '871年9月4日 · 穆赫塔拉';
    Z.drawChapterHeader(ctx, hdrSub, hdrTitle, aHdr);
    Z.drawTruthStamp(ctx, '史实', aHdr);
  };

  // ============================================================================
  // ACT 2: window.drawAct2(ctx, t, TL)
  //   Part A: 60.235 .. 91.50s (Ali ibn Aban · Yahya al-Azraq · Bughraj 50 Riders · Burayh & Faction Rift)
  //   Part B: 98.70 .. 107.227s (Cavalry Charge & Burayh Flees · Basra's Giant Gates Swing Wide Open)
  // ============================================================================
  global.drawAct2 = function(ctx, t, TL) {
    // ------------------------------------------------------------------------
    // PART B (98.70 .. 107.227s): Trench Charge -> Burayh Flees -> Gates Wide Open!
    // ------------------------------------------------------------------------
    if (t >= 98.2) {
      // Crossfade between Beat 2B-1 (98.70..104.30s) and Beat 2B-2 (104.30..107.227s)
      const wGate = sst(104.12, 104.62, t);
      const wCharge = 1 - wGate;

      // ---- BEAT 2B-1 (98.70..104.30s): Ali ibn Aban's Cavalry Charge & Burayh Flees ----
      if (wCharge > 0.005) {
        const pCh = clamp((t - 98.70) / (104.30 - 98.70), 0, 1);
        const pPanic = sst(100.75, 104.10, t); // Militia breaks on "布莱胆怯了" (100.8s)
        // Subtle hoofbeat camera tremor peaking as lead cavalry slams near the trench
        const tremorAmt = sst(99.1, 100.6, t) * (1 - sst(103.3, 104.3, t)) * 3.8;
        const shX = Math.sin(t * 38.0) * tremorAmt;
        const shY = Math.cos(t * 47.0) * tremorAmt * 0.65;

        ctx.save();
        ctx.globalAlpha = wCharge;
        ctx.translate(shX, shY);

        // Opus 5.5 Dramatic Crimson-Gold Sunset Sky over Basra's Outer Battlefield!
        Z.drawSky(ctx, 'crimsonDusk', 600, t);

        // Distant sunlit desert dunes along left/center horizon
        ctx.fillStyle = '#B8643E';
        ctx.beginPath();
        ctx.moveTo(-20, 602);
        ctx.quadraticCurveTo(340, 562, 740, 590);
        ctx.quadraticCurveTo(1060, 574, 1360, 600);
        ctx.lineTo(1360, 620); ctx.lineTo(-20, 620); ctx.closePath();
        ctx.fill();

        // Distant Basra Golden-Lit Fortified Walls on Far Right (target of Burayh's retreat!)
        drawSkylineSilhouette(ctx, 1290, W + 60, 600, t, {
          color: '#5C3440',
          rim: 'rgba(255, 218, 124, 0.88)',
          scale: 0.96,
          seed: 9871,
          litWindows: true,
        });

        // Bright Sunlit Ochre Sand Ground Plane (y=600..H)
        const gg = ctx.createLinearGradient(0, 598, 0, H);
        gg.addColorStop(0, '#E4A056');
        gg.addColorStop(0.36, '#BE703C');
        gg.addColorStop(0.76, '#8E462C');
        gg.addColorStop(1, '#582B20');
        ctx.fillStyle = gg;
        ctx.fillRect(-20, 598, W + 40, H - 598);

        // Sunlit warm ground light-sweep across charging plain
        const gl = ctx.createRadialGradient(780, 620, 40, 780, 660, 760);
        gl.addColorStop(0, 'rgba(255, 218, 134, 0.34)');
        gl.addColorStop(1, 'rgba(255, 160, 72, 0)');
        ctx.fillStyle = gl;
        ctx.fillRect(-20, 598, W + 40, 320);

        // Sunlit Earthen Trench & Wooden Stakes running diagonally at center-right (x = 980..1315)
        ctx.save();
        const trg = ctx.createLinearGradient(980, 780, 1315, 605);
        trg.addColorStop(0, '#5E321D');
        trg.addColorStop(0.5, '#784226');
        trg.addColorStop(1, '#4C2819');
        ctx.fillStyle = trg;
        ctx.beginPath();
        ctx.moveTo(980, 785);
        ctx.quadraticCurveTo(1110, 690, 1245, 605);
        ctx.lineTo(1320, 620);
        ctx.quadraticCurveTo(1188, 718, 1068, 822);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FFD98E';
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Warm sunlit timber defensive stakes along trench lip
        ctx.strokeStyle = '#6E4524';
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        for (let k = 0; k < 11; k++) {
          const u = k / 10;
          const sx = lerp(1022, 1254, u);
          const sy = lerp(780, 616, u);
          ctx.beginPath();
          ctx.moveTo(sx, sy + 12);
          ctx.lineTo(sx - 26, sy - 36);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 224, 152, 0.52)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sx - 2, sy + 8);
          ctx.lineTo(sx - 26, sy - 36);
          ctx.stroke();
          ctx.strokeStyle = '#6E4524';
          ctx.lineWidth = 5.5;
        }
        ctx.restore();

        // Warm golden cavalry dust wall
        Z.drawSmokeLayer(ctx, t, 760, 280, 0.30, 9875);

        // 14 Brightly-Robed Articulated Basra Militia dropping tools & fleeing right toward Basra's golden walls!
        for (const fm of FLEEING_MILITIA) {
          const runT = Math.max(0, (t - 100.55) - fm.delay);
          const isFleeing = runT > 0;
          const fx = fm.x0 + (isFleeing ? easeIn3(clamp(runT / 1.35, 0, 1)) * 130 + runT * fm.spd : 0);
          if (fx > W + 90) continue;
          const poseObj = isFleeing
            ? Object.assign(Z.POSE.flee(t * 10.8 + fm.ph), { face: 1 })
            : Object.assign(Z.POSE.clash(t * 3.0 + fm.ph), { face: -1 });
          Z.drawArticulatedChar(ctx, fx, fm.y, fm.h, poseObj, {
            robe: fm.robe,
            turban: fm.turban,
            sash: fm.sash,
            spear: fm.spear && runT < 0.25 ? 0.14 : false,
            pickaxe: fm.pickaxe && runT < 0.22,
            rim: '#FFEAB2',
            t,
          });
        }

        // Dropped abandoned shovels/pickaxes/spears lying visibly on the sunlit sand by the deserted trench
        if (pPanic > 0.10) {
          ctx.save();
          ctx.globalAlpha = clamp((pPanic - 0.10) * 1.6, 0, 1);
          for (const [dx, dy, ang] of [[1135, 748, 0.25], [1195, 706, -0.32], [1085, 782, 0.14], [1248, 668, 0.42]]) {
            ctx.save();
            ctx.translate(dx, dy);
            ctx.rotate(ang);
            ctx.strokeStyle = '#6B4524';
            ctx.lineWidth = 4.5;
            ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(34, 0); ctx.stroke();
            ctx.fillStyle = '#DCE6F2';
            ctx.beginPath(); ctx.moveTo(30, -5); ctx.lineTo(44, 0); ctx.lineTo(30, 5); ctx.closePath(); ctx.fill();
            ctx.restore();
          }
          ctx.restore();
        }

        // THUNDEROUS LEFT-TO-RIGHT COLORFUL CAVALRY CHARGE led by Ali ibn Aban (blazing yellow tassel!)
        const riders = [
          { dx: -490, y: 650, sc: 0.72, ph: 1.9, faction: 'bedouin', horse: '#8F5932', tassel: false },
          { dx: -405, y: 690, sc: 0.84, ph: 3.1, faction: 'zanj',    horse: '#6B3E22', tassel: false },
          { dx: -305, y: 662, sc: 0.88, ph: 2.4, faction: 'bedouin', horse: '#9E6438', tassel: false },
          { dx: -245, y: 748, sc: 1.06, ph: 4.1, faction: 'zanj',    horse: '#7D4B2A', tassel: false },
          { dx: -155, y: 656, sc: 0.92, ph: 0.6, faction: 'bedouin', horse: '#8A5430', tassel: false },
          { dx: -135, y: 766, sc: 1.16, ph: 5.2, faction: 'zanj',    horse: '#63391E', tassel: false },
          // HERO LEAD RIDER: ALI IBN ABAN WITH BLAZING YELLOW SPEAR TASSEL!
          { dx: 0,    y: 706, sc: 1.34, ph: 0.0, faction: 'zanj',    horse: '#864E28', tassel: true  },
        ];
        const leadX = lerp(-60, 1085, easeOut3(pCh));
        for (const rd of riders) {
          const rx = leadX + rd.dx;
          if (rx < -240 || rx > W + 240) continue;
          // Golden sunlit hoof dust clouds billowing behind each charging warhorse!
          ctx.save();
          const dg = ctx.createRadialGradient(rx - 66 * rd.sc, rd.y + 52 * rd.sc, 6, rx - 82 * rd.sc, rd.y + 42 * rd.sc, 108 * rd.sc);
          dg.addColorStop(0, 'rgba(255, 214, 134, 0.46)');
          dg.addColorStop(0.55, 'rgba(218, 136, 68, 0.22)');
          dg.addColorStop(1, 'rgba(186, 102, 48, 0)');
          ctx.fillStyle = dg;
          ctx.beginPath(); ctx.ellipse(rx - 78 * rd.sc, rd.y + 46 * rd.sc, 114 * rd.sc, 44 * rd.sc, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

          Z.drawHorseman(ctx, rx, rd.y, rd.sc, 1, t * 11.4 + rd.ph, {
            faction: rd.faction,
            horseColor: rd.horse,
            cloakColor: rd.tassel ? '#D92E22' : (rd.faction === 'bedouin' ? '#EAB84E' : '#C83428'),
            rimColor: rd.tassel ? '#FFF09E' : '#FFE4A2',
            lance: true,
            yellowTassel: rd.tassel,
          });
        }

        // Foreground embers & windblown dust
        Z.drawEmbers(ctx, t, 54, { seed: 9879, windX: 195, speedY: 95, alpha: 0.72, yMin: 260, yMax: 900 });

        ctx.restore(); // end shake transform

        // Kinetic crimson stamp slamming in on "他放弃阵地，退回城内。" (102.2s)
        const stampProg = sst(102.15, 102.62, t);
        if (stampProg > 0.01) {
          ctx.save();
          ctx.globalAlpha = wCharge;
          Z.drawStampSeal(ctx, 1490, 265, '弃壕退城', '布莱胆怯 · 放弃城外防线', stampProg, '#E03422');
          ctx.restore();
        }

        // Header & truth stamp
        ctx.save();
        ctx.globalAlpha = wCharge;
        Z.drawChapterHeader(ctx, '第二幕 · 防线崩塌', '布莱弃壕退城', sst(98.75, 99.25, t));
        Z.drawTruthStamp(ctx, '史实', sst(98.75, 99.25, t));
        ctx.restore();
      }

      // ---- BEAT 2B-2 (104.30..107.227s): "巴士拉的城门，就这样敞开着。" ----
      if (wGate > 0.005) {
        const openProg = easeInOut3(sst(104.32, 106.78, t));
        drawBasraGate(ctx, t, openProg, wGate);

        // Menacing crimson embers drifting across the dark threshold into the open city
        ctx.save();
        ctx.globalAlpha = wGate;
        Z.drawEmbers(ctx, t, 62, {
          seed: 10466,
          windX: 135,
          speedY: 85,
          alpha: 0.85,
          yMin: 180,
          yMax: 920,
          colA: [255, 184, 72],
          colB: [224, 52, 22],
        });
        Z.drawSmokeLayer(ctx, t, 875, 290, 0.24, 10499);

        // Subtle solemn corner header & truth stamp (strictly clear of the giant central archway!)
        Z.drawChapterHeader(ctx, '第二幕 · 门户洞开', '巴士拉城门', wGate);
        Z.drawTruthStamp(ctx, '史实', wGate);
        ctx.restore();
      }
      return;
    }

    // ------------------------------------------------------------------------
    // PART A (60.235 .. 91.50s): Ensemble Cast Showcase + 50 Riders + Trench & Rift
    // Smooth overlapping beat envelopes for silky museum crossfades
    // ------------------------------------------------------------------------
    const wG1 = 1 - sst(68.25, 68.80, t);                                   // 60.24..68.50s Ali ibn Aban
    const wG2 = sst(68.25, 68.80, t) * (1 - sst(76.95, 77.50, t));          // 68.50..77.20s Yahya al-Azraq
    const wBg = sst(76.95, 77.50, t) * (1 - sst(83.55, 84.10, t));          // 77.20..83.80s Bughraj 50 Riders
    const wTr = sst(83.55, 84.10, t) * (1 - sst(87.22, 87.72, t));          // 83.80..87.45s Burayh's Trench
    const wRf = sst(87.22, 87.72, t);                                       // 87.45..91.50s Civil Faction Rift

    // ========================================================================
    // BEAT 2A-1 (60.235 .. 68.50s): General #1 — Ali ibn Aban al-Muhallabi
    // ========================================================================
    if (wG1 > 0.005) {
      const p1 = clamp((t - 60.235) / (68.50 - 60.235), 0, 1);
      const pIn = easeOut3(sst(60.24, 61.15, t));

      ctx.save();
      ctx.globalAlpha = wG1;

      // Warm amber-crimson stage over luminous bg_marsh
      Z.drawBgCover(ctx, 'bg_marsh', {
        zoom: lerp(1.04, 1.12, p1),
        panX: lerp(-22, 26, p1),
        dim: 0.32,
        tint: 'rgba(64, 24, 12, 0.24)',
        subShade: 0.54,
      });

      // Warm golden-ochre radial spotlight behind Ali ibn Aban
      const sp = ctx.createRadialGradient(560, 480, 40, 560, 500, 560);
      sp.addColorStop(0, 'rgba(224, 152, 46, 0.22)');
      sp.addColorStop(0.55, 'rgba(135, 34, 16, 0.12)');
      sp.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sp;
      ctx.fillRect(0, 0, W, H);

      Z.drawSmokeLayer(ctx, t, 840, 420, 0.24, 6024);

      // Left Hero Museum Portrait: Ali ibn Aban
      const px = lerp(475, 560, pIn);
      Z.drawPortrait(ctx, 'ali_aban', {
        x: px,
        y: 525,
        h: 780,
        alpha: 1,
        rimColor: 'rgba(255, 204, 54, 0.36)',
        breath: t,
      });

      // Subtle animated golden gleam accenting the painted yellow spear tassel on his left shoulder
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fl = 0.65 + 0.35 * Math.sin(t * 5.6);
      const tx = px - 155, ty = 345;
      const tg = ctx.createRadialGradient(tx, ty, 4, tx, ty, 78 * fl);
      tg.addColorStop(0, `rgba(255, 224, 96, ${(0.34 * fl).toFixed(3)})`);
      tg.addColorStop(0.5, `rgba(245, 174, 34, ${(0.14 * fl).toFixed(3)})`);
      tg.addColorStop(1, 'rgba(245, 174, 34, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath(); ctx.arc(tx, ty, 78 * fl, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Right Half: Sculpted Museum Dossier Panel (x=1010..1825, y=210..775 — STRICTLY y<=780!)
      const pCard = easeOut3(sst(60.45, 61.35, t));
      const cardX = lerp(1070, 1010, pCard);
      drawGlassPanel(ctx, cardX, 210, 815, 565, {
        alpha: pCard * 0.92,
        accent: C.gold,
        border: 'rgba(217, 164, 65, 0.48)',
        bg0: 'rgba(12, 10, 11, 0.90)',
        bg1: 'rgba(18, 12, 10, 0.82)',
      });

      ctx.save();
      ctx.globalAlpha = pCard;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      // Panel Header
      ctx.font = `600 17px ${FONT_SANS}`;
      ctx.fillStyle = C.gold;
      ctx.fillText('赞吉起义军 · 东路主攻大将', cardX + 36, 236);

      ctx.font = `800 36px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.fillText('阿里·伊本·阿班·穆哈拉比', cardX + 36, 266);

      ctx.font = `italic 17px ${FONT_ARAB}`;
      ctx.fillStyle = C.muted;
      ctx.fillText('ʿAlī ibn Abān al-Muhallabī · 头号悍将', cardX + 36, 314);

      // Gold hairline rule
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.34)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(cardX + 36, 348); ctx.lineTo(cardX + 778, 348); ctx.stroke();

      // 3 Staggered Historical Dossier Badges (L14 & L15 timed!)
      const badges = [
        { t0: 61.10, k: '驻守前线', v: '朱巴（Jubba）· 牵制巴士拉军政长官', col: C.crimson },
        { t0: 62.60, k: '战阵标识', v: '长矛系醒目黄色矛缨 · 冲阵先锋',     col: C.tassel },
        { t0: 65.10, k: '身世渊源', v: '出身巴士拉名门穆哈拉比族 · 起义前即追随阿里', col: C.goldBright },
      ];
      for (let i = 0; i < badges.length; i++) {
        const b = badges[i];
        const bp = easeOut3(sst(b.t0, b.t0 + 0.65, t));
        if (bp <= 0.01) continue;
        const by = 368 + i * 68;
        const bx = cardX + 36 + (1 - bp) * 24;

        ctx.save();
        ctx.globalAlpha = pCard * bp;
        ctx.fillStyle = 'rgba(26, 20, 16, 0.72)';
        ctx.fillRect(bx, by, 742, 54);
        ctx.strokeStyle = i === 1 ? 'rgba(255, 212, 59, 0.45)' : 'rgba(217, 164, 65, 0.24)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, 742, 54);

        // Glowing badge pill dot
        ctx.fillStyle = b.col;
        ctx.fillRect(bx, by, 5, 54);

        ctx.font = `700 18px ${FONT_SANS}`;
        ctx.fillStyle = b.col;
        ctx.fillText(b.k, bx + 20, by + 16);

        ctx.font = `500 20px ${FONT_SERIF}`;
        ctx.fillStyle = C.ashWhite;
        ctx.fillText(b.v, bx + 126, by + 14);
        ctx.restore();
      }

      // Lower Inset: Animated Cavalry Lance + Fluttering Yellow Silk Tassel Showcase (y=582..755)
      {
        const bx = cardX + 36, by = 584, bw = 742, bh = 168;
        ctx.save();
        ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();

        // Animated sunlit showcase well + vivid galloping cavalryman!
        const wg = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
        wg.addColorStop(0, '#362244');
        wg.addColorStop(0.55, '#6B3238');
        wg.addColorStop(1, '#9E5430');
        ctx.fillStyle = wg;
        ctx.fillRect(bx, by, bw, bh);

        // Animated galloping colored Zanj rider riding across the showcase strip
        const rideX = bx + ((t - 60.2) * 86) % (bw + 240) - 120;
        ctx.save();
        ctx.globalAlpha = 0.84;
        Z.drawHorseman(ctx, rideX, by + 114, 0.62, 1, t * 9.5, {
          faction: 'zanj',
          horseColor: '#7E4B28',
          rimColor: '#FFE89E',
          yellowTassel: true,
        });
        ctx.restore();

        // Hero Diagonal Cavalry Lance + Blazing Fluttering Yellow Tassel!
        drawTasselLanceMotif(ctx, bx + 150, by + 142, bx + 595, by + 56, t, sst(61.5, 62.4, t));

        ctx.font = `500 15px ${FONT_SANS}`;
        ctx.fillStyle = 'rgba(255, 224, 124, 0.78)';
        ctx.textAlign = 'right';
        ctx.fillText('「黄色矛缨」· 巴士拉目击者记忆中的标志', bx + bw - 18, by + bh - 28);

        ctx.restore();
        ctx.strokeStyle = 'rgba(217, 164, 65, 0.28)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx, by, bw, bh);
      }

      ctx.restore();

      Z.drawEmbers(ctx, t, 38, { seed: 6058, windX: 72, speedY: 95, alpha: 0.58, yMin: 180, yMax: 900 });
      Z.drawNameCard(ctx, 80, 845, '阿里·伊本·阿班', '赞吉头号大将 · 驻扎朱巴', 'zanj', sst(60.45, 61.10, t));
      Z.drawChapterHeader(ctx, '第二幕 · 孤城死局', '攻守群像', sst(60.30, 60.85, t));
      Z.drawTruthStamp(ctx, '史实', sst(60.30, 60.85, t));
      ctx.restore();
    }

    // ========================================================================
    // BEAT 2A-2 (68.50 .. 77.20s): General #2 — Yahya ibn Muhammad al-Azraq
    // ========================================================================
    if (wG2 > 0.005) {
      const p2 = clamp((t - 68.50) / (77.20 - 68.50), 0, 1);
      const pIn = easeOut3(sst(68.50, 69.35, t));
      const raidIntens = sst(73.60, 75.10, t); // Intensifies on L17 ("他日夜袭扰，让这座城市不得安宁")

      ctx.save();
      ctx.globalAlpha = wG2;

      // Luminous Opus 5.5 Dawn-Indigo Canal Atmosphere over bg_salt
      Z.drawBgCover(ctx, 'bg_salt', {
        zoom: lerp(1.04, 1.12, p2),
        panX: lerp(28, -28, p2),
        dim: 0.30,
        tint: 'rgba(34, 44, 86, 0.34)',
        subShade: 0.56,
      });

      // Cold steel-blue rim aura behind Yahya on the RIGHT + orange raid-fire glow on far left
      const yaSp = ctx.createRadialGradient(1340, 480, 40, 1340, 500, 540);
      yaSp.addColorStop(0, 'rgba(72, 154, 212, 0.24)');
      yaSp.addColorStop(0.55, 'rgba(26, 56, 98, 0.12)');
      yaSp.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = yaSp;
      ctx.fillRect(0, 0, W, H);

      // Flickering raid-fire reflections on lower background canal ripples
      drawWaterRipples(ctx, t, 0, 680, W, 280, 480, {
        color: [224, 82, 26],
        hotColor: [255, 182, 86],
        intensity: 0.42 + raidIntens * 0.36,
        rows: 22,
        seed: 6850,
      });

      // RIGHT Hero Portrait: Yahya al-Azraq (alternating composition rhythm!)
      Z.drawPortrait(ctx, 'yahya_azraq', {
        x: lerp(1425, 1340, pIn),
        y: 525,
        h: 780,
        alpha: 1,
        rimColor: 'rgba(92, 168, 210, 0.36)',
        breath: t + 0.8,
      });

      // LEFT Animated Night Canal Ambush Diorama + Dossier (x=96..936, y=195..780 — STRICTLY y<=780!)
      const pPanel = easeOut3(sst(68.65, 69.50, t));
      const panX0 = lerp(40, 96, pPanel);
      drawGlassPanel(ctx, panX0, 195, 840, 585, {
        alpha: pPanel * 0.92,
        accent: '#5CA8D2',
        border: 'rgba(96, 168, 214, 0.46)',
        bg0: 'rgba(7, 12, 22, 0.90)',
        bg1: 'rgba(13, 14, 22, 0.82)',
      });

      ctx.save();
      ctx.globalAlpha = pPanel;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';

      // Dossier Title Block
      ctx.font = `600 17px ${FONT_SANS}`;
      ctx.fillStyle = '#7DC4EB';
      ctx.fillText('赞吉起义军 · 运河封锁指挥', panX0 + 34, 218);

      ctx.font = `800 36px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.fillText('叶海亚·伊本·穆罕默德', panX0 + 34, 246);

      // Two refined dossier tags side-by-side
      const tags = [
        { x: panX0 + 34,  w: 368, txt: '巴林人 · 浅蓝双目（al-Azraq）', col: '#82CAF0' },
        { x: panX0 + 416, w: 390, txt: '封锁水道 · 日夜袭扰巴士拉',    col: '#FFA678' },
      ];
      for (const tg of tags) {
        ctx.fillStyle = 'rgba(18, 28, 44, 0.82)';
        ctx.fillRect(tg.x, 300, tg.w, 38);
        ctx.strokeStyle = 'rgba(118, 178, 218, 0.36)';
        ctx.lineWidth = 1;
        ctx.strokeRect(tg.x, 300, tg.w, 38);
        ctx.fillStyle = tg.col;
        ctx.font = `600 17px ${FONT_SANS}`;
        ctx.fillText(tg.txt, tg.x + 16, 310);
      }

      // ---- Animated Opus 5.5 Bright Dawn Canal Ambush Viewport (x=panX0+34..panX0+806, y=354..756) ----
      {
        const vx = panX0 + 34, vy = 354, vw = 772, vh = 402;
        ctx.save();
        ctx.beginPath(); ctx.rect(vx, vy, vw, vh); ctx.clip();

        // Opus 5.5 Bright Dawn Sky (#3A3A7C -> #8E567C -> #C96A58 -> #F2AA6B)
        const sk = ctx.createLinearGradient(vx, vy, vx, vy + 204);
        sk.addColorStop(0, '#3A3A7C');
        sk.addColorStop(0.46, '#7C4F82');
        sk.addColorStop(0.80, '#C96A58');
        sk.addColorStop(1, '#F2AE6E');
        ctx.fillStyle = sk;
        ctx.fillRect(vx, vy, vw, 204);

        // Soft glowing dawn sun-wash & drifting warm clouds above the far canal bank
        const sg = ctx.createRadialGradient(vx + vw * 0.62, vy + 188, 16, vx + vw * 0.62, vy + 188, 320);
        sg.addColorStop(0, 'rgba(255, 232, 168, 0.56)');
        sg.addColorStop(0.50, 'rgba(248, 144, 82, 0.28)');
        sg.addColorStop(1, 'rgba(235, 110, 62, 0)');
        ctx.fillStyle = sg;
        ctx.fillRect(vx, vy, vw, 204);
        for (let c = 0; c < 5; c++) {
          const cx = vx + ((c * 190 + t * (12 + c * 4)) % (vw + 180)) - 90;
          const cy = vy + 36 + c * 24;
          ctx.fillStyle = 'rgba(255, 212, 162, 0.22)';
          ctx.beginPath(); ctx.ellipse(cx, cy, 85 + c * 18, 9 + (c % 2) * 5, 0, 0, Math.PI * 2); ctx.fill();
        }

        // Raid-fire flare rising behind Basra's canal bank
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rf = ctx.createRadialGradient(vx + vw * 0.62, vy + 185, 10, vx + vw * 0.62, vy + 185, 270);
        rf.addColorStop(0, `rgba(255, 134, 48, ${(0.22 + raidIntens * 0.36).toFixed(3)})`);
        rf.addColorStop(0.55, `rgba(222, 62, 24, ${(0.10 + raidIntens * 0.18).toFixed(3)})`);
        rf.addColorStop(1, 'rgba(222, 62, 24, 0)');
        ctx.fillStyle = rf;
        ctx.fillRect(vx, vy, vw, vh);
        ctx.restore();

        // Far-bank Basra sunlit dawn sandstone-plum city skyline across the canal
        drawSkylineSilhouette(ctx, vx - 10, vx + vw + 10, vy + 196, t, {
          color: '#3D2B48',
          rim: `rgba(255, 212, 128, ${(0.68 + raidIntens * 0.26).toFixed(3)})`,
          scale: 0.78,
          seed: 7021,
          litWindows: true,
        });

        // Luminous Teal Canal Waters (#225870 with sunlit dawn gradient!)
        const wg = ctx.createLinearGradient(vx, vy + 196, vx, vy + vh);
        wg.addColorStop(0, '#327B8E');
        wg.addColorStop(0.45, '#225870');
        wg.addColorStop(1, '#163D52');
        ctx.fillStyle = wg;
        ctx.fillRect(vx, vy + 196, vw, vh - 196);

        // Shimmering Golden Sunlight & Raid-Fire Ripples across the Luminous Teal Canal
        drawWaterRipples(ctx, t, vx, vy + 200, vw, vh - 200, vx + vw * 0.60, {
          color: [248, 178, 66],
          hotColor: [255, 242, 176],
          intensity: 0.62 + raidIntens * 0.28,
          rows: 22,
          seed: 7099,
        });

        // Parabolic Glowing Flaming Raid Arrows arcing from the wooden war-skiffs toward the far bank!
        {
          const arRate = 0.66;
          const ar1 = ((t - 68.5) * arRate) % 1;
          const ar2 = ((t - 68.5) * arRate + 0.34) % 1;
          const ar3 = ((t - 68.5) * arRate + 0.68) % 1;
          drawFlamingArrow(ctx, vx + 185, vy + 275, vx + 495, vy + 165, 92, ar1);
          drawFlamingArrow(ctx, vx + 315, vy + 315, vx + 645, vy + 172, 82, ar2);
          if (raidIntens > 0.05) {
            const ar4 = ((t - 73.5) * 0.78 + 0.52) % 1;
            drawFlamingArrow(ctx, vx + 120, vy + 335, vx + 395, vy + 176, 98, ar3);
            drawFlamingArrow(ctx, vx + 420, vy + 325, vx + 710, vy + 170, 88, ar4);
          }
        }

        // 3 Sunlit Wooden War-Skiffs with Colored Articulated Zanj Rowers & Archers patrolling Ma'qil Canal!
        const sk1x = vx + 120 + ((t - 68.5) * 34) % (vw + 160) - 60;
        const sk2x = vx + 440 + ((t - 68.5) * 26) % (vw + 180) - 80;
        const sk3x = vx + 260 + ((t - 68.5) * 44) % (vw + 200) - 90;
        drawWarSkiff(ctx, sk1x, vy + 242, 0.78, 1, t, { phase: 0.4, torch: true });
        drawWarSkiff(ctx, sk2x, vy + 288, 0.94, 1, t, { phase: 2.1, torch: true });
        drawWarSkiff(ctx, sk3x, vy + 346, 1.12, 1, t, { phase: 3.7, torch: true });

        // Glowing Crimson Blockade Arcs cutting across Ma'qil Canal!
        const blkA = sst(69.5, 70.6, t);
        if (blkA > 0.01) {
          ctx.save();
          ctx.globalAlpha = blkA;
          const pulse = 0.72 + 0.28 * Math.sin(t * 4.8);
          ctx.strokeStyle = `rgba(226, 56, 36, ${(0.82 * pulse).toFixed(3)})`;
          ctx.lineWidth = 3.2;
          ctx.setLineDash([12, 8]);
          ctx.lineDashOffset = -t * 32;
          ctx.beginPath();
          ctx.arc(vx + vw * 0.56, vy + 195, 210, 0.14 * Math.PI, 0.86 * Math.PI);
          ctx.stroke();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = `rgba(255, 134, 86, ${(0.52 * pulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(vx + vw * 0.56, vy + 195, 232, 0.18 * Math.PI, 0.82 * Math.PI);
          ctx.stroke();
          ctx.setLineDash([]);

          // Canal tactical label pill
          ctx.fillStyle = 'rgba(18, 8, 10, 0.84)';
          ctx.fillRect(vx + 16, vy + 16, 250, 34);
          ctx.strokeStyle = 'rgba(226, 56, 36, 0.65)';
          ctx.lineWidth = 1;
          ctx.strokeRect(vx + 16, vy + 16, 250, 34);
          ctx.fillStyle = '#FF9C8A';
          ctx.font = `600 16px ${FONT_SANS}`;
          ctx.fillText('● 马基勒运河 · 水道封锁线', vx + 28, vy + 24);
          ctx.restore();
        }

        ctx.restore(); // end canal viewport clip
        ctx.strokeStyle = 'rgba(96, 168, 214, 0.36)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(vx, vy, vw, vh);
      }

      ctx.restore();

      Z.drawEmbers(ctx, t, 34, { seed: 6878, windX: 60, speedY: 85, alpha: 0.52, yMin: 200, yMax: 900 });
      Z.drawNameCard(ctx, 1340, 845, '叶海亚·伊本·穆罕默德', '运河封锁指挥 · 绰号「蓝眼」', 'zanj', sst(68.70, 69.35, t));
      Z.drawChapterHeader(ctx, '第二幕 · 孤城死局', '攻守群像', 1);
      Z.drawTruthStamp(ctx, '史实', 1);
      ctx.restore();
    }

    // ========================================================================
    // BEAT 2A-3 (77.20 .. 83.80s): Bughraj & His Pathetic 50 Regular Horsemen
    // ========================================================================
    if (wBg > 0.005) {
      const p3 = clamp((t - 77.20) / (83.80 - 77.20), 0, 1);
      const pIn = easeOut3(sst(77.25, 78.15, t));
      const pCount = easeOut3(sst(79.65, 80.75, t)); // Snaps in cleanly on L19 ("手里只有五十名骑兵")

      ctx.save();
      ctx.globalAlpha = wBg;

      // Bright luminous twilight-blue dusk over Basra's grand mosque courtyard (dim: 0.28 + warm twilight horizon!)
      Z.drawBgCover(ctx, 'bg_mosque', {
        zoom: lerp(1.04, 1.11, p3),
        panX: lerp(-20, 20, p3),
        dim: 0.28,
        tint: 'rgba(24, 50, 96, 0.26)',
        subShade: 0.54,
      });

      // Warm amber twilight horizon glow contrasting with steel-blue upper sky
      const tw = ctx.createLinearGradient(0, 420, 0, 860);
      tw.addColorStop(0, 'rgba(255, 168, 92, 0)');
      tw.addColorStop(0.55, 'rgba(242, 146, 86, 0.18)');
      tw.addColorStop(1, 'rgba(28, 34, 62, 0.12)');
      ctx.fillStyle = tw;
      ctx.fillRect(0, 420, W, 440);

      // Cold steel-blue backlight behind Bughraj
      const bsp = ctx.createRadialGradient(460, 485, 35, 460, 505, 520);
      bsp.addColorStop(0, 'rgba(68, 142, 240, 0.24)');
      bsp.addColorStop(0.55, 'rgba(22, 52, 108, 0.12)');
      bsp.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = bsp;
      ctx.fillRect(0, 0, W, H);

      // Left Hero Portrait: Bughraj
      Z.drawPortrait(ctx, 'bughraj', {
        x: lerp(385, 460, pIn),
        y: 530,
        h: 770,
        alpha: 1,
        rimColor: 'rgba(68, 142, 240, 0.38)',
        breath: t + 1.4,
      });

      // RIGHT HIGH-IMPACT VISUAL CONTRAST CANVAS (x=845..1845, y=188..800 — STRICTLY y<=800!)
      const pBox = easeOut3(sst(77.45, 78.30, t));
      const bx = lerp(905, 845, pBox);
      drawGlassPanel(ctx, bx, 188, 1000, 612, {
        alpha: pBox * 0.92,
        accent: C.abbasidBlue,
        border: 'rgba(92, 158, 242, 0.44)',
        bg0: 'rgba(8, 12, 20, 0.92)',
        bg1: 'rgba(18, 10, 12, 0.86)',
      });

      ctx.save();
      ctx.globalAlpha = pBox;

      // Top Stark Metric Comparison Band (y=204..352)
      // Left: Giant Stark "50 骑" Counter (snaps into focus on L19: "手里只有五十名骑兵")
      const pNumAlpha = sst(79.25, 79.85, t);
      const shownNum = Math.round(lerp(12, 50, easeOut3(sst(79.35, 80.35, t))));
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 17px ${FONT_SANS}`;
      ctx.fillStyle = C.abbasidLight;
      ctx.fillText('阿拔斯正规守军 · 全部机动兵力', bx + 36, 210);

      ctx.save();
      ctx.globalAlpha = pBox * (0.28 + 0.72 * pNumAlpha);
      const scNum = lerp(0.88, 1.0, pCount);
      ctx.translate(bx + 36, 236);
      ctx.scale(scNum, scNum);
      ctx.font = `900 84px ${FONT_SERIF}`;
      ctx.fillStyle = '#8CC4FF';
      ctx.shadowColor = 'rgba(58, 123, 213, 0.72)';
      ctx.shadowBlur = 22;
      ctx.fillText(`${pNumAlpha > 0.05 ? shownNum : 50}`, 0, 0);
      ctx.font = `700 34px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.shadowBlur = 0;
      ctx.fillText('骑', 112, 42);
      ctx.restore();

      // Center vertical "VS" divider
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(bx + 425, 214); ctx.lineTo(bx + 425, 344); ctx.stroke();
      ctx.fillStyle = 'rgba(18, 16, 20, 0.95)';
      ctx.beginPath(); ctx.arc(bx + 425, 279, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.55)';
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 15px ${FONT_SANS}`;
      ctx.fillStyle = C.gold;
      ctx.fillText('VS', bx + 425, 280);

      // Right: "千年重镇 · 城周数里"
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 17px ${FONT_SANS}`;
      ctx.fillStyle = '#FF9C8A';
      ctx.fillText('四面受敌 · 需守防线', bx + 472, 210);
      ctx.font = `800 38px ${FONT_SERIF}`;
      ctx.fillStyle = C.goldBright;
      ctx.fillText('千年重镇 · 城周数里', bx + 472, 244);
      ctx.font = `500 18px ${FONT_SANS}`;
      ctx.fillStyle = C.parchment;
      ctx.fillText('外围赞吉与阿拉伯部落大军步骑合围', bx + 472, 298);

      // ---- Tactical Field: 50 Crisp Blue Dots vs Overwhelming Sea of 360 Crimson Dots ----
      {
        const fx = bx + 28, fy = 366, fw = 944, fh = 412;
        ctx.save();
        ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();

        // Dark tactical slate field with subtle cold-to-crimson atmospheric gradient
        const fg = ctx.createLinearGradient(fx, fy, fx + fw, fy);
        fg.addColorStop(0, 'rgba(12, 24, 46, 0.88)');
        fg.addColorStop(0.36, 'rgba(10, 14, 24, 0.90)');
        fg.addColorStop(1, 'rgba(42, 10, 10, 0.88)');
        ctx.fillStyle = fg;
        ctx.fillRect(fx, fy, fw, fh);

        // Subtle tactical grid lines
        ctx.strokeStyle = 'rgba(140, 175, 220, 0.07)';
        ctx.lineWidth = 1;
        for (let gx = fx + 48; gx < fx + fw; gx += 48) {
          ctx.beginPath(); ctx.moveTo(gx, fy); ctx.lineTo(gx, fy + fh); ctx.stroke();
        }
        for (let gy = fy + 48; gy < fy + fh; gy += 48) {
          ctx.beginPath(); ctx.moveTo(fx, gy); ctx.lineTo(fx + fw, gy); ctx.stroke();
        }

        // Thin glowing blue defensive perimeter arc holding back the crimson tide
        const arcX = bx + 1148 - 845;
        ctx.strokeStyle = 'rgba(92, 168, 255, 0.52)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(bx + 1015 - 845, 528, 178, -0.40 * Math.PI, 0.40 * Math.PI);
        ctx.stroke();

        // EXACTLY 50 CRISP GLOWING BLUE CAVALRY MARKERS
        const offsetX = bx - 845;
        for (const d of BUGHRAJ_50) {
          const dx = d.x + offsetX;
          const dy = d.y;
          const pulse = 0.72 + 0.28 * Math.sin(t * 4.2 + d.ph);
          // Crisp glowing diamond marker
          ctx.fillStyle = `rgba(128, 198, 255, ${(0.95 * pulse).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(dx, dy - 4.4);
          ctx.lineTo(dx + 4.4, dy);
          ctx.lineTo(dx, dy + 4.4);
          ctx.lineTo(dx - 4.4, dy);
          ctx.closePath();
          ctx.fill();
        }
        // Subtle blue bracket label cleanly positioned above foreground horsemen
        ctx.font = `600 15px ${FONT_SANS}`;
        ctx.fillStyle = '#8CC4FF';
        ctx.textAlign = 'center';
        ctx.fillText('▲ 50 名正规骑兵', bx + 148, 634);

        // OVERWHELMING SEA OF 360 APPROACHING CRIMSON DOTS SWEEPING INWARD!
        const swarmProg = sst(77.8, 83.6, t);
        for (const z of ZANJ_SWARM) {
          const creep = ((t - 77.2) * z.spd) % 52;
          const zx = z.x + offsetX - creep * 0.75 - swarmProg * 28;
          const zy = z.y + Math.sin(t * 1.8 + z.ph) * 2.5;
          if (zx < arcX + 34) continue;
          const flick = 0.58 + 0.42 * Math.sin(t * 5.2 + z.ph);
          ctx.fillStyle = `rgba(226, 54, 34, ${(0.84 * flick).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(zx, zy, z.sz, 0, Math.PI * 2);
          ctx.fill();
        }

        // Animated crimson pressure chevrons pushing leftward toward the thin blue line
        ctx.save();
        ctx.strokeStyle = 'rgba(236, 68, 42, 0.55)';
        ctx.lineWidth = 2.6;
        for (let k = 0; k < 3; k++) {
          const wave = ((t * 42 + k * 28) % 84);
          const cx = bx + 472 - wave;
          const a = Math.sin((wave / 84) * Math.PI);
          ctx.globalAlpha = pBox * a * 0.75;
          ctx.beginPath();
          ctx.moveTo(cx + 18, 472); ctx.lineTo(cx, 528); ctx.lineTo(cx + 18, 584);
          ctx.stroke();
        }
        ctx.restore();

        // Foreground Ground Strip: 3 Crisp Colored Abbasid Regular Horsemen Holding the Thin Blue Line
        const fgBarY = 742;
        const stg = ctx.createLinearGradient(fx, fgBarY - 14, fx, fgBarY + 42);
        stg.addColorStop(0, '#4E3F4A');
        stg.addColorStop(0.45, '#342B3A');
        stg.addColorStop(1, '#1E1B2B');
        ctx.fillStyle = stg;
        ctx.fillRect(fx, fgBarY - 14, fw, 56);
        ctx.strokeStyle = 'rgba(255, 204, 128, 0.36)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(fx, fgBarY - 14); ctx.lineTo(fx + fw, fgBarY - 14); ctx.stroke();

        // Glowing crimson dust pressure looming on the right of the foreground strip
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const pr = ctx.createRadialGradient(fx + fw - 40, fgBarY - 25, 10, fx + fw - 40, fgBarY - 25, 320);
        pr.addColorStop(0, 'rgba(232, 68, 42, 0.42)');
        pr.addColorStop(1, 'rgba(222, 48, 28, 0)');
        ctx.fillStyle = pr;
        ctx.fillRect(fx + fw - 380, fgBarY - 150, 380, 180);
        ctx.restore();

        const abbasidHorses = ['#84512E', '#6D4124', '#945E38'];
        for (let h = 0; h < 3; h++) {
          Z.drawHorseman(ctx, fx + 95 + h * 112, fgBarY - 26, 0.66, 1, t * 5.2 + h * 1.9, {
            faction: 'abbasid',
            horseColor: abbasidHorses[h],
            rimColor: '#D6EEFF',
            lance: true,
            yellowTassel: false,
          });
        }

        // Thin glowing blue line vertical shimmer at front of the 3 horsemen
        ctx.strokeStyle = 'rgba(110, 186, 255, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(fx + 422, fgBarY - 82); ctx.lineTo(fx + 422, fgBarY + 20); ctx.stroke();

        ctx.restore(); // end field clip
        ctx.strokeStyle = 'rgba(92, 158, 242, 0.30)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(fx, fy, fw, fh);
      }

      ctx.restore();

      Z.drawNameCard(ctx, 64, 845, '布格拉吉', '阿拔斯正规军将领 · 仅余50骑', 'abbasid', sst(77.45, 78.10, t));
      Z.drawChapterHeader(ctx, '第二幕 · 孤城死局', '城内守军 · 仅余五十骑', 1);
      Z.drawTruthStamp(ctx, '史实', 1);
      ctx.restore();
    }

    // ========================================================================
    // BEAT 2A-4a (83.80 .. 87.45s): Opus 5.5 Sunlit Sunset — Burayh's Hastily Dug Militia Trench
    // ========================================================================
    if (wTr > 0.005) {
      const p4a = clamp((t - 83.80) / (87.45 - 83.80), 0, 1);
      const digProg = easeOut3(sst(83.90, 86.75, t));

      ctx.save();
      ctx.globalAlpha = wTr;

      // Opus 5.5 Vibrant Sunset Sky (purple -> magenta -> coral -> blazing gold!)
      Z.drawSky(ctx, 'sunset', 610, t);

      // Distant Basra sunlit golden-plum fortress skyline on the sunset horizon
      drawSkylineSilhouette(ctx, -20, W + 20, 608, t, {
        color: '#5B344E',
        rim: 'rgba(255, 218, 128, 0.88)',
        scale: 0.88,
        seed: 8387,
        litWindows: true,
      });

      // Warm golden sunset dust wisps drifting across the desert plain
      Z.drawSmokeLayer(ctx, t, 730, 260, 0.22, 8389);

      // Bright Sunlit Ochre Desert Earth (#E6A254 -> #C4763C -> #9A4E30)
      const gnd = ctx.createLinearGradient(0, 606, 0, H);
      gnd.addColorStop(0, '#E6A254');
      gnd.addColorStop(0.45, '#C4763C');
      gnd.addColorStop(0.82, '#9A4E30');
      gnd.addColorStop(1, '#6C3622');
      ctx.fillStyle = gnd;
      ctx.fillRect(0, 606, W, H - 606);

      // Soft undulating sunlit desert mid-ridge
      ctx.fillStyle = 'rgba(248, 196, 114, 0.32)';
      ctx.beginPath();
      ctx.moveTo(0, 650);
      ctx.quadraticCurveTo(480, 622, 960, 646);
      ctx.quadraticCurveTo(1440, 668, W, 636);
      ctx.lineTo(W, 690); ctx.lineTo(0, 690); ctx.closePath();
      ctx.fill();

      // Sunlit Earthen Rampart & Freshly Excavated Trench across frame (y=675..835)
      ctx.save();
      const bermLift = lerp(12, 46, digProg);
      const bmg = ctx.createLinearGradient(0, 675, 0, 840);
      bmg.addColorStop(0, '#CE8244');
      bmg.addColorStop(0.45, '#9E562E');
      bmg.addColorStop(1, '#6E3820');
      ctx.fillStyle = bmg;
      ctx.beginPath();
      ctx.moveTo(0, 742);
      for (let x = 0; x <= W; x += 120) {
        const und = Math.sin(x * 0.008 + 1.2) * 14;
        ctx.lineTo(x, 712 - bermLift + und);
      }
      ctx.lineTo(W, 860);
      ctx.lineTo(0, 860);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#FFE09A';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Rich terracotta shadow inside the freshly dug ditch in front of berm
      ctx.fillStyle = 'rgba(72, 34, 20, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, 772);
      for (let x = 0; x <= W; x += 120) {
        ctx.lineTo(x, 758 + Math.sin(x * 0.009) * 10);
      }
      ctx.lineTo(W, 842);
      ctx.lineTo(0, 842);
      ctx.closePath();
      ctx.fill();

      // Warm sunlit timber palisade stakes planted along the berm as digging progresses
      ctx.lineCap = 'round';
      const stakeCount = Math.floor(lerp(6, 22, digProg));
      for (let k = 0; k < stakeCount; k++) {
        const sx = 115 + k * 78 + (hash(k * 9.3) - 0.5) * 18;
        const sy = 716 - bermLift * 0.7 + Math.sin(sx * 0.008 + 1.2) * 12;
        ctx.strokeStyle = '#6B4222';
        ctx.lineWidth = 5.4;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 18);
        ctx.lineTo(sx + (k % 2 === 0 ? -18 : -24), sy - 32);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 224, 154, 0.58)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx - 1, sy + 14);
        ctx.lineTo(sx + (k % 2 === 0 ? -18 : -24), sy - 32);
        ctx.stroke();
      }
      ctx.restore();

      // 16 Colorful Articulated Basra Militia actively swinging pickaxes & shoveling earth along the sunlit trench!
      for (let i = 0; i < MILITIA_DIGGERS.length; i++) {
        const m = MILITIA_DIGGERS[i];
        const digPh = t * 4.2 + i + m.ph * 0.35;
        const poseObj = m.bundle
          ? Object.assign(Z.POSE.carry(t * 3.4 + m.ph), { face: m.dir })
          : Object.assign(Z.POSE.dig(digPh), { face: m.dir });
        Z.drawArticulatedChar(ctx, m.x, m.y, m.h, poseObj, {
          robe: m.robe,
          turban: m.turban,
          sash: m.sash,
          pickaxe: m.pickaxe,
          bundle: m.bundle,
          spear: m.spear ? 0.10 : false,
          rim: '#FFF0B8',
          t,
        });
        // Sunlit kicked-up dirt clods flying on each pickaxe downswing!
        if (m.pickaxe) {
          const hit = Math.max(0, Math.sin(digPh));
          if (hit > 0.55) {
            ctx.fillStyle = `rgba(255, 212, 134, ${((hit - 0.55) * 1.6).toFixed(3)})`;
            for (let d = 0; d < 3; d++) {
              const dx = m.x + m.dir * (26 + d * 12) + Math.cos(d * 2.1 + i) * 8;
              const dy = m.y - 12 - (hit - 0.55) * (36 + d * 14);
              ctx.beginPath(); ctx.arc(dx, dy, 2.8, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
      }

      // Prominent Articulated Commander Burayh on slight sunlit rise gesturing eastward
      Z.drawArticulatedChar(ctx, 515, 704, 152, Object.assign(Z.POSE.cheer(t * 2.4), { face: 1 }), {
        robe: '#2EC4B6',
        turban: '#FFF4DF',
        sash: '#FFD866',
        sword: true,
        rim: '#FFF6C8',
        t,
      });

      // Subtle top-center tactical badge (strictly y=132..176)
      drawGlassPanel(ctx, 730, 128, 460, 48, {
        alpha: sst(84.05, 84.55, t) * 0.88,
        accent: C.gold,
        border: 'rgba(217, 164, 65, 0.44)',
      });
      ctx.save();
      ctx.globalAlpha = sst(84.05, 84.55, t);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 20px ${FONT_SERIF}`;
      ctx.fillStyle = C.parchment;
      ctx.fillText('城外壕沟阵地 · 临时拼凑的民兵防线', 960, 153);
      ctx.restore();

      Z.drawEmbers(ctx, t, 28, { seed: 8401, windX: 64, speedY: 75, alpha: 0.48, yMin: 260, yMax: 900 });
      Z.drawNameCard(ctx, 78, 845, '布莱 · 民兵首领', '率临时拼凑之众 · 出城挖壕布防', 'basra', sst(84.0, 84.6, t));
      Z.drawChapterHeader(ctx, '第二幕 · 孤城死局', '仓促挖壕', 1);
      Z.drawTruthStamp(ctx, '推演', 1);
      ctx.restore();
    }

    // ========================================================================
    // BEAT 2A-4b (87.45 .. 91.50s): SPLIT-SCREEN CIVIL FACTION DIVIDE
    //   Bilāliyya (Amber) vs Saʿdiyya (Steel-Violet) — cracked Basra circle
    //   while crimson Zanj pincer arrows close in on BOTH outer flanks!
    // ========================================================================
    if (wRf > 0.005) {
      const pRf = clamp((t - 87.45) / (91.50 - 87.45), 0, 1);
      const crackProg = easeOut3(sst(87.60, 89.15, t));
      const pincerProg = easeOut3(sst(88.20, 90.85, t));

      ctx.save();
      ctx.globalAlpha = wRf;

      // Luminous Basra mosque backdrop with split faction atmosphere
      Z.drawBgCover(ctx, 'bg_mosque', {
        zoom: lerp(1.06, 1.12, pRf),
        dim: 0.36,
        subShade: 0.58,
      });

      // Split Left Warm Amber vs Right Steel-Violet ambient lighting
      const lGlow = ctx.createRadialGradient(480, 495, 30, 480, 495, 620);
      lGlow.addColorStop(0, 'rgba(218, 144, 38, 0.22)');
      lGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = lGlow;
      ctx.fillRect(0, 0, W * 0.5, H);

      const rGlow = ctx.createRadialGradient(1440, 495, 30, 1440, 495, 620);
      rGlow.addColorStop(0, 'rgba(128, 110, 214, 0.24)');
      rGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rGlow;
      ctx.fillRect(W * 0.5, 0, W * 0.5, H);

      // ---- CENTERPIECE: BASRA CITY CIRCLE LITERALLY CRACKED DOWN THE MIDDLE ----
      const cx = 960, cy = 492, R = 258;
      const sep = crackProg * 26;

      // Helper to render left (-1, Amber Bilāliyya) or right (+1, Steel-Violet Sa'diyya) half of Basra
      const drawCityHalf = (side) => {
        ctx.save();
        ctx.translate(side * sep, 0);
        ctx.rotate(side * crackProg * 0.035);

        // Clip along jagged lightning rift down the center
        ctx.beginPath();
        if (side < 0) {
          ctx.moveTo(cx - R - 80, cy - R - 80);
          ctx.lineTo(cx + 6,  cy - R - 80);
          ctx.lineTo(cx - 18, cy - R * 0.48);
          ctx.lineTo(cx + 16, cy - R * 0.08);
          ctx.lineTo(cx - 20, cy + R * 0.36);
          ctx.lineTo(cx + 12, cy + R * 0.78);
          ctx.lineTo(cx - 6,  cy + R + 80);
          ctx.lineTo(cx - R - 80, cy + R + 80);
        } else {
          ctx.moveTo(cx + R + 80, cy - R - 80);
          ctx.lineTo(cx + 6,  cy - R - 80);
          ctx.lineTo(cx - 18, cy - R * 0.48);
          ctx.lineTo(cx + 16, cy - R * 0.08);
          ctx.lineTo(cx - 20, cy + R * 0.36);
          ctx.lineTo(cx + 12, cy + R * 0.78);
          ctx.lineTo(cx - 6,  cy + R + 80);
          ctx.lineTo(cx + R + 80, cy + R + 80);
        }
        ctx.closePath();
        ctx.clip();

        // City disc base fill
        const cg = ctx.createRadialGradient(cx + side * 65, cy - 30, 15, cx, cy, R);
        if (side < 0) {
          cg.addColorStop(0, 'rgba(72, 46, 18, 0.92)');
          cg.addColorStop(0.7, 'rgba(38, 24, 12, 0.92)');
          cg.addColorStop(1, 'rgba(20, 14, 10, 0.95)');
        } else {
          cg.addColorStop(0, 'rgba(46, 38, 86, 0.92)');
          cg.addColorStop(0.7, 'rgba(26, 22, 52, 0.92)');
          cg.addColorStop(1, 'rgba(14, 12, 28, 0.95)');
        }
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

        // Engraved concentric Basra city street rings & canal quarters
        ctx.strokeStyle = side < 0 ? 'rgba(242, 182, 74, 0.28)' : 'rgba(162, 148, 242, 0.30)';
        ctx.lineWidth = 1.6;
        for (const rf of [0.38, 0.68, 0.90]) {
          ctx.beginPath(); ctx.arc(cx, cy, R * rf, 0, Math.PI * 2); ctx.stroke();
        }
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2 + 0.2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * R * 0.24, cy + Math.sin(ang) * R * 0.24);
          ctx.lineTo(cx + Math.cos(ang) * R * 0.96, cy + Math.sin(ang) * R * 0.96);
          ctx.stroke();
        }

        // Outer fortified city wall ring
        ctx.strokeStyle = side < 0 ? '#E8A83E' : '#9B8CE8';
        ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

        // Faction inward-pointing spears (facing EACH OTHER across the rift!)
        const spearCol = side < 0 ? '#F5C462' : '#B4A8F8';
        ctx.strokeStyle = spearCol;
        ctx.fillStyle = spearCol;
        ctx.lineWidth = 3.2;
        for (let k = -1; k <= 1; k++) {
          const sy = cy + k * 66;
          const sx0 = cx + side * 168;
          const sx1 = cx + side * 44;
          ctx.beginPath(); ctx.moveTo(sx0, sy); ctx.lineTo(sx1, sy); ctx.stroke();
          // Spearhead pointing INWARD (-side)
          ctx.beginPath();
          ctx.moveTo(sx1 - side * 18, sy);
          ctx.lineTo(sx1 + side * 2, sy - 7);
          ctx.lineTo(sx1 + side * 2, sy + 7);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
      };

      drawCityHalf(-1);
      drawCityHalf(1);

      // Glowing Jagged Lightning Rift splitting the two halves right down the center!
      if (crackProg > 0.02) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const flick = 0.72 + 0.28 * Math.sin(t * 19.0);
        const drawBolt = (lw, col, blur) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.shadowColor = '#FF5828';
          ctx.shadowBlur = blur;
          ctx.beginPath();
          ctx.moveTo(cx + 4,  cy - R - 26);
          ctx.lineTo(cx - 18, cy - R * 0.48);
          ctx.lineTo(cx + 16, cy - R * 0.08);
          ctx.lineTo(cx - 20, cy + R * 0.36);
          ctx.lineTo(cx + 12, cy + R * 0.78);
          ctx.lineTo(cx - 4,  cy + R + 26);
          ctx.stroke();
        };
        drawBolt(10, `rgba(255, 86, 36, ${(0.45 * flick * crackProg).toFixed(3)})`, 26);
        drawBolt(3.4, `rgba(255, 236, 185, ${(0.92 * flick * crackProg).toFixed(3)})`, 12);
        ctx.restore();
      }

      // Crossed Spears Emblem at Center of Rift
      {
        const sc = easeOut3(sst(88.0, 88.65, t));
        if (sc > 0.01) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(sc, sc);
          ctx.fillStyle = 'rgba(14, 10, 14, 0.92)';
          ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#FF7E42';
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `800 22px ${FONT_SERIF}`;
          ctx.fillStyle = '#FFD29E';
          ctx.fillText('内斗', 0, 1);
          ctx.restore();
        }
      }

      // Left & Right Faction Dossier Cards (strictly y=355..535)
      const aFCard = sst(87.70, 88.35, t);
      // Left: Bilāliyya (Warm Amber)
      drawGlassPanel(ctx, 130, 355, 420, 175, {
        alpha: aFCard * 0.92,
        accent: '#E6A83E',
        border: 'rgba(230, 168, 62, 0.56)',
      });
      // Right: Saʿdiyya (Steel-Violet)
      drawGlassPanel(ctx, 1370, 355, 420, 175, {
        alpha: aFCard * 0.92,
        accent: '#9A8CE8',
        border: 'rgba(154, 140, 232, 0.56)',
      });

      ctx.save();
      ctx.globalAlpha = aFCard;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      // Left text
      ctx.font = `600 16px ${FONT_SANS}`;
      ctx.fillStyle = '#F2C166';
      ctx.fillText('巴士拉城内派系 · 其一', 158, 378);
      ctx.font = `800 34px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.fillText('比拉里耶派', 158, 406);
      ctx.font = `italic 18px ${FONT_ARAB}`;
      ctx.fillStyle = '#E6B862';
      ctx.fillText('Bilāliyya', 158, 452);
      ctx.font = `500 16px ${FONT_SANS}`;
      ctx.fillStyle = C.parchment;
      ctx.fillText('街区世仇 · 枪口向内', 158, 486);

      // Right text
      ctx.font = `600 16px ${FONT_SANS}`;
      ctx.fillStyle = '#B8AEF8';
      ctx.fillText('巴士拉城内派系 · 其二', 1398, 378);
      ctx.font = `800 34px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.fillText('萨阿迪耶派', 1398, 406);
      ctx.font = `italic 18px ${FONT_ARAB}`;
      ctx.fillStyle = '#A89CF0';
      ctx.fillText("Sa'diyya", 1398, 452);
      ctx.font = `500 16px ${FONT_SANS}`;
      ctx.fillStyle = C.parchment;
      ctx.fillText('势同水火 · 互不驰援', 1398, 486);
      ctx.restore();

      // ---- DEVASTATING IRONY: 4 MASSIVE CRIMSON ZANJ ARROWS CLOSING IN ON BOTH OUTER FLANKS! ----
      if (pincerProg > 0.02) {
        const pulse = 0.72 + 0.28 * Math.sin(t * 7.2);
        const drawFlankArrow = (x0, y0, x1, y1) => {
          const ex = lerp(x0, x1, pincerProg);
          const ey = lerp(y0, y1, pincerProg);
          const ang = Math.atan2(y1 - y0, x1 - x0);
          ctx.save();
          ctx.strokeStyle = `rgba(218, 42, 28, ${(0.88 * pulse).toFixed(3)})`;
          ctx.fillStyle = `rgba(228, 52, 34, ${(0.94 * pulse).toFixed(3)})`;
          ctx.shadowColor = 'rgba(220, 32, 18, 0.85)';
          ctx.shadowBlur = 18;
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(ex, ey); ctx.stroke();

          // Bold arrowhead
          ctx.translate(ex, ey);
          ctx.rotate(ang);
          ctx.beginPath();
          ctx.moveTo(22, 0);
          ctx.lineTo(-14, -17);
          ctx.lineTo(-8, 0);
          ctx.lineTo(-14, 17);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };

        // Top-left & bottom-left outer pincers closing onto left flank
        drawFlankArrow(62, 215, 620, 348);
        drawFlankArrow(62, 748, 620, 628);
        // Top-right & bottom-right outer pincers closing onto right flank
        drawFlankArrow(1858, 215, 1300, 348);
        drawFlankArrow(1858, 748, 1300, 628);

        // Outer flank warning labels (strictly y <= 760)
        ctx.save();
        ctx.globalAlpha = pincerProg * 0.92;
        ctx.font = `700 18px ${FONT_SANS}`;
        ctx.fillStyle = '#FF8C7A';
        ctx.textAlign = 'left';
        ctx.fillText('赞吉大军合围 ▶', 72, 178);
        ctx.textAlign = 'right';
        ctx.fillText('◀ 赞吉大军合围', 1848, 178);
        ctx.restore();
      }

      // Bottom-center ironic verdict banner (strictly y=795..850 <= 875!)
      const aVerdict = sst(88.45, 89.10, t);
      if (aVerdict > 0.01) {
        drawGlassPanel(ctx, 645, 796, 630, 54, {
          alpha: aVerdict * 0.92,
          accent: C.crimson,
          border: 'rgba(218, 52, 34, 0.56)',
        });
        ctx.save();
        ctx.globalAlpha = aVerdict;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 24px ${FONT_SERIF}`;
        ctx.fillStyle = '#FFD2B8';
        ctx.fillText('大敌压境四面合围 · 城中两派仍势同水火', 960, 824);
        ctx.restore();
      }

      Z.drawEmbers(ctx, t, 42, { seed: 8745, windX: 25, speedY: 95, alpha: 0.56, yMin: 160, yMax: 900 });
      Z.drawChapterHeader(ctx, '第二幕 · 孤城死局', '巴士拉城内分裂', 1);
      Z.drawTruthStamp(ctx, '史实', 1);
      ctx.restore();
    }
  };
})(window);
