/* ============================================================================
 * 《赞吉之主》第三集《血洗巴士拉》 — 历史评述终章动画 (scene_eval.js)
 * 导出：window.drawEvaluation(ctx, t, TL)
 * 时间段：252.10s .. 286.37s (34.27s · 三幕连贯史诗动画)
 *   Part 1 (252.10..268.43s): 奴隶追求自由的伟大胜利 · 世界中央新月沃土的明珠
 *   Part 2 (268.43..280.30s): 胜利的另一面 · 双屏史诗对照与摇晃天平（复仇与劫火）
 *   Part 3 (280.30..286.37s): 自由的烈火 · 铁链慢镜崩断与河岸流民
 * 1920x1080 @ 30fps · 100% 确定性渲染 · Opus 5.5 高明度高可读美学 · 严守 y <= 865 字幕安全区
 * ============================================================================ */
(function(global) {
  'use strict';

  const Z = global.Z3;
  const W = Z.W, H = Z.H, C = Z.C;
  const {
    FONT_SERIF, FONT_SANS,
    ROBES, FACTION_ROBES, POSE,
    clamp, lerp, sst, easeOut3, easeIn3, easeInOut3, easeOutBack, rng, hash,
  } = Z;

  // ===========================================================================
  // 0. PRECOMPUTED DETERMINISTIC ROSTERS & PARTICLES (100% deterministic Z3.rng)
  // ===========================================================================

  // Part 1: 32 richly-colored depth-sorted Zanj freedmen surging on Basra plaza
  const P1_CROWD = (function buildP1Crowd() {
    const r = rng(8710701);
    const palette = [
      '#E03A2C', '#F2A832', '#FAF0DC', '#2EC4B6', '#E86C2C',
      '#F4C96B', '#C9382E', '#4A90E2', '#D95D39', '#F2E2C4',
    ];
    const skins = ['#8C5532', '#6E3E22', '#A86D44', '#5A321B', '#C2875A'];
    const turbans = ['#FAF0DC', '#FFE29A', '#E8C58E', '#F2D49B', '#E86B4A'];
    const sashes = ['#FFE08A', '#FAF0DC', '#E03828', '#2EC4B6'];
    const list = [];

    // Back tier (14 freedmen, y=714..750, height=88..118)
    for (let i = 0; i < 14; i++) {
      const x = 95 + (i / 13) * 1730 + (r() - 0.5) * 58;
      const y = 716 + r() * 34;
      const h = lerp(88, 118, (y - 716) / 34);
      const mode = r() < 0.52 ? 'cheer' : (r() < 0.80 ? 'march' : 'run');
      list.push({
        tier: 0, x, y, h, mode,
        face: x < 960 ? 1 : (r() < 0.72 ? -1 : 1),
        speed: (mode === 'cheer' ? 3 : 10) * (0.7 + r() * 0.6),
        ph: r() * 6.283,
        robe: palette[Math.floor(r() * palette.length)],
        skin: skins[Math.floor(r() * skins.length)],
        turban: turbans[Math.floor(r() * turbans.length)],
        sash: sashes[Math.floor(r() * sashes.length)],
        spear: r() < 0.42 ? (0.04 + r() * 0.12) : false,
        banner: (i === 3 || i === 10),
        bannerColor: i === 3 ? '#E03828' : '#F2B438',
      });
    }

    // Mid tier (12 freedmen, y=762..824, height=136..178)
    const midXs = [150, 290, 560, 685, 835, 975, 1125, 1265, 1410, 1555, 1690, 1815];
    for (let i = 0; i < midXs.length; i++) {
      const x = midXs[i] + (r() - 0.5) * 32;
      const y = 764 + r() * 58;
      const h = lerp(136, 178, (y - 764) / 58);
      const isBanner = (i === 2 || i === 6 || i === 9);
      const mode = isBanner ? 'march' : (r() < 0.60 ? 'cheer' : 'march');
      list.push({
        tier: 1, x, y, h, mode,
        face: i < 5 ? 1 : (i > 7 ? -1 : (r() < 0.5 ? 1 : -1)),
        speed: mode === 'cheer' ? 4 : 12,
        ph: r() * 6.283,
        robe: palette[(i * 3 + Math.floor(r() * 3)) % palette.length],
        skin: skins[Math.floor(r() * skins.length)],
        turban: turbans[Math.floor(r() * turbans.length)],
        sash: sashes[Math.floor(r() * sashes.length)],
        spear: !isBanner && r() < 0.36 ? 0.08 : false,
        banner: isBanner,
        bannerColor: i === 6 ? '#F2B438' : '#E03828',
      });
    }

    // Foreground framing tier (4 side heroes; 2 central chain-snappers drawn explicitly!)
    const fgSpecs = [
      { x: 185,  y: 882, h: 222, mode: 'cheer', face: 1,  robe: '#2EC4B6', skin: '#7A482A', turban: '#FAF0DC', sash: '#FFE08A', banner: true,  bannerColor: '#E03828', spear: false },
      { x: 515,  y: 874, h: 212, mode: 'cheer', face: 1,  robe: '#F2C14E', skin: '#62361C', turban: '#FAF0DC', sash: '#D9362C', banner: false, spear: 0.10 },
      { x: 1410, y: 876, h: 214, mode: 'cheer', face: -1, robe: '#FAF0DC', skin: '#8C5532', turban: '#FFE08A', sash: '#E03828', banner: false, spear: 0.08 },
      { x: 1715, y: 886, h: 228, mode: 'cheer', face: -1, robe: '#E04338', skin: '#6E3E22', turban: '#FAF0DC', sash: '#FFE08A', banner: true,  bannerColor: '#E03828', spear: false },
    ];
    for (let i = 0; i < fgSpecs.length; i++) {
      list.push(Object.assign({ tier: 2, speed: 3, ph: i * 1.45 + 0.4 }, fgSpecs[i]));
    }

    list.sort((a, b) => a.y - b.y);
    return list;
  })();

  // Part 1: Deterministic burst sparks when hero freedmen snap chains at 253.5s & 255.2s
  const P1_CHAIN_BURSTS = [253.50, 255.20].map((snapT, idx) => {
    const r = rng(8710720 + idx * 77);
    const sparks = [];
    for (let i = 0; i < 34; i++) {
      const ang = r() * Math.PI * 2;
      const spd = 95 + r() * 320;
      sparks.push({
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        grav: 260 + r() * 190,
        sz: 2.2 + r() * 4.2,
        isLink: i < 6,
        rotSpd: (r() - 0.5) * 14,
        life: 0.85 + r() * 0.95,
      });
    }
    return { snapT, sparks };
  });

  // Part 2 Left: 11 vibrant celebrating Zanj freedmen on sunlit liberation boulevard
  const P2_LEFT_CROWD = (function buildP2Left() {
    const r = rng(8710731);
    const robes = ['#E03A2C', '#F2A832', '#FAF0DC', '#2EC4B6', '#F4C96B', '#D95D39'];
    const skins = ['#8C5532', '#6E3E22', '#A86D44', '#5A321B'];
    const specs = [
      { x: 115, y: 718, h: 108, mode: 'march', face: 1, banner: false, spear: 0.08 },
      { x: 245, y: 724, h: 112, mode: 'cheer', face: 1, banner: true,  bannerColor: '#E03828' },
      { x: 430, y: 716, h: 106, mode: 'cheer', face: 1, banner: false, spear: 0.06 },
      { x: 585, y: 728, h: 116, mode: 'march', face: 1, banner: true,  bannerColor: '#F2B438' },
      { x: 755, y: 722, h: 110, mode: 'cheer', face: -1, banner: false, spear: 0.10 },
      { x: 865, y: 734, h: 120, mode: 'march', face: -1, banner: false, spear: 0.06 },
      { x: 155, y: 795, h: 156, mode: 'cheer', face: 1, banner: true,  bannerColor: '#E03828' },
      { x: 380, y: 812, h: 168, mode: 'cheer', face: 1, banner: false, spear: false, heroChain: true },
      { x: 640, y: 805, h: 162, mode: 'march', face: 1, banner: true,  bannerColor: '#E03828' },
      { x: 830, y: 825, h: 174, mode: 'cheer', face: -1, banner: false, spear: 0.08 },
      { x: 210, y: 878, h: 205, mode: 'cheer', face: 1, banner: false, spear: false, heroChain: true },
    ];
    return specs.map((sp, i) => Object.assign({
      ph: r() * 6.283,
      robe: robes[i % robes.length],
      skin: skins[i % skins.length],
      turban: i % 3 === 0 ? '#FFE29A' : '#FAF0DC',
      sash: i % 2 === 0 ? '#FFE08A' : '#FAF0DC',
    }, sp)).sort((a, b) => a.y - b.y);
  })();

  // Part 2 Right: 19 vividly colored animated raiders, defenders & fleeing Basra civilians
  const P2_RIGHT_CROWD = (function buildP2Right() {
    const r = rng(8710741);
    const list = [
      // Back bazaar arcade layer (y=708..748, h=106..132)
      { role: 'raider',   x: 1055, y: 716, h: 114, face: 1,  mode: 'clash', robe: '#D9362C', skin: '#7A482A', turban: '#F5E4BE', torch: true },
      { role: 'defender', x: 1140, y: 718, h: 114, face: -1, mode: 'clash', robe: '#4A90E2', skin: '#C89266', helm: true, turban: '#C8D8E8', sword: true },
      { role: 'civilian', x: 1295, y: 714, h: 110, face: 1,  mode: 'flee',  robe: '#F2E2C4', skin: '#D49E70', turban: '#FAF0DC', bundle: true },
      { role: 'civilian', x: 1410, y: 724, h: 118, face: 1,  mode: 'flee',  robe: '#2EC4B6', skin: '#C89062', turban: '#FFF2D6', bundle: true },
      { role: 'raider',   x: 1525, y: 720, h: 116, face: 1,  mode: 'run',   robe: '#E8762C', skin: '#6E3E22', turban: '#FFE08A', torch: true },
      { role: 'civilian', x: 1655, y: 716, h: 112, face: 1,  mode: 'flee',  robe: '#6688D8', skin: '#CFA074', turban: '#F6E8CC', bundle: true },
      { role: 'raider',   x: 1790, y: 728, h: 122, face: -1, mode: 'clash', robe: '#C93428', skin: '#855030', turban: '#E8C58E', sword: true },

      // Mid bazaar combat & flight layer (y=768..826, h=144..182)
      { role: 'raider',   x: 1068, y: 782, h: 156, face: 1,  mode: 'clash', robe: '#E03828', skin: '#6B3D22', turban: '#FFE08A', sword: true, clashPair: 0 },
      { role: 'defender', x: 1188, y: 784, h: 156, face: -1, mode: 'clash', robe: '#3E7FD8', skin: '#C89468', helm: true, turban: '#D4E0EE', sword: true, clashPair: 0 },
      { role: 'raider',   x: 1325, y: 774, h: 148, face: 1,  mode: 'run',   robe: '#F29A32', skin: '#7C492B', turban: '#FAF0DC', torch: true },
      { role: 'civilian', x: 1445, y: 794, h: 162, face: 1,  mode: 'flee',  robe: '#FAF0DC', skin: '#D8A274', turban: '#FFE6A8', bundle: true },
      { role: 'civilian', x: 1575, y: 786, h: 154, face: 1,  mode: 'flee',  robe: '#2EC4B6', skin: '#CA9468', turban: '#FAF0DC', bundle: true },
      { role: 'raider',   x: 1695, y: 808, h: 168, face: -1, mode: 'clash', robe: '#C83228', skin: '#65381E', helm: true, turban: '#B8C4D4', torch: true, clashPair: 1 },
      { role: 'defender', x: 1810, y: 810, h: 166, face: -1, mode: 'flee',  robe: '#588EE0', skin: '#C9966C', helm: true, turban: '#DCE6F2', spear: 0.25 },

      // Foreground dramatic focus layer (y=848..892, h=192..218)
      { role: 'raider',   x: 1095, y: 868, h: 204, face: 1,  mode: 'clash', robe: '#D93426', skin: '#6E3E22', turban: '#F5E4BE', sword: true, clashPair: 2 },
      { role: 'raider',   x: 1270, y: 862, h: 196, face: 1,  mode: 'clash', robe: '#E88B2E', skin: '#865232', turban: '#FAF0DC', torch: true },
      { role: 'civilian', x: 1435, y: 882, h: 210, face: 1,  mode: 'flee',  robe: '#F6E8CC', skin: '#D6A072', turban: '#FFE29A', bundle: true },
      { role: 'civilian', x: 1620, y: 874, h: 202, face: 1,  mode: 'flee',  robe: '#4E7AD6', skin: '#CC986C', turban: '#FAF0DC', bundle: true },
      { role: 'civilian', x: 1805, y: 886, h: 208, face: 1,  mode: 'flee',  robe: '#2EC4B6', skin: '#D29C70', turban: '#FAF0DC', bundle: true },
    ];
    return list.map((c, i) => Object.assign({
      ph: r() * 6.283,
      speed: c.mode === 'flee' ? (24 + r() * 14) : (c.mode === 'run' ? 20 : 6),
      sash: c.role === 'raider' ? '#FFE08A' : (c.role === 'defender' ? '#DCE8F8' : '#E59A4A'),
    }, c)).sort((a, b) => a.y - b.y);
  })();

  // Part 2 Right: 45 scattered gleaming gold dinar coins around looted brass chests
  const P2_COINS = (function buildCoins() {
    const r = rng(8710755);
    const chests = [
      { cx: 1175, cy: 842 },
      { cx: 1515, cy: 868 },
      { cx: 1745, cy: 822 },
    ];
    const coins = [];
    for (let i = 0; i < 45; i++) {
      const ch = chests[i % chests.length];
      const ang = r() * Math.PI * 2;
      const dist = 18 + r() * 98;
      coins.push({
        x: ch.cx + Math.cos(ang) * dist,
        y: ch.cy + 14 + Math.sin(ang) * dist * 0.34,
        rx: 4.5 + r() * 3.5,
        ry: 2.3 + r() * 1.8,
        ph: r() * 6.283,
        glint: r() > 0.55,
      });
    }
    return { chests, coins };
  })();

  // Part 3: 17 brightly-robed Basra refugee families (adults + children!) along sunlit embankment
  const P3_REFUGEES = (function buildRefugees() {
    const r = rng(8710766);
    const families = [
      // Back lane along parapet (y=778..805)
      { x: 140,  y: 786, h: 132, robe: '#F4E4C4', turban: '#FFE29A', bundle: true,  carry: false },
      { x: 220,  y: 792, h: 92,  robe: '#2EC4B6', turban: '#FAF0DC', bundle: false, carry: false, child: true },
      { x: 425,  y: 782, h: 136, robe: '#5B8CE0', turban: '#F5E8CE', bundle: true,  carry: true },
      { x: 520,  y: 790, h: 128, robe: '#E8A84C', turban: '#FAF0DC', bundle: true,  carry: false },
      { x: 760,  y: 784, h: 134, robe: '#D96B7E', turban: '#FFF0D4', bundle: true,  carry: false },
      { x: 842,  y: 794, h: 90,  robe: '#F4C96B', turban: '#FAF0DC', bundle: false, carry: false, child: true },
      { x: 1090, y: 788, h: 138, robe: '#2EC4B6', turban: '#FFE4A2', bundle: true,  carry: true },
      { x: 1205, y: 784, h: 132, robe: '#F2E2C4', turban: '#E8C58E', bundle: true,  carry: false },
      { x: 1445, y: 792, h: 136, robe: '#D97B48', turban: '#FAF0DC', bundle: true,  carry: false },
      { x: 1530, y: 796, h: 94,  robe: '#6A9CE8', turban: '#FFF2D6', bundle: false, carry: false, child: true },
      { x: 1715, y: 786, h: 134, robe: '#F4C96B', turban: '#FAF0DC', bundle: true,  carry: false },
      // Foreground embankment lane (y=838..878)
      { x: 310,  y: 856, h: 184, robe: '#FAF0DC', turban: '#FFE08A', bundle: true,  carry: true },
      { x: 398,  y: 866, h: 118, robe: '#E8964A', turban: '#FAF0DC', bundle: false, carry: false, child: true },
      { x: 655,  y: 862, h: 188, robe: '#2EC4B6', turban: '#FAF0DC', bundle: true,  carry: false },
      { x: 965,  y: 868, h: 192, robe: '#4E82D6', turban: '#FFE4A2', bundle: true,  carry: true },
      { x: 1068, y: 874, h: 120, robe: '#F4C96B', turban: '#FAF0DC', bundle: false, carry: false, child: true },
      { x: 1345, y: 858, h: 186, robe: '#D96B7E', turban: '#FAF0DC', bundle: true,  carry: false },
      { x: 1620, y: 864, h: 190, robe: '#F2E2C4', turban: '#E8B85C', bundle: true,  carry: true },
    ];
    const skins = ['#D8A274', '#C99062', '#B87C50', '#DEAE82'];
    return families.map((f, i) => Object.assign({
      skin: skins[i % skins.length],
      sash: i % 2 === 0 ? '#FFE08A' : '#E87A4A',
      ph: r() * 6.283,
      spd: f.child ? 14 : (12 + r() * 5),
      face: 1,
    }, f)).sort((a, b) => a.y - b.y);
  })();

  // Part 3: Slow-motion shattering chain fragments & incandescent ember rain (`280.8..286.3s`)
  const P3_SHARDS = (function buildShards() {
    const r = rng(8710788);
    const shards = [];
    // 36 molten iron chain link chunks tumbling slowly downward
    for (let i = 0; i < 36; i++) {
      const side = (i % 2 === 0 ? -1 : 1);
      const spread = (r() * 0.85 + 0.15) * side;
      shards.push({
        x0: 960 + (r() - 0.5) * 160,
        y0: 392 + (r() - 0.5) * 36,
        vx: spread * (60 + r() * 240),
        vy: -135 + r() * 145,
        grav: 92 + r() * 88,
        w: 14 + r() * 26,
        h: 7 + r() * 11,
        rot0: r() * 6.283,
        rotSpd: (r() - 0.5) * 4.8,
        delay: r() * 0.32,
        isRingHalf: i < 14,
      });
    }
    // 85 glowing incandescent sparks raining outward and downward
    const sparks = [];
    for (let i = 0; i < 85; i++) {
      const ang = (r() - 0.5) * Math.PI * 1.85 - Math.PI * 0.1;
      const spd = 75 + r() * 340;
      sparks.push({
        x0: 960 + (r() - 0.5) * 110,
        y0: 392 + (r() - 0.5) * 28,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        grav: 80 + r() * 110,
        sz: 1.8 + r() * 4.2,
        delay: r() * 0.38,
        hot: r(),
        ph: r() * 6.283,
      });
    }
    return { shards, sparks };
  })();

  // ===========================================================================
  // 1. SHARED OPUS 5.5 VISUAL HELPERS (Skyline, Sun Rays, Chains, Badges, Palms)
  // ===========================================================================

  // Compute exact world hand coordinates of Z3.drawArticulatedChar for perfect chain-to-hand lock
  function getCheerHands(x, y, h, face, ph) {
    const p = POSE.cheer(ph);
    const lean = p.lean || 0;
    const hipX = 0, hipY = -0.46 * h - (p.bob || 0) * h;
    const spX = Math.sin(lean), spY = -Math.cos(lean);
    const prX = Math.cos(lean), prY = Math.sin(lean);
    const shX = hipX + spX * 0.36 * h, shY = hipY + spY * 0.36 * h;
    const AL = 0.185 * h;
    const shB = [shX - prX * 0.03 * h, shY - prY * 0.03 * h];
    const shF = [shX + prX * 0.03 * h, shY + prY * 0.03 * h];
    const armEnd = (o, q) => {
      const ex = o[0] + Math.sin(q[0]) * AL, ey = o[1] + Math.cos(q[0]) * AL;
      return [ex + Math.sin(q[0] + q[1]) * AL, ey + Math.cos(q[0] + q[1]) * AL];
    };
    const hB = armEnd(shB, p.armB);
    const hF = armEnd(shF, p.armF);
    return {
      left:  [x + hB[0] * face, y + hB[1]],
      right: [x + hF[0] * face, y + hF[1]],
    };
  }

  // Draw a crisp forged iron chain link between two points or at center/angle
  function drawChainLink(ctx, cx, cy, rx, ry, ang, hotness = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    // Dark outline for instant figure-ground contrast
    ctx.strokeStyle = '#180E20';
    ctx.lineWidth = ry * 0.95 + 3.4;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();

    // Forged metallic body heated to molten orange-gold when hotness > 0
    const rCol = Math.round(lerp(82, 255, hotness));
    const gCol = Math.round(lerp(72, 168, hotness));
    const bCol = Math.round(lerp(94, 62, hotness));
    ctx.strokeStyle = `rgb(${rCol},${gCol},${bCol})`;
    ctx.lineWidth = ry * 0.85;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();

    // Bright specular golden rim highlight
    ctx.strokeStyle = hotness > 0.35 ? '#FFF4C8' : '#FFE4A6';
    ctx.lineWidth = Math.max(1.4, ry * 0.28);
    ctx.beginPath(); ctx.ellipse(0, -ry * 0.22, rx * 0.78, ry * 0.55, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.restore();
  }

  // Draw snapping overhead iron chains + incandescent spark burst for a hero freedman
  function drawHeroChainSnap(ctx, x, y, h, face, ph, t, snapT, burstIdx) {
    const hands = getCheerHands(x, y, h, face, ph);
    const lx = hands.left[0], ly = hands.left[1];
    const rx = hands.right[0], ry = hands.right[1];
    const mx = (lx + rx) * 0.5, my = (ly + ry) * 0.5 - 10;

    if (t < snapT) {
      // Straining glowing chain stretched tightly between raised fists
      const strain = sst(snapT - 1.1, snapT, t);
      const vib = strain * Math.sin(t * 58) * 3.5;
      const steps = 7;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = lerp(lx, rx, u);
        const py = lerp(ly, ry, u) - Math.sin(u * Math.PI) * (10 - strain * 8) + vib * Math.sin(u * Math.PI);
        const ang = Math.atan2(ry - ly, rx - lx) + (i % 2 === 0 ? 0.12 : -0.12);
        const hot = strain * (1 - Math.abs(u - 0.5) * 1.8);
        drawChainLink(ctx, px, py, 9.5, 4.8, ang, clamp(hot, 0, 1));
      }
      // Stress glow at center link right before breaking
      if (strain > 0.25) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const sg = ctx.createRadialGradient(mx, my, 2, mx, my, 38 * strain);
        sg.addColorStop(0, `rgba(255,248,210,${(0.95 * strain).toFixed(3)})`);
        sg.addColorStop(0.45, `rgba(255,156,52,${(0.60 * strain).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(255,90,20,0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(mx, my, 38 * strain, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    } else {
      // Dangling broken chain halves swinging freely from both raised wrists!
      const dt = t - snapT;
      const swing = Math.sin(t * 5.2 + burstIdx) * 0.28 + Math.exp(-dt * 2.4) * 0.7;
      for (const [hx, hy, side] of [[lx, ly, -1], [rx, ry, 1]]) {
        for (let k = 0; k < 3; k++) {
          const dist = 12 + k * 14;
          const ang = Math.PI * 0.5 + side * (0.35 + swing * 0.5);
          const cx = hx + Math.cos(ang) * dist;
          const cy = hy + Math.sin(ang) * dist;
          const hot = clamp(1 - dt * 0.65, 0, 1) * (k === 2 ? 0.9 : 0.35);
          drawChainLink(ctx, cx, cy, 8.5, 4.2, ang + 0.2, hot);
        }
      }

      // Incandescent shockwave + flying gold spark burst!
      if (dt < 1.85) {
        const ringP = clamp(dt / 0.55, 0, 1);
        if (ringP < 1) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const flash = ctx.createRadialGradient(mx, my, 4, mx, my, 125 * easeOut3(ringP));
          flash.addColorStop(0, `rgba(255,252,226,${((1 - ringP) * 0.92).toFixed(3)})`);
          flash.addColorStop(0.45, `rgba(255,190,72,${((1 - ringP) * 0.52).toFixed(3)})`);
          flash.addColorStop(1, 'rgba(255,120,30,0)');
          ctx.fillStyle = flash;
          ctx.beginPath(); ctx.arc(mx, my, 125 * easeOut3(ringP), 0, Math.PI * 2); ctx.fill();

          ctx.strokeStyle = `rgba(255,232,148,${((1 - ringP) * 0.85).toFixed(3)})`;
          ctx.lineWidth = 3.2 * (1 - ringP) + 1;
          ctx.beginPath(); ctx.arc(mx, my, 18 + 118 * easeOut3(ringP), 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }

        const burst = P1_CHAIN_BURSTS[burstIdx % P1_CHAIN_BURSTS.length];
        ctx.save();
        for (const sp of burst.sparks) {
          if (dt > sp.life) continue;
          const a = 1 - dt / sp.life;
          const sx = mx + sp.vx * dt;
          const sy = my + sp.vy * dt + 0.5 * sp.grav * dt * dt;
          if (sp.isLink) {
            ctx.globalAlpha = a;
            drawChainLink(ctx, sx, sy, 7.5, 3.8, sp.rotSpd * dt, clamp(a * 1.2, 0, 1));
          } else {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = `rgba(255,226,120,${(a * 0.92).toFixed(3)})`;
            ctx.lineWidth = sp.sz * 0.75;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx - sp.vx * 0.04, sy - (sp.vy + sp.grav * dt) * 0.04);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      }
    }
  }

  // Draw a sunlit warm-plum Abbasid Basra Skyline with golden sunlit edges (`#FFE08A`)
  function drawBasraDawnSkyline(ctx, hz, t, opts = {}) {
    const bodyMain = opts.bodyMain || '#48325C';
    const bodyFar  = opts.bodyFar  || '#644478';
    const bodyNear = opts.bodyNear || '#38254A';
    const rimCol   = opts.rimCol   || '#FFE08A';
    const xMin = opts.xMin !== undefined ? opts.xMin : 0;
    const xMax = opts.xMax !== undefined ? opts.xMax : W;

    ctx.save();
    // 1. Far soft lavender-ochre skyline silhouette
    ctx.fillStyle = bodyFar;
    ctx.beginPath();
    ctx.moveTo(xMin, hz);
    const farPts = [
      [0, 56], [120, 62], [170, 96], [235, 96], [260, 66], [390, 66], [420, 112],
      [485, 112], [515, 72], [655, 76], [710, 128], [805, 128], [840, 84],
      [1080, 84], [1120, 124], [1215, 124], [1255, 74], [1395, 78], [1445, 116],
      [1520, 116], [1560, 68], [1695, 72], [1745, 102], [1820, 102], [1920, 58],
    ];
    for (const [fx, fh] of farPts) ctx.lineTo(fx, hz - fh);
    ctx.lineTo(xMax, hz);
    ctx.closePath();
    ctx.fill();

    // 2. Main monumental Basra walled silhouette + Great Mosque domes & minarets
    const drawDome = (cx, baseY, rx, ry, col, rim) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(cx - rx, baseY);
      ctx.bezierCurveTo(cx - rx * 1.05, baseY - ry * 0.65, cx - rx * 0.35, baseY - ry * 0.92, cx, baseY - ry);
      ctx.bezierCurveTo(cx + rx * 0.35, baseY - ry * 0.92, cx + rx * 1.05, baseY - ry * 0.65, cx + rx, baseY);
      ctx.closePath();
      ctx.fill();
      // Spire finial
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx, baseY - ry);
      ctx.lineTo(cx, baseY - ry - 20);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, baseY - ry - 24, 5.5, 0.3, Math.PI * 1.85); ctx.stroke();
      // Sunlit golden dome rim!
      ctx.strokeStyle = rim;
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.96, baseY - 2);
      ctx.bezierCurveTo(cx - rx * 1.02, baseY - ry * 0.65, cx - rx * 0.35, baseY - ry * 0.92, cx, baseY - ry);
      ctx.bezierCurveTo(cx + rx * 0.35, baseY - ry * 0.92, cx + rx * 1.02, baseY - ry * 0.65, cx + rx * 0.96, baseY - 2);
      ctx.stroke();
    };

    const drawMinaret = (cx, baseY, w, h, col, rim) => {
      ctx.fillStyle = col;
      // Tapered shaft
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.56, baseY);
      ctx.lineTo(cx - w * 0.38, baseY - h);
      ctx.lineTo(cx + w * 0.38, baseY - h);
      ctx.lineTo(cx + w * 0.56, baseY);
      ctx.closePath();
      ctx.fill();
      // Balcony gallery
      ctx.fillRect(cx - w * 0.62, baseY - h * 0.72, w * 1.24, 10);
      ctx.fillRect(cx - w * 0.52, baseY - h * 0.94, w * 1.04, 8);
      // Cupola top
      drawDome(cx, baseY - h, w * 0.40, w * 0.72, col, rim);
      // Sunlit edge
      ctx.strokeStyle = rim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(cx - w * 0.55, baseY); ctx.lineTo(cx - w * 0.38, baseY - h);
      ctx.moveTo(cx + w * 0.55, baseY); ctx.lineTo(cx + w * 0.38, baseY - h);
      ctx.stroke();
      // Glowing arched balcony windows
      ctx.fillStyle = 'rgba(255, 224, 138, 0.82)';
      ctx.fillRect(cx - 3.5, baseY - h * 0.84, 7, 11);
      ctx.fillRect(cx - 3.5, baseY - h * 0.56, 7, 12);
    };

    // Twin tall Abbasid Minarets + flanking domes + central Great Mosque Dome
    drawMinaret(410,  hz - 52, 26, 152, bodyMain, rimCol);
    drawMinaret(772,  hz - 66, 30, 188, bodyMain, rimCol);
    drawMinaret(1148, hz - 66, 30, 188, bodyMain, rimCol);
    drawMinaret(1510, hz - 52, 26, 152, bodyMain, rimCol);

    // Side mosque domes
    drawDome(245,  hz - 62, 54, 58, bodyMain, rimCol);
    drawDome(615,  hz - 70, 62, 68, bodyMain, rimCol);
    drawDome(1305, hz - 70, 62, 68, bodyMain, rimCol);
    drawDome(1675, hz - 62, 54, 58, bodyMain, rimCol);

    // Central Grand Great Mosque Dome
    drawDome(960, hz - 76, 116, 122, bodyMain, '#FFF0B2');

    // Main fortified city curtain wall & pointed Abbasid iwan arches
    ctx.fillStyle = bodyNear;
    ctx.fillRect(xMin, hz - 76, xMax - xMin, 78);

    // Crenelations along the sunlit wall parapet
    const crenW = 24;
    for (let cx = Math.floor(xMin / 38) * 38; cx < xMax; cx += 38) {
      ctx.fillStyle = bodyNear;
      ctx.fillRect(cx, hz - 88, crenW, 14);
      ctx.fillStyle = rimCol;
      ctx.fillRect(cx, hz - 89, crenW, 2.8);
    }
    // Bright sunlit top edge along city wall
    ctx.strokeStyle = rimCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(xMin, hz - 76); ctx.lineTo(xMax, hz - 76); ctx.stroke();

    // Glowing sunlit arched gates & recessed alcoves along the Basra riverfront wall
    for (let ax = 120; ax <= 1800; ax += 120) {
      const isGate = (ax === 960 || ax === 600 || ax === 1320);
      const aw = isGate ? 38 : 22;
      const ah = isGate ? 52 : 34;
      ctx.fillStyle = isGate ? '#FFD07A' : 'rgba(255, 204, 120, 0.56)';
      ctx.beginPath();
      ctx.moveTo(ax - aw * 0.5, hz);
      ctx.lineTo(ax - aw * 0.5, hz - ah * 0.62);
      ctx.quadraticCurveTo(ax, hz - ah * 1.15, ax + aw * 0.5, hz - ah * 0.62);
      ctx.lineTo(ax + aw * 0.5, hz);
      ctx.closePath();
      ctx.fill();
    }

    // Fluttering tiny crimson victory flags perched atop Basra's battlements!
    if (opts.victoryFlags) {
      const flagXs = [410, 772, 960, 1148, 1510];
      for (let i = 0; i < flagXs.length; i++) {
        const fx = flagXs[i];
        const fy = hz - (i === 2 ? 216 : (i === 1 || i === 3 ? 275 : 220));
        ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 34); ctx.stroke();
        const wave = Math.sin(t * 6.5 + i * 1.7) * 5;
        ctx.fillStyle = '#E83A2C';
        ctx.beginPath();
        ctx.moveTo(fx, fy - 34);
        ctx.quadraticCurveTo(fx + 18, fy - 37 + wave, fx + 34, fy - 28 + wave);
        ctx.lineTo(fx + 26, fy - 20 + wave * 0.6);
        ctx.lineTo(fx, fy - 18);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Sunlit date palm clusters flanking the city gates
    const palmXs = [72, 148, 345, 1580, 1775, 1852];
    for (let i = 0; i < palmXs.length; i++) {
      const px = palmXs[i];
      if (px < xMin - 40 || px > xMax + 40) continue;
      const ph = 78 + (i % 3) * 18;
      const lean = (i % 2 === 0 ? -1 : 1) * 12;
      ctx.strokeStyle = '#33203E'; ctx.lineWidth = 6.5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px, hz); ctx.quadraticCurveTo(px + lean * 0.5, hz - ph * 0.55, px + lean, hz - ph); ctx.stroke();
      const tx = px + lean, ty = hz - ph;
      for (let f = 0; f < 6; f++) {
        const ang = -2.6 + f * 0.88 + Math.sin(t * 1.8 + i + f) * 0.05;
        const fx2 = tx + Math.cos(ang) * 34, fy2 = ty + Math.sin(ang) * 20 + 12;
        ctx.strokeStyle = '#3B2848'; ctx.lineWidth = 4.2;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + Math.cos(ang) * 18, ty - 10, fx2, fy2); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 224, 138, 0.72)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(tx, ty - 1); ctx.quadraticCurveTo(tx + Math.cos(ang) * 18, ty - 11, fx2, fy2 - 1); ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Draw an 8-point glowing imperial star (Rub el Hizb / Starburst)
  function drawImperialStar(ctx, cx, cy, r, coreCol, haloCol, pulse = 1) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 3.6 * pulse);
    g.addColorStop(0, '#FFFCE8');
    g.addColorStop(0.28, haloCol);
    g.addColorStop(1, 'rgba(255,180,60,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, r * 3.6 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = coreCol;
    ctx.strokeStyle = '#FFF9DF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2;
      const rad = (i % 2 === 0) ? r * (i % 4 === 0 ? 1.25 : 0.92) : r * 0.42;
      const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // ===========================================================================
  // 2. PART 1 (`252.10..268.43s`) — 奴隶追求自由的伟大胜利 · 新月沃土的明珠
  // ===========================================================================
  function drawPart1_VictoryDawn(ctx, t) {
    const u = clamp((t - 252.10) / 16.33, 0, 1);
    const hz = 600;

    // 1. Vibrant Opus 5.5 Golden-Violet Dawn Sky
    Z.drawSky(ctx, 'dawn', hz, t);

    // 2. Radiant Rising Sun + Fanning Volumetric Golden Sun-Rays behind Basra!
    const sunX = 960, sunY = lerp(562, 512, easeOut3(u));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // Rotating golden crepuscular rays
    const rayCount = 16;
    for (let i = 0; i < rayCount; i++) {
      const baseAng = -Math.PI + (i / (rayCount - 1)) * Math.PI;
      const ang = baseAng + Math.sin(t * 0.35 + i) * 0.025;
      const len = 760 + (i % 3) * 190;
      const spread = 0.042 + (i % 2) * 0.022;
      const rg = ctx.createRadialGradient(sunX, sunY, 30, sunX, sunY, len);
      rg.addColorStop(0, 'rgba(255, 240, 185, 0.28)');
      rg.addColorStop(0.45, 'rgba(255, 198, 108, 0.12)');
      rg.addColorStop(1, 'rgba(255, 170, 75, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(sunX, sunY);
      ctx.arc(sunX, sunY, len, ang - spread, ang + spread);
      ctx.closePath();
      ctx.fill();
    }
    // Luminous sun disc & golden atmospheric corona
    const sg = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 340);
    sg.addColorStop(0, 'rgba(255, 252, 232, 0.92)');
    sg.addColorStop(0.24, 'rgba(255, 224, 140, 0.58)');
    sg.addColorStop(0.60, 'rgba(242, 148, 72, 0.20)');
    sg.addColorStop(1, 'rgba(240, 120, 60, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sunX, sunY, 340, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Soft wheeling dawn birds in high sky
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 232, 185, 0.65)';
    ctx.lineWidth = 2.0;
    for (let b = 0; b < 7; b++) {
      const bx = ((280 + b * 235 + t * (28 + (b % 3) * 8)) % 2100) - 90;
      const by = 115 + (b % 4) * 38 + Math.sin(t * 2.2 + b) * 10;
      const flap = Math.sin(t * 8.5 + b * 1.9) * 5.5;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by + flap);
      ctx.quadraticCurveTo(bx - 5, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 5, by - 4, bx + 12, by + flap);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Upper Sky Glowing Fertile Crescent Map (`256.50..268.43s`, y=148..372)
    const mapIn = sst(256.45, 257.45, t);
    if (mapIn > 0.01) {
      drawFertileCrescentOverlay(ctx, t, mapIn);
    }

    // 4. Grand Golden-Lit Architectural Skyline of Basra (`y=390..600`)
    drawBasraDawnSkyline(ctx, hz, t, { victoryFlags: true });

    // 5. Shimmering Teal-Gold Shatt al-Arab Water Reflection (`y=600..672`)
    const wg = ctx.createLinearGradient(0, hz, 0, 672);
    wg.addColorStop(0, '#E59852');
    wg.addColorStop(0.28, '#9A786A');
    wg.addColorStop(0.65, '#345E78');
    wg.addColorStop(1, '#24506A');
    ctx.fillStyle = wg;
    ctx.fillRect(0, hz, W, 74);

    // Shimmering sun-column and architectural reflections in the river
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let rIdx = 0; rIdx < 28; rIdx++) {
      const ry = hz + 4 + rIdx * 2.4;
      const span = lerp(420, 140, rIdx / 28) * (0.85 + 0.15 * Math.sin(t * 3.8 + rIdx * 0.9));
      const rx = sunX + Math.sin(t * 2.4 + rIdx * 1.4) * 26;
      const ra = (0.36 - rIdx * 0.009) * (0.75 + 0.25 * Math.sin(t * 5.2 + rIdx));
      ctx.fillStyle = `rgba(255, 232, 165, ${clamp(ra, 0, 0.5).toFixed(3)})`;
      ctx.fillRect(rx - span * 0.5, ry, span, 2.0);
    }
    // Side golden ripple sparkles across river
    for (let k = 0; k < 24; k++) {
      const kx = ((hash(k * 19 + 3) * W + t * 24) % W);
      const ky = hz + 8 + hash(k * 31 + 5) * 54;
      const kw = 24 + hash(k * 11) * 62;
      ctx.fillStyle = `rgba(255, 224, 148, ${(0.16 + 0.14 * Math.sin(t * 4.2 + k)).toFixed(3)})`;
      ctx.fillRect(kx - kw * 0.5, ky, kw, 1.8);
    }
    ctx.restore();

    // 6. Sunlit Warm Sandstone Foreground Plaza (`y=668..1080`, bright cream horizon lip!)
    const pg = ctx.createLinearGradient(0, 668, 0, H);
    pg.addColorStop(0.00, '#F7D394');
    pg.addColorStop(0.05, '#E5A45C');
    pg.addColorStop(0.38, '#C87644');
    pg.addColorStop(0.75, '#A65636');
    pg.addColorStop(1.00, '#743624');
    ctx.fillStyle = pg;
    ctx.fillRect(0, 668, W, H - 668);

    // Bright sunlit cream embankment curb lip at y=668..678
    ctx.fillStyle = '#FFECC4';
    ctx.fillRect(0, 668, W, 6);
    ctx.fillStyle = 'rgba(72, 40, 26, 0.35)';
    ctx.fillRect(0, 674, W, 4);

    // Perspective sandstone plaza paving lines & sunlit radial pool
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 232, 180, 0.24)';
    ctx.lineWidth = 1.6;
    for (let i = -7; i <= 7; i++) {
      ctx.beginPath();
      ctx.moveTo(960 + i * 110, 674);
      ctx.lineTo(960 + i * 265, H);
      ctx.stroke();
    }
    for (let row = 0; row < 5; row++) {
      const ry = 708 + row * row * 22 + row * 18;
      ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(W, ry); ctx.stroke();
    }
    // Warm sunlit pool across plaza center
    ctx.globalCompositeOperation = 'lighter';
    const plG = ctx.createRadialGradient(960, 760, 40, 960, 810, 780);
    plG.addColorStop(0, 'rgba(255, 224, 145, 0.24)');
    plG.addColorStop(0.55, 'rgba(242, 168, 86, 0.10)');
    plG.addColorStop(1, 'rgba(242, 140, 60, 0)');
    ctx.fillStyle = plG;
    ctx.fillRect(0, 668, W, H - 668);
    ctx.restore();

    // 7. Depth-Sorted 32+ Articulated Zanj Freedmen + Mounted Zanj Horseman + Chain-Snapping Heroes!
    // Back tier first
    for (const c of P1_CROWD) {
      if (c.tier !== 0) continue;
      const moveX = c.x + Math.sin(t * 0.45 + c.ph) * c.speed;
      const p = Object.assign({}, POSE[c.mode](t * 4.2 + c.ph), { face: c.face });
      Z.drawArticulatedChar(ctx, moveX, c.y, c.h, p, {
        robe: c.robe, skin: c.skin, turban: c.turban, sash: c.sash,
        spear: c.spear, banner: c.banner, bannerColor: c.bannerColor,
        rim: '#FFE8A6', t,
      });
    }

    // Mounted Zanj Cavalry Rider trotting triumphantly across mid-left plaza!
    const horseX = lerp(255, 455, easeOut3(u));
    Z.drawHorseman(ctx, horseX, 742, 1.02, 1, t * 5.0, {
      faction: 'zanj',
      yellowTassel: true,
      horseColor: '#7A4628',
      cloakColor: '#D93226',
      tunicColor: '#F2D498',
      turbanColor: '#FAF0DC',
      rimColor: '#FFF0B8',
    });

    // Mid tier freedmen
    for (const c of P1_CROWD) {
      if (c.tier !== 1) continue;
      const moveX = c.x + Math.sin(t * 0.55 + c.ph) * c.speed;
      const p = Object.assign({}, POSE[c.mode](t * 4.6 + c.ph), { face: c.face });
      Z.drawArticulatedChar(ctx, moveX, c.y, c.h, p, {
        robe: c.robe, skin: c.skin, turban: c.turban, sash: c.sash,
        spear: c.spear, banner: c.banner, bannerColor: c.bannerColor,
        rim: '#FFEAA8', t,
      });
    }

    // Foreground side heroes
    for (const c of P1_CROWD) {
      if (c.tier !== 2) continue;
      const p = Object.assign({}, POSE[c.mode](t * 4.2 + c.ph), { face: c.face });
      Z.drawArticulatedChar(ctx, c.x, c.y, c.h, p, {
        robe: c.robe, skin: c.skin, turban: c.turban, sash: c.sash,
        spear: c.spear, banner: c.banner, bannerColor: c.bannerColor,
        rim: '#FFF2C0', t,
      });
    }

    // TWO FOREGROUND HERO FREEDMEN SNAPPING FORGED IRON CHAINS OVERHEAD (`253.5s` & `255.2s`)!
    const heroes = [
      { x: 805,  y: 896, h: 242, face: 1,  ph: t * 3.8 + 0.3, robe: '#E03A2C', skin: '#683A1E', turban: '#FAF0DC', sash: '#FFE08A', snapT: 253.50, idx: 0 },
      { x: 1115, y: 898, h: 244, face: -1, ph: t * 3.8 + 1.9, robe: '#F2A832', skin: '#7A4628', turban: '#FFF2D6', sash: '#E03828', snapT: 255.20, idx: 1 },
    ];
    for (const hr of heroes) {
      // Subtle celebratory lift when chain snaps!
      const snapJump = (t >= hr.snapT && t < hr.snapT + 0.65)
        ? Math.sin(((t - hr.snapT) / 0.65) * Math.PI) * 14
        : 0;
      const p = Object.assign({}, POSE.cheer(hr.ph), { face: hr.face });
      Z.drawArticulatedChar(ctx, hr.x, hr.y - snapJump, hr.h, p, {
        robe: hr.robe, skin: hr.skin, turban: hr.turban, sash: hr.sash,
        rim: '#FFF5CC', t,
      });
      drawHeroChainSnap(ctx, hr.x, hr.y - snapJump, hr.h, hr.face, hr.ph, t, hr.snapT, hr.idx);
    }

    // 8. Luminous Golden Motes & Rising Dawn Embers
    Z.drawEmbers(ctx, t, 52, {
      seed: 7105,
      windX: 46,
      speedY: 78,
      alpha: 0.78,
      yMin: 90,
      yMax: 920,
      colA: [255, 246, 200],
      colB: [255, 178, 72],
    });

    // Subtle bottom readability band strictly below y=895 so subtitles (y=940..1080) remain razor sharp
    const subG = ctx.createLinearGradient(0, 895, 0, H);
    subG.addColorStop(0, 'rgba(18, 12, 22, 0)');
    subG.addColorStop(0.55, 'rgba(14, 10, 18, 0.44)');
    subG.addColorStop(1, 'rgba(12, 9, 16, 0.68)');
    ctx.fillStyle = subG;
    ctx.fillRect(0, 895, W, H - 895);

    // 9. Bold Opus 5.5 Kinetic Title Badge (L64: 252.40..256.80s, strictly y <= 340!)
    const badgeIn  = sst(252.40, 253.00, t);
    const badgeOut = 1 - sst(256.10, 256.75, t);
    const badgeA   = badgeIn * badgeOut;
    if (badgeA > 0.01) {
      const slideY = lerp(22, 0, easeOut3(badgeIn));
      ctx.save();
      ctx.globalAlpha = badgeA;
      ctx.translate(0, slideY);

      // Sleek luminous glass-plum crest behind title (`y=158..322`, well within y <= 340)
      const bw = 960, bh = 160, bx = W * 0.5 - bw * 0.5, by = 158;
      const bg = ctx.createLinearGradient(bx, by, bx + bw, by);
      bg.addColorStop(0, 'rgba(34, 24, 62, 0.0)');
      bg.addColorStop(0.14, 'rgba(34, 24, 62, 0.72)');
      bg.addColorStop(0.50, 'rgba(42, 26, 68, 0.80)');
      bg.addColorStop(0.86, 'rgba(34, 24, 62, 0.72)');
      bg.addColorStop(1, 'rgba(34, 24, 62, 0.0)');
      ctx.fillStyle = bg;
      ctx.fillRect(bx, by, bw, bh);

      // Top & bottom golden hairline borders
      const lg = ctx.createLinearGradient(bx + 80, by, bx + bw - 80, by);
      lg.addColorStop(0, 'rgba(255,224,138,0)');
      lg.addColorStop(0.25, 'rgba(255,224,138,0.85)');
      lg.addColorStop(0.50, 'rgba(255,248,216,1)');
      lg.addColorStop(0.75, 'rgba(255,224,138,0.85)');
      lg.addColorStop(1, 'rgba(255,224,138,0)');
      ctx.strokeStyle = lg;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(bx + 80, by + 2); ctx.lineTo(bx + bw - 80, by + 2);
      ctx.moveTo(bx + 120, by + bh - 2); ctx.lineTo(bx + bw - 120, by + bh - 2);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `700 22px ${FONT_SANS}`;
      ctx.fillStyle = '#FFE08A';
      ctx.shadowColor = 'rgba(20, 10, 32, 0.90)'; ctx.shadowBlur = 12;
      ctx.fillText('历 史 回 响  ·  奴 隶 解 放 抗 争', W * 0.5, by + 32);

      ctx.font = `900 54px ${FONT_SERIF}`;
      const tg = ctx.createLinearGradient(0, by + 56, 0, by + 114);
      tg.addColorStop(0, '#FFFDF2');
      tg.addColorStop(0.55, '#FFE496');
      tg.addColorStop(1, '#F2AE46');
      ctx.fillStyle = tg;
      ctx.shadowColor = 'rgba(18, 10, 28, 0.92)'; ctx.shadowBlur = 18;
      ctx.fillText('奴隶追求自由的伟大胜利', W * 0.5, by + 86);

      ctx.font = `600 21px ${FONT_SANS}`;
      ctx.fillStyle = '#FAF0DC';
      ctx.shadowBlur = 10;
      ctx.fillText('世界最大帝国两京之一  ·  巴士拉', W * 0.5, by + 135);
      ctx.restore();
    }

    // Corner chapter header & truth stamp
    const hdrA = sst(252.20, 252.75, t);
    Z.drawChapterHeader(ctx, '历史回响 · 文明评述', '自由之胜 · 帝国两京', hdrA);
    Z.drawTruthStamp(ctx, '史实 · 历史评述', hdrA);
  }

  // ---- Part 1 Sub-Overlay: Luminous Golden Fertile Crescent & Twin Imperial Capitals (`y=142..376`) ----
  function drawFertileCrescentOverlay(ctx, t, alpha) {
    const drawP = easeOut3(clamp((t - 256.55) / 1.85, 0, 1));
    const basraSurge = sst(260.20, 263.50, t);
    const cx = 960, cy = 262;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Soft translucent celestial-violet radial backing so gold lines pop crystal clear over dawn sky
    const halo = ctx.createRadialGradient(cx, cy, 40, cx, cy, 520);
    halo.addColorStop(0, 'rgba(34, 28, 74, 0.62)');
    halo.addColorStop(0.65, 'rgba(34, 28, 74, 0.34)');
    halo.addColorStop(1, 'rgba(34, 28, 74, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.ellipse(cx, cy, 540, 138, 0, 0, Math.PI * 2); ctx.fill();

    // Subtle astrolabe celestial meridian rings
    ctx.strokeStyle = 'rgba(255, 224, 138, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.ellipse(cx, cy + 12, 465, 114, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(cx, cy + 18, 360, 88, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.setLineDash([]);

    // GLOWING GOLDEN FERTILE CRESCENT ARC (`新月沃土`) sweeping from Levant -> Upper Mesopotamia -> Basra/Gulf
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    // Wide luminous crescent wash
    ctx.strokeStyle = 'rgba(255, 214, 110, 0.22)';
    ctx.lineWidth = 44;
    ctx.beginPath();
    ctx.moveTo(548, 308);
    ctx.bezierCurveTo(645, 162, 1085, 148, 1365, 314);
    ctx.stroke();

    // Crisp outer golden arc
    const arcGrad = ctx.createLinearGradient(548, 308, 1365, 314);
    arcGrad.addColorStop(0, 'rgba(255, 220, 128, 0.35)');
    arcGrad.addColorStop(0.32, '#FFE89E');
    arcGrad.addColorStop(0.68, '#FFD268');
    arcGrad.addColorStop(1, 'rgba(255, 196, 86, 0.45)');
    ctx.strokeStyle = arcGrad;
    ctx.lineWidth = 4.5;
    ctx.shadowColor = '#FFD466'; ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(548, 308);
    ctx.bezierCurveTo(645, 162, 1085, 148, 1365, 314);
    ctx.stroke();
    ctx.restore();

    // RADIANT TIGRIS & EUPHRATES TWIN RIVERS flowing down to Shatt al-Arab (Basra)
    const drawRiver = (pts, col, width) => {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.shadowColor = '#72E8FF'; ctx.shadowBlur = 14;
      ctx.beginPath();
      const maxSeg = Math.max(1, Math.floor((pts.length - 1) * drawP));
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i <= maxSeg; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      ctx.stroke();
      ctx.restore();
    };

    const tigrisPts = [
      [818, 190], [868, 206], [912, 226], [956, 248],
      [1018, 266], [1082, 286], [1148, 308], [1222, 326],
    ];
    const euphratesPts = [
      [742, 212], [798, 232], [858, 254], [924, 272],
      [1002, 290], [1082, 304], [1148, 308],
    ];
    drawRiver(tigrisPts, '#86F0FF', 3.8);
    drawRiver(euphratesPts, '#FFE59A', 3.4);

    // Animated golden light pulse traveling downstream along the Tigris toward Basra
    const pulseU = (t * 0.48) % 1;
    const pIdx = Math.min(tigrisPts.length - 2, Math.floor(pulseU * (tigrisPts.length - 1)));
    const pFrac = pulseU * (tigrisPts.length - 1) - pIdx;
    const px = lerp(tigrisPts[pIdx][0], tigrisPts[pIdx + 1][0], pFrac);
    const py = lerp(tigrisPts[pIdx][1], tigrisPts[pIdx + 1][1], pFrac);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pg = ctx.createRadialGradient(px, py, 1, px, py, 16);
    pg.addColorStop(0, 'rgba(255,252,226,0.95)');
    pg.addColorStop(1, 'rgba(130,240,255,0)');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.arc(px, py, 16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Geography micro-labels (crisp, airy, zero clutter)
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(18, 12, 36, 0.92)'; ctx.shadowBlur = 10;

    // Top crescent title (`y=158`)
    ctx.font = `800 30px ${FONT_SERIF}`;
    ctx.fillStyle = '#FFF4CE';
    ctx.fillText('新月沃土 · 世界中央', cx, 158);

    // River labels
    ctx.font = `600 15px ${FONT_SANS}`;
    ctx.fillStyle = '#A8F4FF';
    ctx.fillText('底格里斯河', 862, 194);
    ctx.fillStyle = '#FFE4A0';
    ctx.fillText('幼发拉底河', 782, 256);
    ctx.fillStyle = 'rgba(255, 232, 180, 0.85)';
    ctx.fillText('波斯湾', 1295, 326);
    ctx.restore();

    // TWO BLAZING IMPERIAL STARS: 巴格达 (Baghdad) & 巴士拉 (Basra)
    const bagX = 956, bagY = 248;
    const basX = 1148, basY = 308;

    // Dashed imperial twin-capital gold link between Baghdad & Basra
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 232, 156, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(bagX, bagY); ctx.lineTo(basX, basY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Star 1: Baghdad (Sapphire-Gold Imperial Star)
    const bagPulse = 0.92 + 0.12 * Math.sin(t * 3.4);
    drawImperialStar(ctx, bagX, bagY, 13, '#FFE8A0', 'rgba(110, 188, 255, 0.82)', bagPulse);
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(14, 10, 28, 0.95)'; ctx.shadowBlur = 10;
    ctx.font = `800 24px ${FONT_SERIF}`;
    ctx.fillStyle = '#D8EEFF';
    ctx.fillText('巴格达', bagX + 20, bagY - 8);
    ctx.font = `600 15px ${FONT_SANS}`;
    ctx.fillStyle = '#9CD2FF';
    ctx.fillText('帝国中枢', bagX + 20, bagY + 14);
    ctx.restore();

    // Star 2: Basra (Blazing Crimson-Gold Star + Expanding Victory Shockwaves!)
    const basPulse = 1.0 + 0.16 * Math.sin(t * 4.5) + basraSurge * 0.25;
    if (basraSurge > 0.02) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let w = 0; w < 2; w++) {
        const wp = (t * 0.85 + w * 0.5) % 1;
        ctx.strokeStyle = `rgba(255, 224, 128, ${((1 - wp) * 0.72 * basraSurge).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(basX, basY, 16 + wp * 64, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
    drawImperialStar(ctx, basX, basY, 17 + basraSurge * 3, '#FFF0A8', 'rgba(255, 112, 54, 0.90)', basPulse);

    // Crisp Basra twin-capital pill label (`y=282..334`, strictly <= 370)
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(16, 8, 24, 0.96)'; ctx.shadowBlur = 12;
    ctx.font = `900 28px ${FONT_SERIF}`;
    ctx.fillStyle = '#FFE89A';
    ctx.fillText('巴士拉', basX + 24, basY - 12);
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillStyle = '#FFAD8C';
    ctx.fillText('帝国两京之一 · 昔日奴隶攻克', basX + 24, basY + 14);
    ctx.restore();

    // Bottom arc caption inside sky (`y=356`)
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 20px ${FONT_SANS}`;
    const subTxt = '世界最大帝国阿拔斯王朝  ·  巴格达与巴士拉双京';
    const subW = ctx.measureText(subTxt).width + 38;
    ctx.fillStyle = 'rgba(20, 14, 34, 0.78)';
    ctx.fillRect(cx - subW * 0.5, 92, subW, 34);
    ctx.strokeStyle = 'rgba(255, 224, 138, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - subW * 0.5, 92, subW, 34);
    ctx.fillStyle = '#FFE08A';
    ctx.fillText(subTxt, cx, 110);
    ctx.restore();

    ctx.restore();
  }

  // ===========================================================================
  // 3. PART 2 (`268.43..280.30s`) — HIGH-CONTRAST SPLIT-SCREEN DIPTYCH + SCALE
  // ===========================================================================
  function drawPart2_SplitDiptych(ctx, t) {
    const hz = 600;
    const splitOpen = easeOut3(sst(268.43, 269.05, t));

    // ---- LEFT HALF (`x = 0..960`): GOLDEN DAWN OF LIBERATION ----
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 960, H); ctx.clip();

    Z.drawSky(ctx, 'dawn', hz, t);
    // Dedicated golden morning sun behind left boulevard (`x=460, y=540`)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const lSun = ctx.createRadialGradient(460, 540, 20, 460, 540, 420);
    lSun.addColorStop(0, 'rgba(255, 246, 205, 0.72)');
    lSun.addColorStop(0.42, 'rgba(255, 198, 112, 0.28)');
    lSun.addColorStop(1, 'rgba(255, 160, 80, 0)');
    ctx.fillStyle = lSun;
    ctx.fillRect(0, 80, 960, 540);
    ctx.restore();

    // Sunlit warm-violet liberation colonnade & domes on left half
    drawBasraDawnSkyline(ctx, hz, t, { xMin: 0, xMax: 960, victoryFlags: true });

    // Bright sunlit sandstone liberation boulevard (`y=600..1080`)
    const lGround = ctx.createLinearGradient(0, hz, 0, H);
    lGround.addColorStop(0.00, '#F5CE8C');
    lGround.addColorStop(0.18, '#E0A05C');
    lGround.addColorStop(0.65, '#B6693E');
    lGround.addColorStop(1.00, '#7E3F2A');
    ctx.fillStyle = lGround;
    ctx.fillRect(0, hz, 960, H - hz);

    // Sunlit paving lines on left boulevard
    ctx.strokeStyle = 'rgba(255, 236, 188, 0.26)';
    ctx.lineWidth = 1.6;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(460 + i * 95, hz); ctx.lineTo(460 + i * 240, H); ctx.stroke();
    }

    // Mounted Zanj rider on left half
    Z.drawHorseman(ctx, 495 + Math.sin(t * 0.5) * 14, 725, 0.88, 1, t * 4.8, {
      faction: 'zanj', yellowTassel: true,
      horseColor: '#7A4628', cloakColor: '#D93226', rimColor: '#FFF0B8',
    });

    // 11 brightly-colored celebrating Zanj freedmen on left half
    for (let i = 0; i < P2_LEFT_CROWD.length; i++) {
      const c = P2_LEFT_CROWD[i];
      const cx = c.x + Math.sin(t * 0.65 + c.ph) * 6;
      const p = Object.assign({}, POSE[c.mode](t * 4.4 + c.ph), { face: c.face });
      Z.drawArticulatedChar(ctx, cx, c.y, c.h, p, {
        robe: c.robe, skin: c.skin, turban: c.turban, sash: c.sash,
        banner: c.banner, bannerColor: c.bannerColor, spear: c.spear,
        rim: '#FFF0B8', t,
      });
      if (c.heroChain) {
        // Broken dangling chain links waving triumphantly from raised wrists
        const hands = getCheerHands(cx, c.y, c.h, c.face, t * 4.4 + c.ph);
        for (const [hx, hy, side] of [[hands.left[0], hands.left[1], -1], [hands.right[0], hands.right[1], 1]]) {
          for (let k = 0; k < 2; k++) {
            const ang = Math.PI * 0.5 + side * (0.4 + Math.sin(t * 5 + i) * 0.25);
            drawChainLink(ctx, hx + Math.cos(ang) * (10 + k * 12), hy + Math.sin(ang) * (10 + k * 12), 7, 3.5, ang, 0.45);
          }
        }
      }
    }

    // Golden rising dawn sparkles on left half
    Z.drawEmbers(ctx, t, 28, {
      seed: 7211, windX: 30, speedY: 70, alpha: 0.68, yMin: 110, yMax: 900,
      colA: [255, 248, 212], colB: [255, 198, 86],
    });

    // Left Half Upper Label Badge (`x=440, y=146..202`)
    drawDiptychBadge(ctx, 430, 174, '自由抗争 · 挣脱奴役', '#2A4E86', '#FFE08A', '#FFF6DA', splitOpen);
    ctx.restore();

    // ---- RIGHT HALF (`x = 960..1920`): CRIMSON-AMBER DUSK OF VENGEANCE & PILLAGE ----
    ctx.save();
    ctx.beginPath(); ctx.rect(960, 0, 960, H); ctx.clip();

    Z.drawSky(ctx, 'crimsonDusk', hz, t);

    // Warm fiery sky backlight over the Basra bazaar (`x=1460, y=545`)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const rGlow = ctx.createRadialGradient(1460, 545, 25, 1460, 545, 480);
    rGlow.addColorStop(0, 'rgba(255, 206, 108, 0.62)');
    rGlow.addColorStop(0.45, 'rgba(242, 92, 34, 0.34)');
    rGlow.addColorStop(1, 'rgba(180, 32, 18, 0)');
    ctx.fillStyle = rGlow;
    ctx.fillRect(960, 80, 960, 560);
    ctx.restore();

    // Soft billowing amber-lit smoke rising from bazaar arcades
    Z.drawSmokeLayer(ctx, t, 560, 390, 0.34, 7255);

    // Fire-lit warm sandstone Basra Bazaar Arcades (`x=960..1920, y=420..610`)
    drawBurningBazaarArcades(ctx, hz, t);

    // Volumetric firelight along bazaar roofs
    Z.drawFireHorizon(ctx, t, 615, 0.72, 7209);

    // Warm fire-lit terracotta cobblestone bazaar plaza (`y=600..1080`)
    const rGround = ctx.createLinearGradient(0, hz, 0, H);
    rGround.addColorStop(0.00, '#E8924C');
    rGround.addColorStop(0.20, '#C96838');
    rGround.addColorStop(0.68, '#964228');
    rGround.addColorStop(1.00, '#62281C');
    ctx.fillStyle = rGround;
    ctx.fillRect(960, hz, 960, H - hz);

    // Warm cobblestone perspective texture lines
    ctx.strokeStyle = 'rgba(255, 204, 132, 0.22)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 7; i++) {
      ctx.beginPath(); ctx.moveTo(960 + i * 140, hz); ctx.lineTo(910 + i * 210, H); ctx.stroke();
    }
    for (let row = 0; row < 5; row++) {
      const ry = 655 + row * 54 + row * row * 8;
      ctx.beginPath(); ctx.moveTo(960, ry); ctx.lineTo(1920, ry); ctx.stroke();
    }

    // Looted Antique Brass Treasure Chests & 45 Gleaming Gold Dinars!
    drawLootedChestsAndDinars(ctx, t);

    // 19 Vividly Colored Animated Articulated Raiders, Defenders & Fleeing Civilians!
    const clashCenters = [];
    for (let i = 0; i < P2_RIGHT_CROWD.length; i++) {
      const c = P2_RIGHT_CROWD[i];
      const dt = t - 268.43;
      let cx = c.x;
      if (c.mode === 'flee' || c.mode === 'run') {
        // Continuous looping lively flight across bazaar cobblestone plaza
        const span = 960;
        cx = 995 + ((c.x - 995 + dt * c.speed) % span);
      } else {
        cx = c.x + Math.sin(t * 2.8 + c.ph) * 9 * c.face;
      }
      const animPh = t * (c.mode === 'flee' ? 6.8 : 5.4) + c.ph;
      const p = Object.assign({}, POSE[c.mode](animPh), { face: c.face });
      Z.drawArticulatedChar(ctx, cx, c.y, c.h, p, {
        robe: c.robe, skin: c.skin, turban: c.turban, sash: c.sash,
        helm: !!c.helm, sword: !!c.sword, torch: !!c.torch,
        spear: c.spear || false, bundle: !!c.bundle,
        rim: '#FFDF96', t,
      });
      if (c.clashPair !== undefined && c.role === 'raider') {
        clashCenters.push({ x: cx + 52, y: c.y - c.h * 0.62, ph: c.ph });
      }
    }

    // Bright steel-on-steel clash spark bursts between locked fighters!
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const cc of clashCenters) {
      const hitPulse = Math.pow(Math.max(0, Math.sin(t * 7.2 + cc.ph)), 6);
      if (hitPulse < 0.08) continue;
      const sg = ctx.createRadialGradient(cc.x, cc.y, 1, cc.x, cc.y, 26 * hitPulse);
      sg.addColorStop(0, `rgba(255, 252, 224, ${(0.95 * hitPulse).toFixed(3)})`);
      sg.addColorStop(0.5, `rgba(255, 194, 88, ${(0.55 * hitPulse).toFixed(3)})`);
      sg.addColorStop(1, 'rgba(255, 110, 30, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(cc.x, cc.y, 26 * hitPulse, 0, Math.PI * 2); ctx.fill();
      // 5 crisp star-burst clash streaks
      ctx.strokeStyle = `rgba(255, 240, 180, ${(0.88 * hitPulse).toFixed(3)})`;
      ctx.lineWidth = 2.0;
      for (let s = 0; s < 5; s++) {
        const a = s * 1.26 + cc.ph;
        ctx.beginPath();
        ctx.moveTo(cc.x + Math.cos(a) * 4, cc.y + Math.sin(a) * 4);
        ctx.lineTo(cc.x + Math.cos(a) * (20 + 16 * hitPulse), cc.y + Math.sin(a) * (20 + 16 * hitPulse));
        ctx.stroke();
      }
    }
    ctx.restore();

    // Sweeping fiery embers across the right half
    Z.drawEmbers(ctx, t, 56, {
      seed: 7299, windX: -115, speedY: 128, alpha: 0.90, yMin: 50, yMax: 920,
      colA: [255, 220, 112], colB: [242, 74, 28],
    });

    // Right Half Upper Label Badge (`x=1490, y=146..202`)
    drawDiptychBadge(ctx, 1490, 174, '血腥复仇 · 劫火失控', '#8C1D18', '#FF9868', '#FFF2DA', splitOpen);

    // Kinetic Sequential Crimson-Gold Stamps popping cleanly on Right Upper Third (`y=230..340`)!
    const st1 = clamp((t - 273.50) / 0.42, 0, 1);
    const st2 = clamp((t - 275.40) / 0.42, 0, 1);
    const st3 = clamp((t - 277.20) / 0.46, 0, 1);
    if (st1 > 0.01) drawVengeanceStamp(ctx, 1295, 248, '阶级复仇', st1, -0.05, false);
    if (st2 > 0.01) drawVengeanceStamp(ctx, 1625, 248, '私仇清算', st2,  0.04, false);
    if (st3 > 0.01) drawVengeanceStamp(ctx, 1460, 326, '杀戮与抢劫', st3, -0.03, true);

    ctx.restore(); // End right half clip

    // Subtle bottom readability band strictly below y=895 for subtitles
    const subG = ctx.createLinearGradient(0, 895, 0, H);
    subG.addColorStop(0, 'rgba(14, 10, 16, 0)');
    subG.addColorStop(0.55, 'rgba(12, 8, 14, 0.46)');
    subG.addColorStop(1, 'rgba(10, 7, 12, 0.72)');
    ctx.fillStyle = subG;
    ctx.fillRect(0, 895, W, H - 895);

    // ---- CENTER VERTICAL GOLDEN SPLIT SEAM & MONUMENTAL ROCKING BALANCE SCALE ----
    const seamH = H * splitOpen;
    ctx.save();
    ctx.strokeStyle = '#180E1E'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(960, 0); ctx.lineTo(960, seamH); ctx.stroke();
    const seamG = ctx.createLinearGradient(960, 0, 960, H);
    seamG.addColorStop(0, '#FFE89E');
    seamG.addColorStop(0.5, '#E5A83A');
    seamG.addColorStop(1, '#B86A28');
    ctx.strokeStyle = seamG; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(960, 0); ctx.lineTo(960, seamH); ctx.stroke();
    ctx.restore();

    // Monumental Golden Balance Scale (`x=960, y=245..575`) straddling both worlds!
    drawHistoricalBalanceScale(ctx, t, splitOpen);

    // Corner chapter header & truth stamp
    const hdrA = sst(268.55, 269.05, t);
    Z.drawChapterHeader(ctx, '历史评述 · 胜负双面', '自由洪流与复仇劫火', hdrA);
    Z.drawTruthStamp(ctx, '史实 · 历史评述', hdrA);
  }

  // ---- Part 2 Helper: Brightly Fire-Lit Warm Sandstone Basra Bazaar Arcades ----
  function drawBurningBazaarArcades(ctx, hz, t) {
    ctx.save();
    // Distant burning minarets & smoke-haloed domes
    ctx.fillStyle = '#5A2C3C';
    ctx.fillRect(960, hz - 122, 960, 124);
    // Warm sunlit-amber domes above bazaar
    for (const [dx, rx, ry] of [[1135, 58, 62], [1465, 74, 78], [1760, 54, 58]]) {
      ctx.fillStyle = '#6E363E';
      ctx.beginPath();
      ctx.moveTo(dx - rx, hz - 120);
      ctx.quadraticCurveTo(dx, hz - 120 - ry * 1.45, dx + rx, hz - 120);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#FFBE62'; ctx.lineWidth = 2.5; ctx.stroke();
    }

    // Foreground warm sandstone two-story bazaar arcade facade
    const fg = ctx.createLinearGradient(0, hz - 155, 0, hz);
    fg.addColorStop(0, '#B8643B');
    fg.addColorStop(0.5, '#8F482E');
    fg.addColorStop(1, '#683024');
    ctx.fillStyle = fg;
    ctx.fillRect(960, hz - 152, 960, 154);

    // Bright firelit gold roof cornice
    ctx.fillStyle = '#FFBE62';
    ctx.fillRect(960, hz - 154, 960, 5);

    // Row of pointed bazaar merchant arches glowing with interior amber firelight!
    for (let i = 0; i < 8; i++) {
      const ax = 1020 + i * 118;
      const fl = 0.78 + 0.22 * Math.sin(t * (6.2 + i * 0.9) + i * 2.1);
      // Glowing interior fire inside the shop arch
      const ag = ctx.createLinearGradient(ax, hz - 108, ax, hz);
      ag.addColorStop(0, `rgba(255, 224, 128, ${(0.88 * fl).toFixed(3)})`);
      ag.addColorStop(0.45, `rgba(242, 108, 36, ${(0.82 * fl).toFixed(3)})`);
      ag.addColorStop(1, 'rgba(98, 28, 18, 0.90)');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.moveTo(ax - 36, hz);
      ctx.lineTo(ax - 36, hz - 68);
      ctx.quadraticCurveTo(ax, hz - 118, ax + 36, hz - 68);
      ctx.lineTo(ax + 36, hz);
      ctx.closePath();
      ctx.fill();
      // Crisp arch rim outline
      ctx.strokeStyle = '#FFD68A';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      // Upper story arched window glowing amber
      ctx.fillStyle = `rgba(255, 210, 118, ${(0.72 * fl).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(ax - 12, hz - 122);
      ctx.lineTo(ax - 12, hz - 138);
      ctx.quadraticCurveTo(ax, hz - 148, ax + 12, hz - 138);
      ctx.lineTo(ax + 12, hz - 122);
      ctx.closePath(); ctx.fill();

      // Torn waving bazaar silk awnings (teal/gold/crimson)
      const awningCol = i % 3 === 0 ? '#2EC4B6' : (i % 3 === 1 ? '#F2B438' : '#D94032');
      const wave = Math.sin(t * 5.2 + i * 1.5) * 4;
      ctx.fillStyle = awningCol;
      ctx.strokeStyle = '#1C101E'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ax - 44, hz - 102);
      ctx.lineTo(ax + 44, hz - 102);
      ctx.lineTo(ax + 38, hz - 84 + wave);
      ctx.lineTo(ax + 12, hz - 90 - wave * 0.5);
      ctx.lineTo(ax - 14, hz - 82 + wave);
      ctx.lineTo(ax - 40, hz - 88);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  // ---- Part 2 Helper: Looted Brass Treasure Chests & Gleaming Gold Dinars ----
  function drawLootedChestsAndDinars(ctx, t) {
    ctx.save();
    for (let i = 0; i < P2_COINS.chests.length; i++) {
      const ch = P2_COINS.chests[i];
      const cx = ch.cx, cy = ch.cy;
      // Soft ground shadow
      ctx.fillStyle = 'rgba(28, 12, 10, 0.42)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 16, 48, 12, 0, 0, Math.PI * 2); ctx.fill();

      // Open flung chest lid behind
      ctx.fillStyle = '#5E3218'; ctx.strokeStyle = '#1B1018'; ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 32, cy - 10); ctx.lineTo(cx - 26, cy - 34);
      ctx.lineTo(cx + 30, cy - 30); ctx.lineTo(cx + 32, cy - 8);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Mound of gleaming gold dinars & crimson silk spilling out
      ctx.fillStyle = '#FFD44C';
      ctx.beginPath(); ctx.ellipse(cx, cy - 8, 28, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E03A2C';
      ctx.beginPath(); ctx.moveTo(cx - 18, cy - 8); ctx.quadraticCurveTo(cx - 36, cy + 4, cx - 24, cy + 16);
      ctx.lineTo(cx - 8, cy + 12); ctx.closePath(); ctx.fill();

      // Wooden chest body + gleaming brass bands
      ctx.fillStyle = '#7A421E'; ctx.strokeStyle = '#1B1018'; ctx.lineWidth = 2.2;
      ctx.fillRect(cx - 34, cy - 8, 68, 26); ctx.strokeRect(cx - 34, cy - 8, 68, 26);
      ctx.fillStyle = '#F5C452';
      ctx.fillRect(cx - 24, cy - 8, 7, 26);
      ctx.fillRect(cx + 17, cy - 8, 7, 26);
      ctx.fillRect(cx - 34, cy - 8, 68, 4.5);
      // Brass lock plate
      ctx.fillRect(cx - 5, cy - 4, 10, 11);
    }

    // 45 scattered gleaming gold dinars on cobblestones
    for (const c of P2_COINS.coins) {
      ctx.fillStyle = '#1E1014';
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 1.2, c.rx + 1.2, c.ry + 1.0, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFD654';
      ctx.beginPath(); ctx.ellipse(c.x, c.y, c.rx, c.ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFF7CC';
      ctx.beginPath(); ctx.ellipse(c.x - 1, c.y - 0.6, c.rx * 0.45, c.ry * 0.45, 0, 0, Math.PI * 2); ctx.fill();

      // Sparkling glint star on selected coins
      if (c.glint) {
        const gl = Math.pow(Math.max(0, Math.sin(t * 4.5 + c.ph)), 8);
        if (gl > 0.15) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = `rgba(255, 250, 210, ${(0.95 * gl).toFixed(3)})`;
          ctx.lineWidth = 1.6;
          const sz = 7 * gl;
          ctx.beginPath();
          ctx.moveTo(c.x - sz, c.y); ctx.lineTo(c.x + sz, c.y);
          ctx.moveTo(c.x, c.y - sz); ctx.lineTo(c.x, c.y + sz);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  // ---- Part 2 Helper: Crisp High-Contrast Split Badge ----
  function drawDiptychBadge(ctx, cx, cy, label, fillCol, borderCol, textCol, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 28px ${FONT_SERIF}`;
    const tw = ctx.measureText(label).width;
    const bw = tw + 56, bh = 52;
    ctx.fillStyle = fillCol;
    ctx.shadowColor = 'rgba(12, 8, 18, 0.72)'; ctx.shadowBlur = 18;
    ctx.fillRect(cx - bw * 0.5, cy - bh * 0.5, bw, bh);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = borderCol; ctx.lineWidth = 2.2;
    ctx.strokeRect(cx - bw * 0.5, cy - bh * 0.5, bw, bh);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = textCol;
    ctx.fillText(label, cx, cy + 1);
    ctx.restore();
  }

  // ---- Part 2 Helper: Kinetic Sequential Vengeance Seal Stamp (`y=215..345`) ----
  function drawVengeanceStamp(ctx, x, y, text, prog, rot, isMajor) {
    const p = clamp(prog, 0, 1);
    const sc = lerp(2.05, 1.0, easeOutBack(p));
    const a = sst(0, 0.25, p);

    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sc, sc);

    ctx.font = `900 ${isMajor ? 42 : 34}px ${FONT_SERIF}`;
    const tw = ctx.measureText(text).width;
    const bw = tw + 48, bh = isMajor ? 68 : 56;

    // Deep crimson-lacquer plaque with bright incandescent gold-vermilion double rim
    const bg = ctx.createLinearGradient(0, -bh * 0.5, 0, bh * 0.5);
    bg.addColorStop(0, isMajor ? 'rgba(138, 18, 16, 0.94)' : 'rgba(98, 16, 18, 0.90)');
    bg.addColorStop(1, 'rgba(48, 8, 12, 0.94)');
    ctx.fillStyle = bg;
    ctx.shadowColor = 'rgba(255, 92, 34, 0.65)'; ctx.shadowBlur = isMajor ? 24 : 16;
    ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.shadowBlur = 0;

    ctx.strokeStyle = isMajor ? '#FFD86E' : '#FF7648';
    ctx.lineWidth = isMajor ? 3.2 : 2.6;
    ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
    ctx.strokeStyle = 'rgba(255, 224, 150, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-bw * 0.5 + 5, -bh * 0.5 + 5, bw - 10, bh - 10);

    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = isMajor ? '#FFF4C8' : '#FFE8C0';
    ctx.fillText(text, 0, 2);
    ctx.restore();

    // Impact ember shockwave ring right when stamp lands!
    if (p > 0.12 && p < 0.95) {
      const rp = (p - 0.12) / 0.83;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(255, 196, 86, ${((1 - rp) * 0.72).toFixed(3)})`;
      ctx.lineWidth = 2.5 * (1 - rp) + 0.8;
      ctx.beginPath(); ctx.arc(x, y, 24 + rp * (isMajor ? 115 : 84), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
  }

  // ---- Part 2 Centerpiece: Monumental Rocking Antique-Gold Historical Balance Scale (`x=960, y=245..585`) ----
  function drawHistoricalBalanceScale(ctx, t, alpha) {
    if (alpha <= 0.01) return;
    const cx = 960, pivotY = 308;

    // Dramatic physical tilt: starts gently rocking, then right pan sinks heavier at each stamp impact!
    const baseTilt = lerp(0.02, 0.19, easeInOut3(sst(270.8, 278.5, t)));
    const sway = Math.sin((t - 268.43) * 1.9) * 0.042;
    // Damped impulse bounces right when the 3 right-side stamps hit (`273.5s`, `275.4s`, `277.2s`)
    const impulse = (hitT, mag) => {
      const dt = t - hitT;
      return dt > 0 ? Math.sin(dt * 9.5) * Math.exp(-dt * 2.8) * mag : 0;
    };
    const tilt = baseTilt + sway + impulse(273.50, 0.065) + impulse(275.40, 0.072) + impulse(277.20, 0.095);

    const beamHalf = 212;
    const lx = cx - Math.cos(tilt) * beamHalf, ly = pivotY - Math.sin(tilt) * beamHalf;
    const rx = cx + Math.cos(tilt) * beamHalf, ry = pivotY + Math.sin(tilt) * beamHalf;
    const chainLen = 132;

    ctx.save();
    ctx.globalAlpha = alpha;

    // Soft halo behind monumental scale so it stands cleanly above the diptych seam
    const bgH = ctx.createRadialGradient(cx, pivotY + 60, 20, cx, pivotY + 60, 265);
    bgH.addColorStop(0, 'rgba(26, 16, 36, 0.62)');
    bgH.addColorStop(0.62, 'rgba(26, 16, 36, 0.25)');
    bgH.addColorStop(1, 'rgba(26, 16, 36, 0)');
    ctx.fillStyle = bgH;
    ctx.beginPath(); ctx.arc(cx, pivotY + 60, 265, 0, Math.PI * 2); ctx.fill();

    // 1. Sculpted Central Gold Pillar & Pedestal (`y=248..548`)
    const pilG = ctx.createLinearGradient(cx - 16, 0, cx + 16, 0);
    pilG.addColorStop(0, '#7D511E');
    pilG.addColorStop(0.35, '#FFE496');
    pilG.addColorStop(0.65, '#E5A83A');
    pilG.addColorStop(1, '#684016');

    ctx.strokeStyle = '#180E1E'; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 11, 534); ctx.lineTo(cx - 7, 266);
    ctx.lineTo(cx + 7, 266); ctx.lineTo(cx + 11, 534);
    ctx.closePath();
    ctx.stroke();
    ctx.fillStyle = pilG; ctx.fill();

    // Ornate Pedestal Base (`y=530..566`)
    ctx.fillStyle = pilG; ctx.strokeStyle = '#180E1E'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 64, 562); ctx.lineTo(cx - 42, 536);
    ctx.lineTo(cx + 42, 536); ctx.lineTo(cx + 64, 562);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE496';
    ctx.fillRect(cx - 74, 560, 148, 9); ctx.strokeRect(cx - 74, 560, 148, 9);

    // Finial Crown Crest at top of pillar (`y=248..272`)
    drawImperialStar(ctx, cx, 256, 15, '#FFE28A', 'rgba(255, 208, 96, 0.55)', 0.9);

    // 2. Sculpted Rocking Golden Balance Beam (`lx,ly` -> `rx,ry`)
    ctx.save();
    ctx.translate(cx, pivotY);
    ctx.rotate(tilt);
    ctx.fillStyle = pilG; ctx.strokeStyle = '#180E1E'; ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-beamHalf - 12, 0);
    ctx.quadraticCurveTo(-beamHalf * 0.45, -15, 0, -10);
    ctx.quadraticCurveTo(beamHalf * 0.45, -15, beamHalf + 12, 0);
    ctx.quadraticCurveTo(beamHalf * 0.45, 10, 0, 11);
    ctx.quadraticCurveTo(-beamHalf * 0.45, 10, -beamHalf - 12, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Specular highlight along beam top
    ctx.strokeStyle = '#FFF5CC'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-beamHalf + 6, -4); ctx.lineTo(beamHalf - 6, -4); ctx.stroke();

    // Beam tip rings
    for (const bx of [-beamHalf, beamHalf]) {
      ctx.fillStyle = '#FFE496'; ctx.strokeStyle = '#180E1E'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(bx, 0, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();

    // Central Fulcrum 8-Point Medallion
    ctx.fillStyle = '#2B1B3E'; ctx.strokeStyle = '#FFE28A'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.arc(cx, pivotY, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE89E';
    ctx.beginPath(); ctx.arc(cx, pivotY, 7, 0, Math.PI * 2); ctx.fill();

    // 3. Helper to draw a suspended antique-gold pan + contents + crisp label plaque
    const drawPan = (ax, ay, isRight) => {
      const py = ay + chainLen;
      const pw = 86;

      // 3 fine taut gold suspension chains
      ctx.strokeStyle = '#180E1E'; ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(ax, ay + 6); ctx.lineTo(ax - pw + 10, py);
      ctx.moveTo(ax, ay + 6); ctx.lineTo(ax + pw - 10, py);
      ctx.moveTo(ax, ay + 6); ctx.lineTo(ax, py + 4);
      ctx.stroke();
      ctx.strokeStyle = '#FFE290'; ctx.lineWidth = 1.8;
      ctx.stroke();

      // Atmospheric aura inside pan
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glow = ctx.createRadialGradient(ax, py - 10, 6, ax, py - 10, 74);
      if (!isRight) {
        glow.addColorStop(0, 'rgba(255, 246, 198, 0.78)');
        glow.addColorStop(0.55, 'rgba(116, 206, 255, 0.30)');
        glow.addColorStop(1, 'rgba(100, 180, 255, 0)');
      } else {
        const fl = 0.82 + 0.18 * Math.sin(t * 8.5);
        glow.addColorStop(0, `rgba(255, 214, 108, ${(0.88 * fl).toFixed(3)})`);
        glow.addColorStop(0.45, `rgba(242, 74, 24, ${(0.56 * fl).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(200, 24, 12, 0)');
      }
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(ax, py - 10, 74, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Pan symbolic contents
      if (!isRight) {
        // Left pan: glowing broken shackle links of freedom!
        drawChainLink(ctx, ax - 18, py - 8, 13, 6.5, -0.35, 0.75);
        drawChainLink(ctx, ax + 18, py - 9, 13, 6.5,  0.42, 0.75);
      } else {
        // Right pan: smoldering crimson coals, spilled gold coins & ember wisps
        ctx.fillStyle = '#E03422';
        ctx.beginPath(); ctx.ellipse(ax, py - 6, 46, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFD44C';
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath(); ctx.ellipse(ax + k * 14, py - 10 + (k % 2) * 3, 9, 4.5, 0.1 * k, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Sculpted Brass Bowl Pan
      const bowlG = ctx.createLinearGradient(ax - pw, py, ax + pw, py);
      bowlG.addColorStop(0, '#8A5820');
      bowlG.addColorStop(0.35, '#FFE89E');
      bowlG.addColorStop(0.7, '#E09C34');
      bowlG.addColorStop(1, '#6C4216');
      ctx.fillStyle = bowlG; ctx.strokeStyle = '#180E1E'; ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(ax - pw, py);
      ctx.quadraticCurveTo(ax, py + 36, ax + pw, py);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Bowl bright rim lip
      ctx.strokeStyle = '#FFF4C8'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(ax - pw + 4, py + 1); ctx.lineTo(ax + pw - 4, py + 1); ctx.stroke();

      // Crisp Label Plaque suspended directly below pan (y ~ 480..570, well above y=865!)
      const lbl = isRight ? '「复仇与劫火」' : '「挣脱枷锁」';
      const lyBox = py + 44;
      ctx.font = `800 24px ${FONT_SERIF}`;
      const lw = ctx.measureText(lbl).width + 32;
      ctx.fillStyle = isRight ? 'rgba(116, 20, 18, 0.92)' : 'rgba(30, 56, 98, 0.92)';
      ctx.strokeStyle = isRight ? '#FF9858' : '#FFE08A';
      ctx.lineWidth = 2.0;
      ctx.fillRect(ax - lw * 0.5, lyBox - 19, lw, 38);
      ctx.strokeRect(ax - lw * 0.5, lyBox - 19, lw, 38);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFF8E4';
      ctx.fillText(lbl, ax, lyBox + 1);
    };

    drawPan(lx, ly, false);
    drawPan(rx, ry, true);

    ctx.restore();
  }

  // ===========================================================================
  // 4. PART 3 (`280.30..286.37s`) — 自由的烈火：烧断铁链，也吞噬家园
  // ===========================================================================
  function drawPart3_ShatteredChainAndHomes(ctx, t) {
    const u = clamp((t - 280.30) / 6.07, 0, 1);
    const hz = 640;

    // 1. Sweeping Luminous Opus 5.5 Sunset Sky (`#261854 -> #882E7A -> #E8533A -> #FF9A3D -> #FFD983`)
    Z.drawSky(ctx, 'sunset', hz, t);

    // Low setting golden-crimson sun resting near the river horizon
    const sunX = 960, sunY = lerp(602, 622, u);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const sg = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 440);
    sg.addColorStop(0, 'rgba(255, 250, 218, 0.92)');
    sg.addColorStop(0.22, 'rgba(255, 198, 96, 0.58)');
    sg.addColorStop(0.58, 'rgba(232, 82, 64, 0.24)');
    sg.addColorStop(1, 'rgba(180, 40, 88, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sunX, sunY, 440, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Soft rose-amber smoke plumes rising into the sunset sky from smoldering city arches
    Z.drawSmokeLayer(ctx, t, 610, 420, 0.28, 7312);

    // 2. Distant Smoldering Ochre Basra Arches & City Ruins (`y=495..640`)
    drawSmolderingRuinsSkyline(ctx, hz, t);

    // 3. Wide Luminous Sunset River (`y=640..735`: fiery gold -> magenta -> deep twilight blue!)
    const wg = ctx.createLinearGradient(0, hz, 0, 738);
    wg.addColorStop(0.00, '#FFB25E');
    wg.addColorStop(0.30, '#E86A58');
    wg.addColorStop(0.62, '#C2367A');
    wg.addColorStop(1.00, '#243060');
    ctx.fillStyle = wg;
    ctx.fillRect(0, hz, W, 98);

    // Liquid gold sunset ripples shimmering across the wide river
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let rIdx = 0; rIdx < 32; rIdx++) {
      const ry = hz + 3 + rIdx * 2.9;
      const rw = lerp(520, 120, rIdx / 32) * (0.85 + 0.15 * Math.sin(t * 4.2 + rIdx * 0.8));
      const rx = sunX + Math.sin(t * 2.2 + rIdx * 1.3) * 32;
      const ra = (0.42 - rIdx * 0.010) * (0.75 + 0.25 * Math.sin(t * 5.0 + rIdx));
      ctx.fillStyle = `rgba(255, 224, 145, ${clamp(ra, 0, 0.5).toFixed(3)})`;
      ctx.fillRect(rx - rw * 0.5, ry, rw, 2.2);
    }
    ctx.restore();

    // 4. Sunlit Warm Ochre-Terracotta River Embankment (`y=732..1080`)
    const eg = ctx.createLinearGradient(0, 732, 0, H);
    eg.addColorStop(0.00, '#F4C280');
    eg.addColorStop(0.06, '#E29A58');
    eg.addColorStop(0.45, '#B5623E');
    eg.addColorStop(1.00, '#6E3228');
    ctx.fillStyle = eg;
    ctx.fillRect(0, 732, W, H - 732);

    // Sunlit stone parapet curb along river's edge
    ctx.fillStyle = '#FFE4AD';
    ctx.fillRect(0, 732, W, 7);
    ctx.fillStyle = '#8F4A32';
    ctx.fillRect(0, 739, W, 9);
    // Stone masonry blocks along parapet
    ctx.strokeStyle = 'rgba(255, 232, 182, 0.35)';
    ctx.lineWidth = 1.5;
    for (let bx = 0; bx < W; bx += 68) {
      ctx.beginPath(); ctx.moveTo(bx, 732); ctx.lineTo(bx, 748); ctx.stroke();
    }

    // 5. Brightly-Robed Basra Refugee Families Walking Past Smoldering Ochre Arches (`y=780..878`)
    const dt3 = t - 280.30;
    for (let i = 0; i < P3_REFUGEES.length; i++) {
      const rf = P3_REFUGEES[i];
      const rx = ((rf.x + dt3 * rf.spd) % (W + 140)) - 70;
      const walkPh = t * (rf.child ? 3.8 : 2.9) + rf.ph;
      const p = Object.assign({}, rf.carry ? POSE.carry(walkPh) : POSE.march(walkPh), { face: rf.face });
      Z.drawArticulatedChar(ctx, rx, rf.y, rf.h, p, {
        robe: rf.robe, skin: rf.skin, turban: rf.turban, sash: rf.sash,
        bundle: rf.bundle,
        rim: '#FFE8A6', t,
      });
    }

    // Foreground smoldering ochre sandstone ruined archways framing left & right edges
    drawForegroundSmolderingArches(ctx, t);

    // 6. CENTERPIECE METAPHOR: COLOSSAL GLOWING IRON CHAIN SHATTERING IN SLOW MOTION (`y=395`)!
    drawColossalShatteringChain(ctx, t);

    // 7. Sweeping Sunset Golden-Crimson Embers bridging sky chain & embankment
    Z.drawEmbers(ctx, t, 88, {
      seed: 7399, windX: -68, speedY: 96, alpha: 0.90, yMin: 50, yMax: 940,
      colA: [255, 232, 138], colB: [242, 82, 34],
    });

    // Subtle bottom readability band strictly below y=895 so subtitles pop cleanly
    const subG = ctx.createLinearGradient(0, 895, 0, H);
    subG.addColorStop(0, 'rgba(14, 10, 18, 0)');
    subG.addColorStop(0.55, 'rgba(12, 8, 16, 0.48)');
    subG.addColorStop(1, 'rgba(10, 7, 14, 0.74)');
    ctx.fillStyle = subG;
    ctx.fillRect(0, 895, W, H - 895);

    // 8. Solemn Crisp Title Inscription (`y=198..315`, strictly above chain & well above y=865!)
    const insA = sst(281.25, 282.10, t);
    if (insA > 0.01) {
      const liftY = lerp(14, 0, easeOut3(insA));
      ctx.save();
      ctx.globalAlpha = insA;
      ctx.translate(0, liftY);

      // Soft airy twilight aura behind inscription (clean, never boxy black!)
      const bg = ctx.createRadialGradient(W * 0.5, 252, 30, W * 0.5, 252, 460);
      bg.addColorStop(0, 'rgba(28, 16, 48, 0.66)');
      bg.addColorStop(0.65, 'rgba(28, 16, 48, 0.28)');
      bg.addColorStop(1, 'rgba(28, 16, 48, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.ellipse(W * 0.5, 252, 480, 92, 0, 0, Math.PI * 2); ctx.fill();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Main solemn serif headline (`y=232`)
      ctx.font = `900 62px ${FONT_SERIF}`;
      const tg = ctx.createLinearGradient(0, 198, 0, 266);
      tg.addColorStop(0, '#FFFDF4');
      tg.addColorStop(0.52, '#FFE496');
      tg.addColorStop(1, '#F29A48');
      ctx.fillStyle = tg;
      ctx.shadowColor = 'rgba(20, 8, 28, 0.94)'; ctx.shadowBlur = 22;
      ctx.fillText('铁链已断  ·  家园成灰', W * 0.5, 232);
      ctx.shadowBlur = 0;

      // Expanding golden hairline divider (`y=276`)
      const rw = lerp(60, 520, easeOut3(insA));
      const rg = ctx.createLinearGradient(W * 0.5 - rw * 0.5, 276, W * 0.5 + rw * 0.5, 276);
      rg.addColorStop(0, 'rgba(255, 224, 138, 0)');
      rg.addColorStop(0.25, 'rgba(255, 212, 118, 0.88)');
      rg.addColorStop(0.50, '#FFF7D6');
      rg.addColorStop(0.75, 'rgba(255, 212, 118, 0.88)');
      rg.addColorStop(1, 'rgba(255, 224, 138, 0)');
      ctx.strokeStyle = rg; ctx.lineWidth = 2.0;
      ctx.beginPath(); ctx.moveTo(W * 0.5 - rw * 0.5, 276); ctx.lineTo(W * 0.5 + rw * 0.5, 276); ctx.stroke();

      // Subtitle (`y=304`)
      ctx.font = `600 24px ${FONT_SANS}`;
      ctx.fillStyle = '#FAF0DC';
      ctx.shadowColor = 'rgba(18, 8, 24, 0.95)'; ctx.shadowBlur = 14;
      ctx.fillText('历史从非非黑即白  ·  公元 871 年巴士拉', W * 0.5, 304);
      ctx.restore();
    }

    // Corner chapter header & truth stamp
    const hdrA = sst(280.40, 280.90, t);
    Z.drawChapterHeader(ctx, '历史回响 · 终章沉思', '自由烈火与无辜家园', hdrA);
    Z.drawTruthStamp(ctx, '史实 · 历史评述', hdrA);
  }

  // ---- Part 3 Helper: Smoldering Ochre Basra Arches Along Sunset Horizon ----
  function drawSmolderingRuinsSkyline(ctx, hz, t) {
    ctx.save();
    // Broken ochre-plum city walls & breached arches glowing with sunset rim light
    ctx.fillStyle = '#6A3848';
    ctx.beginPath();
    ctx.moveTo(0, hz);
    const pts = [
      [0, 86], [115, 96], [160, 128], [235, 118], [280, 68], [395, 74], [440, 136],
      [520, 122], [585, 58], [690, 64], [740, 96], [820, 62], [1100, 62], [1185, 102],
      [1260, 68], [1395, 72], [1445, 134], [1545, 112], [1610, 68], [1720, 118],
      [1810, 124], [1920, 82],
    ];
    for (const [px, ph] of pts) ctx.lineTo(px, hz - ph);
    ctx.lineTo(W, hz); ctx.closePath(); ctx.fill();

    // Bright golden sunset rim along top broken crest
    ctx.strokeStyle = '#FFD682'; ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const [px, ph] = pts[i];
      if (i === 0) ctx.moveTo(px, hz - ph); else ctx.lineTo(px, hz - ph);
    }
    ctx.stroke();

    // Glowing smoldering fire alcoves inside broken arches
    for (const ax of [190, 475, 745, 1190, 1485, 1755]) {
      const fl = 0.78 + 0.22 * Math.sin(t * 6.5 + ax * 0.03);
      const fg = ctx.createRadialGradient(ax, hz - 24, 4, ax, hz - 24, 46 * fl);
      fg.addColorStop(0, 'rgba(255, 224, 130, 0.90)');
      fg.addColorStop(0.5, 'rgba(242, 92, 30, 0.52)');
      fg.addColorStop(1, 'rgba(200, 32, 16, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(ax, hz - 24, 46 * fl, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#FFE496';
      ctx.beginPath();
      ctx.moveTo(ax - 15, hz); ctx.lineTo(ax - 15, hz - 34);
      ctx.quadraticCurveTo(ax, hz - 54, ax + 15, hz - 34);
      ctx.lineTo(ax + 15, hz); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  // ---- Part 3 Helper: Foreground Smoldering Ochre Arch Frames (Left & Right) ----
  function drawForegroundSmolderingArches(ctx, t) {
    ctx.save();
    const drawSideArch = (isRight) => {
      ctx.save();
      if (isRight) { ctx.translate(W, 0); ctx.scale(-1, 1); }
      const g = ctx.createLinearGradient(0, 560, 210, 880);
      g.addColorStop(0, '#9E5438');
      g.addColorStop(0.6, '#763B2C');
      g.addColorStop(1, '#4C2422');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#1B0E1E'; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 540);
      ctx.lineTo(138, 560);
      ctx.lineTo(175, 620);
      ctx.quadraticCurveTo(96, 650, 82, 742);
      ctx.lineTo(86, 905);
      ctx.lineTo(0, 905);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Sunlit golden rim catching the inner broken stone edge
      ctx.strokeStyle = '#FFE096'; ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(138, 560); ctx.lineTo(175, 620);
      ctx.quadraticCurveTo(96, 650, 82, 742); ctx.lineTo(86, 898);
      ctx.stroke();

      // Warm flickering smoldering glow at base of arch
      ctx.globalCompositeOperation = 'lighter';
      const fl = 0.8 + 0.2 * Math.sin(t * 7.2 + (isRight ? 2.1 : 0));
      const em = ctx.createRadialGradient(92, 835, 6, 92, 835, 86 * fl);
      em.addColorStop(0, 'rgba(255, 206, 108, 0.52)');
      em.addColorStop(0.5, 'rgba(242, 86, 28, 0.26)');
      em.addColorStop(1, 'rgba(200, 32, 16, 0)');
      ctx.fillStyle = em;
      ctx.beginPath(); ctx.arc(92, 835, 86 * fl, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };
    drawSideArch(false);
    drawSideArch(true);
    ctx.restore();
  }

  // ---- Part 3 Centerpiece: Colossal Forged Iron Chain Shattering in Slow Motion (`y=395`) ----
  function drawColossalShatteringChain(ctx, t) {
    const shatterT = 280.80;
    const preHeat = sst(280.30, shatterT, t);
    const dt = Math.max(0, t - shatterT);
    const broken = t >= shatterT;
    const baseY = 396;

    // 1. Draw the two massive forged iron chain spans (left & right of center)
    const linkCountSide = 12;
    const anchorL = 110, anchorR = 1810;

    if (!broken) {
      // Intact colossal chain straining and heating incandescent white-hot at the center!
      const vib = preHeat * Math.sin(t * 68) * 5.5;
      const totalLinks = linkCountSide * 2 + 1;
      for (let i = 0; i < totalLinks; i++) {
        const u = i / (totalLinks - 1);
        const lx = lerp(anchorL, anchorR, u);
        const sag = Math.sin(u * Math.PI) * 32;
        const ly = baseY + sag + vib * Math.sin(u * Math.PI);
        const distCenter = Math.abs(u - 0.5) * 2;
        const hot = clamp((1 - distCenter * 2.2) * preHeat * 1.35, 0, 1);
        const isFlat = (i % 2 === 0);
        drawChainLink(ctx, lx, ly, isFlat ? 42 : 34, isFlat ? 18 : 11, (u - 0.5) * 0.14, hot);
      }

      // Building white-hot molten fire core at the center link before shatter!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createRadialGradient(960, baseY + 32, 8, 960, baseY + 32, 145 * preHeat + 30);
      fg.addColorStop(0, `rgba(255, 254, 232, ${(0.98 * preHeat).toFixed(3)})`);
      fg.addColorStop(0.35, `rgba(255, 168, 56, ${(0.72 * preHeat).toFixed(3)})`);
      fg.addColorStop(0.75, `rgba(236, 56, 22, ${(0.35 * preHeat).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(200, 24, 12, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(960, baseY + 32, 145 * preHeat + 30, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      // SLOW-MOTION SHATTER: Both heavy chain halves recoil outward & droop gracefully!
      const recoil = easeOut3(clamp(dt / 2.6, 0, 1));
      const droop = easeOut3(clamp(dt / 3.4, 0, 1));
      const swing = Math.sin(dt * 2.4) * Math.exp(-dt * 0.55) * 24;

      const drawSeveredHalf = (side) => {
        const xStart = side < 0 ? anchorL : anchorR;
        // Severed tip recoils away from center (x=960) and droops downward in slow motion
        const xEnd = 960 + side * lerp(58, 330, recoil) + swing * 0.4;
        const yEnd = baseY + 32 + lerp(0, 168, droop) + swing * 0.35;

        for (let k = 0; k < linkCountSide; k++) {
          const u = k / (linkCountSide - 1);
          const lx = lerp(xStart, xEnd, u);
          const ly = lerp(baseY, yEnd, Math.pow(u, 1.35)) + Math.sin(u * Math.PI) * (24 + droop * 28);
          const nextU = Math.min(1, u + 0.08);
          const nx = lerp(xStart, xEnd, nextU);
          const ny = lerp(baseY, yEnd, Math.pow(nextU, 1.35)) + Math.sin(nextU * Math.PI) * (24 + droop * 28);
          const ang = Math.atan2(ny - ly, nx - lx);
          const tipHot = Math.pow(u, 2.2) * clamp(1.1 - dt * 0.16, 0.25, 1);
          const isFlat = (k % 2 === 0);
          drawChainLink(ctx, lx, ly, isFlat ? 40 : 32, isFlat ? 17 : 10.5, ang, tipHot);
        }

        // Molten glowing halo at the freshly snapped tip
        const tipGlowA = clamp(1.0 - dt * 0.16, 0.18, 0.95);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const tg = ctx.createRadialGradient(xEnd, yEnd, 4, xEnd, yEnd, 64);
        tg.addColorStop(0, `rgba(255, 244, 192, ${tipGlowA.toFixed(3)})`);
        tg.addColorStop(0.42, `rgba(255, 118, 34, ${(tipGlowA * 0.62).toFixed(3)})`);
        tg.addColorStop(1, 'rgba(220, 42, 16, 0)');
        ctx.fillStyle = tg;
        ctx.beginPath(); ctx.arc(xEnd, yEnd, 64, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      };
      drawSeveredHalf(-1);
      drawSeveredHalf(1);

      // 2. Incandescent Slow-Motion Shatter Shockwave Rings (`dt = 0..1.6s`)
      if (dt < 1.8) {
        const sp = clamp(dt / 1.4, 0, 1);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const burstG = ctx.createRadialGradient(960, baseY + 32, 6, 960, baseY + 32, 260 * easeOut3(sp) + 40);
        burstG.addColorStop(0, `rgba(255, 252, 226, ${((1 - sp) * 0.95).toFixed(3)})`);
        burstG.addColorStop(0.35, `rgba(255, 168, 56, ${((1 - sp) * 0.60).toFixed(3)})`);
        burstG.addColorStop(0.75, `rgba(235, 62, 24, ${((1 - sp) * 0.28).toFixed(3)})`);
        burstG.addColorStop(1, 'rgba(200, 24, 12, 0)');
        ctx.fillStyle = burstG;
        ctx.beginPath(); ctx.arc(960, baseY + 32, 260 * easeOut3(sp) + 40, 0, Math.PI * 2); ctx.fill();

        // Double golden shockwave rings
        for (let rIdx = 0; rIdx < 2; rIdx++) {
          const rp = clamp((dt - rIdx * 0.12) / 1.15, 0, 1);
          if (rp <= 0 || rp >= 1) continue;
          ctx.strokeStyle = `rgba(255, 228, 138, ${((1 - rp) * 0.76).toFixed(3)})`;
          ctx.lineWidth = (4.5 - rIdx * 1.5) * (1 - rp) + 1;
          ctx.beginPath(); ctx.arc(960, baseY + 32, 26 + easeOut3(rp) * (240 + rIdx * 80), 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }

      // 3. 36 Incandescent Forged Iron Shards Tumbling in Slow Motion Downward!
      const slowT = dt * 0.72; // Graceful cinema slow-motion factor
      for (const sh of P3_SHARDS.shards) {
        const st = slowT - sh.delay;
        if (st <= 0) continue;
        const sx = sh.x0 + sh.vx * st;
        const sy = sh.y0 + sh.vy * st + 0.5 * sh.grav * st * st;
        if (sy > 895) continue;
        const cool = clamp(1.05 - st * 0.22, 0.20, 1.0);
        const fade = clamp((895 - sy) / 90, 0, 1);
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(sx, sy);
        ctx.rotate(sh.rot0 + sh.rotSpd * st);
        if (sh.isRingHalf) {
          // Broken glowing C-shaped chain link half
          ctx.strokeStyle = '#180E1E'; ctx.lineWidth = sh.h * 0.9 + 3;
          ctx.beginPath(); ctx.arc(0, 0, sh.w * 0.55, -0.4, Math.PI * 1.1); ctx.stroke();
          ctx.strokeStyle = `rgb(255, ${Math.round(92 + 130 * cool)}, ${Math.round(32 + 70 * cool)})`;
          ctx.lineWidth = sh.h * 0.75;
          ctx.beginPath(); ctx.arc(0, 0, sh.w * 0.55, -0.4, Math.PI * 1.1); ctx.stroke();
          ctx.strokeStyle = '#FFF5C8'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, sh.w * 0.55, 0.1, Math.PI * 0.7); ctx.stroke();
        } else {
          // Jagged molten iron shard
          ctx.fillStyle = `rgb(255, ${Math.round(86 + 140 * cool)}, ${Math.round(28 + 80 * cool)})`;
          ctx.strokeStyle = '#1C0E1E'; ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(-sh.w * 0.5, -sh.h * 0.3);
          ctx.lineTo(sh.w * 0.45, -sh.h * 0.5);
          ctx.lineTo(sh.w * 0.55, sh.h * 0.35);
          ctx.lineTo(-sh.w * 0.35, sh.h * 0.48);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      // 4. 85 Incandescent Golden-Red Sparks Raining Toward the River & Embankment!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const sp of P3_SHARDS.sparks) {
        const st = slowT - sp.delay;
        if (st <= 0) continue;
        const sx = sp.x0 + sp.vx * st;
        const sy = sp.y0 + sp.vy * st + 0.5 * sp.grav * st * st;
        if (sy > 910) continue;
        const a = clamp(1 - st * 0.24, 0, 1) * (0.68 + 0.32 * Math.sin(t * 10 + sp.ph));
        if (a <= 0.02) continue;
        const cr = 255;
        const cg = Math.round(lerp(96, 232, sp.hot));
        const cb = Math.round(lerp(28, 138, sp.hot));
        // Fiery rain streak
        ctx.strokeStyle = `rgba(${cr},${cg},${cb},${(a * 0.65).toFixed(3)})`;
        ctx.lineWidth = sp.sz * 0.65;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - sp.vx * 0.055, sy - (sp.vy + sp.grav * st) * 0.055);
        ctx.stroke();
        // Glowing spark core
        const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sp.sz * 2.8);
        sg.addColorStop(0, `rgba(255,250,220,${a.toFixed(3)})`);
        sg.addColorStop(0.45, `rgba(${cr},${cg},${cb},${(a * 0.72).toFixed(3)})`);
        sg.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, sp.sz * 2.8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  // ===========================================================================
  // 5. MAIN EXPORT: window.drawEvaluation(ctx, t, TL)
  // ===========================================================================
  function drawEvaluation(ctx, t, TL) {
    // Smooth theatrical crossfades between the 3 chapters of the Evaluation Act
    const p1To2 = sst(268.05, 268.65, t);
    const p2To3 = sst(279.95, 280.55, t);

    if (p1To2 <= 0.001) {
      drawPart1_VictoryDawn(ctx, t);
    } else if (p1To2 < 0.999) {
      drawPart1_VictoryDawn(ctx, t);
      ctx.save();
      ctx.globalAlpha = p1To2;
      drawPart2_SplitDiptych(ctx, t);
      ctx.restore();
    } else if (p2To3 <= 0.001) {
      drawPart2_SplitDiptych(ctx, t);
    } else if (p2To3 < 0.999) {
      drawPart2_SplitDiptych(ctx, t);
      ctx.save();
      ctx.globalAlpha = p2To3;
      drawPart3_ShatteredChainAndHomes(ctx, t);
      ctx.restore();
    } else {
      drawPart3_ShatteredChainAndHomes(ctx, t);
    }

    // Crisp luminous golden entrance bloom from Act 6's dark timeline (`252.10..252.65s`)
    const introIn = 1 - sst(252.10, 252.60, t);
    if (introIn > 0.005) {
      ctx.fillStyle = `rgba(12, 10, 22, ${(introIn * 0.85).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  global.drawEvaluation = drawEvaluation;
})(window);
