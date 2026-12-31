/* ============================================================================
 * 《赞吉之主》第三集《血洗巴士拉》 — 爆裂亮色动态代码冷开场 (scene_cold.js v3)
 * 0.000s .. 21.083s · 深度融合 Opus 5.5 紫橙晚霞高明度配色 + 彩色关节动态人群 + 啃面包隐喻 + 17.05s 鼓点砸片名
 * 第 0 帧即亮、即动、零黑帧、100% 确定性渲染、严格 y<=875 字幕安全区
 * ============================================================================ */
(function (global) {
  'use strict';

  const TAU = Math.PI * 2;
  const hh = (i, k) => {
    const Z = global.Z3;
    return Z.hash(i * 19.37 + k * 73.19 + 11.7);
  };

  // ---- Kinetic Opus 5.5 Big-Text & Shockwave Helpers ----
  let _glintCv = null;
  function glintCanvas() {
    if (!_glintCv) {
      _glintCv = document.createElement('canvas');
      _glintCv.width = 1600;
      _glintCv.height = 340;
    }
    return _glintCv;
  }

  function slamK(t, t0, t1) {
    const a = t - t0;
    if (a < 0 || (t1 != null && t > t1)) return null;
    const Z = global.Z3;
    const u = Z.clamp(a / 0.28, 0, 1);
    const eoe = x => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
    const sc = a < 0.28 ? Z.lerp(2.4, 1.0, eoe(u)) : 1 + 0.045 * Math.exp(-(a - 0.28) * 7) * Math.sin((a - 0.28) * 32);
    const al = Z.clamp(a / 0.09, 0, 1) * (t1 != null ? 1 - Z.sst(t1 - 0.35, t1, t) : 1);
    return { sc, al, a };
  }

  function shockRing(ctx, x, y, age, rgb, maxR = 780) {
    if (age < 0 || age > 0.72) return;
    const k = age / 0.72;
    const eoe = 1 - Math.pow(2, -9 * k);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${(0.72 * (1 - k)).toFixed(3)})`;
    ctx.lineWidth = 22 * (1 - k) + 2;
    ctx.beginPath();
    ctx.arc(x, y, 36 + eoe * maxR, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function bigText(ctx, txt, x, y, size, o = {}) {
    const Z = global.Z3;
    ctx.save();
    ctx.font = `${o.w || 900} ${size}px ${o.font || Z.FONT_SERIF}`;
    ctx.textAlign = o.align || 'center';
    ctx.textBaseline = 'alphabetic';
    if (o.glow) { ctx.shadowColor = o.glow; ctx.shadowBlur = o.gb || 36; }
    if (o.stroke) {
      ctx.lineJoin = 'round';
      ctx.lineWidth = o.sw || size * 0.095;
      ctx.strokeStyle = o.stroke;
      ctx.strokeText(txt, x, y);
    }
    ctx.shadowBlur = 0;
    let fs = o.fill || '#FFF';
    if (Array.isArray(fs)) {
      const g = ctx.createLinearGradient(0, y - size * 0.85, 0, y + size * 0.12);
      fs.forEach((c, i) => g.addColorStop(i / Math.max(1, fs.length - 1), c));
      fs = g;
    }
    ctx.fillStyle = fs;
    ctx.fillText(txt, x, y);
    ctx.restore();

    if (o.glint != null && o.glint > 0 && o.glint < 1) {
      const cv = glintCanvas(), g2 = cv.getContext('2d');
      g2.clearRect(0, 0, cv.width, cv.height);
      g2.font = `${o.w || 900} ${size}px ${o.font || Z.FONT_SERIF}`;
      g2.textAlign = 'center';
      g2.textBaseline = 'alphabetic';
      g2.fillStyle = '#FFF';
      g2.fillText(txt, cv.width * 0.5, size * 1.05);
      g2.globalCompositeOperation = 'source-in';
      const gx = Z.lerp(-180, cv.width + 180, o.glint);
      const gg = g2.createLinearGradient(gx - 150, 0, gx + 150, 0);
      gg.addColorStop(0, 'rgba(255,255,255,0)');
      gg.addColorStop(0.5, 'rgba(255,250,220,0.95)');
      gg.addColorStop(1, 'rgba(255,255,255,0)');
      g2.fillStyle = gg;
      g2.fillRect(0, 0, cv.width, cv.height);
      g2.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(cv, x - cv.width * 0.5, y - size * 1.05);
      ctx.restore();
    }
  }

  function withSlam(ctx, k, x, y, fn) {
    if (!k || k.al <= 0.005) return;
    ctx.save();
    ctx.globalAlpha *= k.al;
    ctx.translate(x, y);
    ctx.scale(k.sc, k.sc);
    ctx.translate(-x, -y);
    fn();
    ctx.restore();
  }

  function cutFlash(ctx, dt, dur, rgb, maxA) {
    if (dt < 0 || dt > dur) return;
    const p = 1 - dt / dur;
    const a = p * p * maxA;
    if (a <= 0.004) return;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(4)})`;
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.restore();
  }

  function shakeAt(t, hits) {
    let sx = 0, sy = 0;
    for (const [ht, amp] of hits) {
      const d = t - ht;
      if (d >= 0 && d < 0.52) {
        const e = amp * Math.exp(-d * 9.5);
        sx += e * Math.sin(d * 76 + ht * 3);
        sy += e * Math.cos(d * 61 + ht * 5);
      }
    }
    return [sx, sy];
  }

  // ---- Shared Luminous Abbasid City Skyline Silhouette (Warm Plum + Golden Rim!) ----
  function drawBasraSkyline(ctx, hz, xStart, xEnd, fillCol, rimCol) {
    ctx.save();
    ctx.fillStyle = fillCol || '#341D4C';
    ctx.beginPath();
    ctx.moveTo(xStart, hz + 10);
    ctx.lineTo(xStart, hz - 78);
    for (let x = xStart; x <= xEnd; x += 32) {
      const stepH = 78 + (hh(x, 1) > 0.72 ? 26 : 0);
      ctx.lineTo(x, hz - stepH);
      ctx.lineTo(x + 14, hz - stepH);
      ctx.lineTo(x + 14, hz - stepH - 13);
      ctx.lineTo(x + 24, hz - stepH - 13);
      ctx.lineTo(x + 24, hz - stepH);
    }
    ctx.lineTo(xEnd, hz + 10);
    ctx.closePath();
    ctx.fill();

    // Tall minarets & ribbed Abbasid domes
    const minarets = [
      [xStart + 140, 210], [xStart + 460, 250], [xStart + 920, 275],
      [xStart + 1380, 235], [xStart + 1720, 200]
    ];
    for (const [mx, mh] of minarets) {
      if (mx < xStart - 40 || mx > xEnd + 40) continue;
      ctx.fillRect(mx - 10, hz - mh, 20, mh);
      ctx.beginPath(); ctx.arc(mx, hz - mh, 16, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(mx - 5, hz - mh - 12); ctx.lineTo(mx, hz - mh - 48); ctx.lineTo(mx + 5, hz - mh - 12); ctx.fill();
    }
    const domes = [
      [xStart + 300, 68], [xStart + 720, 96], [xStart + 1140, 74], [xStart + 1560, 64]
    ];
    for (const [dx, dr] of domes) {
      if (dx < xStart - 80 || dx > xEnd + 80) continue;
      ctx.beginPath(); ctx.arc(dx, hz - 76, dr, Math.PI, 0); ctx.fill();
    }
    if (rimCol) {
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(xStart, hz - 78); ctx.lineTo(xEnd, hz - 78); ctx.stroke();
    }
    ctx.restore();
  }

  // ---- Sunlit Water Band (Opus 5.5 Shimmering Gold-Magenta-Teal!) ----
  function drawLuminousWater(ctx, y0, y1, sunX, t) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#FFB866');
    g.addColorStop(0.28, '#B84274');
    g.addColorStop(0.72, '#244A6A');
    g.addColorStop(1, '#1A244C');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, 1920, y1 - y0);
    for (let i = 0; i < 65; i++) {
      const k = Math.pow(hh(i, 11), 1.45);
      const y = y0 + 5 + k * (y1 - y0 - 10);
      const w = 24 + 170 * k * hh(i, 12);
      const x = sunX + (hh(i, 13) - 0.5) * (120 + 780 * k) + Math.sin(t * 2.4 + i) * 14;
      ctx.fillStyle = `rgba(255, 240, 200, ${(0.56 * (1 - k) + 0.12).toFixed(3)})`;
      ctx.fillRect(x - w * 0.5, y, w, 2 + 2.2 * k);
    }
  }

  // ---- Pre-baked Wood Plank Texture for Flash B Door-Crack ----
  let _woodCv = null;
  function woodTex() {
    if (_woodCv) return _woodCv;
    const c = document.createElement('canvas'); c.width = 480; c.height = 1080;
    const g = c.getContext('2d');
    const r = global.Z3.rng(8710907);
    g.fillStyle = '#19100B'; g.fillRect(0, 0, 480, 1080);
    for (let p = 0; p < 4; p++) {
      const px = p * 120;
      const pg = g.createLinearGradient(px, 0, px + 120, 0);
      pg.addColorStop(0, '#100A07'); pg.addColorStop(0.5, '#261810'); pg.addColorStop(1, '#110B07');
      g.fillStyle = pg; g.fillRect(px, 0, 118, 1080);
      g.strokeStyle = 'rgba(65,40,24,0.28)'; g.lineWidth = 1.4;
      for (let k = 0; k < 22; k++) {
        const gx = px + 6 + r() * 106;
        g.beginPath(); g.moveTo(gx, 0);
        g.bezierCurveTo(gx + (r() - 0.5) * 10, 360, gx + (r() - 0.5) * 10, 720, gx, 1080);
        g.stroke();
      }
    }
    // Iron cross-straps & rivets
    for (const sy of [230, 560, 840]) {
      g.fillStyle = '#120F11'; g.fillRect(0, sy, 480, 36);
      g.fillStyle = 'rgba(195,155,105,0.22)'; g.fillRect(0, sy, 480, 2);
      for (let rx = 38; rx < 460; rx += 84) {
        g.fillStyle = '#3B2C22'; g.beginPath(); g.arc(rx, sy + 18, 7, 0, TAU); g.fill();
      }
    }
    _woodCv = c;
    return c;
  }

  // ---- Spark Burst Helper for Bread Bites & Slams ----
  function drawChompBurst(ctx, ox, oy, dt, seed) {
    if (dt < 0 || dt > 1.0) return;
    const Z = global.Z3;
    const r = Z.rng(seed);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (dt < 0.28) {
      const fp = 1 - dt / 0.28;
      const fg = ctx.createRadialGradient(ox, oy, 2, ox, oy, 130 * (1.2 - fp * 0.4));
      fg.addColorStop(0, `rgba(255, 240, 180, ${(fp * 0.90).toFixed(3)})`);
      fg.addColorStop(0.45, `rgba(245, 92, 26, ${(fp * 0.62).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(200, 30, 12, 0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(ox, oy, 130, 0, TAU); ctx.fill();
    }
    for (let i = 0; i < 28; i++) {
      const ang = r() * TAU, spd = 110 + r() * 310;
      const drag = 1 - Math.exp(-dt * 2.6);
      const px = ox + Math.cos(ang) * spd * drag * 0.52;
      const py = oy + Math.sin(ang) * spd * drag * 0.52 + dt * dt * 95;
      const life = Math.max(0, 1 - dt / (0.45 + r() * 0.55));
      if (life <= 0.02) continue;
      ctx.fillStyle = r() > 0.35 ? `rgba(255,214,98,${life.toFixed(3)})` : `rgba(242,74,28,${life.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px, py, (2 + r() * 3.8) * life, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  function drawBiteCallout(ctx, ax, ay, bx, by, label, sub, dt) {
    if (dt <= 0) return;
    const Z = global.Z3;
    const p = Z.clamp(dt / 0.26, 0, 1);
    const sc = Z.easeOutBack(p);
    const a = Z.easeOut3(Z.clamp(dt / 0.14, 0, 1));
    ctx.save();
    ctx.globalAlpha = a;
    const lp = Z.easeOut3(Z.clamp(dt / 0.20, 0, 1));
    ctx.strokeStyle = '#FF7442'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(Z.lerp(ax, bx, lp), Z.lerp(ay, by, lp)); ctx.stroke();
    ctx.fillStyle = '#FF5228'; ctx.shadowColor = '#FF3818'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(ax, ay, 6, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    ctx.translate(bx, by); ctx.scale(sc, sc);
    ctx.font = `900 32px ${Z.FONT_SERIF}`;
    const lw = ctx.measureText(label).width;
    ctx.font = `600 16px ${Z.FONT_SANS}`;
    const sw = sub ? ctx.measureText(sub).width : 0;
    const bw = Math.max(lw, sw) + 46, bh = sub ? 70 : 48;
    ctx.fillStyle = 'rgba(28, 10, 16, 0.92)'; ctx.fillRect(0, -bh * 0.5, bw, bh);
    ctx.strokeStyle = '#FF6438'; ctx.lineWidth = 2; ctx.strokeRect(0, -bh * 0.5, bw, bh);
    ctx.fillStyle = '#E83828'; ctx.fillRect(0, -bh * 0.5, 6, bh);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = `900 30px ${Z.FONT_SERIF}`; ctx.fillStyle = '#FFF2DA';
    ctx.fillText(label, 20, -bh * 0.5 + 10);
    if (sub) {
      ctx.font = `600 15px ${Z.FONT_SANS}`; ctx.fillStyle = '#FFC88A';
      ctx.fillText(sub, 20, -bh * 0.5 + 45);
    }
    ctx.restore();
  }

  // ============================================================================
  // SHOT 1 (0.00..3.60s) — EXPLOSIVE BRIGHT OPUS 5.5 BLOOD-MOON UPRISING!
  // Zero dark static frame 0: vibrant sunset sky + volumetric god-rays + giant
  // Blood Moon + 38 animated colored Zanj rebels & galloping riders + 871·9·4 SLAM!
  // ============================================================================
  const SHOT1_CROWD = [];
  for (let i = 0; i < 38; i++) {
    SHOT1_CROWD.push({
      x0: 80 + hh(i, 1) * 1760,
      y: 660 + Math.pow(hh(i, 2), 0.9) * 205,
      h: 95 + hh(i, 3) * 125,
      spd: 55 + hh(i, 4) * 75,
      ph: hh(i, 5) * TAU,
      colIdx: Math.floor(hh(i, 6) * 5),
      role: Math.floor(hh(i, 7) * 4), // 0 banner, 1 torch, 2 spear, 3 cheer
    });
  }
  SHOT1_CROWD.sort((a, b) => a.y - b.y);

  function renderShot1(ctx, t) {
    const Z = global.Z3;
    const { W, H, C, FONT_SERIF, FONT_SANS, clamp, lerp, easeOut3, sst } = Z;
    const u = clamp(t / 3.60, 0, 1);
    const [sx, sy] = shakeAt(t, [[0.35, 22], [2.05, 16]]);

    ctx.save();
    ctx.translate(W * 0.5 + sx, H * 0.5 + sy);
    const camZ = lerp(1.09, 1.01, easeOut3(u));
    ctx.scale(camZ, camZ);
    ctx.translate(-W * 0.5, -H * 0.5);

    // 1. Vibrant Opus 5.5 Sunset-Eclipse Sky (BRIGHT & LUMINOUS FROM FRAME 0!)
    const HZ = 585;
    Z.drawSky(ctx, 'sunset', HZ, t);

    // Spinning Volumetric Golden Sunburst Rays radiating from the Blood Moon (1320, 290)
    const moonX = lerp(1340, 1290, easeOut3(u));
    const moonY = lerp(290, 268, easeOut3(u));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(moonX, moonY);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU + t * 0.08 + hh(i, 9) * 0.12;
      const w = 0.024 + 0.028 * hh(i, 10);
      ctx.fillStyle = `rgba(255, 206, 138, ${(0.06 + 0.05 * hh(i, 11)).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - w) * 1550, Math.sin(a - w) * 1550);
      ctx.lineTo(Math.cos(a + w) * 1550, Math.sin(a + w) * 1550);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 2. Colossal Animated Blood Moon Eclipse + Rotating Brass Astrolabe Rings!
    const eclipseProg = lerp(0.28, 0.94, easeOut3(sst(0.15, 3.25, t)));
    Z.drawBloodMoon(ctx, moonX, moonY, 152, eclipseProg, t);
    ctx.save();
    ctx.translate(moonX, moonY);
    ctx.rotate(t * 0.22);
    ctx.strokeStyle = 'rgba(255, 224, 146, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, 184, 0, TAU); ctx.stroke();
    ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.arc(0, 0, 206, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 3. Shimmering Water + Sunlit Abbasid Skyline on Horizon
    drawLuminousWater(ctx, HZ, 685, moonX, t);
    drawBasraSkyline(ctx, HZ + 6, -40, W + 40, '#301A4A', 'rgba(255, 224, 150, 0.72)');

    // 4. Sunlit Warm Sandstone Embankment & Causeway (BRIGHT — ZERO BLACK GROUND!)
    const gg = ctx.createLinearGradient(0, 645, 0, H);
    gg.addColorStop(0, '#F4AE60');
    gg.addColorStop(0.32, '#CC6A3E');
    gg.addColorStop(0.75, '#722C34');
    gg.addColorStop(1, '#2D1426');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.moveTo(0, 655);
    ctx.quadraticCurveTo(960, 636, W, 668);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 238, 194, 0.88)';
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(0, 655); ctx.quadraticCurveTo(960, 636, W, 668); ctx.stroke();

    // 5. LIVE ANIMATED COLORED ZANJ ARMY & GALLOPING CAVALRY IN MOTION FROM FRAME 0!!
    const zanjRobes = ['#E03A2E', '#F5AE3D', '#FAF0DC', '#2EC4B6', '#D95E32'];
    for (let i = 0; i < SHOT1_CROWD.length; i++) {
      const m = SHOT1_CROWD[i];
      const cx = ((m.x0 + t * m.spd) % (W + 220)) - 110;
      const isCheer = m.role === 0 || m.role === 3;
      const pose = isCheer
        ? Object.assign(Z.POSE.cheer(t * 4.8 + m.ph), { face: 1 })
        : Object.assign(Z.POSE.run(t * 6.5 + m.ph, 0.72), { face: 1 });
      Z.drawArticulatedChar(ctx, cx, m.y, m.h, pose, {
        robe: zanjRobes[m.colIdx],
        turban: i % 3 === 0 ? '#FFE299' : '#FAF0DC',
        banner: m.role === 0,
        bannerColor: i % 2 === 0 ? '#E02E24' : '#FFB836',
        torch: m.role === 1,
        spear: m.role === 2 ? 0.14 : false,
        rim: '#FFF2C8',
        t,
      });
    }

    // 3 Hero Colored Bay-Horse Cavalrymen thundering right across the sunlit foreground causeway!
    const riders = [
      { x0: 180, y: 748, sc: 0.96, spd: 320, tassel: false, ph: 0.0 },
      { x0: 460, y: 782, sc: 1.12, spd: 350, tassel: false, ph: 1.9 },
      { x0: 760, y: 812, sc: 1.28, spd: 390, tassel: true,  ph: 3.4 },
    ];
    for (const r of riders) {
      const rx = ((r.x0 + t * r.spd) % (W + 460)) - 220;
      Z.drawHorseman(ctx, rx, r.y, r.sc, 1, t * 11 + r.ph, {
        faction: 'zanj',
        yellowTassel: r.tassel,
        rimColor: '#FFF0B8',
      });
    }

    // Bright Golden Embers sweeping upward
    Z.drawEmbers(ctx, t, 75, { seed: 87101, windX: 110, speedY: 135, alpha: 0.92 });
    ctx.restore();

    // 6. KINETIC OPUS 5.5 SLAM TYPOGRAPHY (0.35s Date Slam + 2.05s Prophecy Seal!)
    const kDate = slamK(t, 0.35, 3.55);
    if (kDate) {
      shockRing(ctx, 480, 315, kDate.a, [255, 212, 120], 780);
      withSlam(ctx, kDate, 480, 330, () => {
        bigText(ctx, '公 元 · 血 月 食 之 夜', 480, 210, 38, {
          font: FONT_SANS, w: 700, fill: '#FFE299', stroke: '#1B1030', sw: 7,
        });
        bigText(ctx, '871·9·4', 480, 365, 168, {
          font: FONT_SANS, w: 900,
          fill: ['#FFFFFF', '#FFF0C8', '#FFB547'],
          stroke: '#1B1030', sw: 16,
          glow: 'rgba(255, 102, 54, 0.92)', gb: 46,
          glint: (t - 0.65) / 1.15,
        });
      });
    }

    const kOracle = slamK(t, 1.95, 3.55);
    if (kOracle) {
      shockRing(ctx, 480, 455, kOracle.a, [242, 72, 48], 520);
      withSlam(ctx, kOracle, 480, 455, () => {
        bigText(ctx, '「 他 说 听 见 了 神 谕 」', 480, 468, 52, {
          fill: ['#FFFFFF', '#FFE8A8', '#FF9854'],
          stroke: '#1B1030', sw: 9,
          glow: 'rgba(235, 56, 36, 0.85)', gb: 32,
        });
      });
    }

    // Top-right truth stamp
    Z.drawTruthStamp(ctx, '史实', sst(0.2, 0.6, t) * (1 - sst(3.25, 3.6, t)));

    // Frame 0 starts 100% FULL-SCREEN BRIGHT & EXPLOSIVE with a crisp golden energy flash (zero black bars!)
    cutFlash(ctx, t, 0.22, [255, 240, 198], 0.42);
    cutFlash(ctx, t - 0.35, 0.24, [255, 232, 178], 0.58);
    if (t > 3.42) cutFlash(ctx, 3.60 - t, 0.18, [255, 224, 152], 0.78);
  }

  // ============================================================================
  // SHOT 2 (3.60..8.85s) — ICONIC BREAD-CITY METAPHOR (PRESERVED & SUPERCHARGED!)
  // "巴士拉如一块面包，从边缘啃起，啃掉一半，城将毁灭。"
  // ============================================================================
  function renderShot2(ctx, t) {
    const Z = global.Z3;
    const { W, H, C, FONT_SERIF, FONT_SANS, clamp, lerp, sst, easeOut3 } = Z;
    const dt = t - 3.60;
    const cx = 960, cy = 445, rBread = 236;

    const b1 = sst(4.62, 4.92, t);
    const b2 = sst(5.32, 5.62, t);
    const b3 = sst(6.02, 6.32, t);
    const b4 = sst(6.48, 6.82, t);
    const biteProg = clamp(b1 * 0.34 + b2 * 0.28 + b3 * 0.24 + b4 * 0.14, 0, 1);
    const crackProg = sst(6.88, 8.68, t);

    const [sx, sy] = shakeAt(t, [[4.65, 14], [5.35, 15], [6.05, 17], [6.92, 24], [7.80, 20]]);

    ctx.save();
    ctx.translate(sx, sy);

    // Rich luminous plum-ochre cartographic war-table backdrop (NEVER pitch-black!)
    const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 1220);
    bg.addColorStop(0, crackProg > 0.05 ? '#6B2820' : '#4A2B26');
    bg.addColorStop(0.50, '#2B1B30');
    bg.addColorStop(1, '#140E22');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Luminous astrolabe coordinate grid & glowing Basra canal arteries
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 214, 134, 0.14)';
    ctx.lineWidth = 1.2;
    for (let x = 120; x < W; x += 120) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 120; y < H; y += 120) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255, 212, 128, 0.26)';
    for (const rad of [295, 420, 560]) { ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.stroke(); }

    // Glowing canal arteries radiating from Basra
    ctx.globalCompositeOperation = 'lighter';
    const canals = [
      [[cx + 85, cy + 70], [1190, 535], [1460, 600]],
      [[cx + 90, cy - 55], [1220, 355], [1500, 230]],
      [[cx + 15, cy - 120], [1085, 195], [1270, 55]],
      [[cx - 110, cy + 20], [640, 480], [200, 560]],
    ];
    for (let i = 0; i < canals.length; i++) {
      ctx.strokeStyle = i < 3 ? 'rgba(248, 108, 42, 0.48)' : 'rgba(245, 206, 118, 0.30)';
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(canals[i][0][0], canals[i][0][1]);
      ctx.quadraticCurveTo(canals[i][1][0], canals[i][1][1], canals[i][2][0], canals[i][2][1]);
      ctx.stroke();
    }
    ctx.restore();

    // Morph smoothly from Blood Moon -> Flatbread City (3.60..4.30s)
    const morphP = sst(3.60, 4.32, t);
    if (morphP < 0.98) {
      ctx.save();
      ctx.globalAlpha = 1 - morphP;
      Z.drawBloodMoon(ctx, cx, cy, rBread * lerp(0.94, 1.0, morphP), 0.90, t);
      ctx.restore();
    }
    if (morphP > 0.02) {
      ctx.save();
      ctx.globalAlpha = morphP;
      Z.drawBreadCity(ctx, cx, cy, rBread, biteProg, crackProg, t);
      ctx.restore();
    }

    // Animated miniature crimson Zanj horseman icons lunging into each bitten rim!
    const raiders = [
      { t0: 4.45, x0: 1460, y0: 660, x1: cx + 195, y1: cy + 125 },
      { t0: 5.15, x0: 1520, y0: 365, x1: cx + 225, y1: cy - 68 },
      { t0: 5.85, x0: 1400, y0: 140, x1: cx + 112, y1: cy - 196 },
    ];
    for (let i = 0; i < raiders.length; i++) {
      const rd = raiders[i];
      if (t >= rd.t0 && t < rd.t0 + 0.95) {
        const rp = easeOut3(clamp((t - rd.t0) / 0.35, 0, 1));
        const ra = 1 - sst(rd.t0 + 0.65, rd.t0 + 0.95, t);
        ctx.save(); ctx.globalAlpha = ra;
        Z.drawHorseman(ctx, lerp(rd.x0, rd.x1, rp), lerp(rd.y0, rd.y1, rp), 0.52, -1, t * 14 + i * 2, { faction: 'zanj' });
        ctx.restore();
      }
    }

    // Explosive ember bursts + crisp callouts on each bite!
    drawChompBurst(ctx, cx + 185, cy + 100, t - 4.65, 11);
    drawChompBurst(ctx, cx + 215, cy - 75,  t - 5.35, 22);
    drawChompBurst(ctx, cx + 95,  cy - 205, t - 6.05, 33);
    drawBiteCallout(ctx, cx + 185, cy + 100, 1340, 565, '乌布拉 ✕', '870年 · 商港焚毁', t - 4.66);
    drawBiteCallout(ctx, cx + 215, cy - 75,  1380, 355, '朱巴 ✕',   '870年 · 运河切断', t - 5.36);
    drawBiteCallout(ctx, cx + 95,  cy - 205, 1260, 175, '阿瓦士 ✕', '870年 · 粮仓尽失', t - 6.06);

    // Left Strategic Encirclement Ledger
    const legA = sst(4.2, 4.7, t);
    if (legA > 0.01) {
      ctx.save(); ctx.globalAlpha = legA;
      const lx = 78, ly = 290, lw = 355, lh = 225;
      ctx.fillStyle = 'rgba(22, 12, 24, 0.86)'; ctx.fillRect(lx, ly, lw, lh);
      ctx.strokeStyle = 'rgba(255, 206, 118, 0.62)'; ctx.lineWidth = 1.6; ctx.strokeRect(lx, ly, lw, lh);
      ctx.fillStyle = '#E03828'; ctx.fillRect(lx, ly, 5, lh);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.font = `700 18px ${FONT_SANS}`; ctx.fillStyle = '#FFE08A';
      ctx.fillText('战略蚕食 · 869—871', lx + 20, ly + 18);
      const rows = [
        ['东南商港 · 乌布拉', t > 4.66],
        ['东翼运河 · 朱巴',   t > 5.36],
        ['东北粮仓 · 阿瓦士', t > 6.06],
      ];
      rows.forEach(([nm, fallen], idx) => {
        const ry = ly + 58 + idx * 38;
        ctx.font = `600 20px ${FONT_SANS}`;
        ctx.fillStyle = fallen ? '#FFF0D8' : 'rgba(210,196,172,0.45)';
        ctx.fillText(nm, lx + 20, ry);
        ctx.textAlign = 'right';
        ctx.fillStyle = fallen ? '#FF5A38' : 'rgba(210,196,172,0.35)';
        ctx.fillText(fallen ? '已陷落' : '合围中', lx + lw - 18, ry);
        ctx.textAlign = 'left';
      });
      // Progress bar
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(lx + 20, ly + 184, lw - 40, 10);
      ctx.fillStyle = '#FF5A2A'; ctx.fillRect(lx + 20, ly + 184, (lw - 40) * clamp(biteProg * 0.6 + crackProg * 0.4, 0, 1), 10);
      ctx.restore();
    }

    // Blinding Molten Crack Slam ("啃掉一半 · 城将毁灭") at 6.95..8.80s!
    if (crackProg > 0.04) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const cg = ctx.createRadialGradient(cx, cy, 10, cx, cy, 380 * crackProg);
      cg.addColorStop(0, `rgba(255, 236, 170, ${(0.88 * crackProg).toFixed(3)})`);
      cg.addColorStop(0.45, `rgba(255, 96, 32, ${(0.52 * crackProg).toFixed(3)})`);
      cg.addColorStop(1, 'rgba(220, 30, 10, 0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(cx, cy, 380 * crackProg, 0, TAU); ctx.fill();
      ctx.restore();
      drawChompBurst(ctx, cx, cy, t - 6.92, 44);
    }

    const kCrack = slamK(t, 7.05, 8.82);
    if (kCrack) {
      shockRing(ctx, cx, 770, kCrack.a, [255, 118, 46], 720);
      withSlam(ctx, kCrack, cx, 770, () => {
        bigText(ctx, '啃掉一半 · 城将毁灭', cx, 795, 68, {
          fill: ['#FFFFFF', '#FFE299', '#FF6432'],
          stroke: '#1A0812', sw: 11,
          glow: 'rgba(255, 76, 32, 0.95)', gb: 40,
        });
      });
    }

    // Top city label
    bigText(ctx, '巴 士 拉  ·  AL-BASRA', cx, 115, 34, {
      font: FONT_SERIF, w: 700, fill: '#FFE299', stroke: '#1B1030', sw: 6,
    });

    Z.drawEmbers(ctx, t, 65, { seed: 87122, windX: 55, speedY: 120, alpha: 0.85 });
    ctx.restore();

    cutFlash(ctx, dt, 0.18, [255, 224, 152], 0.72);
    if (t > 8.68) cutFlash(ctx, 8.85 - t, 0.17, [255, 238, 194], 0.90);
  }

  // ============================================================================
  // SHOT 3A (8.85..11.65s) — OPUS 5.5 LIVE SUNSET CAVALRY BREAKTHROUGH + 4天 / 10,000+!
  // "四天之后，这座名城陷落，死者过万。"
  // ============================================================================
  const BREAK_FLEE = [];
  for (let i = 0; i < 28; i++) {
    BREAK_FLEE.push({
      x0: 760 + hh(i, 21) * 1120,
      y: 655 + Math.pow(hh(i, 22), 0.9) * 205,
      h: 92 + hh(i, 23) * 120,
      spd: 155 + hh(i, 24) * 135,
      ph: hh(i, 25) * TAU,
      col: Math.floor(hh(i, 26) * 8),
    });
  }
  BREAK_FLEE.sort((a, b) => a.y - b.y);

  function renderFlashA(ctx, t) {
    const Z = global.Z3;
    const { W, H, FONT_SANS, clamp, lerp, easeOut3 } = Z;
    const dt = t - 8.85;
    const u = clamp(dt / 2.80, 0, 1);
    const [sx, sy] = shakeAt(t, [[8.95, 22], [10.10, 24]]);

    ctx.save();
    ctx.translate(W * 0.5 + sx, H * 0.5 + sy);
    const sc = lerp(1.02, 1.09, easeOut3(u));
    ctx.scale(sc, sc);
    ctx.translate(-W * 0.5, -H * 0.5);

    // 1. Vibrant Opus 5.5 Fiery Crimson-Sunset Sky + Burning Basra Skyline
    const HZ = 595;
    Z.drawSky(ctx, 'crimsonDusk', HZ, t);
    Z.drawFireHorizon(ctx, t, HZ + 20, 0.95, 301);
    drawBasraSkyline(ctx, HZ + 8, -40, W + 40, '#2B1538', '#FFD07A');

    // 2. Bright Sunlit Ochre Basra Boulevard (CRYSTAL CLEAR CHARACTER CONTRAST!)
    const gg = ctx.createLinearGradient(0, HZ, 0, H);
    gg.addColorStop(0, '#F4A656');
    gg.addColorStop(0.38, '#C86038');
    gg.addColorStop(0.82, '#6A242E');
    gg.addColorStop(1, '#26101E');
    ctx.fillStyle = gg;
    ctx.fillRect(0, HZ, W, H - HZ);
    ctx.strokeStyle = 'rgba(255, 236, 186, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, HZ + 1); ctx.lineTo(W, HZ + 1); ctx.stroke();

    // 3. 28 Brightly-Robed Articulated Basra Citizens Fleeing Right!
    for (const c of BREAK_FLEE) {
      const fx = ((c.x0 + dt * c.spd) % (W + 180)) - 60;
      Z.drawArticulatedChar(ctx, fx, c.y, c.h, Object.assign(Z.POSE.flee(t * 9.5 + c.ph), { face: 1 }), {
        robe: Z.ROBES[c.col],
        turban: '#FAF0DC',
        bundle: true,
        rim: '#FFF2C8',
        t,
      });
    }

    // 4. 6 Colorful Chestnut-Horse Zanj Cavalrymen Thundering In From Left (Ali ibn Aban Leading with Yellow Tassel!)
    const cav = [
      { x0: -120, y: 695, sc: 0.95, spd: 320, tassel: false, ph: 0.3 },
      { x0: -260, y: 730, sc: 1.05, spd: 340, tassel: false, ph: 1.5 },
      { x0: 40,   y: 758, sc: 1.15, spd: 355, tassel: false, ph: 2.7 },
      { x0: -180, y: 790, sc: 1.24, spd: 370, tassel: false, ph: 4.1 },
      { x0: 210,  y: 805, sc: 1.38, spd: 395, tassel: true,  ph: 0.9 },
    ];
    for (const cv of cav) {
      Z.drawHorseman(ctx, cv.x0 + dt * cv.spd, cv.y, cv.sc, 1, t * 13 + cv.ph, {
        faction: 'zanj',
        yellowTassel: cv.tassel,
        rimColor: '#FFF0B8',
      });
    }

    Z.drawEmbers(ctx, t, 80, { seed: 87131, windX: 165, speedY: 145, alpha: 0.92 });
    ctx.restore();

    // 5. GIANT OPUS 5.5 KINETIC SLAM STATS: "4 天" & "10,000+"!
    const k4 = slamK(t, 8.95, 11.62);
    if (k4) {
      shockRing(ctx, 430, 320, k4.a, [255, 212, 120], 720);
      withSlam(ctx, k4, 430, 320, () => {
        bigText(ctx, '4', 320, 415, 260, {
          font: FONT_SANS, w: 900,
          fill: ['#FFFFFF', '#FFE496', '#FF7838'],
          stroke: '#1B1030', sw: 20, glow: 'rgba(255, 92, 38, 0.95)', gb: 50,
        });
        bigText(ctx, '天破城', 575, 385, 92, {
          fill: '#FFFFFF', stroke: '#1B1030', sw: 11,
        });
        bigText(ctx, '9 月 7 日 — 10 日', 505, 445, 32, {
          font: FONT_SANS, w: 700, fill: '#FFE299', stroke: '#1B1030', sw: 6,
        });
      });
    }

    const k10k = slamK(t, 10.10, 11.62);
    if (k10k) {
      shockRing(ctx, 1380, 330, k10k.a, [242, 62, 46], 850);
      const cnt = Math.round(10000 * (1 - Math.pow(2, -9 * clamp(k10k.a / 0.52, 0, 1))));
      const label = cnt >= 9950 ? '10,000+' : cnt.toLocaleString('en-US');
      withSlam(ctx, k10k, 1380, 330, () => {
        bigText(ctx, label, 1380, 400, 178, {
          font: FONT_SANS, w: 900,
          fill: ['#FFFFFF', '#FFD0B8', '#E6382E'],
          stroke: '#1A0812', sw: 18, glow: 'rgba(235, 42, 28, 0.98)', gb: 56,
        });
        bigText(ctx, '千年名城陷落 · 死者过万', 1380, 468, 42, {
          fill: '#FFF0D0', stroke: '#1A0812', sw: 8, w: 700,
        });
      });
    }

    cutFlash(ctx, dt, 0.18, [255, 236, 186], 0.85);
    if (t > 11.50) cutFlash(ctx, 11.65 - t, 0.15, [255, 232, 168], 0.82);
  }

  // ============================================================================
  // SHOT 3B (11.65..13.55s) — BRIGHT SUNLIT DOOR-CRACK SLOW-MO YELLOW TASSEL!
  // ============================================================================
  function renderFlashB(ctx, t) {
    const Z = global.Z3;
    const { W, H, C, FONT_SERIF, FONT_SANS, clamp, lerp, easeOut3 } = Z;
    const dt = t - 11.65;
    const u = clamp(dt / 1.90, 0, 1);
    const halfSlit = lerp(115, 148, easeOut3(u));
    const sx0 = W * 0.5 - halfSlit, sx1 = W * 0.5 + halfSlit;

    ctx.save();
    // Bright sunlit golden Basra street clipped inside the vertical door slit!
    ctx.save();
    ctx.beginPath(); ctx.rect(sx0, 0, sx1 - sx0, H); ctx.clip();
    Z.drawSky(ctx, 'goldenDay', 540, t);
    Z.drawBgCover(ctx, 'bg_mosque', { zoom: 1.15, panX: lerp(35, -35, u), dim: 0.05, subShade: 0.18, alpha: 0.80 });

    // Golden sunbeams slanting across alley
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createLinearGradient(sx0, 0, sx1, H);
    sg.addColorStop(0, 'rgba(255, 236, 168, 0.36)');
    sg.addColorStop(1, 'rgba(255, 194, 96, 0.05)');
    ctx.fillStyle = sg; ctx.fillRect(sx0, 0, sx1 - sx0, H);
    ctx.restore();

    // Slow-motion colored bay-horse Ali ibn Aban thundering dead-center through the bright sunbeam!
    const riderX = lerp(740, 1135, u);
    Z.drawHorseman(ctx, riderX - 240, 625, 1.38, 1, t * 5.2, { faction: 'zanj' });
    Z.drawHorseman(ctx, riderX,       655, 1.62, 1, t * 4.4, { faction: 'zanj', yellowTassel: true, rimColor: '#FFF4C2' });
    ctx.restore();

    // Left & right carved cedarwood door panels
    const wt = woodTex();
    ctx.drawImage(wt, 0, 0, 480, 1080, sx0 - 960, 0, 960, 1080);
    ctx.drawImage(wt, 0, 0, 480, 1080, sx1,       0, 960, 1080);

    // Warm golden edge light bleeding along slit borders
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const lg = ctx.createLinearGradient(sx0 - 45, 0, sx0 + 14, 0);
    lg.addColorStop(0, 'rgba(255,204,96,0)'); lg.addColorStop(0.8, 'rgba(255,222,126,0.58)'); lg.addColorStop(1, 'rgba(255,244,196,0.85)');
    ctx.fillStyle = lg; ctx.fillRect(sx0 - 45, 0, 59, H);
    const rg = ctx.createLinearGradient(sx1 - 14, 0, sx1 + 45, 0);
    rg.addColorStop(0, 'rgba(255,244,196,0.85)'); rg.addColorStop(0.2, 'rgba(255,222,126,0.58)'); rg.addColorStop(1, 'rgba(255,204,96,0)');
    ctx.fillStyle = rg; ctx.fillRect(sx1 - 14, 0, 59, H);
    ctx.restore();

    // Crisp kinetic callout on left & right shutters
    const kLbl = slamK(t, 11.82, 13.52);
    if (kLbl) {
      withSlam(ctx, kLbl, 460, 455, () => {
        bigText(ctx, '门缝目击 · 史实细节', 460, 395, 28, { font: FONT_SANS, w: 700, fill: '#FFD844', stroke: '#100808', sw: 5 });
        bigText(ctx, '黄色矛缨', 460, 482, 86, { fill: ['#FFFFFF', '#FFF0A0', '#FFD43B'], stroke: '#140A06', sw: 11, glow: 'rgba(255,212,59,0.85)', gb: 34 });
      });
      withSlam(ctx, kLbl, 1465, 455, () => {
        bigText(ctx, '阿里·伊本·阿班', 1465, 430, 56, { fill: '#FFF4DC', stroke: '#140A06', sw: 9 });
        bigText(ctx, '「那个人，就是我」', 1465, 496, 36, { fill: '#FFB29E', stroke: '#140A06', sw: 7 });
      });
    }
    ctx.restore();

    cutFlash(ctx, dt, 0.16, [255, 232, 174], 0.78);
    if (t > 13.42) cutFlash(ctx, 13.55 - t, 0.13, [255, 240, 200], 0.85);
  }

  // ============================================================================
  // SHOT 3C (13.55..15.35s) — OPUS 5.5 ELECTRIC DIAGONAL SPLIT: "50 骑 VS 数万赞吉"!
  // ============================================================================
  function renderFlashC(ctx, t) {
    const Z = global.Z3;
    const { W, H, FONT_SANS, clamp, lerp, easeOut3 } = Z;
    const dt = t - 13.55;
    const u = clamp(dt / 1.80, 0, 1);
    const [sx, sy] = shakeAt(t, [[13.68, 18], [14.25, 22], [14.55, 16]]);

    ctx.save();
    ctx.translate(sx, sy);

    // LEFT HALF: Electric Cobalt-Steel Blue — 50 Regular Abbasid Cavalry!
    ctx.save();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1060, 0); ctx.lineTo(860, H); ctx.lineTo(0, H); ctx.closePath(); ctx.clip();
    const lg = ctx.createRadialGradient(430, 560, 40, 430, 560, 1080);
    lg.addColorStop(0, '#2C82C9'); lg.addColorStop(0.52, '#154472'); lg.addColorStop(1, '#0A1A36');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, 1100, H);
    // Sunlit stone ground strip
    const lgr = ctx.createLinearGradient(0, 680, 0, H);
    lgr.addColorStop(0, '#4E7AA8'); lgr.addColorStop(1, '#162844');
    ctx.fillStyle = lgr; ctx.fillRect(0, 680, 1100, H - 680);

    // 4 Vibrant Blue-Cloaked Conical-Helmet Abbasid Horsemen Charging Right!
    const abbasids = [
      { x0: -40, y: 695, sc: 0.92, ph: 0.4 },
      { x0: 140, y: 735, sc: 1.04, ph: 1.8 },
      { x0: 320, y: 765, sc: 1.15, ph: 3.1 },
      { x0: 490, y: 800, sc: 1.28, ph: 4.6 },
    ];
    for (const ab of abbasids) {
      Z.drawHorseman(ctx, ab.x0 + easeOut3(u) * 230, ab.y, ab.sc, 1, t * 12 + ab.ph, {
        faction: 'abbasid', rimColor: '#CCE8FF',
      });
    }

    const kL = slamK(t, 13.68, 15.32);
    if (kL) {
      shockRing(ctx, 430, 315, kL.a, [120, 200, 255], 680);
      withSlam(ctx, kL, 430, 315, () => {
        bigText(ctx, '50', 290, 420, 265, {
          font: FONT_SANS, w: 900,
          fill: ['#FFFFFF', '#D2EEFF', '#4AA0FF'],
          stroke: '#071428', sw: 22, glow: 'rgba(64, 160, 255, 1)', gb: 54,
        });
        bigText(ctx, '名骑兵', 610, 390, 96, { fill: '#FFFFFF', stroke: '#071428', sw: 11 });
        bigText(ctx, '巴士拉仅存正规守军', 465, 468, 34, { font: FONT_SANS, w: 700, fill: '#B8E0FF', stroke: '#071428', sw: 6 });
      });
    }
    ctx.restore();

    // RIGHT HALF: Blazing Crimson-Sunset Gold — Tens of Thousands of Zanj & Bedouin!
    ctx.save();
    ctx.beginPath(); ctx.moveTo(1060, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(860, H); ctx.closePath(); ctx.clip();
    Z.drawSky(ctx, 'sunset', 640, t);
    const rgr = ctx.createLinearGradient(0, 640, 0, H);
    rgr.addColorStop(0, '#F2A252'); rgr.addColorStop(0.55, '#B8422C'); rgr.addColorStop(1, '#3A1424');
    ctx.fillStyle = rgr; ctx.fillRect(820, 640, 1120, H - 640);

    // 14 Colorful Articulated Zanj Warriors + Banners + Galloping Rider Surging Left!
    for (let i = 0; i < 14; i++) {
      const zx = 1040 + i * 66 - easeOut3(u) * 165;
      const zy = 685 + (i % 3) * 56;
      const zh = 128 + (i % 3) * 28;
      Z.drawArticulatedChar(ctx, zx, zy, zh, Object.assign(Z.POSE.clash(t * 7 + i), { face: -1 }), {
        robe: Z.FACTION_ROBES.zanj[i % Z.FACTION_ROBES.zanj.length],
        turban: '#FAF0DC',
        spear: i % 2 === 0 ? 0.22 : false,
        sword: i % 2 === 1,
        banner: i % 4 === 0,
        bannerColor: '#E02820',
        rim: '#FFF0B8',
        t,
      });
    }
    Z.drawHorseman(ctx, 1680 - easeOut3(u) * 340, 795, 1.32, -1, t * 13, { faction: 'zanj', yellowTassel: true });

    const kR = slamK(t, 14.05, 15.32);
    if (kR) {
      shockRing(ctx, 1490, 315, kR.a, [255, 130, 60], 680);
      withSlam(ctx, kR, 1490, 315, () => {
        bigText(ctx, '数万', 1350, 405, 185, {
          font: FONT_SANS, w: 900,
          fill: ['#FFFFFF', '#FFE496', '#FF5228'],
          stroke: '#1B0C18', sw: 20, glow: 'rgba(255, 78, 36, 1)', gb: 54,
        });
        bigText(ctx, '赞吉', 1680, 385, 102, { fill: '#FFFFFF', stroke: '#1B0C18', sw: 11 });
        bigText(ctx, '步骑合流 · 双路扑城', 1480, 468, 34, { font: FONT_SANS, w: 700, fill: '#FFF0C8', stroke: '#1B0C18', sw: 6 });
      });
    }
    ctx.restore();

    // Sizzling Diagonal Lightning Divider + Sparks + Giant VS Slam!
    const dl = 1 - Math.pow(2, -10 * clamp(dt / 0.30, 0, 1));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255, 250, 224, 0.96)';
    ctx.lineWidth = 7; ctx.shadowColor = '#FFFFFF'; ctx.shadowBlur = 32;
    ctx.beginPath(); ctx.moveTo(1060, 0); ctx.lineTo(lerp(1060, 860, dl), H * dl); ctx.stroke();
    ctx.shadowBlur = 0;
    for (let i = 0; i < 42; i++) {
      const life = ((dt * 1.8 + hh(i, 61)) % 1);
      const py = hh(i, 63) * 880, px = lerp(1060, 860, py / H);
      ctx.fillStyle = `rgba(255, 224, 150, ${(1 - life).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(px + (hh(i, 62) - 0.5) * 380 * life, py - 95 * life + 180 * life * life, 2.5 + 2.5 * hh(i, 64), 0, TAU); ctx.fill();
    }
    ctx.restore();

    const kVS = slamK(t, 14.25, 15.32);
    if (kVS) {
      shockRing(ctx, 960, 560, kVS.a, [255, 255, 255], 580);
      withSlam(ctx, kVS, 960, 560, () => {
        ctx.save(); ctx.translate(960, 600); ctx.rotate(-0.10);
        bigText(ctx, 'VS', 0, 0, 210, {
          font: FONT_SANS, w: 900,
          fill: ['#FFFFFF', '#FFFFFF', '#FFD866'],
          stroke: '#120810', sw: 18, glow: 'rgba(255,255,255,0.92)', gb: 42,
        });
        ctx.restore();
      });
    }
    ctx.restore();

    cutFlash(ctx, dt, 0.16, [255, 244, 214], 0.82);
    if (t > 15.22) cutFlash(ctx, 15.35 - t, 0.13, [255, 232, 180], 0.84);
  }

  // ============================================================================
  // SHOT 3D (15.35..17.05s) — ENSEMBLE OIL CAST FACE-OFF + كِيلُوا LIGHT-BEAM CHARGE!
  // ============================================================================
  function renderFlashD(ctx, t) {
    const Z = global.Z3;
    const { W, H, FONT_ARAB, FONT_SERIF, clamp, lerp, easeOut3, sst } = Z;
    const dt = t - 15.35;
    const u = clamp(dt / 1.70, 0, 1);
    const [sx, sy] = shakeAt(t, [[15.35, 16], [16.30, 18]]);

    ctx.save();
    ctx.translate(W * 0.5 + sx, H * 0.5 + sy);
    const sc = lerp(1.0, 1.12, easeOut3(u));
    ctx.scale(sc, sc);
    ctx.translate(-W * 0.5, -H * 0.5);

    // Split crimson vs steel-blue museum portrait ensemble (15.35..16.35s)
    const splitA = 1 - sst(16.25, 16.52, t);
    if (splitA > 0.01) {
      ctx.save();
      ctx.globalAlpha = splitA;
      // Left warm crimson
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(1005, 0); ctx.lineTo(915, H); ctx.lineTo(0, H); ctx.closePath(); ctx.clip();
      Z.drawBgCover(ctx, 'bg_burning', { zoom: 1.08, dim: 0.25, tint: 'rgba(130,24,18,0.34)', subShade: 0.45 });
      Z.drawPortrait(ctx, 'yahya_azraq', { x: 250, y: 555, h: 740, rimColor: 'rgba(255,112,56,0.45)', breath: t });
      Z.drawPortrait(ctx, 'ali_aban',    { x: 675, y: 545, h: 780, flip: true, rimColor: 'rgba(255,214,68,0.55)', breath: t });
      ctx.restore();

      // Right luminous royal blue
      ctx.save();
      ctx.beginPath(); ctx.moveTo(1005, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(915, H); ctx.closePath(); ctx.clip();
      Z.drawBgCover(ctx, 'bg_mosque', { zoom: 1.08, dim: 0.28, tint: 'rgba(22,56,120,0.44)', subShade: 0.45 });
      Z.drawPortrait(ctx, 'bughraj', { x: 1245, y: 545, h: 760, rimColor: 'rgba(92,174,255,0.48)', breath: t });
      Z.drawPortrait(ctx, 'ibrahim', { x: 1655, y: 555, h: 730, rimColor: 'rgba(248,204,108,0.45)', breath: t });
      ctx.restore();

      // Glowing slash divider
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = '#FFF0CC'; ctx.lineWidth = 5; ctx.shadowColor = '#FF7A38'; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.moveTo(1005, 0); ctx.lineTo(915, H); ctx.stroke();
      ctx.restore();
      ctx.restore();
    }

    // Final 0.78s (16.27..17.05s): Heartbeat rush with كِيلُوا + Opus 5.5 expanding horizontal charge beam!
    const rushP = sst(16.25, 17.05, t);
    if (rushP > 0.01) {
      ctx.save();
      ctx.globalAlpha = rushP;
      Z.drawBgCover(ctx, 'bg_burning', { zoom: lerp(1.06, 1.24, rushP), dim: 0.26, tint: 'rgba(120,24,14,0.28)', subShade: 0.40 });
      Z.drawFireHorizon(ctx, t, 810, 1.15, 709);
      bigText(ctx, 'كِيلُوا', W * 0.5, 455, 128, {
        font: FONT_ARAB, w: 700,
        fill: ['#FFFFFF', '#FFE496', '#FF6832'],
        stroke: '#1B0608', sw: 12, glow: 'rgba(255, 72, 32, 0.96)', gb: 50,
      });
      bigText(ctx, '「 称 量 吧 」', W * 0.5, 555, 62, {
        font: FONT_SERIF, w: 900, fill: '#FFF0D0', stroke: '#1B0608', sw: 9,
      });
      ctx.restore();

      // Opus 5.5 horizontal charging beam widening from center straight into 17.05s explosion!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bw = 960 * rushP;
      const lg = ctx.createLinearGradient(W * 0.5 - bw, 0, W * 0.5 + bw, 0);
      lg.addColorStop(0, 'rgba(255, 212, 120, 0)');
      lg.addColorStop(0.5, 'rgba(255, 250, 224, 1)');
      lg.addColorStop(1, 'rgba(255, 212, 120, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(W * 0.5 - bw, 465, bw * 2, 6 + 18 * rushP);
      ctx.restore();
    }
    ctx.restore();

    // Swell into blinding white-gold impact peak right at 17.05s!
    const prePeak = sst(16.78, 17.05, t);
    if (prePeak > 0.01) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 240, 200, ${(prePeak * 0.88).toFixed(4)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  // ============================================================================
  // SHOT 4 (17.05..21.083s) — EPIC 17.05s BEAT-DROP TITLE SLAM + LIVE CAVALRY!
  // ============================================================================
  function renderShot4(ctx, t) {
    const Z = global.Z3;
    const { W, H, FONT_SERIF, FONT_SANS, clamp, lerp, sst, easeOut3 } = Z;
    const dt = t - 17.05;
    const u = clamp(dt / 4.033, 0, 1);
    const [sx, sy] = shakeAt(t, [[17.05, 28]]);

    ctx.save();
    ctx.translate(sx, sy);

    // Richly illuminated burning Basra panorama (BRIGHT & DRAMATIC — NOT crushed dark!)
    Z.drawBgCover(ctx, 'bg_burning', {
      zoom: lerp(1.13, 1.03, easeOut3(u)),
      panY: lerp(16, -8, u),
      dim: 0.28,
      tint: 'rgba(84, 24, 16, 0.22)',
      subShade: 0.52,
    });
    Z.drawFireHorizon(ctx, t, 815, 1.15, 907);
    Z.drawSmokeLayer(ctx, t, 760, 420, 0.28, 911);

    // LIVE ANIMATED COLORED CAVALRY & BANNER-BEARERS GALLOPING ACROSS THE FIRELIT EMBANKMENT!!
    for (let i = 0; i < 8; i++) {
      const rx = ((210 + i * 240 + dt * 240) % (W + 320)) - 160;
      Z.drawArticulatedChar(ctx, rx, 845, 118, Object.assign(Z.POSE.run(t * 7.5 + i * 1.4, 0.8), { face: 1 }), {
        robe: Z.FACTION_ROBES.zanj[i % Z.FACTION_ROBES.zanj.length],
        turban: '#FAF0DC',
        banner: i % 2 === 0,
        bannerColor: '#E03424',
        torch: i % 2 === 1,
        rim: '#FFE6A0',
        t,
      });
    }
    Z.drawHorseman(ctx, lerp(340, 1620, u), 815, 1.18, 1, t * 12, { faction: 'zanj', yellowTassel: true, rimColor: '#FFF2B8' });
    Z.drawHorseman(ctx, lerp(120, 1360, u), 805, 1.04, 1, t * 12 + 2.4, { faction: 'zanj', rimColor: '#FFE8A8' });

    // 130 wind-blown blazing embers
    Z.drawEmbers(ctx, t, 130, { seed: 87170, windX: 145, speedY: 165, alpha: 0.96 });

    // Radial shockwave rings + ballistic sparks on exact 17.05s beat drop!
    shockRing(ctx, W * 0.5, 435, dt, [255, 214, 122], 1250);
    shockRing(ctx, W * 0.5, 435, dt - 0.08, [255, 102, 42], 980);
    drawChompBurst(ctx, W * 0.5, 435, dt * 1.2, 87175);

    // Center Museum Cinema Title Block (strictly y=250..665, well above y<=875!)
    const kTitle = slamK(t, 17.05);
    if (kTitle) {
      withSlam(ctx, kTitle, W * 0.5, 430, () => {
        // Series eyebrow
        bigText(ctx, '—   赞  吉  之  主   ·   第  三  集   —', W * 0.5, 305, 32, {
          font: FONT_SANS, w: 700, fill: '#FFE49A', stroke: '#1A0B0A', sw: 7,
        });

        // Colossal Molten Gold-Ivory Main Title with Metallic Glint Sweep!
        bigText(ctx, '血 洗 巴 士 拉', W * 0.5, 458, 146, {
          font: FONT_SERIF, w: 900,
          fill: ['#FFFDF4', '#FFE8A0', '#E8A838', '#FFF2C2'],
          stroke: '#1A0A08', sw: 14,
          glow: 'rgba(255, 112, 38, 0.95)', gb: 58,
          glint: (dt - 0.35) / 1.25,
        });
      });

      // Outward-sweeping crimson-gold rule + English/date subline + bottom metric ribbon
      const barP = easeOut3(clamp((dt - 0.16) / 0.45, 0, 1));
      const bw = 460 * barP;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const rg = ctx.createLinearGradient(W * 0.5 - bw, 0, W * 0.5 + bw, 0);
      rg.addColorStop(0, 'rgba(235, 68, 32, 0)');
      rg.addColorStop(0.5, 'rgba(255, 224, 138, 1)');
      rg.addColorStop(1, 'rgba(235, 68, 32, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(W * 0.5 - bw, 502, bw * 2, 4);
      ctx.restore();

      const subA = sst(17.35, 17.75, t);
      if (subA > 0.01) {
        ctx.save(); ctx.globalAlpha = subA;
        bigText(ctx, 'THE SACK OF BASRA  ·  公元 871 年 9 月 7 日 — 10 日', W * 0.5, 558, 28, {
          font: FONT_SANS, w: 700, fill: '#FFF2D4', stroke: '#160908', sw: 6,
        });
        const pillW = 660;
        ctx.fillStyle = 'rgba(20, 10, 14, 0.78)';
        ctx.fillRect(W * 0.5 - pillW * 0.5, 592, pillW, 48);
        ctx.strokeStyle = 'rgba(255, 206, 114, 0.60)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(W * 0.5 - pillW * 0.5, 592, pillW, 48);
        bigText(ctx, '四日陷落   ·   孤军五十骑   ·   死者过万', W * 0.5, 625, 24, {
          font: FONT_SANS, w: 700, fill: '#FFE29A', stroke: '#160908', sw: 4,
        });
        ctx.restore();
      }
    }

    ctx.restore();

    // Exact 17.05s beat-drop white-gold explosion flash!
    cutFlash(ctx, dt, 0.36, [255, 244, 214], 0.92);

    // Smooth dark dissolve out to Act 1 (20.72..21.083s)
    const fout = sst(20.72, 21.083, t);
    if (fout > 0.005) {
      ctx.fillStyle = `rgba(10, 8, 18, ${fout.toFixed(4)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ============================================================================
  // PUBLIC ENTRYPOINT: window.drawColdOpen(ctx, t, TL)
  // ============================================================================
  global.drawColdOpen = function drawColdOpen(ctx, t, TL) {
    if (t < 3.60) {
      renderShot1(ctx, t);
    } else if (t < 8.85) {
      renderShot2(ctx, t);
    } else if (t < 11.65) {
      renderFlashA(ctx, t);
    } else if (t < 13.55) {
      renderFlashB(ctx, t);
    } else if (t < 15.35) {
      renderFlashC(ctx, t);
    } else if (t < 17.05) {
      renderFlashD(ctx, t);
    } else {
      renderShot4(ctx, t);
    }
  };
})(window);
