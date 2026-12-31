/* ============================================================================
 * 《赞吉之主》第三集《血洗巴士拉》 — 第五幕、第六幕与片尾卡 (scene_acts56.js)
 * 导出：window.drawAct5(ctx, t, TL), window.drawAct6(ctx, t, TL), window.drawEpilogue(ctx, t, TL)
 * 1920x1080 @ 30fps · 100% 确定性渲染 · 严守 y <= 875 字幕安全区
 * ============================================================================ */
(function(global) {
  'use strict';

  const Z = global.Z3;
  const W = Z.W, H = Z.H, C = Z.C;
  const {
    FONT_SERIF, FONT_SANS, FONT_ARAB,
    clamp, lerp, sst, easeOut3, easeIn3, easeInOut3, easeOutBack, rng, hash,
  } = Z;

  // ---------------------------------------------------------------------------
  // Precomputed Deterministic Geometry (zero per-frame RNG allocation drift)
  // ---------------------------------------------------------------------------

  // Beat 5A: Diagonal split fracture lightning spine from (992, 0) -> (928, 1080)
  const FRACTURE_SPINE = (function buildSpine() {
    const r = rng(8710910);
    const pts = [];
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const baseX = lerp(994, 926, u);
      const baseY = u * H;
      // Keep center medallion crossing (u ~ 0.40) crisp near x=960
      const pin = (i === 0 || i === steps) ? 0 : (Math.abs(u - 0.407) < 0.05 ? 0.35 : 1.0);
      const jitter = (r() - 0.5) * 44 * pin;
      pts.push({ x: baseX + jitter, y: baseY, u });
    }
    return pts;
  })();

  // Secondary micro-cracks branching off the main fracture lightning
  const FRACTURE_BRANCHES = (function buildBranches() {
    const r = rng(8710911);
    const out = [];
    const indices = [4, 7, 10, 11, 13, 16, 19, 22, 24];
    for (const idx of indices) {
      const p0 = FRACTURE_SPINE[idx];
      const side = (idx % 2 === 0) ? -1 : 1;
      const segs = 3 + Math.floor(r() * 3);
      const pts = [{ x: p0.x, y: p0.y }];
      let cx = p0.x, cy = p0.y;
      for (let s = 1; s <= segs; s++) {
        cx += side * (16 + r() * 32);
        cy += (r() - 0.25) * 34;
        pts.push({ x: cx, y: cy });
      }
      out.push({ startU: p0.u, pts, width: 1.2 + r() * 1.4 });
    }
    return out;
  })();

  // Deterministic burst particles for Clan Medallion fracture at t = 212.70s
  const FRACTURE_SPARKS = (function buildSparks() {
    const r = rng(8710912);
    const list = [];
    for (let i = 0; i < 95; i++) {
      const fromCrest = i < 48;
      const originY = fromCrest ? 440 + (r() - 0.5) * 145 : 70 + r() * 760;
      const originU = originY / H;
      const originX = lerp(994, 926, originU) + (r() - 0.5) * 14;
      const dir = (r() < 0.5 ? -1 : 1);
      const speedX = dir * (55 + r() * 290);
      const speedY = (r() - 0.62) * 240;
      list.push({
        x0: originX, y0: originY,
        vx: speedX, vy: speedY,
        grav: 48 + r() * 95,
        size: 1.4 + r() * 3.4,
        isGold: r() > 0.44,
        delay: fromCrest ? r() * 0.08 : originU * 0.24 + r() * 0.05,
        life: 1.1 + r() * 2.2,
        ph: r() * 6.283,
      });
    }
    return list;
  })();

  // ---------------------------------------------------------------------------
  // Shared Cinematic Helpers
  // ---------------------------------------------------------------------------

  // Draw an ornate Islamic 8-point star (Rub el Hizb) filigree inside a circle
  function drawRubElHizb(ctx, cx, cy, r, strokeStyle, lw) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lw;
    const s = r * 1.32;
    ctx.strokeRect(-s * 0.5, -s * 0.5, s, s);
    ctx.rotate(Math.PI * 0.25);
    ctx.strokeRect(-s * 0.5, -s * 0.5, s, s);
    ctx.restore();
  }

  // Draw ornate al-Muhallabi Clan Crest (supports splitting cleanly along jagged seam!)
  function drawMuhallabiCrest(ctx, cx, cy, R, alpha, splitProg, t) {
    if (alpha <= 0.005) return;
    const sp = easeOut3(clamp(splitProg, 0, 1));
    const sepX = sp * 34;
    const sepY = sp * 9;
    const tilt = sp * 0.115;

    // Genealogical golden branches binding both sides BEFORE/DURING split
    const branchAlpha = alpha * (1 - sp * 0.68);
    if (branchAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = branchAlpha;
      for (const side of [-1, 1]) {
        const pull = side * sepX * 0.8;
        const xStart = cx + side * (R * 0.92) + pull;
        const xEnd = cx + side * 310 + pull;
        const grad = ctx.createLinearGradient(xStart, cy, xEnd, cy);
        grad.addColorStop(0, side < 0 ? 'rgba(236,176,74,0.85)' : 'rgba(236,176,74,0.85)');
        grad.addColorStop(0.55, side < 0 ? 'rgba(218,86,44,0.52)' : 'rgba(217,164,65,0.52)');
        grad.addColorStop(1, 'rgba(217,164,65,0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.0;
        // Main horizontal heraldic vine
        ctx.beginPath();
        ctx.moveTo(xStart, cy);
        ctx.bezierCurveTo(
          cx + side * (R + 62) + pull, cy - 18,
          cx + side * (R + 150) + pull, cy + 16,
          xEnd, cy - 4
        );
        ctx.stroke();

        // Upper & lower genealogical sub-branches
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx + side * (R + 26) + pull, cy - 6);
        ctx.quadraticCurveTo(cx + side * (R + 92) + pull, cy - 44, cx + side * (R + 178) + pull, cy - 36);
        ctx.moveTo(cx + side * (R + 36) + pull, cy + 4);
        ctx.quadraticCurveTo(cx + side * (R + 104) + pull, cy + 46, cx + side * (R + 186) + pull, cy + 34);
        ctx.stroke();

        // Glowing kinship nodes along branches
        const nodes = [
          [cx + side * (R + 48) + pull, cy - 10, 3.6],
          [cx + side * (R + 128) + pull, cy + 4, 3.0],
          [cx + side * (R + 178) + pull, cy - 36, 2.5],
          [cx + side * (R + 186) + pull, cy + 34, 2.5],
        ];
        for (const [nx, ny, nr] of nodes) {
          ctx.fillStyle = '#F5D27A';
          ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    // Draw intact or split left/right halves of the antique medallion
    const drawHalf = (side) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const dx = side * sepX;
      const dy = side === 0 ? 0 : (side < 0 ? -sepY * 0.45 : sepY);
      ctx.translate(cx + dx, cy + dy);
      ctx.rotate(side * tilt);

      if (side !== 0) {
        // Clip strictly along a jagged vertical fracture seam passing through local (0, 0)
        ctx.beginPath();
        const pad = R * 1.6;
        if (side < 0) {
          ctx.moveTo(-pad, -pad);
          ctx.lineTo(6, -pad);
          ctx.lineTo(-9, -R * 0.52);
          ctx.lineTo(10, -R * 0.14);
          ctx.lineTo(-11, R * 0.24);
          ctx.lineTo(8, R * 0.64);
          ctx.lineTo(-4, pad);
          ctx.lineTo(-pad, pad);
        } else {
          ctx.moveTo(pad, -pad);
          ctx.lineTo(6, -pad);
          ctx.lineTo(-9, -R * 0.52);
          ctx.lineTo(10, -R * 0.14);
          ctx.lineTo(-11, R * 0.24);
          ctx.lineTo(8, R * 0.64);
          ctx.lineTo(-4, pad);
          ctx.lineTo(pad, pad);
        }
        ctx.closePath();
        ctx.clip();
      }

      // Soft dark ambient halo behind medallion
      const halo = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.55);
      halo.addColorStop(0, 'rgba(6, 5, 8, 0.88)');
      halo.addColorStop(0.65, 'rgba(18, 12, 8, 0.45)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(0, 0, R * 1.55, 0, Math.PI * 2); ctx.fill();

      // Antique bronze-obsidian disc fill
      const disc = ctx.createRadialGradient(-R * 0.22, -R * 0.28, R * 0.1, 0, 0, R);
      disc.addColorStop(0, '#2B2014');
      disc.addColorStop(0.62, '#16110B');
      disc.addColorStop(1, '#0B0908');
      ctx.fillStyle = disc;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();

      // Outer antique gold double-bezel ring
      const pulse = 0.85 + 0.15 * Math.sin(t * 2.6);
      ctx.strokeStyle = `rgba(235, 186, 86, ${(0.82 * pulse).toFixed(3)})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();

      ctx.strokeStyle = 'rgba(217, 164, 65, 0.42)';
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(0, 0, R - 9, 0, Math.PI * 2); ctx.stroke();

      // Engraved geometric 8-point star filigree
      drawRubElHizb(ctx, 0, 0, R * 0.72, 'rgba(217, 164, 65, 0.24)', 1.2);

      // 16 subtle compass tick ornaments around the inner bezel
      ctx.strokeStyle = 'rgba(245, 210, 122, 0.38)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * (R - 14), Math.sin(ang) * (R - 14));
        ctx.lineTo(Math.cos(ang) * (R - 7), Math.sin(ang) * (R - 7));
        ctx.stroke();
      }

      // Typography inside the clan medallion
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Arabic clan calligraphy
      ctx.font = `700 22px ${FONT_ARAB}`;
      ctx.fillStyle = 'rgba(245, 210, 122, 0.78)';
      ctx.fillText('المهلبي', 0, -40);

      // Thin horizontal ornament rule
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-48, -19); ctx.lineTo(48, -19);
      ctx.moveTo(-48, 26);  ctx.lineTo(48, 26);
      ctx.stroke();

      // Chinese clan name
      ctx.font = `800 27px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 10;
      ctx.fillText('穆哈拉比家族', 0, 4);
      ctx.shadowBlur = 0;

      // Latin transliteration
      ctx.font = `600 15px ${FONT_SANS}`;
      ctx.fillStyle = C.gold;
      ctx.fillText('al-Muhallabī', 0, 44);

      // Molten fracture glow along the broken edge when split
      if (side !== 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(255, 110, 56, ${(0.85 * sp).toFixed(3)})`;
        ctx.shadowColor = '#FF381C';
        ctx.shadowBlur = 18;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(6, -R);
        ctx.lineTo(-9, -R * 0.52);
        ctx.lineTo(10, -R * 0.14);
        ctx.lineTo(-11, R * 0.24);
        ctx.lineTo(8, R * 0.64);
        ctx.lineTo(-4, R);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();
    };

    if (splitProg > 0.005) {
      drawHalf(-1);
      drawHalf(1);
    } else {
      drawHalf(0);
    }
  }

  // Draw jagged crimson-white lightning fracture bolt down center split
  function drawFractureLightning(ctx, t, strikeT) {
    const dt = t - strikeT;
    if (dt < 0) return;

    const grow = easeOut3(clamp(dt / 0.26, 0, 1));
    // Intense blinding strike flash that settles into a smoldering glowing rift
    const flash = Math.exp(-dt * 4.5);
    const flicker = 0.72 + 0.28 * Math.sin(t * 28.0 + hash(Math.floor(t * 30)) * 4.0);
    const riftAlpha = clamp(0.42 + flash * 0.58, 0, 1) * flicker;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Helper to trace spine up to `grow`
    const traceSpine = (jitterAmp) => {
      ctx.beginPath();
      const maxIdx = Math.max(1, Math.floor(grow * (FRACTURE_SPINE.length - 1)));
      for (let i = 0; i <= maxIdx; i++) {
        const p = FRACTURE_SPINE[i];
        const j = jitterAmp > 0 ? (hash(i * 19.3 + Math.floor(t * 24) * 3.7) - 0.5) * jitterAmp : 0;
        if (i === 0) ctx.moveTo(p.x + j, p.y);
        else ctx.lineTo(p.x + j, p.y);
      }
      if (maxIdx < FRACTURE_SPINE.length - 1) {
        const pA = FRACTURE_SPINE[maxIdx];
        const pB = FRACTURE_SPINE[maxIdx + 1];
        const frac = grow * (FRACTURE_SPINE.length - 1) - maxIdx;
        ctx.lineTo(lerp(pA.x, pB.x, frac), lerp(pA.y, pB.y, frac));
      }
    };

    // Layer 1: Wide crimson plasma aura
    ctx.strokeStyle = `rgba(225, 38, 22, ${(0.45 * riftAlpha).toFixed(3)})`;
    ctx.lineWidth = 22 + flash * 26;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#FF2A14';
    ctx.shadowBlur = 36;
    traceSpine(2.5);
    ctx.stroke();

    // Layer 2: Hot orange-crimson inner arc
    ctx.strokeStyle = `rgba(255, 118, 58, ${(0.78 * riftAlpha).toFixed(3)})`;
    ctx.lineWidth = 7 + flash * 8;
    ctx.shadowBlur = 18;
    traceSpine(1.8);
    ctx.stroke();

    // Layer 3: Blinding white-gold razor core
    ctx.strokeStyle = `rgba(255, 246, 232, ${(clamp(0.65 + flash * 0.35, 0, 1) * flicker).toFixed(3)})`;
    ctx.lineWidth = 2.4 + flash * 3.2;
    ctx.shadowBlur = 10;
    traceSpine(1.0);
    ctx.stroke();

    // Secondary branching micro-cracks
    for (const br of FRACTURE_BRANCHES) {
      if (grow < br.startU) continue;
      const bp = clamp((grow - br.startU) / 0.14, 0, 1);
      const ba = riftAlpha * (0.45 + flash * 0.55) * bp;
      ctx.strokeStyle = `rgba(255, 148, 88, ${ba.toFixed(3)})`;
      ctx.lineWidth = br.width * (1 + flash * 0.7);
      ctx.beginPath();
      ctx.moveTo(br.pts[0].x, br.pts[0].y);
      const last = Math.max(1, Math.floor(bp * (br.pts.length - 1)));
      for (let k = 1; k <= last; k++) {
        ctx.lineTo(br.pts[k].x, br.pts[k].y);
      }
      ctx.stroke();
    }

    // Impact bloom flash at center medallion (960, 440) right on strike
    if (flash > 0.03) {
      const ig = ctx.createRadialGradient(960, 440, 6, 960, 440, 320 * (1 + (1 - flash) * 0.45));
      ig.addColorStop(0, `rgba(255, 246, 224, ${(flash * 0.75).toFixed(3)})`);
      ig.addColorStop(0.32, `rgba(245, 72, 32, ${(flash * 0.42).toFixed(3)})`);
      ig.addColorStop(1, 'rgba(180, 20, 10, 0)');
      ctx.fillStyle = ig;
      ctx.beginPath(); ctx.arc(960, 440, 460, 0, Math.PI * 2); ctx.fill();
    }

    // Deterministic ember & gold dust scatter from the crack
    for (const s of FRACTURE_SPARKS) {
      const st = dt - s.delay;
      if (st <= 0 || st >= s.life) continue;
      const u = st / s.life;
      const sx = s.x0 + s.vx * st * (1 - u * 0.28);
      const sy = s.y0 + s.vy * st + 0.5 * s.grav * st * st;
      if (sy > 895 || sy < 0 || sx < 0 || sx > W) continue;
      const sa = (1 - u) * (0.65 + 0.35 * Math.sin(t * 16 + s.ph));
      const col = s.isGold ? [255, 218, 122] : [245, 86, 36];
      const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, s.size * 3.0);
      sg.addColorStop(0, `rgba(255,250,235,${sa.toFixed(3)})`);
      sg.addColorStop(0.4, `rgba(${col[0]},${col[1]},${col[2]},${(sa * 0.75).toFixed(3)})`);
      sg.addColorStop(1, `rgba(${col[0]},${col[1]},${col[2]},0)`);
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sx, sy, s.size * 3.0, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }

  // Subtle side role badge for Beat 5A ("城外攻城" / "城内求情")
  function drawRoleTag(ctx, cx, cy, text, faction, alpha) {
    const a = clamp(alpha, 0, 1);
    if (a <= 0.01) return;
    const isZanj = faction === 'zanj';
    const border = isZanj ? 'rgba(225, 62, 42, 0.72)' : 'rgba(217, 164, 65, 0.72)';
    const accent = isZanj ? '#E8422B' : '#E5B756';
    const fill   = isZanj ? 'rgba(34, 8, 8, 0.84)' : 'rgba(18, 20, 32, 0.84)';

    ctx.save();
    ctx.globalAlpha = a;
    ctx.font = `700 22px ${FONT_SERIF}`;
    const tw = ctx.measureText(text).width;
    const bw = tw + 46, bh = 42;
    const bx = cx - bw * 0.5, by = cy - bh * 0.5;

    ctx.fillStyle = fill;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(bx, by, bw, bh);

    // Side diamond accents
    ctx.fillStyle = accent;
    ctx.fillRect(bx + 10, cy - 3, 6, 6);
    ctx.fillRect(bx + bw - 16, cy - 3, 6, 6);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = C.ashWhite;
    ctx.fillText(text, cx, cy + 1);
    ctx.restore();
  }

  // Subtle animated ink underline with glowing reed-pen nib for Beat 5B
  function drawInkTrace(ctx, x0, y, fullWidth, prog, alpha) {
    const p = clamp(prog, 0, 1);
    if (p <= 0.005 || alpha <= 0.01) return;
    const w = fullWidth * p;
    ctx.save();
    ctx.globalAlpha = alpha;
    const lg = ctx.createLinearGradient(x0, y, x0 + w, y);
    lg.addColorStop(0, 'rgba(217, 164, 65, 0.28)');
    lg.addColorStop(0.75, 'rgba(245, 210, 122, 0.78)');
    lg.addColorStop(1, 'rgba(255, 238, 185, 0.96)');
    ctx.strokeStyle = lg;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + w, y);
    ctx.stroke();

    // Glowing reed-pen ink spark while actively writing
    if (p < 0.98) {
      ctx.globalCompositeOperation = 'lighter';
      const nx = x0 + w;
      const ng = ctx.createRadialGradient(nx, y, 0, nx, y, 14);
      ng.addColorStop(0, 'rgba(255, 245, 200, 0.95)');
      ng.addColorStop(0.45, 'rgba(235, 165, 62, 0.55)');
      ng.addColorStop(1, 'rgba(235, 120, 32, 0)');
      ctx.fillStyle = ng;
      ctx.beginPath(); ctx.arc(nx, y, 14, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Dispatch seal card popping sequentially below Ibn Sim'an's scroll (Beat 5B)
  function drawDispatchSeal(ctx, cx, cy, label, subTag, prog, alpha) {
    const p = clamp(prog, 0, 1);
    if (p <= 0.01 || alpha <= 0.01) return;
    const sc = lerp(1.55, 1.0, easeOutBack(p));
    const a = sst(0, 0.28, p) * alpha;
    const bw = 234, bh = 74;

    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);

    // Impact ring pulse on arrival
    if (p < 0.75) {
      const rp = p / 0.75;
      ctx.strokeStyle = `rgba(224, 52, 34, ${((1 - rp) * 0.55).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(-bw * 0.5 - rp * 18, -bh * 0.5 - rp * 12, bw + rp * 36, bh + rp * 24);
    }

    // Dark crimson smoked dispatch tile
    const bg = ctx.createLinearGradient(-bw * 0.5, -bh * 0.5, -bw * 0.5, bh * 0.5);
    bg.addColorStop(0, 'rgba(42, 10, 10, 0.92)');
    bg.addColorStop(1, 'rgba(22, 6, 7, 0.95)');
    ctx.fillStyle = bg;
    ctx.shadowColor = 'rgba(0,0,0,0.78)';
    ctx.shadowBlur = 18;
    ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.shadowBlur = 0;

    ctx.strokeStyle = 'rgba(224, 62, 42, 0.78)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.strokeStyle = 'rgba(224, 62, 42, 0.28)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-bw * 0.5 + 5, -bh * 0.5 + 5, bw - 10, bh - 10);

    // Left wax-seal circle emblem
    ctx.fillStyle = '#C8281E';
    ctx.beginPath(); ctx.arc(-bw * 0.5 + 22, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FF9C84';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(-bw * 0.5 + 22, 0, 4, 0, Math.PI * 2); ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `600 13px ${FONT_SANS}`;
    ctx.fillStyle = '#FF9E8A';
    ctx.fillText(subTag, -bw * 0.5 + 38, -14);

    ctx.font = `700 22px ${FONT_SERIF}`;
    ctx.fillStyle = C.ashWhite;
    ctx.fillText(label, -bw * 0.5 + 38, 12);

    ctx.restore();
  }

  // Architectural skyline callout marker for Beat 5C
  function drawSkylineCallout(ctx, anchorX, anchorY, boxX, boxY, title, subtitle, prog, alpha, t) {
    const p = clamp(prog, 0, 1);
    const a = clamp(alpha, 0, 1);
    if (p <= 0.01 || a <= 0.01) return;

    ctx.save();
    ctx.globalAlpha = a * easeOut3(p);

    // Pulsing ember target ring on the burning structure
    const pulse = 0.75 + 0.25 * Math.sin(t * 5.2);
    ctx.strokeStyle = `rgba(255, 198, 92, ${(0.85 * pulse).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(anchorX, anchorY, 9 + (1 - pulse) * 6, 0, Math.PI * 2); ctx.stroke();

    ctx.fillStyle = '#FF6A2A';
    ctx.beginPath(); ctx.arc(anchorX, anchorY, 4.5, 0, Math.PI * 2); ctx.fill();

    // Angled documentary leader line
    const midX = lerp(anchorX, boxX, 0.45);
    const midY = boxY;
    ctx.strokeStyle = 'rgba(245, 206, 122, 0.76)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(anchorX, anchorY);
    ctx.lineTo(lerp(anchorX, midX, p), lerp(anchorY, midY, p));
    if (p > 0.45) {
      const lp = (p - 0.45) / 0.55;
      ctx.lineTo(lerp(midX, boxX, lp), boxY);
    }
    ctx.stroke();

    // Smoked glass landmark label plaque
    ctx.font = `700 24px ${FONT_SERIF}`;
    const tw = ctx.measureText(title).width;
    ctx.font = `500 14px ${FONT_SANS}`;
    const sw = subtitle ? ctx.measureText(subtitle).width : 0;
    const bw = Math.max(tw, sw) + 38;
    const bh = subtitle ? 64 : 44;
    const isLeft = boxX < anchorX;
    const bx = isLeft ? boxX - bw : boxX;
    const by = boxY - bh * 0.5;

    ctx.fillStyle = 'rgba(10, 8, 9, 0.84)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = 'rgba(232, 114, 46, 0.68)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = C.crimson;
    ctx.fillRect(isLeft ? bx + bw - 4 : bx, by, 4, bh);

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = `700 24px ${FONT_SERIF}`;
    ctx.fillStyle = C.ashWhite;
    ctx.fillText(title, bx + 16, by + 10);
    if (subtitle) {
      ctx.font = `500 14px ${FONT_SANS}`;
      ctx.fillStyle = C.gold;
      ctx.fillText(subtitle, bx + 16, by + 40);
    }

    ctx.restore();
  }

  // Celebration banner + torch silhouette for Act 6 Mukhtara terrace
  function drawTerraceBanner(ctx, x, y, h, swayPhase, alpha, withTorch) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Dark iron staff + brass spear finial
    ctx.strokeStyle = '#2B1F16';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - h);
    ctx.stroke();

    ctx.fillStyle = '#D9A441';
    ctx.beginPath();
    ctx.moveTo(x, y - h - 18);
    ctx.lineTo(x - 6, y - h);
    ctx.lineTo(x + 6, y - h);
    ctx.closePath();
    ctx.fill();

    // Flowing crimson victory pennant
    const w1 = Math.sin(swayPhase) * 14;
    const w2 = Math.cos(swayPhase * 1.2 + 0.8) * 18;
    const bg = ctx.createLinearGradient(x, y - h + 8, x + 135, y - h + 44);
    bg.addColorStop(0, 'rgba(155, 22, 16, 0.92)');
    bg.addColorStop(0.65, 'rgba(112, 16, 12, 0.86)');
    bg.addColorStop(1, 'rgba(65, 10, 8, 0.72)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(x + 2, y - h + 8);
    ctx.bezierCurveTo(x + 48, y - h + 4 + w1, x + 92, y - h + 20 + w2, x + 138, y - h + 16 + w1 * 0.7);
    ctx.lineTo(x + 112, y - h + 34 + w2 * 0.5);
    ctx.lineTo(x + 134, y - h + 52 + w1 * 0.8);
    ctx.bezierCurveTo(x + 88, y - h + 56 + w2, x + 44, y - h + 46 + w1, x + 2, y - h + 58);
    ctx.closePath();
    ctx.fill();

    // Subtle golden border trim
    ctx.strokeStyle = 'rgba(245, 206, 122, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Optional celebration torch flame near base/mid
    if (withTorch) {
      const tx = x + 24, ty = y - h * 0.34;
      ctx.strokeStyle = '#342216';
      ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(tx - 6, y); ctx.lineTo(tx, ty); ctx.stroke();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fl = 0.84 + 0.16 * Math.sin(swayPhase * 3.4);
      const fg = ctx.createRadialGradient(tx, ty - 12, 2, tx, ty - 14, 58 * fl);
      fg.addColorStop(0, 'rgba(255, 244, 185, 0.92)');
      fg.addColorStop(0.32, 'rgba(242, 114, 30, 0.56)');
      fg.addColorStop(0.7, 'rgba(186, 36, 12, 0.18)');
      fg.addColorStop(1, 'rgba(140, 18, 6, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(tx, ty - 14, 58 * fl, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // ===========================================================================
  // 1. ACT 5 (`207.438..234.70s`)
  //    Beat 5A (207.44..216.80): Split-Lightning Clan Tragedy (al-Muhallabi)
  //    Beat 5B (216.80..223.50): Dual Eyewitness Chronicles (Shibl & Ibn Sim'an)
  //    Beat 5C (223.50..234.70): Panoramic "火从一座山，烧到另一座山" & >10,000
  // ===========================================================================
  function drawAct5(ctx, t, TL) {
    // Smooth dark charcoal transition veils at internal beat cuts
    const cut1 = 216.80;
    const cut2 = 223.50;

    if (t < cut1) {
      drawAct5A_ClanSplit(ctx, t);
    } else if (t < cut2) {
      drawAct5B_Eyewitnesses(ctx, t);
    } else {
      drawAct5C_MountainFire(ctx, t);
    }

    // Brief theatrical smoke-charcoal dips bridging Beat 5A -> 5B and Beat 5B -> 5C
    const dip1 = 1 - Math.abs(t - cut1) / 0.34;
    const dip2 = 1 - Math.abs(t - cut2) / 0.38;
    const dip = Math.max(clamp(dip1, 0, 1), clamp(dip2, 0, 1));
    if (dip > 0.01) {
      ctx.fillStyle = `rgba(5, 6, 10, ${(easeInOut3(dip) * 0.92).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // ---- Beat 5A (`207.44..216.80s`): SIGNATURE SPLIT-LIGHTNING CLAN TRAGEDY ----
  function drawAct5A_ClanSplit(ctx, t) {
    const enterA = sst(207.44, 208.15, t);
    const strikeT = 212.70;
    const dtStrike = t - strikeT;

    // Micro camera impact shake right on fracture strike (deterministic)
    let shakeX = 0, shakeY = 0;
    if (dtStrike >= 0 && dtStrike < 0.38) {
      const env = Math.pow(1 - dtStrike / 0.38, 2);
      shakeX = Math.sin(dtStrike * 88) * 11 * env;
      shakeY = Math.cos(dtStrike * 71) * 7 * env;
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    const splitTopX = 994;
    const splitBotX = 926;

    // --- LEFT HALF: Deep crimson smoke & firelight (Ali ibn Aban — besieger outside) ---
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-40, -40);
    ctx.lineTo(splitTopX, -40);
    ctx.lineTo(splitBotX, H + 40);
    ctx.lineTo(-40, H + 40);
    ctx.closePath();
    ctx.clip();

    const u5a = clamp((t - 207.44) / 9.36, 0, 1);
    Z.drawBgCover(ctx, 'bg_burning', {
      zoom: lerp(1.10, 1.17, u5a),
      panX: lerp(22, -26, u5a),
      panY: -12,
      dim: 0.46,
      tint: 'rgba(96, 16, 10, 0.34)',
      subShade: 0.78,
    });

    // Flickering crimson-amber firelight glow from lower-left
    const firePulse = 0.84 + 0.16 * Math.sin(t * 5.8);
    const lg = ctx.createRadialGradient(280, 740, 40, 380, 560, 680);
    lg.addColorStop(0, `rgba(235, 72, 24, ${(0.34 * firePulse).toFixed(3)})`);
    lg.addColorStop(0.55, `rgba(140, 22, 12, ${(0.18 * firePulse).toFixed(3)})`);
    lg.addColorStop(1, 'rgba(10, 4, 5, 0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, 1040, H);

    // Extra pulse on L52 ("一个在城外攻城", ~214.8..216.2s)
    const zanjSpeakPulse = sst(214.65, 215.10, t) * (1 - sst(216.10, 216.70, t));
    if (zanjSpeakPulse > 0.01) {
      ctx.fillStyle = `rgba(220, 48, 22, ${(0.14 * zanjSpeakPulse).toFixed(3)})`;
      ctx.fillRect(0, 0, 1040, H);
    }

    Z.drawSmokeLayer(ctx, t, 760, 440, 0.30, 501);
    Z.drawEmbers(ctx, t, 46, {
      seed: 5011, windX: 95, speedY: 135, alpha: 0.82, yMin: 60, yMax: 920,
    });

    // Left museum portrait: Ali ibn Aban
    const leftSlide = lerp(-26, 0, easeOut3(sst(207.55, 208.45, t)));
    Z.drawPortrait(ctx, 'ali_aban', {
      x: 460 + leftSlide,
      y: 525,
      h: 780,
      rimColor: 'rgba(220,52,32,0.42)',
      breath: t,
      alpha: enterA,
    });
    ctx.restore();

    // --- RIGHT HALF: Dim amber-indigo ruin light (Ibrahim al-Muhallabi — pleading inside) ---
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(splitTopX, -40);
    ctx.lineTo(W + 40, -40);
    ctx.lineTo(W + 40, H + 40);
    ctx.lineTo(splitBotX, H + 40);
    ctx.closePath();
    ctx.clip();

    Z.drawBgCover(ctx, 'bg_mosque', {
      zoom: lerp(1.08, 1.14, u5a),
      panX: lerp(-18, 24, u5a),
      panY: -8,
      dim: 0.56,
      tint: 'rgba(14, 20, 38, 0.44)',
      subShade: 0.78,
    });

    // Dim amber-indigo skylight rim glow from upper-right
    const rg = ctx.createRadialGradient(1520, 320, 40, 1480, 480, 660);
    rg.addColorStop(0, 'rgba(217, 164, 65, 0.24)');
    rg.addColorStop(0.55, 'rgba(42, 64, 110, 0.18)');
    rg.addColorStop(1, 'rgba(8, 10, 16, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(880, 0, 1060, H);

    // Subtle golden pulse on L52 ("一个在城里求情", ~213.6..214.9s)
    const basraSpeakPulse = sst(213.55, 214.00, t) * (1 - sst(214.85, 215.40, t));
    if (basraSpeakPulse > 0.01) {
      ctx.fillStyle = `rgba(217, 164, 65, ${(0.14 * basraSpeakPulse).toFixed(3)})`;
      ctx.fillRect(880, 0, 1060, H);
    }

    Z.drawSmokeLayer(ctx, t, 820, 460, 0.22, 502);
    // Faint drifting pale ash particles on the besieged city side
    Z.drawEmbers(ctx, t, 26, {
      seed: 5022, windX: -48, speedY: 65, alpha: 0.42,
      yMin: 80, yMax: 900, colA: [238, 212, 152], colB: [158, 144, 128],
    });

    // Right museum portrait: Ibrahim ibn Yahya al-Muhallabi
    const rightSlide = lerp(26, 0, easeOut3(sst(207.55, 208.45, t)));
    Z.drawPortrait(ctx, 'ibrahim', {
      x: 1460 + rightSlide,
      y: 525,
      h: 780,
      rimColor: 'rgba(217,164,65,0.40)',
      breath: t + 1.4,
      alpha: enterA,
    });
    ctx.restore();

    // --- DIAGONAL SEAM LINE BEFORE FRACTURE ---
    const preSeamA = enterA * (1 - sst(strikeT, strikeT + 0.16, t));
    if (preSeamA > 0.01) {
      ctx.save();
      ctx.globalAlpha = preSeamA;
      const sg = ctx.createLinearGradient(splitTopX, 0, splitBotX, H);
      sg.addColorStop(0, 'rgba(217, 164, 65, 0)');
      sg.addColorStop(0.25, 'rgba(245, 210, 122, 0.65)');
      sg.addColorStop(0.50, 'rgba(245, 210, 122, 0.90)');
      sg.addColorStop(0.75, 'rgba(217, 164, 65, 0.55)');
      sg.addColorStop(1, 'rgba(217, 164, 65, 0)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(splitTopX, 0);
      ctx.lineTo(splitBotX, H);
      ctx.stroke();
      ctx.restore();
    }

    // --- CENTER AL-MUHALLABI CLAN CREST (`208.5..212.3s` whole, `212.7s` ripped in two!) ---
    const crestA = sst(208.35, 209.10, t) * (1 - sst(216.25, 216.75, t));
    const splitProg = sst(strikeT, strikeT + 0.42, t);
    drawMuhallabiCrest(ctx, 960, 440, 114, crestA, splitProg, t);

    // --- JAGGED CRIMSON-WHITE FRACTURE LIGHTNING BOLT AT 212.7s ---
    if (t >= strikeT) {
      drawFractureLightning(ctx, t, strikeT);
    }

    // --- SYNCHRONIZED ROLE TAGS ON L52 (strictly upper-mid, clear of headers & faces) ---
    const pleaTagA   = sst(213.55, 213.95, t) * (1 - sst(216.30, 216.75, t));
    const attackTagA = sst(214.70, 215.10, t) * (1 - sst(216.30, 216.75, t));
    drawRoleTag(ctx, 1460, 134, '城内求情 · 孤身斡旋', 'basra', pleaTagA);
    drawRoleTag(ctx, 460,  134, '城外攻城 · 破城先锋', 'zanj',  attackTagA);

    ctx.restore(); // end camera shake

    // --- FIXED UI: Chapter Header, Truth Stamp & Faction Nameplates (y <= 855) ---
    const uiA = sst(207.50, 208.15, t) * (1 - sst(216.35, 216.78, t));
    Z.drawChapterHeader(ctx, '第五幕 · 劫后余烬', '同族殊途', uiA);
    Z.drawTruthStamp(ctx, '史实', uiA);

    const cardA = sst(208.05, 208.75, t) * (1 - sst(216.35, 216.78, t));
    Z.drawNameCard(ctx, 64, 845, '阿里·伊本·阿班·穆哈拉比', '城外攻城 · 赞吉头号大将', 'zanj', cardA);
    Z.drawNameCard(ctx, 1340, 845, '易卜拉欣·伊本·叶海亚·穆哈拉比', '城内求情 · 巴士拉名门长老', 'basra', cardA);
  }

  // ---- Beat 5B (`216.80..223.50s`): DUAL EYEWITNESS CHRONICLES ----
  function drawAct5B_Eyewitnesses(ctx, t) {
    const u = clamp((t - 216.80) / 6.70, 0, 1);

    // Warm darkened candlelit manuscript chamber over dim bg_prison + subtle bg_mosque wash
    Z.drawBgCover(ctx, 'bg_prison', {
      zoom: lerp(1.04, 1.10, u),
      panX: lerp(-12, 16, u),
      panY: 0,
      dim: 0.62,
      tint: 'rgba(34, 20, 10, 0.34)',
      subShade: 0.80,
    });
    // Faint architectural ghost of bg_mosque blended softly on right
    Z.drawBgCover(ctx, 'bg_mosque', {
      zoom: lerp(1.06, 1.11, u),
      panX: lerp(14, -12, u),
      alpha: 0.20,
      dim: 0,
      subShade: 0,
    });

    // Flickering oil-lamp warm candlelight ambience
    const candle = 0.88 + 0.12 * Math.sin(t * 7.2) * Math.cos(t * 3.1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const cg = ctx.createRadialGradient(960, 400, 60, 960, 430, 860);
    cg.addColorStop(0, `rgba(215, 138, 52, ${(0.16 * candle).toFixed(3)})`);
    cg.addColorStop(0.55, `rgba(130, 64, 22, ${(0.08 * candle).toFixed(3)})`);
    cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Gentle floating golden dust motes & low embers
    Z.drawEmbers(ctx, t, 32, {
      seed: 5120, windX: 22, speedY: 44, alpha: 0.48,
      yMin: 90, yMax: 860, colA: [255, 224, 148], colB: [210, 130, 48],
    });

    const hdrA = sst(216.90, 217.40, t) * (1 - sst(223.10, 223.48, t));
    Z.drawChapterHeader(ctx, '第五幕 · 劫后余烬', '亲历者实录', hdrA);
    Z.drawTruthStamp(ctx, '史实 · 塔巴里双重视角实录', hdrA);

    // Subtle vertical antique divider hairlines between the two scrolls
    const divA = sst(219.65, 220.20, t) * (1 - sst(223.10, 223.48, t));
    if (divA > 0.01) {
      ctx.save();
      ctx.globalAlpha = divA * 0.45;
      const dg = ctx.createLinearGradient(960, 175, 960, 610);
      dg.addColorStop(0, 'rgba(217,164,65,0)');
      dg.addColorStop(0.25, 'rgba(217,164,65,0.75)');
      dg.addColorStop(0.75, 'rgba(217,164,65,0.75)');
      dg.addColorStop(1, 'rgba(217,164,65,0)');
      ctx.strokeStyle = dg;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(960, 175); ctx.lineTo(960, 610); ctx.stroke();
      ctx.restore();
    }

    // --- LEFT SCROLL (`217.0..223.4s`): Eyewitness 1 — Shibl ibn Salim ---
    const leftA = sst(217.00, 217.55, t) * (1 - sst(223.10, 223.48, t));
    if (leftA > 0.01) {
      const lOffY = lerp(18, 0, easeOut3(sst(217.00, 217.65, t)));
      ctx.save();
      ctx.translate(0, lOffY);

      // Ornate Eyewitness Title Tag Plaque crowning the scroll (`y = 166..212`)
      ctx.save();
      ctx.globalAlpha = leftA;
      ctx.fillStyle = 'rgba(28, 12, 10, 0.90)';
      ctx.fillRect(110, 166, 780, 44);
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.56)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(110, 166, 780, 44);
      ctx.fillStyle = C.crimson;
      ctx.fillRect(110, 166, 5, 44);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `700 20px ${FONT_SANS}`;
      ctx.fillStyle = C.goldBright;
      ctx.fillText('目击者一 · 希布勒·伊本·萨利姆（赞吉军中亲历者）', 132, 189);
      ctx.restore();

      // Main Tabari parchment scroll (`x=110, y=220, w=780, h=380`)
      Z.drawScrollQuote(
        ctx, 110, 220, 780, 380,
        ['', '「四日之内，街巷尽成火海，」', '「城中号哭之声彻夜不绝。」'],
        '塔巴里《历代先知与帝王史》卷三十六 · 希布勒记述',
        leftA
      );

      // Manuscript folio metadata header inside top of scroll
      ctx.save();
      ctx.globalAlpha = leftA * 0.85;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `500 15px ${FONT_SANS}`;
      ctx.fillStyle = C.muted;
      ctx.fillText('公元 871年9月7日 — 10日  ·  四日之劫纪实', 154, 244);
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(154, 269); ctx.lineTo(852, 269); ctx.stroke();
      ctx.restore();

      // Animated glowing reed-pen ink underlines tracing both quote lines!
      const ink1 = sst(217.30, 218.45, t);
      const ink2 = sst(218.35, 219.45, t);
      drawInkTrace(ctx, 154, 320, 398, ink1, leftA);
      drawInkTrace(ctx, 154, 360, 372, ink2, leftA);

      // Embedded 4-day historical chronicle strip inside lower scroll (`y = 432..516`)
      const daysProg = sst(217.65, 219.50, t);
      ctx.save();
      ctx.globalAlpha = leftA;
      ctx.font = `500 14px ${FONT_SANS}`;
      ctx.fillStyle = 'rgba(232, 214, 176, 0.65)';
      ctx.textAlign = 'left';
      ctx.fillText('四日时间轴记录：', 154, 424);

      const dx0 = 174, dx1 = 824, dy = 472;
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.26)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(dx0, dy); ctx.lineTo(dx1, dy); ctx.stroke();

      ctx.strokeStyle = C.ember;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(dx0, dy); ctx.lineTo(lerp(dx0, dx1, daysProg), dy); ctx.stroke();

      const days = [
        { p: 0.00, d: '周五 9.7',  ev: '破城纵火' },
        { p: 0.33, d: '周六 9.8',  ev: '街巷焚掠' },
        { p: 0.66, d: '周日 9.9',  ev: '守军苦战' },
        { p: 1.00, d: '周一 9.10', ev: '城破惨剧' },
      ];
      for (const item of days) {
        const px = lerp(dx0, dx1, item.p);
        const lit = daysProg >= item.p - 0.02;
        ctx.fillStyle = lit ? '#FF7D38' : '#524432';
        ctx.beginPath(); ctx.arc(px, dy, lit ? 5.5 : 4, 0, Math.PI * 2); ctx.fill();
        ctx.textAlign = 'center';
        ctx.font = `600 15px ${FONT_SANS}`;
        ctx.fillStyle = lit ? C.goldBright : C.muted;
        ctx.fillText(item.d, px, dy - 16);
        ctx.font = `500 14px ${FONT_SANS}`;
        ctx.fillStyle = lit ? C.parchment : 'rgba(162,149,128,0.6)';
        ctx.fillText(item.ev, px, dy + 22);
      }
      ctx.restore();

      ctx.restore(); // end lOffY
    }

    // --- RIGHT SCROLL (`219.7..223.4s`): Eyewitness 2 — Muhammad ibn Sim'an ---
    const rightA = sst(219.70, 220.22, t) * (1 - sst(223.10, 223.48, t));
    if (rightA > 0.01) {
      const rOffY = lerp(18, 0, easeOut3(sst(219.70, 220.30, t)));
      ctx.save();
      ctx.translate(0, rOffY);

      // Ornate Eyewitness Title Tag Plaque crowning right scroll (`y = 166..212`)
      ctx.save();
      ctx.globalAlpha = rightA;
      ctx.fillStyle = 'rgba(16, 18, 28, 0.90)';
      ctx.fillRect(1030, 166, 780, 44);
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.56)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(1030, 166, 780, 44);
      ctx.fillStyle = C.gold;
      ctx.fillRect(1030, 166, 5, 44);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `700 20px ${FONT_SANS}`;
      ctx.fillStyle = C.goldBright;
      ctx.fillText('目击者二 · 穆罕默德·伊本·西姆安（巴士拉幸存居民）', 1052, 189);
      ctx.restore();

      // Main Tabari parchment scroll (`x=1030, y=220, w=780, h=380`)
      Z.drawScrollQuote(
        ctx, 1030, 220, 780, 380,
        ['', '「我躲在亲戚家中，」', '「信使每隔片刻便传来新的噩耗——」'],
        '塔巴里《历代先知与帝王史》卷三十六 · 伊本·西姆安亲历',
        rightA
      );

      // Manuscript folio metadata header inside top of right scroll
      ctx.save();
      ctx.globalAlpha = rightA * 0.85;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `500 15px ${FONT_SANS}`;
      ctx.fillStyle = C.muted;
      ctx.fillText('巴士拉城内民宅  ·  门窗紧闭中的噩耗急报', 1074, 244);
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(1074, 269); ctx.lineTo(1772, 269); ctx.stroke();
      ctx.restore();

      // Animated ink underlines on right scroll
      const rInk1 = sst(219.95, 220.85, t);
      const rInk2 = sst(220.75, 221.85, t);
      drawInkTrace(ctx, 1074, 320, 272, rInk1, rightA);
      drawInkTrace(ctx, 1074, 360, 456, rInk2, rightA);

      // Subtle atmospheric dispatch note inside lower half of right scroll (`y = 438..516`)
      ctx.save();
      ctx.globalAlpha = rightA * 0.88;
      ctx.fillStyle = 'rgba(14, 10, 9, 0.56)';
      ctx.fillRect(1074, 424, 698, 92);
      ctx.strokeStyle = 'rgba(200, 40, 30, 0.42)';
      ctx.lineWidth = 1;
      ctx.strokeRect(1074, 424, 698, 92);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 16px ${FONT_SANS}`;
      ctx.fillStyle = '#FF9F88';
      ctx.fillText('城中信使急报 · 接连不断：', 1094, 442);
      ctx.font = `500 17px ${FONT_SERIF}`;
      ctx.fillStyle = C.parchment;
      ctx.fillText('从周五聚礼到周一陷落，城内各坊火起与屠戮消息陆续传来。', 1094, 474);
      ctx.restore();

      ctx.restore(); // end rOffY

      // --- THREE SEQUENTIAL ANIMATED CRIMSON DISPATCH SEALS BELOW RIGHT SCROLL (`y = 678`, safe <= 875!) ---
      const s1P = clamp((t - 220.45) / 0.42, 0, 1);
      const s2P = clamp((t - 221.25) / 0.42, 0, 1);
      const s3P = clamp((t - 222.05) / 0.42, 0, 1);

      // Subtle connecting crimson dispatch wire behind the 3 seals
      if (s1P > 0.05) {
        ctx.save();
        ctx.globalAlpha = rightA * 0.48;
        ctx.strokeStyle = '#C8281E';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(1152, 678);
        ctx.lineTo(lerp(1152, 1688, sst(220.6, 222.2, t)), 678);
        ctx.stroke();
        ctx.restore();
      }

      drawDispatchSeal(ctx, 1152, 678, '聚礼寺起火',     '急报一', s1P, rightA);
      drawDispatchSeal(ctx, 1420, 678, '米尔巴德焚毁',   '急报二', s2P, rightA);
      drawDispatchSeal(ctx, 1688, 678, '易卜拉欣宅院屠戮','急报三', s3P, rightA);
    }

    // Companion balanced documentary synthesis bar below left scroll (`y = 642..714`, safe <= 875!)
    const synthA = sst(220.30, 220.95, t) * (1 - sst(223.10, 223.48, t));
    if (synthA > 0.01) {
      ctx.save();
      ctx.globalAlpha = synthA;
      ctx.fillStyle = 'rgba(14, 12, 11, 0.80)';
      ctx.fillRect(110, 642, 780, 72);
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.36)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(110, 642, 780, 72);
      ctx.fillStyle = C.gold;
      ctx.fillRect(110, 642, 4, 72);

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 15px ${FONT_SANS}`;
      ctx.fillStyle = C.gold;
      ctx.fillText('史料交叉印证 · 塔巴里编年实录', 132, 656);
      ctx.font = `500 18px ${FONT_SERIF}`;
      ctx.fillStyle = C.parchment;
      ctx.fillText('军中亲历者与城中幸存者双线口述互证，还原巴士拉四日浩劫。', 132, 681);
      ctx.restore();
    }
  }

  // ---- Beat 5C (`223.50..234.70s`): PANORAMIC "火从一座山，烧到另一座山" ----
  function drawAct5C_MountainFire(ctx, t) {
    const u = clamp((t - 223.50) / 11.20, 0, 1);

    // Sweeping widescreen reveal of bg_burning (zoom 1.04 -> 1.15, majestic R-to-L pan within safe margin)
    const zoom = lerp(1.04, 1.15, u);
    const panX = lerp(30, -108, u);
    const panY = lerp(4, -14, u);

    // Soften fire slightly during final solemn >10,000 monument
    const solemnDim = sst(230.80, 231.65, t);
    const fireInt = lerp(1.15, 0.78, solemnDim);

    Z.drawBgCover(ctx, 'bg_burning', {
      zoom,
      panX,
      panY,
      dim: lerp(0.18, 0.44, solemnDim),
      tint: 'rgba(64, 16, 6, 0.16)',
      subShade: 0.76,
    });

    // Layered drifting amber smoke + volumetric flames + 110 sweeping embers!
    Z.drawSmokeLayer(ctx, t, 630, 480, lerp(0.36, 0.28, solemnDim), 509);
    Z.drawFireHorizon(ctx, t, 810, fireInt, 505);

    // Subtle organic heat-flicker sky glow
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const heat = (0.09 + 0.05 * Math.sin(t * 7.4) * Math.cos(t * 3.9)) * fireInt;
    const hg = ctx.createLinearGradient(0, 180, 0, 880);
    hg.addColorStop(0, 'rgba(180, 42, 10, 0)');
    hg.addColorStop(0.6, `rgba(235, 86, 22, ${heat.toFixed(3)})`);
    hg.addColorStop(1, 'rgba(255, 132, 36, 0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 180, W, 700);
    ctx.restore();

    Z.drawEmbers(ctx, t, 110, {
      seed: 5510,
      windX: -148,
      speedY: 146,
      alpha: lerp(0.94, 0.74, solemnDim),
      yMin: 30,
      yMax: 950,
    });

    // Corner chapter header + truth stamp
    const hdrA = sst(223.60, 224.10, t) * (1 - sst(234.25, 234.68, t));
    Z.drawChapterHeader(ctx, '第五幕 · 劫后余烬', '火海焚城', hdrA);
    Z.drawTruthStamp(ctx, '史实', hdrA);

    // --- Sub-beat 5C-1 (`223.8..227.1s`, L55): Two Burning Architectural Landmark Callouts ---
    const markOut = 1 - sst(226.72, 227.18, t);
    const mosqueP = sst(223.83, 224.40, t);
    const mirbadP = sst(225.05, 225.62, t);
    if (markOut > 0.01) {
      // Anchors track softly with camera pan so pointers stay locked to the mosque & Mirbad fire
      drawSkylineCallout(
        ctx,
        745 + panX * 0.78, 520,
        595 + panX * 0.35, 360,
        '聚礼清真寺 · 焚毁',
        'al-Masjid al-Jāmiʿ',
        mosqueP, markOut, t
      );
      drawSkylineCallout(
        ctx,
        1345 + panX * 0.78, 495,
        1455 + panX * 0.35, 345,
        '米尔巴德广场 · 大火连天',
        'al-Mirbad · 城西商贸重地',
        mirbadP, markOut, t
      );
    }

    // --- Sub-beat 5C-2 (`227.3..230.8s`, L56): Giant Sweeping Serif Calligraphy ---
    const calliIn  = sst(227.30, 227.85, t);
    const calliOut = 1 - sst(230.40, 230.90, t);
    const calliA   = calliIn * calliOut;
    if (calliA > 0.01) {
      // Soft dark atmospheric smoke band behind upper sky calligraphy for museum readability
      ctx.save();
      ctx.globalAlpha = calliA * 0.76;
      const band = ctx.createLinearGradient(0, 148, 0, 410);
      band.addColorStop(0, 'rgba(6, 5, 8, 0)');
      band.addColorStop(0.28, 'rgba(8, 6, 8, 0.78)');
      band.addColorStop(0.72, 'rgba(8, 6, 8, 0.78)');
      band.addColorStop(1, 'rgba(6, 5, 8, 0)');
      ctx.fillStyle = band;
      ctx.fillRect(0, 148, W, 262);
      ctx.restore();

      // Left-to-right brush-fire reveal clip across the headline
      const brushP = easeOut3(clamp((t - 227.42) / 1.75, 0, 1));
      const textStartX = 400, textEndX = 1520;
      const revealX = lerp(textStartX, textEndX, brushP);

      ctx.save();
      ctx.globalAlpha = calliA;
      ctx.beginPath();
      ctx.rect(0, 160, revealX, 200);
      ctx.clip();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 64px ${FONT_SERIF}`;

      // Warm crimson-gold outer blaze shadow
      ctx.shadowColor = 'rgba(235, 78, 22, 0.85)';
      ctx.shadowBlur = 28;
      const tg = ctx.createLinearGradient(0, 218, 0, 292);
      tg.addColorStop(0, '#FFF8E6');
      tg.addColorStop(0.52, '#F7D480');
      tg.addColorStop(1, '#E5943A');
      ctx.fillStyle = tg;
      ctx.fillText('「 火从一座山，烧到另一座山 」', W * 0.5, 255);
      ctx.restore();

      // Glowing molten-ember brush front while sweeping across
      if (brushP > 0.02 && brushP < 0.98) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = calliA;
        const bg = ctx.createRadialGradient(revealX, 255, 4, revealX, 255, 76);
        bg.addColorStop(0, 'rgba(255, 245, 200, 0.85)');
        bg.addColorStop(0.38, 'rgba(242, 108, 32, 0.45)');
        bg.addColorStop(1, 'rgba(220, 42, 14, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(revealX, 255, 76, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Expanding crimson-gold hairline rule + Tabari citation subline
      const subA = calliA * sst(228.15, 228.75, t);
      if (subA > 0.01) {
        ctx.save();
        ctx.globalAlpha = subA;
        const ruleW = lerp(40, 560, easeOut3(sst(228.10, 229.00, t)));
        const rg = ctx.createLinearGradient(W * 0.5 - ruleW * 0.5, 312, W * 0.5 + ruleW * 0.5, 312);
        rg.addColorStop(0, 'rgba(217, 164, 65, 0)');
        rg.addColorStop(0.25, 'rgba(235, 92, 34, 0.85)');
        rg.addColorStop(0.50, 'rgba(255, 224, 140, 0.95)');
        rg.addColorStop(0.75, 'rgba(235, 92, 34, 0.85)');
        rg.addColorStop(1, 'rgba(217, 164, 65, 0)');
        ctx.strokeStyle = rg;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(W * 0.5 - ruleW * 0.5, 312);
        ctx.lineTo(W * 0.5 + ruleW * 0.5, 312);
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `500 22px ${FONT_SERIF}`;
        ctx.fillStyle = C.parchment;
        ctx.shadowColor = 'rgba(0,0,0,0.92)';
        ctx.shadowBlur = 14;
        ctx.fillText('塔巴里《历代先知与帝王史》卷三十六实录', W * 0.5, 344);
        ctx.restore();
      }
    }

    // --- Sub-beat 5C-3 (`230.9..234.7s`, L57): Solemn Engraved `> 10,000` Monument Stamp ---
    const monA = sst(230.90, 231.55, t) * (1 - sst(234.30, 234.70, t));
    if (monA > 0.01) {
      const cx = W * 0.5, cy = 425;
      const bw = 690, bh = 286;
      const bx = cx - bw * 0.5, by = cy - bh * 0.5;

      ctx.save();
      ctx.globalAlpha = monA;

      // Quiet dark obsidian stele panel
      const sg = ctx.createLinearGradient(bx, by, bx, by + bh);
      sg.addColorStop(0, 'rgba(14, 10, 10, 0.88)');
      sg.addColorStop(1, 'rgba(8, 7, 9, 0.92)');
      ctx.fillStyle = sg;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.86)';
      ctx.shadowBlur = 36;
      ctx.fillRect(bx, by, bw, bh);
      ctx.shadowBlur = 0;

      // Engraved crimson-gold double stele border
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.62)';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(bx, by, bw, bh);
      ctx.strokeStyle = 'rgba(200, 40, 30, 0.52)';
      ctx.lineWidth = 1.1;
      ctx.strokeRect(bx + 8, by + 8, bw - 16, bh - 16);

      // Four antique bronze corner brackets
      const brk = 20;
      ctx.strokeStyle = C.goldBright;
      ctx.lineWidth = 2.6;
      const corners = [
        [bx, by, 1, 1],
        [bx + bw, by, -1, 1],
        [bx, by + bh, 1, -1],
        [bx + bw, by + bh, -1, -1],
      ];
      for (const [kx, ky, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(kx + dx * brk, ky);
        ctx.lineTo(kx, ky);
        ctx.lineTo(kx, ky + dy * brk);
        ctx.stroke();
      }

      // Top solemn eyebrow
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 18px ${FONT_SANS}`;
      ctx.fillStyle = C.muted;
      ctx.fillText('公 元 8 7 1 年 9 月 7 — 1 0 日  ·  巴 士 拉 浩 劫', cx, by + 40);

      // Engraved numeral `> 10,000` slams gently into place as "超过一万" arrives (~232.15s)
      const numP = clamp((t - 231.55) / 0.62, 0, 1);
      const numSc = lerp(1.26, 1.0, easeOut3(numP));
      const numA = sst(0, 0.35, numP);

      ctx.save();
      ctx.globalAlpha = monA * numA;
      ctx.translate(cx, by + 132);
      ctx.scale(numSc, numSc);

      ctx.font = `900 94px ${FONT_SERIF}`;
      const ng = ctx.createLinearGradient(0, -48, 0, 48);
      ng.addColorStop(0, '#FFF1D4');
      ng.addColorStop(0.45, '#EBB65C');
      ng.addColorStop(1, '#C93822');
      ctx.fillStyle = ng;
      ctx.shadowColor = 'rgba(218, 48, 26, 0.68)';
      ctx.shadowBlur = 24;
      ctx.fillText('> 10,000', 0, 0);
      ctx.restore();

      // Subtle crimson-gold shockwave halo when numeral locks in
      if (numP > 0.15 && numP < 0.95) {
        const hp = (numP - 0.15) / 0.80;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = `rgba(235, 92, 36, ${((1 - hp) * 0.45 * monA).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(bx - hp * 24, by - hp * 16, bw + hp * 48, bh + hp * 32);
        ctx.restore();
      }

      // Main Chinese engraved verdict
      const capA = sst(231.85, 232.45, t);
      ctx.save();
      ctx.globalAlpha = monA * capA;
      ctx.font = `700 30px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.fillText('死者无确数 · 唯知逾万人', cx, by + 216);

      ctx.font = `500 15px ${FONT_SANS}`;
      ctx.fillStyle = C.gold;
      ctx.fillText('史料考订：塔巴里载城破屠戮无数，今学界公认遇难者逾万', cx, by + 254);
      ctx.restore();

      ctx.restore();
    }
  }

  // ===========================================================================
  // 2. ACT 6 (`242.7333..252.101s`) — Poetic Bookend Return to al-Mukhtara
  //    6A (242.73..246.45): Triumph on Mukhtara Terrace + Blood Moon + Celebrants
  //    6B (246.45..249.30): Half-Eaten Cracked Bread over the Blood Moon
  //    6C (249.30..252.10): 12-Year Crimson-Gold Timeline Ribbon (869 -> 871 -> 883)
  // ===========================================================================
  function drawAct6(ctx, t, TL) {
    const act6Start = (TL && TL.cues && TL.cues.map3_end) || 242.7333;
    const act6End   = (TL && TL.cues && TL.cues.eval_start) || 252.101;
    const uAll = clamp((t - act6Start) / Math.max(1.0, act6End - act6Start), 0, 1);

    // 1. Brightened Background: bg_eclipse slowly pulling back (zoom 1.10 -> 1.02)
    Z.drawBgCover(ctx, 'bg_eclipse', {
      zoom: lerp(1.10, 1.02, uAll),
      panX: lerp(-22, 10, uAll),
      panY: lerp(-8, 6, uAll),
      dim: 0.16,
      tint: 'rgba(38, 18, 24, 0.10)',
      subShade: 0.56,
    });

    // Soft midnight-cloud veil over the painting's original upper-left moon so ONLY our
    // procedural animated Blood Moon at (1340, 300) commands the night sky!
    ctx.save();
    const maskG = ctx.createRadialGradient(695, 225, 45, 695, 225, 235);
    maskG.addColorStop(0, 'rgba(9, 13, 22, 0.94)');
    maskG.addColorStop(0.62, 'rgba(9, 13, 22, 0.74)');
    maskG.addColorStop(1, 'rgba(9, 13, 22, 0)');
    ctx.fillStyle = maskG;
    ctx.beginPath(); ctx.arc(695, 225, 235, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 2. Victory bonfires reflecting across the marsh waters below + terrace braziers
    const timelineCurtain = sst(249.18, 249.68, t);
    const sceneVis = 1 - timelineCurtain * 0.78;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = sceneVis;

    // Distant marsh horizon victory bonfires (y ~ 595..615)
    const bonfireXs = [830, 965, 1120, 1280, 1475, 1640];
    for (let i = 0; i < bonfireXs.length; i++) {
      const bx = bonfireXs[i];
      const by = 602 + (i % 3) * 8;
      const fl = 0.75 + 0.25 * Math.sin(t * (5.2 + i * 1.1) + i * 2.1);
      const bg = ctx.createRadialGradient(bx, by, 2, bx, by, 48 * fl);
      bg.addColorStop(0, 'rgba(255, 228, 145, 0.78)');
      bg.addColorStop(0.35, 'rgba(236, 92, 26, 0.42)');
      bg.addColorStop(1, 'rgba(180, 28, 10, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(bx, by, 48 * fl, 0, Math.PI * 2); ctx.fill();

      // Shimmering reflected fire ripples on the dark marsh river below (y = 635..865)
      for (let rIdx = 0; rIdx < 7; rIdx++) {
        const ry = by + 32 + rIdx * 31;
        const rw = (38 - rIdx * 3.5) * (0.7 + 0.3 * Math.sin(t * 4.2 + i + rIdx * 1.3));
        const rx = bx + Math.sin(t * 2.5 + rIdx * 1.7 + i) * 14 - rIdx * 9;
        const ra = (0.30 - rIdx * 0.036) * fl;
        if (ra <= 0.01) continue;
        ctx.fillStyle = `rgba(245, 116, 36, ${ra.toFixed(3)})`;
        ctx.fillRect(rx - rw * 0.5, ry, rw, 3.2);
      }
    }

    // Enhanced flickering firelight aura over the terrace braziers on the left
    const brazierFl = 0.82 + 0.18 * Math.sin(t * 8.1);
    const lbg = ctx.createRadialGradient(240, 760, 12, 240, 740, 220 * brazierFl);
    lbg.addColorStop(0, 'rgba(255, 206, 108, 0.42)');
    lbg.addColorStop(0.45, 'rgba(235, 86, 24, 0.20)');
    lbg.addColorStop(1, 'rgba(160, 24, 8, 0)');
    ctx.fillStyle = lbg;
    ctx.beginPath(); ctx.arc(240, 740, 220 * brazierFl, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 3. Textured Blood Moon in upper-right night sky (Bookend echo of Act 1!)
    const moonA = sst(242.73, 243.35, t) * (1 - timelineCurtain * 0.82);
    if (moonA > 0.01) {
      ctx.save();
      ctx.globalAlpha = moonA;
      Z.drawBloodMoon(ctx, 1340, 300, 155, 0.90, t);
      ctx.restore();
    }

    // 4. Sunlit-Torchlit Mukhtara Terrace Parapet + Crimson Banners + 10 Articulated Zanj Celebrants!
    const terraceA = sst(242.85, 243.55, t) * (1 - timelineCurtain * 0.86);
    if (terraceA > 0.01) {
      ctx.save();
      ctx.globalAlpha = terraceA;

      // Warm torchlit carved sandstone terrace parapet along lower horizon (y=792..872)
      const parG = ctx.createLinearGradient(0, 790, 0, 885);
      parG.addColorStop(0, '#6B4938');
      parG.addColorStop(0.35, '#4A3128');
      parG.addColorStop(1, '#1E1418');
      ctx.fillStyle = parG;
      ctx.fillRect(0, 796, W, 92);
      // Warm torchlight stone coping rim along parapet top
      ctx.fillStyle = 'rgba(255, 198, 108, 0.56)';
      ctx.fillRect(0, 794, W, 4);
      // Battlement merlon notches along parapet
      ctx.fillStyle = '#56392C';
      ctx.strokeStyle = '#18101E';
      ctx.lineWidth = 1.6;
      for (let mx = 20; mx < W; mx += 116) {
        ctx.fillRect(mx, 780, 62, 18);
        ctx.strokeRect(mx, 780, 62, 18);
      }

      // Warm celebratory torchlight glow washing across terrace
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const twG = ctx.createLinearGradient(0, 640, 0, 860);
      twG.addColorStop(0, 'rgba(255, 154, 58, 0)');
      twG.addColorStop(0.7, 'rgba(255, 168, 72, 0.22)');
      twG.addColorStop(1, 'rgba(235, 96, 32, 0.10)');
      ctx.fillStyle = twG;
      ctx.fillRect(0, 640, W, 220);
      ctx.restore();

      drawTerraceBanner(ctx, 155, 845, 435, t * 2.4, terraceA * 0.92, true);
      drawTerraceBanner(ctx, 785, 835, 360, t * 2.7 + 1.3, terraceA * 0.84, true);

      // 10 brightly-clothed articulated Zanj celebrants cheering & raising banners/torches beneath the Blood Moon!
      const celebrants = [
        { x: 118,  y: 852, h: 146, face: 1,  banner: true,  torch: false, rIdx: 0 },
        { x: 235,  y: 846, h: 138, face: 1,  banner: false, torch: true,  rIdx: 3 },
        { x: 342,  y: 856, h: 142, face: 1,  banner: false, torch: false, spear: 0.14, rIdx: 1 },
        { x: 752,  y: 844, h: 138, face: 1,  banner: false, torch: true,  rIdx: 4 },
        { x: 878,  y: 854, h: 148, face: 1,  banner: true,  torch: false, rIdx: 0 },
        { x: 1012, y: 848, h: 140, face: -1, banner: false, torch: true,  rIdx: 3 },
        { x: 1152, y: 856, h: 144, face: -1, banner: true,  torch: false, rIdx: 1 },
        { x: 1538, y: 848, h: 142, face: -1, banner: false, torch: true,  rIdx: 2 },
        { x: 1664, y: 856, h: 148, face: -1, banner: true,  torch: false, rIdx: 0 },
        { x: 1790, y: 846, h: 138, face: -1, banner: false, torch: true,  rIdx: 3 },
      ];
      for (let i = 0; i < celebrants.length; i++) {
        const c = celebrants[i];
        Z.drawArticulatedChar(ctx, c.x, c.y, c.h, Object.assign({}, Z.POSE.cheer(t * 3.4 + i * 0.95), { face: c.face }), {
          robe: Z.FACTION_ROBES.zanj[c.rIdx % Z.FACTION_ROBES.zanj.length],
          sash: '#FFF0C2',
          turban: i % 2 === 0 ? '#FFF4DC' : '#F2D9A2',
          skin: '#CC8D5E',
          legColor: '#36211D',
          banner: !!c.banner,
          bannerColor: i % 2 === 0 ? '#E03828' : '#F2B830',
          torch: !!c.torch,
          spear: c.spear || false,
          rim: '#FFE69E',
          outline: '#140C1E',
          t,
        });
      }
      ctx.restore();
    }

    // 5. Portrait: Ali ibn Muhammad on the terrace (`242.73..249.55s`)
    const aliA = sst(242.80, 243.45, t) * (1 - timelineCurtain * 0.84);
    if (aliA > 0.01) {
      const aliShift = lerp(-18, 0, easeOut3(sst(242.80, 243.65, t)));
      Z.drawPortrait(ctx, 'ali_rebel', {
        x: 520 + aliShift,
        y: 530,
        h: 770,
        rimColor: 'rgba(235,88,32,0.42)',
        breath: t,
        alpha: aliA,
      });
    }

    // Rising celebratory bonfire embers across the terrace
    Z.drawEmbers(ctx, t, 62, {
      seed: 6012,
      windX: 74,
      speedY: 112,
      alpha: lerp(0.84, 0.48, timelineCurtain),
      yMin: 50,
      yMax: 920,
    });

    // 6. Sub-beat 6B (`246.45..249.30s`, L61): HALF-EATEN CRACKED BREAD over the Blood Moon!
    const breadIn  = sst(246.45, 247.25, t);
    const breadOut = 1 - sst(249.12, 249.58, t);
    const breadA   = breadIn * breadOut;
    if (breadA > 0.01) {
      const bx = 1340, by = 420, br = 190;
      const biteP  = lerp(0.72, 1.00, easeOut3(sst(246.45, 247.85, t)));
      const crackP = lerp(0.22, 0.85, easeOut3(sst(246.70, 248.15, t)));

      ctx.save();
      ctx.globalAlpha = breadA;

      // Subtle mystic astrological prophecy ring echoing Act 1's eclipse oracle
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(t * 0.14);
      ctx.strokeStyle = 'rgba(245, 206, 122, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(0, 0, br + 36, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(232, 74, 28, 0.40)';
      ctx.lineWidth = 1.0;
      ctx.beginPath(); ctx.arc(0, 0, br + 22, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();

      // Half-eaten & center-cracked Arab flatbread city metaphor
      Z.drawBreadCity(ctx, bx, by, br, biteP, crackP, t);

      // Glowing ember sparks drifting up from the molten crack in the bread
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sr = rng(6088);
      for (let i = 0; i < 22; i++) {
        const ph = sr() * 10;
        const prog = ((t * 0.72 + ph) % 1);
        const sx = bx + (sr() - 0.5) * 38 + Math.sin(t * 3 + ph) * 12;
        const sy = by + (sr() - 0.5) * 200 - prog * 135;
        const sa = Math.sin(prog * Math.PI) * 0.85 * breadA;
        if (sa <= 0.02) continue;
        const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, 9);
        sg.addColorStop(0, `rgba(255, 240, 190, ${sa.toFixed(3)})`);
        sg.addColorStop(0.45, `rgba(240, 92, 26, ${(sa * 0.7).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(240, 60, 12, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Understated prophecy fulfilled caption below bread (`y = 668..718`, well above 875!)
      const capA = breadA * sst(246.95, 247.55, t);
      if (capA > 0.01) {
        ctx.save();
        ctx.globalAlpha = capA;
        ctx.fillStyle = 'rgba(10, 8, 10, 0.80)';
        ctx.fillRect(bx - 210, 650, 420, 76);
        ctx.strokeStyle = 'rgba(232, 118, 42, 0.56)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx - 210, 650, 420, 76);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 24px ${FONT_SERIF}`;
        ctx.fillStyle = C.goldBright;
        ctx.fillText('神谕应验 · 面包已失其半', bx, 675);
        ctx.font = `500 16px ${FONT_SANS}`;
        ctx.fillStyle = C.parchment;
        ctx.fillText('「啃掉一半，城将毁灭」—— 巴士拉陷落', bx, 706);
        ctx.restore();
      }

      ctx.restore();
    }

    // Corner chapter header, truth stamp & Ali nameplate (for 6A + 6B, receding smoothly into 6C)
    const hdr6A = sst(242.85, 243.45, t) * (1 - timelineCurtain);
    Z.drawChapterHeader(ctx, '尾声 · 半块面包', '穆赫塔拉 · 871年9月', hdr6A);
    Z.drawTruthStamp(ctx, '史实', sst(242.85, 243.45, t));

    const card6A = sst(243.05, 243.75, t) * (1 - sst(249.00, 249.45, t));
    Z.drawNameCard(ctx, 76, 845, '阿里·伊本·穆罕默德', '赞吉之主 · 巴士拉大胜', 'zanj', card6A);

    // 7. Sub-beat 6C (`249.30..252.00s`, L62): "但这场起义，还要再打十二年"
    if (timelineCurtain > 0.01) {
      drawAct6C_TwelveYearTimeline(ctx, t, timelineCurtain);
    }
  }

  // ---- Sub-beat 6C: Dramatic Horizontal Crimson-Gold 12-Year Timeline Ribbon ----
  function drawAct6C_TwelveYearTimeline(ctx, t, curtainA) {
    // Dark brooding obsidian-crimson mist veil over the recessed terrace
    ctx.save();
    ctx.fillStyle = `rgba(6, 7, 12, ${(curtainA * 0.84).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);

    // Subtle crimson horizon glow behind the timeline ribbon
    const bgGlow = ctx.createRadialGradient(W * 0.5, 455, 40, W * 0.5, 455, 860);
    bgGlow.addColorStop(0, `rgba(175, 32, 18, ${(curtainA * 0.28).toFixed(3)})`);
    bgGlow.addColorStop(0.55, `rgba(92, 18, 12, ${(curtainA * 0.12).toFixed(3)})`);
    bgGlow.addColorStop(1, 'rgba(6, 7, 12, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 120, W, 680);

    // Corner chapter update for the 12-year coda
    Z.drawChapterHeader(ctx, '尾声 · 漫长噩梦', '871 — 883 · 十二年血战', curtainA);

    // --- GIANT STARK CENTERPIECE CALLOUT ABOVE THE RIBBON (`y = 260..365`) ---
    const titleA = curtainA * sst(249.35, 249.82, t);
    if (titleA > 0.01) {
      const titleY = lerp(16, 0, easeOut3(sst(249.35, 249.95, t)));
      ctx.save();
      ctx.globalAlpha = titleA;
      ctx.translate(0, titleY);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Giant stark serif headline (`y = 294`)
      ctx.font = `900 76px ${FONT_SERIF}`;
      const tg = ctx.createLinearGradient(0, 250, 0, 336);
      tg.addColorStop(0, '#FFF7E4');
      tg.addColorStop(0.55, '#F5D27A');
      tg.addColorStop(1, '#D86A28');
      ctx.fillStyle = tg;
      ctx.shadowColor = 'rgba(218, 42, 22, 0.78)';
      ctx.shadowBlur = 32;
      ctx.fillText('十 二 年 血 战', W * 0.5, 294);
      ctx.shadowBlur = 0;

      // Subline (`y = 356`)
      ctx.font = `600 24px ${FONT_SANS}`;
      ctx.fillStyle = C.parchment;
      ctx.fillText('871 — 883  ·  帝国的漫长噩梦', W * 0.5, 356);
      ctx.restore();
    }

    // --- HORIZONTAL CRIMSON-GOLD TIMELINE RIBBON (`x = 220..1700, y = 460`) ---
    const xStart = 220, xEnd = 1700, yLine = 460;
    // Historically proportional x-position for 871 along 869..883 (14 years total)
    const x869 = xStart;                                  // 220
    const x871 = xStart + (2 / 14) * (xEnd - xStart);     // 431.43
    const x883 = xEnd;                                    // 1700

    const ribbonA = curtainA * sst(249.38, 249.75, t);
    const sweepP = easeOut3(clamp((t - 249.55) / 1.45, 0, 1));
    const headX = lerp(x871, x883, sweepP);

    ctx.save();
    ctx.globalAlpha = ribbonA;

    // 1. Base metallic dark-gold timeline track
    ctx.strokeStyle = 'rgba(217, 164, 65, 0.25)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x869, yLine); ctx.lineTo(x883, yLine); ctx.stroke();

    // 2. Yearly engraved tick marks (869..883)
    for (let yr = 869; yr <= 883; yr++) {
      const tx = lerp(x869, x883, (yr - 869) / 14);
      const isMajor = (yr === 869 || yr === 871 || yr === 883);
      const lit = (yr <= 871) || (tx <= headX + 4);
      ctx.strokeStyle = lit
        ? (yr <= 871 ? 'rgba(245, 210, 122, 0.85)' : 'rgba(236, 86, 36, 0.85)')
        : 'rgba(162, 149, 128, 0.28)';
      ctx.lineWidth = isMajor ? 2.4 : 1.2;
      const th = isMajor ? 16 : 8;
      ctx.beginPath(); ctx.moveTo(tx, yLine - th); ctx.lineTo(tx, yLine + th); ctx.stroke();
    }

    // 3. Already-fought 869 -> 871 antique gold segment
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x869, yLine); ctx.lineTo(x871, yLine); ctx.stroke();

    // 4. Long burning 12-year crimson-gold path sweeping 871 -> 883
    if (sweepP > 0.005) {
      ctx.save();
      const fg = ctx.createLinearGradient(x871, yLine, x883, yLine);
      fg.addColorStop(0, '#E8321E');
      fg.addColorStop(0.55, '#F06A24');
      fg.addColorStop(1, '#F5C45A');
      ctx.strokeStyle = fg;
      ctx.lineWidth = 7;
      ctx.shadowColor = '#E6381C';
      ctx.shadowBlur = 22;
      ctx.beginPath(); ctx.moveTo(x871, yLine); ctx.lineTo(headX, yLine); ctx.stroke();

      // Thin hot inner filament
      ctx.strokeStyle = 'rgba(255, 240, 200, 0.88)';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(x871, yLine); ctx.lineTo(headX, yLine); ctx.stroke();
      ctx.restore();

      // Blazing comet spark head racing toward 883
      if (sweepP < 0.99) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const cg = ctx.createRadialGradient(headX, yLine, 2, headX, yLine, 44);
        cg.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
        cg.addColorStop(0.35, 'rgba(245, 98, 28, 0.65)');
        cg.addColorStop(1, 'rgba(220, 32, 14, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(headX, yLine, 44, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // 5. Span bracket above the 12-year burning stretch (`x871..x883`)
    const spanA = ribbonA * sst(250.10, 250.65, t);
    if (spanA > 0.01) {
      ctx.save();
      ctx.globalAlpha = spanA;
      const midSpan = (x871 + x883) * 0.5;
      ctx.strokeStyle = 'rgba(245, 198, 108, 0.46)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x871 + 14, 428); ctx.lineTo(midSpan - 125, 428);
      ctx.moveTo(midSpan + 125, 428); ctx.lineTo(x883 - 14, 428);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `600 18px ${FONT_SANS}`;
      ctx.fillStyle = C.goldBright;
      ctx.fillText('尚 有 十 二 年 鏖 战', midSpan, 428);
      ctx.restore();
    }

    // 6. ANCHOR NODE 1: 869 盐沼起义
    ctx.fillStyle = C.gold;
    ctx.beginPath(); ctx.arc(x869, yLine, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#07080D';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `800 28px ${FONT_SERIF}`;
    ctx.fillStyle = C.gold;
    ctx.fillText('869', x869, yLine + 24);
    ctx.font = `600 20px ${FONT_SANS}`;
    ctx.fillStyle = C.parchment;
    ctx.fillText('盐沼起义', x869, yLine + 58);

    // 7. ANCHOR NODE 2: 871 血洗巴士拉 (此刻) — BLAZING CRIMSON PULSE!
    const pulse1 = (t * 1.45) % 1;
    const pulse2 = (t * 1.45 + 0.5) % 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const pp of [pulse1, pulse2]) {
      ctx.strokeStyle = `rgba(240, 62, 34, ${((1 - pp) * 0.78).toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x871, yLine, 12 + pp * 42, 0, Math.PI * 2); ctx.stroke();
    }
    const pg = ctx.createRadialGradient(x871, yLine, 4, x871, yLine, 48);
    pg.addColorStop(0, 'rgba(255, 224, 156, 0.95)');
    pg.addColorStop(0.38, 'rgba(235, 52, 24, 0.65)');
    pg.addColorStop(1, 'rgba(200, 24, 12, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(x871, yLine, 48, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#FF4224';
    ctx.beginPath(); ctx.arc(x871, yLine, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#FFF0CC';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `900 32px ${FONT_SERIF}`;
    ctx.fillStyle = '#FF7E5A';
    ctx.fillText('871', x871, yLine + 24);
    ctx.font = `700 22px ${FONT_SERIF}`;
    ctx.fillStyle = C.ashWhite;
    ctx.fillText('血洗巴士拉', x871, yLine + 62);

    // Compact crimson `(此刻)` badge pill (`y = 556..584`, well above 875!)
    ctx.fillStyle = 'rgba(200, 40, 30, 0.90)';
    ctx.fillRect(x871 - 38, yLine + 94, 76, 26);
    ctx.strokeStyle = '#FFAD96';
    ctx.lineWidth = 1;
    ctx.strokeRect(x871 - 38, yLine + 94, 76, 26);
    ctx.textBaseline = 'middle';
    ctx.font = `700 14px ${FONT_SANS}`;
    ctx.fillStyle = '#FFF6E8';
    ctx.fillText('此 刻', x871, yLine + 107.5);

    // 8. ANCHOR NODE 3: 883 穆赫塔拉陷落 (lights up brightly as burning ribbon reaches x883)
    const endLit = sst(0.86, 1.0, sweepP);
    ctx.fillStyle = endLit > 0.2 ? '#F5D27A' : '#584B3C';
    ctx.beginPath(); ctx.arc(x883, yLine, 9 + endLit * 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = endLit > 0.2 ? '#E03422' : '#2A231B';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    if (endLit > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const eg = ctx.createRadialGradient(x883, yLine, 3, x883, yLine, 42 * endLit);
      eg.addColorStop(0, `rgba(255, 224, 138, ${(0.82 * endLit).toFixed(3)})`);
      eg.addColorStop(0.5, `rgba(232, 74, 24, ${(0.38 * endLit).toFixed(3)})`);
      eg.addColorStop(1, 'rgba(200, 32, 12, 0)');
      ctx.fillStyle = eg;
      ctx.beginPath(); ctx.arc(x883, yLine, 42 * endLit, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `800 30px ${FONT_SERIF}`;
    ctx.fillStyle = endLit > 0.2 ? C.goldBright : C.muted;
    ctx.fillText('883', x883, yLine + 24);
    ctx.font = `700 21px ${FONT_SERIF}`;
    ctx.fillStyle = endLit > 0.2 ? C.ashWhite : C.muted;
    ctx.fillText('穆赫塔拉陷落', x883, yLine + 60);

    // 9. Lower historical tension footer (`y = 668`, well above 875!)
    const footA = curtainA * sst(250.35, 250.95, t);
    if (footA > 0.01) {
      ctx.save();
      ctx.globalAlpha = footA * 0.85;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `500 19px ${FONT_SERIF}`;
      ctx.fillStyle = C.muted;
      ctx.fillText('阿拔斯帝国南部重镇失陷  ·  下伊拉克全面沦入战火', W * 0.5, 668);
      ctx.restore();
    }

    ctx.restore(); // end ribbonA
    ctx.restore(); // end curtain save
  }

  // ===========================================================================
  // 3. EPILOGUE (`TL.cues.epilogue_start .. TL.total`, default 291.17..296.60s)
  //    Obsidian canvas + smoldering bg_burning (0.22) at bottom + golden embers
  //    Strictly centered y = 260..760, dignified fade to black over final 0.9s
  // ===========================================================================
  function drawEpilogue(ctx, t, TL) {
    const epiStart = (TL && TL.cues && TL.cues.epilogue_start) || 291.1667;
    const totalT   = (TL && TL.total) || 296.60;
    const epiDur   = Math.max(2.0, totalT - epiStart);
    const dt       = t - epiStart;
    const u        = clamp(dt / epiDur, 0, 1);

    // Dignified fade to obsidian black over final 0.9s (totalT - 0.90 .. totalT)
    const endFade = 1 - sst(totalT - 0.90, totalT, t);

    // 1. Rich dark charcoal-obsidian canvas
    ctx.fillStyle = '#06070B';
    ctx.fillRect(0, 0, W, H);

    // 2. Faint smoldering bg_burning (`alpha = 0.22`) emerging softly at bottom
    ctx.save();
    Z.drawBgCover(ctx, 'bg_burning', {
      zoom: lerp(1.04, 1.075, u),
      panX: lerp(10, -14, u),
      panY: 42,
      alpha: 0.22 * endFade,
      dim: 0,
      subShade: 0,
    });
    // Vertical obsidian gradient hiding upper bg_burning so bottom gently smolders
    const bgMask = ctx.createLinearGradient(0, 0, 0, H);
    bgMask.addColorStop(0.00, 'rgba(6, 7, 11, 1.00)');
    bgMask.addColorStop(0.48, 'rgba(6, 7, 11, 0.94)');
    bgMask.addColorStop(0.76, 'rgba(6, 7, 11, 0.56)');
    bgMask.addColorStop(1.00, 'rgba(6, 7, 11, 0.34)');
    ctx.fillStyle = bgMask;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // Subtle warm ember glow pooling softly behind the end-card typography
    ctx.save();
    ctx.globalAlpha = endFade;
    const cg = ctx.createRadialGradient(W * 0.5, 430, 30, W * 0.5, 450, 640);
    cg.addColorStop(0, 'rgba(186, 98, 32, 0.14)');
    cg.addColorStop(0.55, 'rgba(110, 34, 18, 0.06)');
    cg.addColorStop(1, 'rgba(6, 7, 11, 0)');
    ctx.fillStyle = cg;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();

    // 3. Soft drifting golden embers
    Z.drawEmbers(ctx, t, 54, {
      seed: 8830,
      windX: 28,
      speedY: 54,
      alpha: 0.62 * endFade,
      yMin: 120,
      yMax: 1060,
      colA: [255, 224, 140],
      colB: [217, 134, 46],
    });

    // 4. Delicate museum architectural hairline frame corners (`y = 215..735`)
    const frameA = sst(0.18, 0.98, dt) * endFade;
    if (frameA > 0.01) {
      ctx.save();
      ctx.globalAlpha = frameA * 0.42;
      const fx = 280, fy = 215, fw = 1360, fh = 520, cl = 34;
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1.2;
      const corners = [
        [fx, fy, 1, 1],
        [fx + fw, fy, -1, 1],
        [fx, fy + fh, 1, -1],
        [fx + fw, fy + fh, -1, -1],
      ];
      for (const [kx, ky, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(kx + dx * cl, ky);
        ctx.lineTo(kx, ky);
        ctx.lineTo(kx, ky + dy * cl);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5. Crisp Centered Museum Typography (`y = 260..760`)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top miniature diamond crest (`y = 268`)
    const eyeA = sst(0.23, 0.93, dt) * endFade;
    if (eyeA > 0.01) {
      ctx.save();
      ctx.globalAlpha = eyeA;
      ctx.fillStyle = C.crimson;
      ctx.translate(W * 0.5, 266);
      ctx.rotate(Math.PI * 0.25);
      ctx.fillRect(-5, -5, 10, 10);
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.restore();

      // Eyebrow (`y = 300`)
      ctx.save();
      ctx.globalAlpha = eyeA;
      ctx.font = `600 22px ${FONT_SANS}`;
      ctx.fillStyle = C.gold;
      ctx.fillText('历 史 战 线 纪 录 片  ·  赞 吉 之 主', W * 0.5, 300);
      ctx.restore();
    }

    // Main Card (`y = 400`, 72px bold FONT_SERIF, antique gold)
    const mainA = sst(0.43, 1.23, dt) * endFade;
    if (mainA > 0.01) {
      const mOff = lerp(12, 0, easeOut3(sst(0.43, 1.33, dt)));
      ctx.save();
      ctx.globalAlpha = mainA;
      ctx.font = `900 72px ${FONT_SERIF}`;
      const mg = ctx.createLinearGradient(0, 360, 0, 440);
      mg.addColorStop(0, '#FCF0CC');
      mg.addColorStop(0.52, '#E5B856');
      mg.addColorStop(1, '#B8812A');
      ctx.fillStyle = mg;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.90)';
      ctx.shadowBlur = 24;
      ctx.fillText('第三集 · 血洗巴士拉 · 完', W * 0.5, 400 + mOff);
      ctx.restore();
    }

    // Thin animated expanding crimson-gold rule (`y = 470`)
    const ruleP = easeOut3(clamp((dt - 0.68) / 1.15, 0, 1));
    if (ruleP > 0.01 && endFade > 0.01) {
      ctx.save();
      ctx.globalAlpha = endFade;
      const rw = 740 * ruleP;
      const rg = ctx.createLinearGradient(W * 0.5 - rw * 0.5, 470, W * 0.5 + rw * 0.5, 470);
      rg.addColorStop(0, 'rgba(217, 164, 65, 0)');
      rg.addColorStop(0.22, 'rgba(200, 40, 30, 0.82)');
      rg.addColorStop(0.50, 'rgba(245, 210, 122, 0.96)');
      rg.addColorStop(0.78, 'rgba(200, 40, 30, 0.82)');
      rg.addColorStop(1, 'rgba(217, 164, 65, 0)');
      ctx.strokeStyle = rg;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - rw * 0.5, 470);
      ctx.lineTo(W * 0.5 + rw * 0.5, 470);
      ctx.stroke();

      // Small glowing crimson diamond in rule center
      ctx.fillStyle = '#E03422';
      ctx.translate(W * 0.5, 470);
      ctx.rotate(Math.PI * 0.25);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }

    // Next episode teaser box (`y = 525`)
    const teasA = sst(1.08, 1.88, dt) * endFade;
    if (teasA > 0.01) {
      const tbw = 570, tbh = 62;
      const tbx = W * 0.5 - tbw * 0.5, tby = 525 - tbh * 0.5;
      ctx.save();
      ctx.globalAlpha = teasA;

      const tbg = ctx.createLinearGradient(tbx, tby, tbx + tbw, tby);
      tbg.addColorStop(0, 'rgba(20, 12, 12, 0.82)');
      tbg.addColorStop(0.5, 'rgba(30, 16, 14, 0.88)');
      tbg.addColorStop(1, 'rgba(20, 12, 12, 0.82)');
      ctx.fillStyle = tbg;
      ctx.fillRect(tbx, tby, tbw, tbh);

      ctx.strokeStyle = 'rgba(217, 164, 65, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(tbx, tby, tbw, tbh);

      // Left & right crimson accent bars
      ctx.fillStyle = C.crimson;
      ctx.fillRect(tbx, tby, 4, tbh);
      ctx.fillRect(tbx + tbw - 4, tby, 4, tbh);

      ctx.font = `700 26px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.fillText('下一集预告：第四集 · 兵临巴格达', W * 0.5, 526);
      ctx.restore();
    }

    // Source credit (`y = 635`, 18px muted parchment)
    const credA = sst(1.48, 2.28, dt) * endFade;
    if (credA > 0.01) {
      ctx.save();
      ctx.globalAlpha = credA;
      ctx.font = `500 18px ${FONT_SANS}`;
      ctx.fillStyle = C.muted;
      ctx.fillText(
        '主要史料依据：塔巴里《历代先知与帝王史》卷三十六 · 亚历山大·波波维奇《伊拉克黑奴起义》',
        W * 0.5, 635
      );

      // Subtle museum archival colophon (`y = 682`)
      ctx.font = `500 13px ${FONT_SANS}`;
      ctx.fillStyle = 'rgba(217, 164, 65, 0.48)';
      ctx.fillText('HISTORY FRONTLINE DOCUMENTARY  ·  AD 871 BASRA', W * 0.5, 682);
      ctx.restore();
    }

    ctx.restore();

    // Final obsidian veil ensuring pristine fade-out over final 0.9s
    if (endFade < 0.999) {
      ctx.fillStyle = `rgba(4, 5, 8, ${(1 - endFade).toFixed(4)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  // Export on window
  global.drawAct5 = drawAct5;
  global.drawAct6 = drawAct6;
  global.drawEpilogue = drawEpilogue;
})(window);
