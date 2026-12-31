/* ============================================================================
 * 《赞吉之主》第三集《血洗巴士拉》 — 第三幕 & 第四幕 (scene_acts34.js)
 * Act 3 (107.227..148.206s): 破城 · 伊本·西姆安门缝视角 · 黄色矛缨 · 三区起火 · 墓地夜营
 * Act 4 (148.206..207.438s): 周日击退 · 周一瓦解 · 易卜拉欣求情 · 二十口烤炉 ·
 *                            184.195s 沉重关门 · 185.325s كِيلُوا · 190.488..207.438s 17秒挽歌
 * 100% 确定性渲染 (零 Math.random) · 博物馆明暗法质感 · 严格 y<=875 字幕安全区
 * ============================================================================ */
(function(global) {
  'use strict';

  const Z = global.Z3;
  const W = Z.W, H = Z.H, C = Z.C;
  const {
    clamp, lerp, sst, easeOut3, easeIn3, easeInOut3, easeOutBack, rng, hash,
    FONT_SERIF, FONT_SANS, FONT_ARAB,
  } = Z;

  // --------------------------------------------------------------------------
  // 1. Pre-baked Procedural Offscreen Textures (Created lazily on first draw)
  // --------------------------------------------------------------------------
  let _woodTex = null;
  let _basraMapTex = null;
  let _mansionPlanTex = null;

  // High-detail dark antique carved cedarwood planks (512 x 1080)
  function getWoodTex() {
    if (_woodTex) return _woodTex;
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 1080;
    const c = cv.getContext('2d');
    const r = rng(87109071);

    // Base deep aged cedar gradient
    const bg = c.createLinearGradient(0, 0, 512, 0);
    bg.addColorStop(0, '#1B120C');
    bg.addColorStop(0.32, '#281B12');
    bg.addColorStop(0.68, '#20150E');
    bg.addColorStop(1, '#150E09');
    c.fillStyle = bg;
    c.fillRect(0, 0, 512, 1080);

    // 4 vertical wide planks with distinct tonal variation & recessed seams
    const plankW = 128;
    for (let p = 0; p < 4; p++) {
      const px = p * plankW;
      const tone = (r() - 0.5) * 14;
      c.fillStyle = tone > 0
        ? `rgba(74, 48, 28, ${(tone * 0.012).toFixed(3)})`
        : `rgba(8, 5, 3, ${(-tone * 0.018).toFixed(3)})`;
      c.fillRect(px, 0, plankW, 1080);

      // Fine organic vertical woodgrain fibers
      for (let g = 0; g < 68; g++) {
        const gx = px + 4 + r() * (plankW - 8);
        const dark = r() > 0.35;
        c.strokeStyle = dark
          ? `rgba(10, 6, 4, ${(0.18 + r() * 0.28).toFixed(3)})`
          : `rgba(110, 76, 46, ${(0.08 + r() * 0.14).toFixed(3)})`;
        c.lineWidth = 0.8 + r() * 2.2;
        c.beginPath();
        let cx = gx;
        c.moveTo(cx, 0);
        for (let y = 0; y <= 1080; y += 60) {
          cx += (r() - 0.5) * 3.8;
          c.lineTo(clamp(cx, px + 3, px + plankW - 3), y);
        }
        c.stroke();
      }

      // 2-3 subtle aged wood knots per plank
      for (let k = 0; k < 3; k++) {
        const kx = px + 26 + r() * (plankW - 52);
        const ky = 100 + r() * 880;
        const krx = 7 + r() * 10;
        const kry = 18 + r() * 34;
        const kg = c.createRadialGradient(kx, ky, 1, kx, ky, kry);
        kg.addColorStop(0, 'rgba(8, 5, 3, 0.72)');
        kg.addColorStop(0.55, 'rgba(42, 26, 15, 0.32)');
        kg.addColorStop(1, 'rgba(42, 26, 15, 0)');
        c.save();
        c.translate(kx, ky);
        c.scale(krx / kry, 1);
        c.fillStyle = kg;
        c.beginPath(); c.arc(0, 0, kry, 0, Math.PI * 2); c.fill();
        c.restore();
      }

      // Deep carved plank seam shadow + subtle catchlight edge
      c.fillStyle = 'rgba(4, 3, 2, 0.86)';
      c.fillRect(px, 0, 3.5, 1080);
      c.fillStyle = 'rgba(130, 92, 58, 0.14)';
      c.fillRect(px + 3.5, 0, 1.5, 1080);
    }

    // Subtle dust patina & horizontal wear scratches
    for (let s = 0; s < 140; s++) {
      const sx = r() * 512, sy = r() * 1080;
      const sl = 18 + r() * 70;
      c.strokeStyle = `rgba(176, 146, 108, ${(0.03 + r() * 0.05).toFixed(3)})`;
      c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + sl, sy + (r() - 0.5) * 4); c.stroke();
    }

    _woodTex = cv;
    return _woodTex;
  }

  // Canonical Basra Tactical City Coordinates (used across Act 3 map shots)
  const BASRA_PTS = {
    mosque:     { x: 985,  y: 470, label: '聚礼清真寺' },
    mirbad:     { x: 545,  y: 458, label: '米尔巴德广场' },
    zahran:     { x: 675,  y: 268, label: '扎赫兰' },
    banuHimman: { x: 1280, y: 612, label: '巴努·希曼' },
    banuSad:    { x: 485,  y: 672, label: '巴努·萨德门' },
    cemetery:   { x: 300,  y: 775, label: '城外墓地' },
    ambush:     { x: 855,  y: 535, label: '巷战伏击点' },
  };

  // Pre-baked 9th-century Basra dark parchment-charcoal architectural tactical map
  function getBasraMapTex() {
    if (_basraMapTex) return _basraMapTex;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const r = rng(87109072);

    // Rich charcoal-parchment radial base
    const bg = c.createRadialGradient(960, 490, 80, 960, 520, 1140);
    bg.addColorStop(0, '#221A13');
    bg.addColorStop(0.52, '#16110D');
    bg.addColorStop(1, '#0A0807');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Subtle organic parchment mottling washes
    for (let i = 0; i < 42; i++) {
      const mx = r() * W, my = r() * H, mr = 90 + r() * 260;
      const g = c.createRadialGradient(mx, my, 10, mx, my, mr);
      g.addColorStop(0, r() > 0.5 ? 'rgba(92, 68, 42, 0.085)' : 'rgba(6, 5, 4, 0.14)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(mx, my, mr, 0, Math.PI * 2); c.fill();
    }

    // Fine antique cartographic survey grid
    c.strokeStyle = 'rgba(217, 164, 65, 0.045)';
    c.lineWidth = 1;
    for (let x = 120; x < W; x += 120) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
    }
    for (let y = 120; y < H; y += 120) {
      c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    }

    // Historic Basra Canals (Nahr Ma'qil NE, Nahr Ubulla SE, Nahr Adi E)
    function drawCanal(pts, width, name, lx, ly) {
      c.save();
      c.lineCap = 'round';
      c.lineJoin = 'round';
      // Bank shadow
      c.strokeStyle = 'rgba(5, 8, 12, 0.85)';
      c.lineWidth = width + 12;
      c.beginPath();
      pts.forEach((p, idx) => idx === 0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]));
      c.stroke();
      // Deep slate-indigo water
      c.strokeStyle = '#152331';
      c.lineWidth = width;
      c.stroke();
      // Center water shimmer
      c.strokeStyle = 'rgba(96, 146, 188, 0.24)';
      c.lineWidth = width * 0.28;
      c.stroke();
      // Golden hairline embankments
      c.strokeStyle = 'rgba(217, 164, 65, 0.26)';
      c.lineWidth = 1.2;
      c.stroke();
      if (name) {
        c.font = `500 16px ${FONT_SANS}`;
        c.fillStyle = 'rgba(136, 180, 214, 0.72)';
        c.textAlign = 'center';
        c.fillText(name, lx, ly);
      }
      c.restore();
    }

    // Ma'qil Canal (NE curve)
    drawCanal([[1940, 120], [1640, 195], [1485, 290], [1445, 420], [1505, 560], [1680, 725], [1940, 820]], 26, '马基勒运河', 1605, 268);
    // Adi Canal (inland branch)
    drawCanal([[1468, 345], [1340, 395], [1235, 465], [1165, 520]], 12, '阿迪运河', 1355, 368);
    // Ubulla Canal (SE branch)
    drawCanal([[1495, 535], [1655, 550], [1815, 610], [1940, 655]], 18, '乌布拉运河', 1730, 565);

    // Basra City Perimeter Wall (irregular historic fortified oval polygon)
    const wallPts = [
      [560, 225], [820, 182], [1125, 196], [1385, 265],
      [1460, 440], [1448, 635], [1270, 735], [965, 765],
      [645, 742], [472, 668], [415, 495], [448, 325],
    ];
    c.save();
    c.beginPath();
    wallPts.forEach((p, idx) => idx === 0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]));
    c.closePath();

    // Inner city warm-ash parchment fill
    const cityFill = c.createRadialGradient(950, 470, 40, 950, 470, 560);
    cityFill.addColorStop(0, 'rgba(64, 48, 34, 0.52)');
    cityFill.addColorStop(0.75, 'rgba(42, 31, 22, 0.44)');
    cityFill.addColorStop(1, 'rgba(26, 20, 15, 0.25)');
    c.fillStyle = cityFill;
    c.fill();

    // Clip to city interior to scatter authentic 9th-century mud-brick courtyard blocks
    c.save();
    c.clip();
    for (let i = 0; i < 420; i++) {
      const bx = 420 + r() * 1040;
      const by = 185 + r() * 580;
      const bw = 10 + r() * 26;
      const bh = 8 + r() * 22;
      const ang = (r() - 0.5) * 0.25;
      // Leave clearing around Great Mosque & Mirbad square
      if (Math.hypot(bx - 985, by - 470) < 76) continue;
      if (Math.hypot(bx - 545, by - 458) < 52) continue;
      c.save();
      c.translate(bx, by);
      c.rotate(ang);
      c.fillStyle = `rgba(94, 72, 48, ${(0.14 + r() * 0.18).toFixed(3)})`;
      c.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      // Courtyard hollow center
      if (bw > 16 && bh > 14) {
        c.fillStyle = 'rgba(18, 13, 10, 0.55)';
        c.fillRect(-bw * 0.22, -bh * 0.22, bw * 0.44, bh * 0.44);
      }
      c.strokeStyle = 'rgba(217, 164, 65, 0.10)';
      c.lineWidth = 0.7;
      c.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
      c.restore();
    }

    // Major radial arterial streets connecting gates to Great Mosque & Mirbad
    c.strokeStyle = 'rgba(226, 186, 114, 0.18)';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(485, 672); c.quadraticCurveTo(735, 575, 985, 470);
    c.moveTo(545, 458); c.lineTo(985, 470);
    c.moveTo(675, 268); c.quadraticCurveTo(840, 360, 985, 470);
    c.moveTo(985, 470); c.quadraticCurveTo(1140, 540, 1280, 612);
    c.moveTo(985, 470); c.lineTo(1360, 395);
    c.stroke();
    c.restore();

    // Fortified outer wall double-stroke + bastion towers
    c.strokeStyle = 'rgba(217, 164, 65, 0.52)';
    c.lineWidth = 3.2;
    c.stroke();
    c.strokeStyle = 'rgba(12, 8, 5, 0.85)';
    c.lineWidth = 1.2;
    c.stroke();

    // Watchtower bastions along perimeter
    for (let i = 0; i < wallPts.length; i++) {
      const a = wallPts[i], b = wallPts[(i + 1) % wallPts.length];
      for (let k = 0; k < 3; k++) {
        const u = k / 3;
        const tx = lerp(a[0], b[0], u), ty = lerp(a[1], b[1], u);
        c.fillStyle = '#B88B44';
        c.beginPath(); c.arc(tx, ty, 3.6, 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();

    // Outer defensive trench dashed arc (Burayh's abandoned ditch)
    c.save();
    c.setLineDash([10, 8]);
    c.strokeStyle = 'rgba(140, 124, 96, 0.34)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(350, 340);
    c.quadraticCurveTo(320, 545, 435, 735);
    c.quadraticCurveTo(600, 800, 860, 805);
    c.stroke();
    c.setLineDash([]);
    c.font = `500 14px ${FONT_SANS}`;
    c.fillStyle = 'rgba(162, 149, 128, 0.52)';
    c.fillText('城外荒废防壕', 345, 608);
    c.restore();

    // Great Friday Mosque Architectural Plan at (985, 470)
    {
      const mx = 985, my = 470;
      c.save();
      c.translate(mx, my);
      c.fillStyle = 'rgba(217, 164, 65, 0.16)';
      c.strokeStyle = 'rgba(245, 210, 122, 0.72)';
      c.lineWidth = 2;
      c.fillRect(-52, -38, 104, 76);
      c.strokeRect(-52, -38, 104, 76);
      // Inner courtyard (sahn)
      c.fillStyle = 'rgba(20, 14, 10, 0.65)';
      c.fillRect(-30, -20, 60, 40);
      c.strokeStyle = 'rgba(245, 210, 122, 0.42)';
      c.lineWidth = 1;
      c.strokeRect(-30, -20, 60, 40);
      // Central dome / fountain & corner minaret
      c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#F5D27A';
      c.beginPath(); c.arc(-44, -30, 5, 0, Math.PI * 2); c.fill();
      c.restore();
    }

    // Mirbad Market Plaza rectangle
    {
      const mx = 545, my = 458;
      c.save();
      c.fillStyle = 'rgba(196, 154, 82, 0.10)';
      c.strokeStyle = 'rgba(217, 164, 65, 0.36)';
      c.lineWidth = 1.3;
      c.fillRect(mx - 36, my - 26, 72, 52);
      c.strokeRect(mx - 36, my - 26, 72, 52);
      c.restore();
    }

    // Outer Cemetery Headstone Cluster at SW (300, 775)
    {
      c.save();
      for (let i = 0; i < 18; i++) {
        const gx = 235 + r() * 145;
        const gy = 735 + r() * 78;
        c.fillStyle = 'rgba(166, 152, 130, 0.30)';
        c.fillRect(gx - 2, gy - 7, 4, 8);
        c.beginPath(); c.arc(gx, gy - 7, 2, Math.PI, 0); c.fill();
      }
      c.restore();
    }

    // Quiet baseline landmark labels (strictly y <= 840)
    const staticLabels = [
      { pt: BASRA_PTS.mosque,     dy: 58,  col: '#F5D27A', sz: 20, bold: true },
      { pt: BASRA_PTS.mirbad,     dy: 46,  col: '#C8B89A', sz: 17, bold: false },
      { pt: BASRA_PTS.zahran,     dy: -20, col: '#C8B89A', sz: 17, bold: false },
      { pt: BASRA_PTS.banuHimman, dy: 34,  col: '#C8B89A', sz: 17, bold: false },
      { pt: BASRA_PTS.banuSad,    dy: 32,  col: '#D9A441', sz: 16, bold: false },
      { pt: BASRA_PTS.cemetery,   dy: 48,  col: '#9E907C', sz: 16, bold: false },
    ];
    for (const lb of staticLabels) {
      c.save();
      c.font = `${lb.bold ? 700 : 500} ${lb.sz}px ${FONT_SERIF}`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.shadowColor = 'rgba(0,0,0,0.95)';
      c.shadowBlur = 10;
      c.fillStyle = lb.col;
      c.fillText(lb.pt.label, lb.pt.x, lb.pt.y + lb.dy);
      c.restore();
    }

    // Antique Minimal Compass Rose (bottom-right above subtitle zone, y=790)
    {
      const cx = 1785, cy = 790, rr = 34;
      c.save();
      c.strokeStyle = 'rgba(217, 164, 65, 0.42)';
      c.lineWidth = 1.2;
      c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2); c.stroke();
      c.beginPath();
      c.moveTo(cx, cy - rr - 8); c.lineTo(cx, cy + rr + 8);
      c.moveTo(cx - rr - 8, cy); c.lineTo(cx + rr + 8, cy);
      c.stroke();
      c.fillStyle = '#D9A441';
      c.beginPath();
      c.moveTo(cx, cy - rr - 6); c.lineTo(cx - 5, cy); c.lineTo(cx + 5, cy); c.closePath();
      c.fill();
      c.font = `600 13px ${FONT_SERIF}`;
      c.textAlign = 'center';
      c.fillText('北', cx, cy - rr - 14);
      c.restore();
    }

    _basraMapTex = cv;
    return _basraMapTex;
  }

  // Pre-baked Overhead Architectural Plan of Ibrahim al-Muhallabi's Mansion Compound
  function getMansionPlanTex() {
    if (_mansionPlanTex) return _mansionPlanTex;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const c = cv.getContext('2d');
    const r = rng(87109104);

    // Deep warm-obsidian parchment slate
    const bg = c.createRadialGradient(960, 480, 60, 960, 480, 1080);
    bg.addColorStop(0, '#1D1610');
    bg.addColorStop(0.55, '#120E0B');
    bg.addColorStop(1, '#080605');
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);

    // Surrounding Basra urban rooftop blocks separated by narrow winding alleys
    // Main courtyard box: x=680..1240, y=280..620; front double gate at (960, 620)
    // Main wide south street: y=620..860, plus 6 side alleys feeding in!
    const alleys = [
      // Left-upper alley -> west avenue -> south street
      [[0, 290], [420, 320], [560, 560], [640, 705], [960, 715]],
      // Left-lower alley -> south street
      [[0, 685], [380, 705], [640, 715], [960, 715]],
      // Right-upper alley -> east avenue -> south street
      [[1920, 275], [1510, 315], [1365, 555], [1280, 705], [960, 715]],
      // Right-lower alley -> south street
      [[1920, 695], [1545, 715], [1280, 715], [960, 715]],
      // North-west lane curving around compound
      [[420, 0], [510, 185], [560, 560]],
      // North-east lane curving around compound
      [[1510, 0], [1425, 190], [1365, 555]],
      // South-west & south-east feeder lanes
      [[480, 920], [640, 715]],
      [[1440, 920], [1280, 715]],
    ];

    // Dense mud-brick neighborhood rooftops outside the mansion & streets
    for (let i = 0; i < 340; i++) {
      const bx = 30 + r() * 1860;
      const by = 40 + r() * 820;
      // Exclude mansion compound + wide south avenue + flank corridors
      if (bx > 530 && bx < 1390 && by > 220 && by < 780) continue;
      if (by > 655 && by < 775) continue;
      const bw = 28 + r() * 68;
      const bh = 22 + r() * 54;
      c.fillStyle = `rgba(48, 36, 26, ${(0.35 + r() * 0.35).toFixed(3)})`;
      c.fillRect(bx - bw * 0.5, by - bh * 0.5, bw, bh);
      c.strokeStyle = 'rgba(217, 164, 65, 0.10)';
      c.lineWidth = 1;
      c.strokeRect(bx - bw * 0.5, by - bh * 0.5, bw, bh);
      if (bw > 44 && bh > 36) {
        c.fillStyle = 'rgba(12, 9, 7, 0.65)';
        c.fillRect(bx - bw * 0.24, by - bh * 0.24, bw * 0.48, bh * 0.48);
      }
    }

    // Draw carved alleyways & main boulevard in warm sandy ochre
    c.save();
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const al of alleys) {
      c.strokeStyle = 'rgba(84, 62, 40, 0.42)';
      c.lineWidth = 54;
      c.beginPath();
      al.forEach((p, idx) => idx === 0 ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]));
      c.stroke();
      c.strokeStyle = 'rgba(217, 164, 65, 0.16)';
      c.lineWidth = 1.4;
      c.stroke();
    }
    // Wide outer plaza in front of Ibrahim's Mansion gate
    c.fillStyle = 'rgba(88, 66, 44, 0.38)';
    c.fillRect(580, 628, 760, 155);
    c.restore();

    // IBRAHIM'S MANSION COMPOUND (Grand Noble Courtyard Architecture)
    const mx = 680, my = 270, mw = 560, mh = 350;
    c.save();
    // Compound drop shadow
    c.shadowColor = 'rgba(0,0,0,0.85)';
    c.shadowBlur = 32;
    c.fillStyle = '#241B13';
    c.fillRect(mx, my, mw, mh);
    c.shadowBlur = 0;

    // Inner open courtyard floor (warm sandstone)
    c.fillStyle = 'rgba(72, 54, 36, 0.68)';
    c.fillRect(mx + 42, my + 42, mw - 84, mh - 84);

    // Colonaded porticoes (riwaq) around all 4 inner sides
    c.strokeStyle = 'rgba(217, 164, 65, 0.32)';
    c.lineWidth = 1.3;
    c.strokeRect(mx + 42, my + 42, mw - 84, mh - 84);
    for (let px = mx + 54; px <= mx + mw - 54; px += 38) {
      c.fillStyle = 'rgba(245, 210, 122, 0.45)';
      c.beginPath(); c.arc(px, my + 46, 2.8, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(px, my + mh - 46, 2.8, 0, Math.PI * 2); c.fill();
    }
    for (let py = my + 58; py <= my + mh - 58; py += 38) {
      c.fillStyle = 'rgba(245, 210, 122, 0.45)';
      c.beginPath(); c.arc(mx + 46, py, 2.8, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(mx + mw - 46, py, 2.8, 0, Math.PI * 2); c.fill();
    }

    // Central octagonal courtyard fountain/basin
    c.strokeStyle = 'rgba(245, 210, 122, 0.42)';
    c.lineWidth = 1.5;
    c.beginPath(); c.arc(960, 445, 28, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(32, 48, 58, 0.55)';
    c.beginPath(); c.arc(960, 445, 22, 0, Math.PI * 2); c.fill();

    // Thick high exterior mansion walls with prominent OPEN DOUBLE-GATE at south center (960, 620)
    c.strokeStyle = '#D9A441';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(916, my + mh);
    c.lineTo(mx, my + mh);
    c.lineTo(mx, my);
    c.lineTo(mx + mw, my);
    c.lineTo(mx + mw, my + mh);
    c.lineTo(1004, my + mh);
    c.stroke();

    // Open gate leaves angled inward at (916..1004, 620)
    c.strokeStyle = '#FFD478';
    c.lineWidth = 4.5;
    c.beginPath();
    c.moveTo(916, my + mh); c.lineTo(916 + 18, my + mh - 36);
    c.moveTo(1004, my + mh); c.lineTo(1004 - 18, my + mh - 36);
    c.stroke();
    c.restore();

    _mansionPlanTex = cv;
    return _mansionPlanTex;
  }

  // --------------------------------------------------------------------------
  // 2. Shared Cinematic Drawing Helpers
  // --------------------------------------------------------------------------

  // Draw a monumental cedarwood door leaf (side: -1 = left, +1 = right)
  // edgeX = inner meeting edge of this door leaf; darkLevel in [0..1]
  function drawWoodenDoorLeaf(ctx, side, edgeX, opts = {}) {
    const tex = getWoodTex();
    const dark = opts.dark !== undefined ? opts.dark : 0.78;
    const ironBands = opts.ironBands || [210, 465, 725, 955];
    const rimGlow = opts.rimGlow || 0;
    const rimCol = opts.rimColor || 'rgba(255, 198, 96, 1)';
    const showKnocker = !!opts.knocker;

    const x0 = side < 0 ? edgeX - 1020 : edgeX;
    const w  = 1020;

    ctx.save();
    // Clip to door leaf region
    ctx.beginPath();
    ctx.rect(x0, -40, w, H + 80);
    ctx.clip();

    // Tile wood texture twice horizontally across the 1020px leaf
    ctx.drawImage(tex, x0, -20, 512, H + 40);
    ctx.drawImage(tex, x0 + 510, -20, 512, H + 40);

    // Heavy horizontal wrought-iron reinforcement straps + conical iron stud nails
    for (const by of ironBands) {
      const bh = opts.heavy ? 48 : 34;
      const ig = ctx.createLinearGradient(0, by - bh * 0.5, 0, by + bh * 0.5);
      ig.addColorStop(0, '#2C2A2C');
      ig.addColorStop(0.28, '#171618');
      ig.addColorStop(0.75, '#0C0B0D');
      ig.addColorStop(1, '#232022');
      ctx.fillStyle = ig;
      ctx.fillRect(x0, by - bh * 0.5, w, bh);

      // Subtle iron top/bottom bevel lines
      ctx.strokeStyle = 'rgba(180, 165, 145, 0.16)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x0, by - bh * 0.5); ctx.lineTo(x0 + w, by - bh * 0.5);
      ctx.stroke();

      // Forged nail studs along iron strap
      const studSpacing = opts.heavy ? 92 : 112;
      for (let sx = x0 + 42; sx < x0 + w - 24; sx += studSpacing) {
        ctx.fillStyle = '#09080A';
        ctx.beginPath(); ctx.arc(sx + 2, by + 2, opts.heavy ? 9.5 : 7, 0, Math.PI * 2); ctx.fill();
        const sg = ctx.createRadialGradient(sx - 2, by - 2, 1, sx, by, opts.heavy ? 9 : 6.5);
        sg.addColorStop(0, '#6B625A');
        sg.addColorStop(0.5, '#2A2624');
        sg.addColorStop(1, '#0F0D0E');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, by, opts.heavy ? 8.5 : 6.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Optional monumental bronze gate ring-knocker near the center meeting edge
    if (showKnocker) {
      const kx = side < 0 ? edgeX - 118 : edgeX + 118;
      const ky = 560;
      // Escutcheon rosette plate
      ctx.fillStyle = '#141110';
      ctx.beginPath(); ctx.arc(kx, ky, 36, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(196, 152, 86, 0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Heavy bronze ring hanging down
      ctx.strokeStyle = '#382C20';
      ctx.lineWidth = 11;
      ctx.beginPath(); ctx.arc(kx, ky + 42, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(220, 176, 108, 0.28)';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(kx, ky + 42, 40, -Math.PI * 0.85, -Math.PI * 0.15); ctx.stroke();
    }

    // Interior shadow darkness veil
    if (dark > 0) {
      ctx.fillStyle = `rgba(5, 5, 7, ${clamp(dark, 0, 0.96).toFixed(3)})`;
      ctx.fillRect(x0, -40, w, H + 80);
    }

    // Warm sunlit / firelit edge-bounce along the inner carved edge of the door!
    if (rimGlow > 0.01) {
      const gx0 = edgeX;
      const gx1 = side < 0 ? edgeX - 120 : edgeX + 120;
      const rg = ctx.createLinearGradient(gx0, 0, gx1, 0);
      rg.addColorStop(0, rimCol.replace(/[\d.]+\)$/, `${(rimGlow * 0.52).toFixed(3)})`));
      rg.addColorStop(0.22, rimCol.replace(/[\d.]+\)$/, `${(rimGlow * 0.18).toFixed(3)})`));
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rg;
      ctx.fillRect(Math.min(gx0, gx1), 0, 120, H);

      // Razor bright wood bevel catchlight right on the crack edge
      ctx.fillStyle = rimCol.replace(/[\d.]+\)$/, `${(rimGlow * 0.88).toFixed(3)})`);
      ctx.fillRect(side < 0 ? edgeX - 3.5 : edgeX, 0, 3.5, H);
    }

    ctx.restore();
  }

  // Draw a circular museum portrait medallion on tactical maps
  function drawMapMedallion(ctx, imgKey, x, y, r, borderCol, label, sub, alpha = 1) {
    const a = clamp(alpha, 0, 1);
    if (a <= 0.01) return;
    const img = Z.IMG[imgKey] || Z.IMG[imgKey + '_cut'];
    ctx.save();
    ctx.globalAlpha = a;

    // Outer ambient glow
    const ag = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 1.7);
    ag.addColorStop(0, borderCol === C.crimson ? 'rgba(200,40,30,0.42)' : 'rgba(217,164,65,0.38)');
    ag.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ag;
    ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, Math.PI * 2); ctx.fill();

    // Circular clipped portrait (head/upper chest framing)
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#120E0C';
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    if (img && img.naturalWidth > 0) {
      const sc = (r * 2.35) / Math.min(img.naturalWidth, img.naturalHeight);
      const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
      ctx.drawImage(img, x - dw * 0.5, y - dh * 0.36, dw, dh);
    }
    ctx.restore();

    // Double bronze-crimson ring
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(245, 210, 122, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, Math.PI * 2); ctx.stroke();

    // Caption pill beneath (clamped above y=855)
    if (label) {
      const ly = Math.min(y + r + 14, 818);
      ctx.font = `700 21px ${FONT_SERIF}`;
      const lw = ctx.measureText(label).width;
      ctx.font = `500 14px ${FONT_SANS}`;
      const sw = sub ? ctx.measureText(sub).width : 0;
      const pw = Math.max(lw, sw) + 32;
      const ph = sub ? 50 : 32;
      ctx.fillStyle = 'rgba(10, 8, 7, 0.88)';
      ctx.fillRect(x - pw * 0.5, ly, pw, ph);
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x - pw * 0.5, ly, pw, ph);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = `700 20px ${FONT_SERIF}`;
      ctx.fillStyle = C.ashWhite;
      ctx.fillText(label, x, ly + 6);
      if (sub) {
        ctx.font = `500 13px ${FONT_SANS}`;
        ctx.fillStyle = '#F5C4A8';
        ctx.fillText(sub, x, ly + 30);
      }
    }
    ctx.restore();
  }

  // Draw an animated curved tactical arrow along a quadratic bezier
  function drawTacticalArrow(ctx, x0, y0, cx, cy, x1, y1, prog, opts = {}) {
    const p = clamp(prog, 0, 1);
    if (p <= 0.005) return;
    const col = opts.color || C.crimson;
    const glow = opts.glow || 'rgba(235, 68, 36, 0.72)';
    const w = opts.width || 9;
    const dashed = !!opts.dashed;
    const N = 40;
    const maxI = Math.max(1, Math.floor(N * p));

    function pt(u) {
      const m = 1 - u;
      return [m * m * x0 + 2 * m * u * cx + u * u * x1, m * m * y0 + 2 * m * u * cy + u * u * y1];
    }

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) ctx.setLineDash([12, 9]);

    // Outer glow stroke
    ctx.shadowColor = glow;
    ctx.shadowBlur = 18;
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i <= maxI; i++) {
      const [px, py] = pt((i / N) * (p / (maxI / N)));
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Inner bright core
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = opts.coreColor || 'rgba(255, 218, 152, 0.55)';
    ctx.lineWidth = Math.max(1.8, w * 0.28);
    ctx.stroke();

    // Arrowhead at tip
    const [tx, ty] = pt(p);
    const [px, py] = pt(Math.max(0, p - 0.035));
    const ang = Math.atan2(ty - py, tx - px);
    const hs = opts.headSize || (w * 2.4);
    ctx.translate(tx, ty);
    ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(hs * 0.55, 0);
    ctx.lineTo(-hs * 0.65, -hs * 0.52);
    ctx.lineTo(-hs * 0.32, 0);
    ctx.lineTo(-hs * 0.65, hs * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Draw a localized glowing fire & rising smoke bloom on the tactical Basra map
  function drawMapFireBloom(ctx, x, y, t, igniteProg, label, seed = 101) {
    const p = clamp(igniteProg, 0, 1);
    if (p <= 0.005) return;
    const ep = easeOut3(p);
    const r = rng(seed);
    const flick = 0.86 + 0.14 * Math.sin(t * 7.8 + seed);

    ctx.save();
    // 1. Expanding ignition shock ring
    if (p < 0.95) {
      const rr = lerp(12, 135, ep);
      ctx.strokeStyle = `rgba(255, 132, 48, ${((1 - p) * 0.72).toFixed(3)})`;
      ctx.lineWidth = 3 * (1 - p * 0.6);
      ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.stroke();
    }

    // 2. Radiating crimson-orange city block firelight
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = (58 + 52 * ep) * flick;
    const g = ctx.createRadialGradient(x, y, 4, x, y, gr);
    g.addColorStop(0, `rgba(255, 224, 128, ${(0.88 * ep).toFixed(3)})`);
    g.addColorStop(0.32, `rgba(236, 86, 24, ${(0.62 * ep).toFixed(3)})`);
    g.addColorStop(0.72, `rgba(176, 26, 12, ${(0.28 * ep).toFixed(3)})`);
    g.addColorStop(1, 'rgba(120, 12, 6, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, gr, 0, Math.PI * 2); ctx.fill();

    // 3. Clustered dancing flame tongues
    for (let i = 0; i < 7; i++) {
      const ox = (r() - 0.5) * 44 * ep;
      const oy = (r() - 0.5) * 26 * ep;
      const fh = (22 + r() * 34) * ep * flick;
      const fw = 8 + r() * 11;
      const sw = Math.sin(t * (5.5 + r() * 4) + i * 1.7) * 7;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 196, 78, 0.72)' : 'rgba(234, 78, 22, 0.66)';
      ctx.beginPath();
      ctx.moveTo(x + ox - fw, y + oy + 4);
      ctx.quadraticCurveTo(x + ox - fw * 0.3, y + oy - fh * 0.6, x + ox + sw, y + oy - fh);
      ctx.quadraticCurveTo(x + ox + fw * 0.4, y + oy - fh * 0.55, x + ox + fw, y + oy + 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Rising dark soot smoke column drifting NE
    for (let s = 0; s < 6; s++) {
      const prog = ((t * 0.28 + s / 6) % 1);
      const sx = x + prog * 48 + Math.sin(t * 1.4 + s) * 8;
      const sy = y - 16 - prog * 115 * ep;
      const sr = (14 + prog * 36) * ep;
      const sa = Math.sin(prog * Math.PI) * 0.42 * ep;
      const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
      sg.addColorStop(0, `rgba(26, 18, 16, ${sa.toFixed(3)})`);
      sg.addColorStop(1, 'rgba(18, 12, 10, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }

    // 5. Crisp burning district plaque
    if (label) {
      const ly = Math.min(y + 42, 835);
      ctx.globalAlpha = ep;
      ctx.font = `700 22px ${FONT_SERIF}`;
      const tw = ctx.measureText(label).width;
      const bw = tw + 40, bh = 34;
      ctx.fillStyle = 'rgba(20, 7, 5, 0.88)';
      ctx.fillRect(x - bw * 0.5, ly - bh * 0.5, bw, bh);
      ctx.strokeStyle = 'rgba(242, 102, 36, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(x - bw * 0.5, ly - bh * 0.5, bw, bh);
      // Pulsing ember dot
      ctx.fillStyle = '#FF6228';
      ctx.beginPath(); ctx.arc(x - bw * 0.5 + 14, ly, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFE4B8';
      ctx.fillText(label, x - bw * 0.5 + 26, ly + 1);
    }
    ctx.restore();
  }

  // Draw an Opus 5.5 articulated colorful Basra laborer carrying a glowing terracotta bread oven (tannūr)
  function drawOvenBearer(ctx, x, y, scale, phase, t, seed, hopeFactor = 1.0) {
    const flick = 0.86 + 0.14 * Math.sin(t * 6.5 + seed * 3.1);
    const charH = 145 * scale;
    const carryPose = Object.assign({}, Z.POSE.carry(phase), { face: 1 });
    const bobPx = (carryPose.bob || 0) * charH;

    const basraRobes = Z.FACTION_ROBES.basra;
    const robeCol = basraRobes[Math.abs(Math.floor(seed)) % basraRobes.length];
    const sashCols = ['#C85A32', '#2B7A78', '#A64B2A', '#3E6B9C', '#B87A2E'];
    const sashCol = sashCols[Math.abs(Math.floor(seed)) % sashCols.length];

    ctx.save();
    // Warm ground contact shadow
    ctx.fillStyle = 'rgba(24, 14, 10, 0.42)';
    ctx.beginPath(); ctx.ellipse(x, y + 4 * scale, 30 * scale, 7 * scale, 0, 0, Math.PI * 2); ctx.fill();

    // 1. Vibrant outlined & rim-lit articulated Basra laborer steadily carrying the oven
    Z.drawArticulatedChar(ctx, x, y, charH, carryPose, {
      robe: robeCol,
      sash: sashCol,
      turban: '#F6EBD5',
      skin: '#D69968',
      legColor: '#4A3424',
      rim: '#FFE59A',
      outline: '#160E1E',
      t,
    });

    // 2. Sculpted Glowing Terracotta Clay Bread Oven (Tannūr) locked atop head & steadying hands
    ctx.translate(x + 0.024 * charH, y - 1.028 * charH - bobPx);
    ctx.scale(scale, scale);

    // Woven cloth head-cushion ring & wooden carrying board gripped by raised hands
    ctx.fillStyle = '#B88446';
    ctx.strokeStyle = '#160E1E';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.ellipse(0, 1, 20, 5.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#7E4E28';
    ctx.fillRect(-45, -7, 90, 7);
    ctx.strokeRect(-45, -7, 90, 7);

    const oy = -7; // base of terracotta beehive oven on carrying board
    const oh = 52; // height of beehive dome
    const ow = 31; // half-width at base

    // Soft warm amber aura radiating around the glowing oven
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const aura = ctx.createRadialGradient(0, oy - oh * 0.52, 5, 0, oy - oh * 0.52, 74 * flick);
    aura.addColorStop(0, `rgba(255, 212, 108, ${(0.52 * hopeFactor * flick).toFixed(3)})`);
    aura.addColorStop(0.45, `rgba(242, 124, 38, ${(0.24 * hopeFactor * flick).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(210, 76, 20, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath(); ctx.arc(0, oy - oh * 0.52, 74 * flick, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Rich sunlit terracotta clay beehive dome + crisp ink outline
    const clayG = ctx.createLinearGradient(-ow, oy - oh, ow, oy);
    clayG.addColorStop(0, '#D97B46');
    clayG.addColorStop(0.48, '#A95228');
    clayG.addColorStop(1, '#5E2914');
    ctx.fillStyle = clayG;
    ctx.strokeStyle = '#180E1A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-ow, oy);
    ctx.bezierCurveTo(-ow - 4, oy - oh * 0.52, -ow * 0.72, oy - oh * 0.94, -16, oy - oh);
    ctx.lineTo(16, oy - oh);
    ctx.bezierCurveTo(ow * 0.72, oy - oh * 0.94, ow + 4, oy - oh * 0.52, ow, oy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm golden rim-light along oven left shoulder
    ctx.strokeStyle = `rgba(255, 224, 138, ${(0.72 * hopeFactor * flick).toFixed(3)})`;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-ow + 1, oy - 4);
    ctx.bezierCurveTo(-ow - 2, oy - oh * 0.52, -ow * 0.68, oy - oh * 0.90, -15, oy - oh + 1);
    ctx.stroke();

    // Clay coil texture ridges
    ctx.strokeStyle = 'rgba(255, 202, 132, 0.34)';
    ctx.lineWidth = 1.3;
    for (let k = 1; k <= 3; k++) {
      const ry = oy - oh * (k * 0.23);
      const rw = ow * (1 - k * 0.12);
      ctx.beginPath();
      ctx.moveTo(-rw, ry);
      ctx.quadraticCurveTo(0, ry + 3.5, rw, ry);
      ctx.stroke();
    }

    // Glowing top mouth of the bread oven
    const mouthG = ctx.createRadialGradient(0, oy - oh, 2, 0, oy - oh, 20);
    mouthG.addColorStop(0, `rgba(255, 248, 205, ${(0.98 * hopeFactor * flick).toFixed(3)})`);
    mouthG.addColorStop(0.5, `rgba(255, 162, 52, ${(0.84 * hopeFactor * flick).toFixed(3)})`);
    mouthG.addColorStop(1, 'rgba(200, 62, 16, 0)');
    ctx.fillStyle = mouthG;
    ctx.beginPath(); ctx.ellipse(0, oy - oh + 1, 17, 6.5, 0, 0, Math.PI * 2); ctx.fill();

    // Glowing lower hearth fire-arch on oven front
    ctx.fillStyle = `rgba(255, 206, 98, ${(0.92 * hopeFactor * flick).toFixed(3)})`;
    ctx.strokeStyle = '#38170A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(4, oy - 14, 7.5, Math.PI, 0);
    ctx.lineTo(11.5, oy - 6);
    ctx.lineTo(-3.5, oy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curling white bread-steam wisps rising gracefully into the golden evening air
    for (let w = 0; w < 3; w++) {
      const sp = ((t * 0.45 + seed * 0.37 + w * 0.33) % 1);
      const sy0 = oy - oh - 3 - sp * 16;
      const sh  = 38 + sp * 34;
      const sw  = Math.sin(t * 2.1 + seed + w * 2.1) * (9 + sp * 11);
      const sa  = Math.sin(sp * Math.PI) * 0.44 * hopeFactor;
      if (sa <= 0.01) continue;
      ctx.strokeStyle = `rgba(255, 248, 232, ${sa.toFixed(3)})`;
      ctx.lineWidth = 3.0 + sp * 4.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo((w - 1) * 6, sy0);
      ctx.bezierCurveTo(
        (w - 1) * 7 + sw * 0.5, sy0 - sh * 0.38,
        (w - 1) * 8 - sw * 0.6, sy0 - sh * 0.72,
        (w - 1) * 9 + sw * 0.9, sy0 - sh
      );
      ctx.stroke();
    }

    ctx.restore();
  }

  // ==========================================================================
  // ACT 3: 破城 · 门缝黄色矛缨 · 三区起火 · 墓地夜营 (107.227 .. 148.206s)
  // ==========================================================================
  window.drawAct3 = function(ctx, t, TL) {
    // Subtle entry fade from Act 2 at 107.227s
    const act3In  = sst(107.227, 107.58, t);
    const act3Out = 1 - sst(147.82, 148.206, t);

    // ------------------------------------------------------------------------
    // SEGMENT 3A (107.227 .. 113.360s): Friday Sept 7 Breach & Basra City Plan
    // ------------------------------------------------------------------------
    if (t < 113.360) {
      const local = t - 107.227;
      const mapTex = getBasraMapTex();
      const z = lerp(1.00, 1.065, sst(107.23, 113.36, t));
      const px = lerp(0, 34, sst(107.23, 113.36, t));
      const py = lerp(0, -18, sst(107.23, 113.36, t));

      ctx.save();
      ctx.translate(W * 0.5 + px, H * 0.5 + py);
      ctx.scale(z, z);
      ctx.drawImage(mapTex, -W * 0.5, -H * 0.5);

      // L27 (107.6..110.3s): Golden Friday prayer-call ripples emanating from Great Mosque
      const prayerA = sst(107.45, 108.1, t) * (1 - sst(110.9, 112.4, t));
      if (prayerA > 0.01) {
        const mx = BASRA_PTS.mosque.x - W * 0.5;
        const my = BASRA_PTS.mosque.y - H * 0.5;
        // Warm golden mosque sanctuary glow
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 120);
        mg.addColorStop(0, `rgba(255, 220, 130, ${(0.55 * prayerA).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(217, 164, 65, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(mx, my, 120, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // 4 concentric expanding golden sound waves ("聚礼的钟声还没散")
        for (let i = 0; i < 4; i++) {
          const rp = ((local * 0.42 + i * 0.25) % 1);
          const rad = 28 + rp * 340;
          const ra = (1 - rp) * 0.58 * prayerA;
          ctx.strokeStyle = `rgba(245, 210, 122, ${ra.toFixed(3)})`;
          ctx.lineWidth = 2.4 * (1 - rp * 0.55);
          ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.stroke();
        }
        // Subtle floating caption near mosque
        ctx.save();
        ctx.globalAlpha = prayerA * 0.92;
        ctx.font = `600 18px ${FONT_SERIF}`;
        ctx.fillStyle = C.goldBright;
        ctx.textAlign = 'center';
        ctx.shadowColor = '#000'; ctx.shadowBlur = 10;
        ctx.fillText('周五聚礼 · 宣礼余音未散', mx, my - 58);
        ctx.restore();
      }

      // L28 (110.7..113.3s): Crimson Spearhead Arrow Slashes Into Banu Sa'd Gate!
      const breachP = sst(110.55, 112.45, t);
      if (breachP > 0.005) {
        const x0 = 185 - W * 0.5, y0 = 815 - H * 0.5;
        const cx = 485 - W * 0.5, cy = 672 - H * 0.5;
        const x1 = 795 - W * 0.5, y1 = 548 - H * 0.5;
        drawTacticalArrow(ctx, x0, y0, cx, cy, x1, y1, easeOut3(breachP), {
          color: '#D92B1E',
          glow: 'rgba(255, 68, 32, 0.85)',
          width: 12,
          headSize: 28,
        });

        // Breach shockwave right at Banu Sa'd Gate when arrow pierces it
        const gateHit = sst(111.05, 112.35, t);
        if (gateHit > 0.01 && gateHit < 0.99) {
          const gr = lerp(10, 125, easeOut3(gateHit));
          ctx.strokeStyle = `rgba(255, 92, 46, ${((1 - gateHit) * 0.85).toFixed(3)})`;
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(cx, cy, gr, 0, Math.PI * 2); ctx.stroke();
        }

        // Galloping dust trail puffs along the spearhead
        const rr = rng(87109073);
        for (let d = 0; d < 14; d++) {
          const u = (d / 14) * breachP;
          const m = 1 - u;
          const dx = m * m * x0 + 2 * m * u * cx + u * u * x1 + (rr() - 0.5) * 32;
          const dy = m * m * y0 + 2 * m * u * cy + u * u * y1 + (rr() - 0.5) * 26;
          const dr = 14 + rr() * 24;
          const dg = ctx.createRadialGradient(dx, dy, 2, dx, dy, dr);
          dg.addColorStop(0, `rgba(218, 176, 122, ${(0.22 * breachP).toFixed(3)})`);
          dg.addColorStop(1, 'rgba(180, 130, 80, 0)');
          ctx.fillStyle = dg;
          ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();

      // Circular museum portrait medallion of Ali ibn Aban (screen space so super crisp)
      const medA = sst(110.85, 111.45, t) * (1 - sst(112.95, 113.36, t));
      drawMapMedallion(ctx, 'ali_aban', 320, 515, 68, C.crimson, '阿里·伊本·阿班', '率先破城杀入巴士拉', medA);

      // Subtle dark bottom shade for subtitle clarity
      const sg = ctx.createLinearGradient(0, 790, 0, H);
      sg.addColorStop(0, 'rgba(5,7,11,0)');
      sg.addColorStop(1, 'rgba(5,7,11,0.78)');
      ctx.fillStyle = sg; ctx.fillRect(0, 790, W, 290);

      // Headers & Documentary Truth Stamp
      const uiA = act3In * (1 - sst(112.95, 113.36, t));
      Z.drawChapterHeader(ctx, '第三幕 · 破城', '871年9月7日 · 周五聚礼日', uiA);
      Z.drawTruthStamp(ctx, '史实', uiA);

      // Smooth fade into Door-Crack POV
      const fOut = sst(113.02, 113.36, t);
      if (fOut > 0.005) {
        ctx.fillStyle = `rgba(5,7,11,${fOut.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ------------------------------------------------------------------------
    // SEGMENT 3B (113.360 .. 128.686s): SIGNATURE SET-PIECE #1 — DOOR-CRACK POV!
    // ------------------------------------------------------------------------
    else if (t < 128.686) {
      // Sub-beat 3B-1 (113.360 .. 117.850s): Running against the crowd & slamming doors shut!
      if (t < 117.850) {
        const segIn = sst(113.36, 113.68, t);
        const doorClose = easeInOut3(sst(115.65, 116.82, t));
        const boltDrop  = easeIn3(sst(116.72, 117.16, t));
        const boltHitDt = t - 117.16;
        const shakeAmp  = (boltHitDt >= 0 && boltHitDt < 0.34) ? Math.exp(-boltHitDt * 12) * 14 : 0;
        const shx = Math.sin(boltHitDt * 85) * shakeAmp;
        const shy = Math.cos(boltHitDt * 72) * shakeAmp * 0.65;

        ctx.save();
        ctx.translate(shx, shy);

        // BRIGHT SUNLIT GOLDEN-DAY Basra afternoon street (Opus 5.5 luminous palette!)
        const runSwayX = (1 - doorClose) * Math.sin(t * 7.5) * 8;
        const runSwayY = (1 - doorClose) * Math.abs(Math.cos(t * 7.5)) * 5;
        Z.drawSky(ctx, 'goldenDay', 500, t);
        Z.drawBgCover(ctx, 'bg_mosque', {
          zoom: lerp(1.06, 1.15, sst(113.36, 116.8, t)),
          panX: lerp(35, -20, sst(113.36, 116.8, t)) + runSwayX,
          panY: runSwayY,
          alpha: 0.78,
          dim: 0.16,
          tint: 'rgba(255, 206, 118, 0.14)',
          subShade: 0.54,
        });

        // Diagonal golden afternoon sunbeams slicing brightly across the sandstone street
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let b = 0; b < 5; b++) {
          const bx = 380 + b * 290;
          const bg = ctx.createLinearGradient(bx + 140, 0, bx - 160, 820);
          bg.addColorStop(0, 'rgba(255, 232, 152, 0.24)');
          bg.addColorStop(0.65, 'rgba(255, 196, 102, 0.10)');
          bg.addColorStop(1, 'rgba(230, 150, 60, 0)');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(bx + 120, 0); ctx.lineTo(bx + 250, 0);
          ctx.lineTo(bx - 120, 860); ctx.lineTo(bx - 250, 860);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Warm sunlit sandstone street ground plane & rising ochre dust haze
        const dustG = ctx.createLinearGradient(0, 635, 0, 960);
        dustG.addColorStop(0, 'rgba(218, 172, 108, 0)');
        dustG.addColorStop(0.32, 'rgba(196, 146, 86, 0.42)');
        dustG.addColorStop(0.76, 'rgba(124, 84, 46, 0.62)');
        dustG.addColorStop(1, 'rgba(28, 18, 14, 0.82)');
        ctx.fillStyle = dustG;
        ctx.fillRect(0, 635, W, 325);

        // 26 COLORFUL ARTICULATED FLEEING TOWNSFOLK streaming LEFT -> RIGHT (depth-sorted!)
        const rCrowd = rng(87109075);
        const fleePalette = ['#F5E8CC', '#FFB547', '#2EC4B6', '#4A90E2', '#F4C96B', '#E07842', '#EFE0BE', '#5AA8D6'];
        const fleeTurbs   = ['#FFF5DE', '#EBD5A8', '#D8E8F4', '#F8E3B4'];
        const citizens = [];
        for (let i = 0; i < 26; i++) {
          citizens.push({
            idx: i,
            startX: -200 + rCrowd() * 2120,
            spd: 195 + rCrowd() * 145,
            depth: rCrowd(),
            robe: fleePalette[i % fleePalette.length],
            turban: fleeTurbs[i % fleeTurbs.length],
            hasBundle: (i % 2 === 0 || i % 3 === 0),
          });
        }
        citizens.sort((a, b) => a.depth - b.depth);

        for (const ct of citizens) {
          const fy = lerp(692, 846, ct.depth);
          const fh = lerp(112, 178, ct.depth);
          const fx = ((ct.startX + (t - 113.36) * ct.spd) % 2320) - 200;
          const ph = t * (8.6 + ct.depth * 2.6) + ct.idx * 1.37;
          // Warm ground shadow
          ctx.fillStyle = 'rgba(34, 20, 12, 0.34)';
          ctx.beginPath(); ctx.ellipse(fx, fy + 3, fh * 0.22, fh * 0.045, 0, 0, Math.PI * 2); ctx.fill();
          Z.drawArticulatedChar(ctx, fx, fy, fh, Object.assign({}, Z.POSE.flee(ph), { face: 1 }), {
            robe: ct.robe,
            sash: '#FAF0DC',
            turban: ct.turban,
            skin: '#D69868',
            legColor: '#4A3426',
            bundle: ct.hasBundle,
            rim: '#FFF2C6',
            outline: '#181020',
            t,
          });
        }

        // LONE HERO FIGURE — IBN SIM'AN in bright cream-indigo robe racing RIGHT -> LEFT against the tide!
        const simanProg = sst(113.45, 116.15, t);
        if (simanProg < 0.98) {
          const sx = lerp(1490, 885, easeOut3(simanProg));
          const sy = lerp(820, 770, simanProg);
          const sh = lerp(188, 162, simanProg);
          // Warm golden spotlight halo so viewer instantly tracks Ibn Sim'an against the fleeing crowd
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const hg = ctx.createRadialGradient(sx, sy - sh * 0.52, 10, sx, sy - sh * 0.52, 108);
          hg.addColorStop(0, 'rgba(255, 228, 138, 0.44)');
          hg.addColorStop(1, 'rgba(255, 186, 72, 0)');
          ctx.fillStyle = hg;
          ctx.beginPath(); ctx.arc(sx, sy - sh * 0.52, 108, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

          ctx.fillStyle = 'rgba(24, 16, 12, 0.42)';
          ctx.beginPath(); ctx.ellipse(sx, sy + 4, 42, 9, 0, 0, Math.PI * 2); ctx.fill();

          Z.drawArticulatedChar(ctx, sx, sy, sh, Object.assign({}, Z.POSE.run(t * 11.5, 1.05), { face: -1 }), {
            robe: '#F6ECD4',
            sash: '#2E5EA8',
            turban: '#2C5699',
            skin: '#DBA06E',
            legColor: '#253456',
            rim: '#FFF2A8',
            outline: '#120C1E',
            t,
          });

          // Floating subtle tracker tag above Ibn Sim'an
          const tagA = sst(113.8, 114.3, t) * (1 - sst(115.65, 116.15, t));
          if (tagA > 0.01) {
            ctx.save();
            ctx.globalAlpha = tagA;
            ctx.font = `700 20px ${FONT_SERIF}`;
            const label = '居民 · 伊本·西姆安';
            const lw = ctx.measureText(label).width + 28;
            const lx = clamp(sx - lw * 0.5, 48, W - lw - 48);
            const ly = sy - sh - 44;
            ctx.fillStyle = 'rgba(12, 16, 28, 0.88)';
            ctx.fillRect(lx, ly, lw, 34);
            ctx.strokeStyle = 'rgba(245, 210, 122, 0.78)';
            ctx.lineWidth = 1.4;
            ctx.strokeRect(lx, ly, lw, 34);
            ctx.fillStyle = '#FFE496';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, lx + lw * 0.5, ly + 18);
            ctx.restore();
          }
        }

        // TWO MASSIVE CEDARWOOD DOORS SWINGING SHUT TO LEAVE VERTICAL SLIT (x=885..1035)
        if (doorClose > 0.005) {
          const halfGap = lerp(990, 75, doorClose);
          const leftEdge  = W * 0.5 - halfGap;
          const rightEdge = W * 0.5 + halfGap;
          drawWoodenDoorLeaf(ctx, -1, leftEdge, {
            dark: lerp(0.55, 0.84, doorClose),
            rimGlow: 0.78 * doorClose,
            rimColor: 'rgba(255, 206, 112, 1)',
          });
          drawWoodenDoorLeaf(ctx, 1, rightEdge, {
            dark: lerp(0.55, 0.84, doorClose),
            rimGlow: 0.78 * doorClose,
            rimColor: 'rgba(255, 206, 112, 1)',
          });

          // Heavy Wooden Crossbar (门闩) slamming into iron brackets at y=745!
          if (boltDrop > 0.005) {
            const barY = lerp(635, 745, boltDrop);
            const barRot = lerp(-0.18, 0, boltDrop);
            ctx.save();
            ctx.translate(W * 0.5, barY);
            ctx.rotate(barRot);
            ctx.shadowColor = 'rgba(0,0,0,0.92)';
            ctx.shadowBlur = 24;
            const bg = ctx.createLinearGradient(0, -24, 0, 24);
            bg.addColorStop(0, '#3D291A');
            bg.addColorStop(0.5, '#24170E');
            bg.addColorStop(1, '#120B07');
            ctx.fillStyle = bg;
            ctx.fillRect(-520, -22, 1040, 44);
            ctx.strokeStyle = 'rgba(218, 174, 102, 0.25)';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(-520, -22, 1040, 44);
            // Iron mounting brackets on left & right doors
            ctx.fillStyle = '#141315';
            ctx.fillRect(-440, -34, 42, 68);
            ctx.fillRect(398, -34, 42, 68);
            ctx.restore();
          }

          // Indoor dust puff kicked up by the slamming crossbar
          if (boltHitDt >= 0 && boltHitDt < 0.65) {
            const dp = boltHitDt / 0.65;
            const rD = rng(87109076);
            ctx.save();
            for (let i = 0; i < 18; i++) {
              const px = W * 0.5 + (rD() - 0.5) * 190;
              const py = 745 + (rD() - 0.5) * 40 - dp * (25 + rD() * 55);
              const pr = 8 + rD() * 22 + dp * 28;
              const pa = (1 - dp) * 0.26;
              const dg = ctx.createRadialGradient(px, py, 1, px, py, pr);
              dg.addColorStop(0, `rgba(245, 206, 132, ${pa.toFixed(3)})`);
              dg.addColorStop(1, 'rgba(200, 150, 80, 0)');
              ctx.fillStyle = dg;
              ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
          }
        }
        ctx.restore();

        // Headers & Truth Stamp
        Z.drawChapterHeader(ctx, '第三幕 · 门缝目击', '871年9月7日 · 巴士拉街巷', segIn);
        Z.drawTruthStamp(ctx, '史实 · 伊本·西姆安目击', segIn);

        if (segIn < 0.99) {
          ctx.fillStyle = `rgba(5,7,11,${(1 - segIn).toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      // Sub-beat 3B-2 (117.850 .. 124.400s): THROUGH THE DOOR CRACK — CAVALRY & SLOW-MO YELLOW TASSEL!
      else if (t < 124.400) {
        // Hidden eyewitness subtle breathing / heartbeat camera sway
        const breathX = Math.sin(t * 2.05) * 4.2 + Math.sin(t * 4.7) * 1.1;
        const breathY = Math.cos(t * 1.65) * 2.8;
        const cx = W * 0.5 + breathX;

        // Slit widens organically as Ibn Sim'an leans closer to the vertical crack!
        // 75px -> 148px half-width (total crack 150px -> 296px wide, centered x=812..1108)
        const widen = easeInOut3(sst(118.4, 121.3, t));
        const halfW = lerp(75, 148, widen);
        const slitL = cx - halfW;
        const slitR = cx + halfW;

        // Monotonic non-linear time warp for SILKY 0.25x SLOW MOTION during 120.95..124.20s!
        // Integrate speed(u): 1.0 before 120.85, smoothly eases down to 0.22 across 120.85..121.35, holds 0.22!
        let warpt = 0;
        {
          const t0 = 117.85;
          const steps = 40;
          const dt = (t - t0) / steps;
          for (let i = 0; i < steps; i++) {
            const u = t0 + (i + 0.5) * dt;
            const slowBlend = sst(120.75, 121.35, u);
            const rate = lerp(1.0, 0.23, slowBlend);
            warpt += dt * rate;
          }
        }
        const slowMoFactor = sst(120.85, 121.45, t);

        // ---- LAYER 1: BLAZING SUNLIT STREET VIEWPORT (CLIPPED CLEANLY TO THE DOOR CRACK!) ----
        ctx.save();
        ctx.beginPath();
        ctx.rect(slitL - 4, 0, (slitR - slitL) + 8, H);
        ctx.clip();

        // Blazing sunlit golden-day Basra alleyway viewport inside the vertical crack!
        Z.drawSky(ctx, 'goldenDay', 490, t);
        Z.drawBgCover(ctx, 'bg_mosque', {
          zoom: lerp(1.16, 1.28, slowMoFactor),
          panX: -20 + breathX * 1.4,
          panY: -16 + breathY * 1.4,
          alpha: 0.78,
          dim: 0.06,
          tint: 'rgba(255, 206, 118, 0.16)',
          subShade: 0.48,
        });

        // Intense sunlit street atmosphere (razor-contrast bright slit against dark cedar planks!)
        const sunWash = ctx.createLinearGradient(cx, 0, cx, 780);
        sunWash.addColorStop(0, 'rgba(255, 236, 174, 0.34)');
        sunWash.addColorStop(0.55, 'rgba(255, 204, 118, 0.22)');
        sunWash.addColorStop(1, 'rgba(72, 46, 26, 0.36)');
        ctx.fillStyle = sunWash;
        ctx.fillRect(slitL - 10, 0, slitR - slitL + 20, 820);

        // Diagonal golden sunbeams cutting across street dust
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const beamG = ctx.createLinearGradient(cx + 120, 80, cx - 130, 740);
        beamG.addColorStop(0, 'rgba(255, 240, 176, 0.42)');
        beamG.addColorStop(0.55, 'rgba(255, 208, 108, 0.20)');
        beamG.addColorStop(1, 'rgba(255, 176, 68, 0)');
        ctx.fillStyle = beamG;
        ctx.beginPath();
        ctx.moveTo(cx + 40, 0); ctx.lineTo(cx + 220, 0);
        ctx.lineTo(cx - 80, 780); ctx.lineTo(cx - 240, 780);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Distant articulated crimson-ochre Zanj spear-infantry marching in sunlit dust behind the riders
        for (let f = 0; f < 5; f++) {
          const fx = slitL - 80 + ((warpt * 140 + f * 125) % 580);
          Z.drawArticulatedChar(ctx, fx, 684 + (f % 2) * 14, 118, Object.assign({}, Z.POSE.march(warpt * 6.5 + f * 1.9), { face: 1 }), {
            robe: Z.FACTION_ROBES.zanj[f % Z.FACTION_ROBES.zanj.length],
            turban: '#F6EBD5',
            spear: 0.10,
            rim: '#FFE8A0',
            outline: '#1A1020',
            t,
          });
        }

        // CAVALRYMAN #1 (Outrider galloping swiftly LEFT -> RIGHT, 117.95..119.45s)
        {
          const x1 = 440 + warpt * 560;
          if (x1 > 580 && x1 < 1340) {
            Z.drawHorseman(ctx, x1, 632 + breathY, 1.24, 1, warpt * 11.2, {
              faction: 'zanj',
              horseColor: '#7E4C2A',
              cloakColor: '#C83428',
              tunicColor: '#F0CF94',
              turbanColor: '#FAF0D6',
              rimColor: '#FFF0A8',
              lance: true,
              yellowTassel: false,
            });
          }
        }

        // CAVALRYMAN #2 (Flank lancer galloping LEFT -> RIGHT, 119.05..120.75s)
        {
          const x2 = -150 + warpt * 525;
          if (x2 > 580 && x2 < 1340) {
            Z.drawHorseman(ctx, x2, 622 + breathY, 1.38, 1, warpt * 10.6 + 1.8, {
              faction: 'zanj',
              horseColor: '#6C3D20',
              cloakColor: '#B82E24',
              tunicColor: '#EBC586',
              turbanColor: '#F6E8CC',
              rimColor: '#FFF0A8',
              lance: true,
              yellowTassel: false,
            });
          }
        }

        // LEAD RIDER — ALI IBN ABAN WITH CHESTNUT WARHORSE, CRIMSON CLOAK & BLAZING SLOW-MO YELLOW SPEAR TASSEL!
        // Calibrated using warpt:
        //   At t=120.85s: warpt ≈ 3.00 -> xLead ≈ 718 (lance tip + yellow tassel entering slit!)
        //   At t=121.35s: warpt ≈ 3.25 -> xLead ≈ 765 (yellow tassel glowing right at x≈988!)
        //   At t=124.20s: warpt ≈ 3.91 -> xLead ≈ 887 (horseman & yellow tassel gliding across dead center!)
        const xLead = 162 + warpt * 185;
        const leadScale = lerp(1.52, 1.66, slowMoFactor);
        const leadY = 614 + breathY;
        const leadPhase = warpt * 9.8 + 0.6;
        if (xLead > 480 && xLead < 1420) {
          Z.drawHorseman(ctx, xLead, leadY, leadScale, 1, leadPhase, {
            faction: 'zanj',
            horseColor: '#864F28',
            cloakColor: '#DA3426',
            tunicColor: '#F4D89C',
            turbanColor: '#FFF4DC',
            rimColor: '#FFF3B0',
            lance: true,
            yellowTassel: true,
          });

          // Extra liquid-gold cinematic halo on the yellow silk tassel during 0.25x slow motion!
          if (slowMoFactor > 0.02) {
            const bob = Math.sin(leadPhase * 2) * 5.5 * leadScale;
            const tasselWorldX = xLead + 124 * leadScale;
            const tasselWorldY = leadY + bob + (-84) * leadScale;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const pulse = 0.88 + 0.12 * Math.sin(t * 5.2);
            const tg = ctx.createRadialGradient(tasselWorldX, tasselWorldY, 6, tasselWorldX, tasselWorldY, 108 * pulse);
            tg.addColorStop(0, `rgba(255, 238, 128, ${(0.56 * slowMoFactor).toFixed(3)})`);
            tg.addColorStop(0.4, `rgba(255, 198, 42, ${(0.28 * slowMoFactor).toFixed(3)})`);
            tg.addColorStop(1, 'rgba(255, 160, 20, 0)');
            ctx.fillStyle = tg;
            ctx.beginPath(); ctx.arc(tasselWorldX, tasselWorldY, 108 * pulse, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
        }

        // Swirling sunlit dust clouds & golden motes kicked up by hooves inside the crack
        const rDust = rng(87109077);
        for (let d = 0; d < 28; d++) {
          const dx = slitL - 30 + ((rDust() * 440 + warpt * (45 + rDust() * 75)) % (slitR - slitL + 80));
          const dy = 240 + rDust() * 520 + Math.sin(t * 1.4 + d) * 14;
          const dr = 1.6 + rDust() * 3.8;
          ctx.fillStyle = `rgba(255, 232, 164, ${(0.26 + rDust() * 0.42).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(dx, dy, dr, 0, Math.PI * 2); ctx.fill();
        }
        // Low billowing hoof-dust veil at street ground
        const hoofDust = ctx.createLinearGradient(0, 620, 0, 820);
        hoofDust.addColorStop(0, 'rgba(222, 174, 104, 0)');
        hoofDust.addColorStop(0.45, 'rgba(218, 168, 96, 0.34)');
        hoofDust.addColorStop(1, 'rgba(18, 12, 8, 0.72)');
        ctx.fillStyle = hoofDust;
        ctx.fillRect(slitL - 10, 620, slitR - slitL + 20, 240);

        ctx.restore(); // end slit clip

        // ---- LAYER 2: 82% PITCH-DARK CARVED CEDAR DOOR PLANKS FRAMING THE CRACK ----
        drawWoodenDoorLeaf(ctx, -1, slitL, {
          dark: 0.87,
          rimGlow: lerp(0.82, 1.0, slowMoFactor),
          rimColor: 'rgba(255, 212, 92, 1)',
        });
        drawWoodenDoorLeaf(ctx, 1, slitR, {
          dark: 0.87,
          rimGlow: lerp(0.82, 1.0, slowMoFactor),
          rimColor: 'rgba(255, 212, 92, 1)',
        });

        // Subtle volumetric light cone spilling indoors from the narrow door crack
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const spillL = ctx.createLinearGradient(slitL, 0, slitL - 210, 0);
        spillL.addColorStop(0, 'rgba(255, 206, 98, 0.14)');
        spillL.addColorStop(1, 'rgba(255, 180, 60, 0)');
        ctx.fillStyle = spillL;
        ctx.fillRect(slitL - 210, 0, 210, H);

        const spillR = ctx.createLinearGradient(slitR, 0, slitR + 210, 0);
        spillR.addColorStop(0, 'rgba(255, 206, 98, 0.14)');
        spillR.addColorStop(1, 'rgba(255, 180, 60, 0)');
        ctx.fillStyle = spillR;
        ctx.fillRect(slitR, 0, 210, H);
        ctx.restore();

        // Dark horizontal wooden crossbar resting across lower third (y=775, unobtrusive!)
        ctx.save();
        ctx.fillStyle = 'rgba(14, 9, 6, 0.94)';
        ctx.fillRect(0, 765, slitL - 2, 46);
        ctx.fillRect(slitR + 2, 765, W - slitR, 46);
        ctx.strokeStyle = 'rgba(255, 200, 102, 0.14)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, 765); ctx.lineTo(slitL - 2, 765);
        ctx.moveTo(slitR + 2, 765); ctx.lineTo(W, 765);
        ctx.stroke();
        ctx.restore();

        // ---- LAYER 3: CRISP ANNOTATION POINTER TO THE YELLOW SPEAR TASSEL (121.25..124.25s) ----
        const callA = sst(121.25, 121.75, t) * (1 - sst(124.05, 124.38, t));
        if (callA > 0.01) {
          const bob = Math.sin(leadPhase * 2) * 5.5 * leadScale;
          const tx = clamp(xLead + 118 * leadScale, slitL + 24, slitR - 16);
          const ty = leadY + bob + (-82) * leadScale;
          const bx = 1235, by = 365;

          ctx.save();
          ctx.globalAlpha = callA;

          // Subtle golden reticle ring around the fluttering yellow tassel
          ctx.strokeStyle = '#FFD43B';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#FFD43B'; ctx.shadowBlur = 14;
          ctx.beginPath(); ctx.arc(tx, ty, 38, 0, Math.PI * 2); ctx.stroke();
          ctx.shadowBlur = 0;

          // Crisp hairline elbow pointer to right dark door plank
          ctx.strokeStyle = 'rgba(255, 212, 59, 0.88)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(tx + 36, ty - 12);
          ctx.lineTo(bx - 42, by + 46);
          ctx.lineTo(bx, by + 46);
          ctx.stroke();

          // Refined dark-glass callout card
          const cw = 430, ch = 124;
          ctx.fillStyle = 'rgba(9, 8, 7, 0.90)';
          ctx.fillRect(bx, by, cw, ch);
          ctx.strokeStyle = 'rgba(255, 212, 59, 0.65)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(bx, by, cw, ch);
          ctx.fillStyle = '#FFD43B';
          ctx.fillRect(bx, by, 5, ch);

          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.font = `600 15px ${FONT_SANS}`;
          ctx.fillStyle = C.gold;
          ctx.fillText('目击细节 · 史实标识', bx + 22, by + 16);
          ctx.font = `900 34px ${FONT_SERIF}`;
          ctx.fillStyle = '#FFD43B';
          ctx.shadowColor = 'rgba(255, 212, 59, 0.45)'; ctx.shadowBlur = 12;
          ctx.fillText('黄色矛缨', bx + 22, by + 42);
          ctx.shadowBlur = 0;
          ctx.font = `500 17px ${FONT_SANS}`;
          ctx.fillStyle = C.parchment;
          ctx.fillText('为首骑手 · 阿里·伊本·阿班', bx + 22, by + 88);
          ctx.restore();
        }

        // Restrained corner headers on the dark door
        Z.drawChapterHeader(ctx, '第三幕 · 门缝视角', '伊本·西姆安目击', 0.88);
        Z.drawTruthStamp(ctx, '史实 · 塔巴里载', 0.88);
      }

      // Sub-beat 3B-3 (124.400 .. 128.686s): DOORS PART OPEN -> ALI IBN ABAN CONFESSION REVEAL!
      else {
        const partP = easeOut3(sst(124.40, 125.22, t));
        const revA  = sst(124.45, 125.05, t);
        const endFade = 1 - sst(128.32, 128.686, t);

        // Deep museum chiaroscuro chamber
        Z.drawBgCover(ctx, 'bg_mosque', {
          zoom: lerp(1.08, 1.13, sst(124.4, 128.68, t)),
          dim: 0.78,
          tint: 'rgba(28, 16, 8, 0.34)',
          subShade: 0.76,
        });

        // Warm golden chiaroscuro backlight behind Ali ibn Aban
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const gl = ctx.createRadialGradient(585, 445, 40, 585, 465, 480);
        gl.addColorStop(0, `rgba(255, 212, 74, ${(0.24 * revA).toFixed(3)})`);
        gl.addColorStop(0.5, `rgba(200, 96, 28, ${(0.10 * revA).toFixed(3)})`);
        gl.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gl;
        ctx.beginPath(); ctx.arc(585, 465, 480, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Museum oil portrait of Ali ibn Aban (holding the yellow-tasseled lance!)
        Z.drawPortrait(ctx, 'ali_aban', {
          x: lerp(640, 585, partP),
          y: 520,
          h: 795,
          rimColor: 'rgba(255, 212, 59, 0.44)',
          breath: t,
          alpha: revA * endFade,
        });

        // Nameplate cleanly clamped above subtitle band (y=848)
        Z.drawNameCard(ctx, 140, 848, '阿里·伊本·阿班', '赞吉头号大将 · 持黄缨长矛者', 'zanj', sst(124.95, 125.45, t) * endFade);

        // Antique Tabari quote card on right side
        const qA = sst(125.05, 125.65, t) * endFade;
        const qSlide = lerp(26, 0, easeOut3(sst(125.05, 125.75, t)));
        Z.drawScrollQuote(
          ctx, 995 + qSlide, 265, 810, 255,
          ['「那一日持黄缨长矛掠过巷口之人，', '　正是我。」'],
          '阿里·伊本·阿班事后亲述 · 塔巴里载',
          qA
        );

        // Secondary cross-verification bar beneath quote (y=565..635)
        const vA = sst(126.10, 126.70, t) * endFade;
        if (vA > 0.01) {
          ctx.save();
          ctx.globalAlpha = vA;
          const bx = 995, by = 562, bw = 810, bh = 68;
          ctx.fillStyle = 'rgba(14, 11, 9, 0.84)';
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = 'rgba(255, 212, 59, 0.36)';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(bx, by, bw, bh);
          ctx.fillStyle = '#FFD43B';
          ctx.fillRect(bx, by, 4, bh);

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.font = `600 16px ${FONT_SANS}`;
          ctx.fillStyle = C.gold;
          ctx.fillText('双源史料印证', bx + 22, by + 23);
          ctx.font = `500 19px ${FONT_SERIF}`;
          ctx.fillStyle = C.ashWhite;
          ctx.fillText('巴士拉居民伊本·西姆安门缝目击  ⇄  攻城主将事后亲口证实', bx + 22, by + 48);
          ctx.restore();
        }

        // Doors dramatically parting away to frame the reveal (124.40..125.22s)
        if (partP < 0.995) {
          const halfW = lerp(148, 995, partP);
          drawWoodenDoorLeaf(ctx, -1, W * 0.5 - halfW, { dark: 0.86, rimGlow: 1 - partP });
          drawWoodenDoorLeaf(ctx, 1,  W * 0.5 + halfW, { dark: 0.86, rimGlow: 1 - partP });
        }

        Z.drawEmbers(ctx, t, 32, { alpha: 0.45 * revA * endFade, windX: 65, speedY: 75, seed: 87132 });
        Z.drawChapterHeader(ctx, '第三幕 · 亲口承认', '黄缨骑手 · 阿里·伊本·阿班', revA * endFade);
        Z.drawTruthStamp(ctx, '史实', revA * endFade);

        if (endFade < 0.995) {
          ctx.fillStyle = `rgba(5,7,11,${(1 - endFade).toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }
    }

    // ------------------------------------------------------------------------
    // SEGMENT 3C (128.686 .. 136.400s): Three Quarters Ablaze + Great Mosque Arson
    // ------------------------------------------------------------------------
    else if (t < 136.400) {
      // Sub-beat 3C-1 (128.686 .. 132.850s): Three Quarters Ignite on Basra City Plan
      if (t < 132.850) {
        const sIn  = sst(128.69, 129.02, t);
        const sOut = 1 - sst(132.48, 132.85, t);
        const mapTex = getBasraMapTex();
        const z = lerp(1.02, 1.07, sst(128.69, 132.85, t));

        ctx.save();
        ctx.translate(W * 0.5, H * 0.5);
        ctx.scale(z, z);
        ctx.drawImage(mapTex, -W * 0.5, -H * 0.5);
        // Subtle dusk firelight warmth over map as fires multiply
        const totalHeat = sst(129.0, 132.2, t);
        ctx.fillStyle = `rgba(88, 22, 8, ${(0.18 * totalHeat).toFixed(3)})`;
        ctx.fillRect(-W * 0.5, -H * 0.5, W, H);

        // Exact synced ignitions: 扎赫兰 (128.95s), 米尔巴德 (129.95s), 巴努·希曼 (130.95s)
        const pZahran = sst(128.95, 129.85, t);
        const pMirbad = sst(129.95, 130.85, t);
        const pHimman = sst(130.95, 131.85, t);

        // Connecting ember-red spread arcs pulsing between burning quarters
        if (pMirbad > 0.2) {
          ctx.save();
          ctx.setLineDash([8, 8]);
          ctx.strokeStyle = `rgba(234, 93, 36, ${(0.45 * pMirbad).toFixed(3)})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(BASRA_PTS.zahran.x - W * 0.5, BASRA_PTS.zahran.y - H * 0.5);
          ctx.lineTo(BASRA_PTS.mirbad.x - W * 0.5, BASRA_PTS.mirbad.y - H * 0.5);
          if (pHimman > 0.2) {
            ctx.moveTo(BASRA_PTS.mirbad.x - W * 0.5, BASRA_PTS.mirbad.y - H * 0.5);
            ctx.lineTo(BASRA_PTS.banuHimman.x - W * 0.5, BASRA_PTS.banuHimman.y - H * 0.5);
          }
          ctx.stroke();
          ctx.restore();
        }

        drawMapFireBloom(ctx, BASRA_PTS.zahran.x - W * 0.5, BASRA_PTS.zahran.y - H * 0.5, t, pZahran, '扎赫兰 · 起火', 301);
        drawMapFireBloom(ctx, BASRA_PTS.mirbad.x - W * 0.5, BASRA_PTS.mirbad.y - H * 0.5, t, pMirbad, '米尔巴德 · 起火', 302);
        drawMapFireBloom(ctx, BASRA_PTS.banuHimman.x - W * 0.5, BASRA_PTS.banuHimman.y - H * 0.5, t, pHimman, '巴努·希曼 · 起火', 303);
        ctx.restore();

        Z.drawEmbers(ctx, t, 68, { alpha: 0.78 * totalHeat, windX: 110, speedY: 120, seed: 87133 });
        Z.drawChapterHeader(ctx, '第三幕 · 焚城', '9月7日 午后 · 三处同时起火', sIn * sOut);
        Z.drawTruthStamp(ctx, '史实', sIn * sOut);

        const bk = Math.max(1 - sIn, 1 - sOut);
        if (bk > 0.005) {
          ctx.fillStyle = `rgba(5,7,11,${bk.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      // Sub-beat 3C-2 (132.850 .. 136.400s): Dusk Arson at Great Friday Mosque
      else {
        const sIn  = sst(132.85, 133.22, t);
        const sOut = 1 - sst(136.05, 136.40, t);
        const burnProg = sst(133.50, 136.15, t);
        const z = lerp(1.03, 1.11, sst(132.85, 136.40, t));

        // Dusk Great Mosque gradually engulfed in burning city inferno
        Z.drawBgCover(ctx, 'bg_mosque', {
          zoom: z,
          panX: lerp(-12, 16, burnProg),
          dim: 0.30,
          tint: 'rgba(66, 22, 10, 0.32)',
          subShade: 0.74,
        });
        if (burnProg > 0.05) {
          Z.drawBgCover(ctx, 'bg_burning', {
            zoom: z + 0.02,
            alpha: burnProg * 0.56,
            dim: 0.12,
            subShade: 0.55,
          });
        }

        // Towering volumetric flames licking up the Great Mosque arches
        Z.drawFireHorizon(ctx, t, 760, lerp(0.55, 1.25, burnProg), 309);
        Z.drawSmokeLayer(ctx, t, 680, 480, lerp(0.24, 0.44, burnProg), 311);

        // Foreground luminous Ali ibn Aban directing the crimson Zanj torch-bearers
        Z.drawHorseman(ctx, lerp(290, 385, sst(132.85, 136.4, t)), 735, 1.08, 1, t * 4.2, {
          faction: 'zanj',
          horseColor: '#7A4624',
          cloakColor: '#D63426',
          rimColor: '#FFE496',
          lance: true,
          yellowTassel: true,
        });

        // 8 vibrant articulated torch-bearing Zanj soldiers moving across the mosque courtyard
        const rT = rng(87109078);
        for (let i = 0; i < 8; i++) {
          const tx = 540 + i * 165 + (t - 132.85) * (24 + rT() * 18);
          const ty = 788 + (i % 2) * 28;
          Z.drawArticulatedChar(ctx, tx, ty, 134 + (i % 2) * 18, Object.assign({}, Z.POSE.march(t * 5.2 + i * 1.5), { face: 1 }), {
            robe: Z.FACTION_ROBES.zanj[i % Z.FACTION_ROBES.zanj.length],
            turban: '#F6EBD5',
            torch: true,
            rim: '#FFE08A',
            outline: '#160C1A',
            t,
          });
        }

        Z.drawEmbers(ctx, t, 88, { alpha: 0.88, windX: 135, speedY: 145, seed: 87134 });
        Z.drawChapterHeader(ctx, '第三幕 · 火烧圣寺', '9月7日 傍晚 · 聚礼清真寺', sIn * sOut);
        Z.drawTruthStamp(ctx, '史实', sIn * sOut);

        const bk = Math.max(1 - sIn, 1 - sOut);
        if (bk > 0.005) {
          ctx.fillStyle = `rgba(5,7,11,${bk.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }
    }

    // ------------------------------------------------------------------------
    // SEGMENT 3D (136.400 .. 148.206s): Counter-Ambush, Cemetery Camp & 36h Fire
    // ------------------------------------------------------------------------
    else {
      // Sub-beat 3D-1 (136.400 .. 140.100s): Basra Citizens Alley Ambush -> Zanj Retreat
      if (t < 140.100) {
        const sIn  = sst(136.40, 136.75, t);
        const sOut = 1 - sst(139.75, 140.10, t);
        const mapTex = getBasraMapTex();
        const ambushP  = sst(136.75, 138.05, t);
        const retreatP = sst(138.05, 139.65, t);

        ctx.save();
        // Slight zoom focused on Mosque -> Banu Sa'd -> Cemetery corridor
        const z = lerp(1.12, 1.04, sst(136.40, 140.10, t));
        ctx.translate(W * 0.5 + 85, H * 0.5 - 35);
        ctx.scale(z, z);
        ctx.drawImage(mapTex, -W * 0.5, -H * 0.5);

        // Residual smoldering fires at the 3 quarters
        drawMapFireBloom(ctx, BASRA_PTS.zahran.x - W * 0.5, BASRA_PTS.zahran.y - H * 0.5, t, 0.72, null, 301);
        drawMapFireBloom(ctx, BASRA_PTS.mirbad.x - W * 0.5, BASRA_PTS.mirbad.y - H * 0.5, t, 0.78, null, 302);
        drawMapFireBloom(ctx, BASRA_PTS.mosque.x - W * 0.5, BASRA_PTS.mosque.y - H * 0.5, t, 0.85, null, 304);

        const ax = BASRA_PTS.ambush.x - W * 0.5;
        const ay = BASRA_PTS.ambush.y - H * 0.5;

        // Steel-blue Basra ambush vectors lunging from side alleys!
        drawTacticalArrow(ctx, ax - 135, ay - 155, ax - 95, ay - 65, ax - 16, ay - 12, easeOut3(ambushP), {
          color: C.abbasidBlue, glow: 'rgba(100, 175, 255, 0.85)', width: 8, headSize: 20, coreColor: '#D6ECFF',
        });
        drawTacticalArrow(ctx, ax + 65, ay + 160, ax + 50, ay + 75, ax + 14, ay + 14, easeOut3(ambushP), {
          color: C.abbasidBlue, glow: 'rgba(100, 175, 255, 0.85)', width: 8, headSize: 20, coreColor: '#D6ECFF',
        });
        drawTacticalArrow(ctx, ax - 155, ay + 115, ax - 85, ay + 70, ax - 18, ay + 18, easeOut3(ambushP), {
          color: C.abbasidBlue, glow: 'rgba(100, 175, 255, 0.85)', width: 7, headSize: 18, coreColor: '#D6ECFF',
        });

        // Steel clash flash burst at ambush intersection
        const flashA = sst(137.45, 137.85, t) * (1 - sst(138.10, 139.20, t));
        if (flashA > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const fg = ctx.createRadialGradient(ax, ay, 4, ax, ay, 115);
          fg.addColorStop(0, `rgba(210, 238, 255, ${(0.85 * flashA).toFixed(3)})`);
          fg.addColorStop(0.45, `rgba(58, 123, 213, ${(0.45 * flashA).toFixed(3)})`);
          fg.addColorStop(1, 'rgba(58, 123, 213, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(ax, ay, 115, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

        // Crimson dashed retreat vector forcing Ali ibn Aban back SW to Outer Cemetery
        if (retreatP > 0.005) {
          const rx0 = ax - 24, ry0 = ay + 16;
          const rcx = BASRA_PTS.banuSad.x - W * 0.5, rcy = BASRA_PTS.banuSad.y - H * 0.5;
          const rx1 = BASRA_PTS.cemetery.x - W * 0.5, ry1 = BASRA_PTS.cemetery.y - H * 0.5;
          drawTacticalArrow(ctx, rx0, ry0, rcx, rcy, rx1, ry1, easeOut3(retreatP), {
            color: '#C8281E', glow: 'rgba(210, 48, 32, 0.72)', width: 7.5, headSize: 20, dashed: true,
          });
        }
        ctx.restore();

        // Crisp tactical callout badge
        const badgeA = sst(137.1, 137.6, t) * sOut;
        if (badgeA > 0.01) {
          ctx.save();
          ctx.globalAlpha = badgeA;
          const bx = 1135, by = 320, bw = 435, bh = 86;
          ctx.fillStyle = 'rgba(9, 14, 24, 0.90)';
          ctx.fillRect(bx, by, bw, bh);
          ctx.strokeStyle = 'rgba(132, 190, 255, 0.62)';
          ctx.lineWidth = 1.4;
          ctx.strokeRect(bx, by, bw, bh);
          ctx.fillStyle = C.abbasidBlue;
          ctx.fillRect(bx, by, 5, bh);
          ctx.textAlign = 'left'; ctx.textBaseline = 'top';
          ctx.font = `700 26px ${FONT_SERIF}`;
          ctx.fillStyle = C.ashWhite;
          ctx.fillText('巴士拉市民巷战伏击', bx + 20, by + 13);
          ctx.font = `500 16px ${FONT_SANS}`;
          ctx.fillStyle = C.abbasidLight;
          ctx.fillText('斩杀数名赞吉士兵 · 迫使敌军退出城外', bx + 20, by + 51);
          ctx.restore();
        }

        Z.drawChapterHeader(ctx, '第三幕 · 巷战伏击', '巴士拉市民反击', sIn * sOut);
        Z.drawTruthStamp(ctx, '史实', sIn * sOut);

        const bk = Math.max(1 - sIn, 1 - sOut);
        if (bk > 0.005) {
          ctx.fillStyle = `rgba(5,7,11,${bk.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      // Sub-beat 3D-2 (140.100 .. 143.450s): OPUS 5.5 LUMINOUS MOONLIT CEMETERY CAMP AMONG THE GRAVES!
      else if (t < 143.450) {
        const sIn  = sst(140.10, 140.50, t);
        const sOut = 1 - sst(143.05, 143.45, t);
        const panX = lerp(-24, 24, sst(140.10, 143.45, t));

        // 1. Opus 5.5 Luminous Moonlit Indigo-Crimson Twilight Sky (#242B5E -> #5C3A6E -> #C85C3A)
        const sky = ctx.createLinearGradient(0, 0, 0, 620);
        sky.addColorStop(0.00, '#242B5E');
        sky.addColorStop(0.42, '#5C3A6E');
        sky.addColorStop(0.76, '#A64D52');
        sky.addColorStop(0.92, '#C85C3A');
        sky.addColorStop(1.00, '#E88B4A');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, 640);

        // Luminous drifting indigo-coral twilight clouds & stars
        for (let c = 0; c < 8; c++) {
          const cy = 85 + hash(c * 29 + 5) * 300;
          const cx = ((hash(c * 43 + 9) * 2300 + t * (9 + 8 * hash(c * 17))) % 2300) - 200;
          const cw = 200 + 280 * hash(c * 31);
          ctx.fillStyle = 'rgba(245, 178, 146, 0.14)';
          ctx.beginPath(); ctx.ellipse(cx, cy, cw, 16 + 10 * hash(c * 19), 0, 0, Math.PI * 2); ctx.fill();
        }
        const rStar = rng(87109079);
        for (let i = 0; i < 65; i++) {
          const sx = rStar() * W, sy = rStar() * 310;
          const sa = (0.28 + rStar() * 0.52) * (0.7 + 0.3 * Math.sin(t * 2.2 + i));
          ctx.fillStyle = `rgba(255, 244, 218, ${sa.toFixed(3)})`;
          ctx.fillRect(sx, sy, 2.0, 2.0);
        }

        // Veiled Blood Moon high-left illuminating the indigo sky
        Z.drawBloodMoon(ctx, 320 + panX * 0.2, 195, 62, 0.72, t);

        // 2. Distant Burning Basra City Skyline (deep twilight plum-violet domes & minarets at y=585)
        Z.drawFireHorizon(ctx, t, 595, 0.62, 360);
        ctx.save();
        ctx.translate(panX * 0.35, 0);
        ctx.fillStyle = '#24182B';
        ctx.strokeStyle = 'rgba(255, 166, 98, 0.34)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-100, 620);
        ctx.lineTo(-100, 565);
        const rSky = rng(87109080);
        for (let x = -40; x <= W + 100; x += 38) {
          const bh = 18 + rSky() * 44;
          ctx.lineTo(x, 585 - bh);
          ctx.lineTo(x + 28, 585 - bh);
          ctx.lineTo(x + 38, 585 - bh * 0.5);
        }
        ctx.lineTo(W + 120, 620);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 3 prominent Basra domes & minarets catching orange firelight against twilight sky
        const domes = [[760, 540, 52], [1160, 535, 64], [1480, 550, 44]];
        for (const [dx, dy, dr] of domes) {
          ctx.beginPath(); ctx.arc(dx, dy + 16, dr, Math.PI, 0); ctx.fill(); ctx.stroke();
          ctx.fillRect(dx + dr + 16, dy - 72, 12, 110);
          ctx.beginPath(); ctx.arc(dx + dr + 22, dy - 72, 8, Math.PI, 0); ctx.fill();
        }
        ctx.restore();

        // Distant twilight smoke drifting across skyline
        Z.drawSmokeLayer(ctx, t, 585, 340, 0.28, 362);

        // 3. Sunlit-Warm Sandstone Cemetery Ground illuminated by campfires (#4E342D -> #3A2622 -> #241718)
        const gnd = ctx.createLinearGradient(0, 580, 0, H);
        gnd.addColorStop(0.00, '#52362E');
        gnd.addColorStop(0.38, '#3A2622');
        gnd.addColorStop(0.78, '#291B1B');
        gnd.addColorStop(1.00, '#1A1115');
        ctx.fillStyle = gnd;
        ctx.fillRect(0, 580, W, H - 580);

        // Subtle sandstone desert contour bands across cemetery earth
        ctx.fillStyle = 'rgba(138, 92, 68, 0.16)';
        ctx.beginPath();
        ctx.moveTo(0, 650);
        ctx.quadraticCurveTo(480, 622, 960, 654);
        ctx.quadraticCurveTo(1440, 684, W, 642);
        ctx.lineTo(W, 745); ctx.lineTo(0, 745); ctx.closePath();
        ctx.fill();

        // Two weathered limestone domed cemetery mausoleums (Qubba) with crisp dark ink contours
        ctx.save();
        ctx.translate(panX * 0.6, 0);
        for (const [mx, my, sc] of [[450, 650, 0.92], [1575, 638, 1.05]]) {
          const mg = ctx.createLinearGradient(mx - 65 * sc, my - 90 * sc, mx + 65 * sc, my);
          mg.addColorStop(0, '#725C58');
          mg.addColorStop(0.55, '#4A383A');
          mg.addColorStop(1, '#2D2028');
          ctx.fillStyle = mg;
          ctx.strokeStyle = '#181020';
          ctx.lineWidth = 2.2;
          ctx.fillRect(mx - 65 * sc, my - 56 * sc, 130 * sc, 64 * sc);
          ctx.strokeRect(mx - 65 * sc, my - 56 * sc, 130 * sc, 64 * sc);
          ctx.beginPath(); ctx.arc(mx, my - 56 * sc, 54 * sc, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
          // Warm crimson-gold firelight rim along dome crest
          ctx.strokeStyle = 'rgba(255, 178, 96, 0.62)';
          ctx.lineWidth = 2.0;
          ctx.beginPath(); ctx.arc(mx, my - 56 * sc, 54 * sc, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
        }

        // 4. Glowing Zanj Campfires & Warm Ground Pools RIGHT BETWEEN THE GRAVES!
        const camps = [
          { x: 645,  y: 728, sc: 0.92, s: 1 },
          { x: 1020, y: 758, sc: 1.12, s: 2 },
          { x: 1365, y: 716, sc: 0.90, s: 3 },
        ];
        // Warm golden campfire pools cast onto sandstone earth
        for (const cp of camps) {
          const fl = 0.85 + 0.15 * Math.sin(t * (7.2 + cp.s) + cp.s * 2);
          const pool = ctx.createRadialGradient(cp.x, cp.y + 8, 8, cp.x, cp.y + 8, 220 * cp.sc * fl);
          pool.addColorStop(0, 'rgba(255, 188, 92, 0.44)');
          pool.addColorStop(0.5, 'rgba(218, 108, 44, 0.22)');
          pool.addColorStop(1, 'rgba(120, 46, 20, 0)');
          ctx.fillStyle = pool;
          ctx.beginPath(); ctx.ellipse(cp.x, cp.y + 8, 220 * cp.sc * fl, 70 * cp.sc * fl, 0, 0, Math.PI * 2); ctx.fill();
        }

        // 5. Clearly Contoured Weathered Limestone Tombstones among the camp!
        const rGrave = rng(87109081);
        const graves = [];
        for (let i = 0; i < 34; i++) {
          graves.push({
            depth: rGrave(),
            gx: 85 + rGrave() * 1750,
            tilt: (rGrave() - 0.5) * 0.15,
          });
        }
        graves.sort((a, b) => a.depth - b.depth);

        for (const gr of graves) {
          const gy = lerp(636, 862, gr.depth);
          const gw = lerp(18, 36, gr.depth);
          const gh = lerp(38, 88, gr.depth);
          let glowI = 0;
          for (const cp of camps) {
            const d = Math.hypot(gr.gx - cp.x, gy - cp.y);
            glowI = Math.max(glowI, clamp(1 - d / 290, 0, 1));
          }

          ctx.save();
          ctx.translate(gr.gx, gy);
          ctx.rotate(gr.tilt);
          // Earthen grave mound
          ctx.fillStyle = '#2B1B1A';
          ctx.beginPath(); ctx.ellipse(0, 4, gw * 1.25, gw * 0.35, 0, 0, Math.PI * 2); ctx.fill();
          // Clearly contoured moonlit-limestone pointed-arch headstone stele
          const stG = ctx.createLinearGradient(-gw * 0.5, -gh, gw * 0.5, 0);
          stG.addColorStop(0, glowI > 0.25 ? '#A88974' : '#85787E');
          stG.addColorStop(0.55, glowI > 0.25 ? '#7D5E52' : '#5E535D');
          stG.addColorStop(1, '#3B2F38');
          ctx.fillStyle = stG;
          ctx.strokeStyle = '#181020';
          ctx.lineWidth = 2.0;
          ctx.beginPath();
          ctx.moveTo(-gw * 0.5, 0);
          ctx.lineTo(-gw * 0.5, -gh * 0.72);
          ctx.quadraticCurveTo(-gw * 0.5, -gh, 0, -gh * 1.08);
          ctx.quadraticCurveTo(gw * 0.5, -gh, gw * 0.5, -gh * 0.72);
          ctx.lineTo(gw * 0.5, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Warm firelight OR silver-blue moonlight catchlight rim along stele edge
          ctx.strokeStyle = glowI > 0.12
            ? `rgba(255, 192, 102, ${(0.45 + glowI * 0.48).toFixed(3)})`
            : 'rgba(202, 212, 245, 0.34)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-gw * 0.46, -gh * 0.15);
          ctx.lineTo(-gw * 0.46, -gh * 0.72);
          ctx.quadraticCurveTo(-gw * 0.46, -gh * 0.96, 0, -gh * 1.04);
          ctx.stroke();
          ctx.restore();
        }

        // Campfire flames & glowing embers
        for (const cp of camps) {
          const fl = 0.84 + 0.16 * Math.sin(t * (7.2 + cp.s) + cp.s * 2);
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const cg = ctx.createRadialGradient(cp.x, cp.y - 12, 4, cp.x, cp.y - 12, 165 * cp.sc * fl);
          cg.addColorStop(0, 'rgba(255, 232, 146, 0.92)');
          cg.addColorStop(0.28, 'rgba(242, 112, 34, 0.52)');
          cg.addColorStop(0.68, 'rgba(176, 44, 16, 0.18)');
          cg.addColorStop(1, 'rgba(120, 20, 8, 0)');
          ctx.fillStyle = cg;
          ctx.beginPath(); ctx.arc(cp.x, cp.y - 12, 165 * cp.sc * fl, 0, Math.PI * 2); ctx.fill();

          for (let f = 0; f < 5; f++) {
            const fh = (20 + f * 6.5) * cp.sc * fl;
            const sw = Math.sin(t * 9 + cp.s + f * 1.8) * 5;
            ctx.fillStyle = f % 2 === 0 ? 'rgba(255, 224, 118, 0.92)' : 'rgba(242, 92, 28, 0.84)';
            ctx.beginPath();
            ctx.moveTo(cp.x - 12 * cp.sc, cp.y);
            ctx.quadraticCurveTo(cp.x + sw, cp.y - fh, cp.x + 12 * cp.sc, cp.y);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        // 6. 14 COLORFUL OUTLINED ARTICULATED ZANJ WARRIORS standing guard & resting around the campfires!
        const warriors = [
          { x: 265,  y: 742, h: 126, face: 1,  mode: 'patrol', spear: 0.10, rIdx: 0 },
          { x: 410,  y: 765, h: 134, face: 1,  mode: 'stand',  torch: true, rIdx: 1 },
          { x: 548,  y: 734, h: 128, face: 1,  mode: 'stand',  spear: 0.08, rIdx: 3 },
          { x: 602,  y: 762, h: 136, face: 1,  mode: 'warm',   spear: false,rIdx: 0 },
          { x: 716,  y: 752, h: 132, face: -1, mode: 'stand',  spear: 0.06, rIdx: 4 },
          { x: 792,  y: 778, h: 142, face: -1, mode: 'patrol', spear: 0.12, rIdx: 2 },
          { x: 912,  y: 766, h: 142, face: 1,  mode: 'stand',  banner: true,rIdx: 0 },
          { x: 966,  y: 798, h: 150, face: 1,  mode: 'warm',   sword: true, rIdx: 3 },
          { x: 1094, y: 794, h: 148, face: -1, mode: 'stand',  spear: 0.08, rIdx: 1 },
          { x: 1172, y: 768, h: 138, face: -1, mode: 'warm',   torch: true, rIdx: 4 },
          { x: 1282, y: 736, h: 128, face: 1,  mode: 'stand',  spear: 0.10, rIdx: 0 },
          { x: 1336, y: 756, h: 134, face: 1,  mode: 'warm',   spear: false,rIdx: 3 },
          { x: 1435, y: 742, h: 132, face: -1, mode: 'stand',  spear: 0.08, rIdx: 2 },
          { x: 1658, y: 775, h: 142, face: -1, mode: 'patrol', torch: true, rIdx: 1 },
        ];
        for (let i = 0; i < warriors.length; i++) {
          const w = warriors[i];
          const wx = w.mode === 'patrol' ? w.x + Math.sin(t * 0.8 + i) * 28 : w.x;
          const basePose = w.mode === 'patrol'
            ? Z.POSE.march(t * 3.0 + i * 1.4)
            : (w.mode === 'warm'
              ? { lean: 0.14, legB: [-0.12, 0.06], legF: [0.14, -0.06], armF: [0.85 + 0.08 * Math.sin(t * 2.2 + i), 0.35], armB: [0.68, 0.42] }
              : Z.POSE.stand(t * 1.3 + i * 0.9));
          ctx.fillStyle = 'rgba(20, 10, 14, 0.42)';
          ctx.beginPath(); ctx.ellipse(wx, w.y + 3, w.h * 0.22, w.h * 0.048, 0, 0, Math.PI * 2); ctx.fill();
          Z.drawArticulatedChar(ctx, wx, w.y, w.h, Object.assign({}, basePose, { face: w.face }), {
            robe: Z.FACTION_ROBES.zanj[w.rIdx % Z.FACTION_ROBES.zanj.length],
            sash: '#FFE8B0',
            turban: i % 3 === 0 ? '#FFF3D4' : '#F2DCAA',
            skin: '#CC8D5E',
            legColor: '#3A231E',
            spear: w.spear || false,
            torch: !!w.torch,
            banner: !!w.banner,
            bannerColor: '#D93426',
            sword: !!w.sword,
            rim: '#FFE298',
            outline: '#160E1E',
            t,
          });
        }

        // Iconic detail: Ali ibn Aban's lance planted upright in the cemetery earth,
        // its golden-yellow silk tassel stirring in the moonlit twilight wind!
        {
          const lx = 1046, ly = 770;
          ctx.strokeStyle = '#6B4828';
          ctx.lineWidth = 4.2;
          ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + 10, ly - 165); ctx.stroke();
          ctx.fillStyle = '#E8F2FC';
          ctx.beginPath();
          ctx.moveTo(lx + 10, ly - 165); ctx.lineTo(lx + 7, ly - 186); ctx.lineTo(lx + 16, ly - 183);
          ctx.closePath(); ctx.fill();
          // Fluttering blazing yellow tassel
          const sway = Math.sin(t * 2.8) * 10;
          ctx.strokeStyle = '#FFE048';
          ctx.lineWidth = 5.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(lx + 10, ly - 156);
          ctx.quadraticCurveTo(lx - 16, ly - 144 + sway, lx - 40, ly - 126 + sway * 1.4);
          ctx.stroke();
        }
        ctx.restore();

        // Soft twilight mist & warm drifting campfire embers
        Z.drawSmokeLayer(ctx, t, 815, 190, 0.18, 368);
        Z.drawEmbers(ctx, t, 56, { alpha: 0.72, windX: 70, speedY: 75, seed: 87136 });

        // Light protective subtitle-zone fade (keeps ground crisp!)
        const subG = ctx.createLinearGradient(0, 820, 0, H);
        subG.addColorStop(0, 'rgba(12,10,18,0)');
        subG.addColorStop(1, 'rgba(12,10,18,0.68)');
        ctx.fillStyle = subG; ctx.fillRect(0, 820, W, 260);

        Z.drawChapterHeader(ctx, '第三幕 · 墓地夜营', '9月7日 夜 · 坟墓之间扎营', sIn * sOut);
        Z.drawTruthStamp(ctx, '推演', sIn * sOut);

        const bk = Math.max(1 - sIn, 1 - sOut);
        if (bk > 0.005) {
          ctx.fillStyle = `rgba(5,7,11,${bk.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }

      // Sub-beat 3D-3 (143.450 .. 148.206s): 36-Hour Unbroken Nightmare (周五 -> 周五夜 -> 周六全天)
      else {
        const sIn  = sst(143.45, 143.82, t);
        const sOut = act3Out;
        const fever = 0.85 + 0.15 * Math.sin(t * 4.4);
        const prog  = sst(143.55, 147.25, t);

        Z.drawBgCover(ctx, 'bg_burning', {
          zoom: lerp(1.04, 1.13, prog),
          panX: lerp(-22, 22, prog),
          dim: 0.34,
          tint: `rgba(110, 24, 10, ${(0.22 * fever).toFixed(3)})`,
          subShade: 0.78,
        });

        Z.drawFireHorizon(ctx, t, 790, 1.18 * fever, 370);
        Z.drawSmokeLayer(ctx, t, 680, 520, 0.44, 372);
        Z.drawEmbers(ctx, t, 105, { alpha: 0.92, windX: 145, speedY: 145, seed: 87137 });

        // Relentless Dark Time-Lapse Progress Bar across upper-middle (y=245..410)
        const barA = sIn * sOut;
        ctx.save();
        ctx.globalAlpha = barA;
        const px = 270, py = 240, pw = 1380, ph = 185;
        const panelG = ctx.createLinearGradient(px, py, px, py + ph);
        panelG.addColorStop(0, 'rgba(11, 8, 8, 0.84)');
        panelG.addColorStop(1, 'rgba(18, 9, 7, 0.74)');
        ctx.fillStyle = panelG;
        ctx.fillRect(px, py, pw, ph);
        ctx.strokeStyle = 'rgba(217, 164, 65, 0.38)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(px, py, pw, ph);

        const nodes = [
          { x: 460,  label: '周 五 昼',   sub: '9月7日 · 破城焚寺', tOn: 143.65 },
          { x: 960,  label: '周 五 夜',   sub: '火光彻夜未熄',     tOn: 144.85 },
          { x: 1460, label: '周 六 全 天', sub: '9月8日 · 劫掠不止', tOn: 146.00 },
        ];
        const lineY = py + 72;

        // Track background rail
        ctx.strokeStyle = 'rgba(217, 164, 65, 0.22)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(460, lineY); ctx.lineTo(1460, lineY); ctx.stroke();

        // Active molten-ember progress fill
        const fillX = lerp(460, 1460, easeInOut3(sst(143.65, 146.65, t)));
        ctx.save();
        ctx.shadowColor = '#FF4D1A'; ctx.shadowBlur = 16;
        const lg = ctx.createLinearGradient(460, lineY, fillX, lineY);
        lg.addColorStop(0, '#C8281E');
        lg.addColorStop(1, '#FFB84D');
        ctx.strokeStyle = lg;
        ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(460, lineY); ctx.lineTo(fillX, lineY); ctx.stroke();
        ctx.restore();

        // Three time nodes
        for (const nd of nodes) {
          const lit = sst(nd.tOn - 0.15, nd.tOn + 0.35, t);
          ctx.fillStyle = lit > 0.2 ? '#FF6B2B' : '#3A2C22';
          ctx.beginPath(); ctx.arc(nd.x, lineY, lerp(7, 11, lit), 0, Math.PI * 2); ctx.fill();
          if (lit > 0.2) {
            ctx.strokeStyle = `rgba(255, 222, 132, ${(lit * 0.85).toFixed(3)})`;
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(nd.x, lineY, 17, 0, Math.PI * 2); ctx.stroke();
          }
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.font = `800 30px ${FONT_SERIF}`;
          ctx.fillStyle = lit > 0.2 ? C.ashWhite : '#7A6E5E';
          ctx.fillText(nd.label, nd.x, lineY + 26);
          ctx.font = `500 16px ${FONT_SANS}`;
          ctx.fillStyle = lit > 0.2 ? '#F5B87A' : '#5E5348';
          ctx.fillText(nd.sub, nd.x, lineY + 66);
        }

        // Restrained solemn line beneath bar
        ctx.textAlign = 'center';
        ctx.font = `700 26px ${FONT_SERIF}`;
        ctx.fillStyle = '#FFE0B2';
        ctx.shadowColor = '#000'; ctx.shadowBlur = 14;
        ctx.fillText('三十六小时 · 杀戮与焚烧从未停歇', W * 0.5, py + ph + 32);
        ctx.restore();

        Z.drawChapterHeader(ctx, '第三幕 · 漫长黑夜', '9月7日 — 9月8日', sIn * sOut);
        Z.drawTruthStamp(ctx, '史实', sIn * sOut);

        const bk = Math.max(1 - sIn, 1 - sOut);
        if (bk > 0.005) {
          ctx.fillStyle = `rgba(5,7,11,${bk.toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }
    }
  };

  // ==========================================================================
  // ACT 4: 周日击退 · 周一崩溃 · 易卜拉欣求情 · 二十口烤炉 ·
  //        184.195s 关门 · 185.325s كِيلُوا · 190.488..207.438s 17秒挽歌
  // ==========================================================================
  window.drawAct4 = function(ctx, t, TL) {
    // ------------------------------------------------------------------------
    // SEGMENT 4A (148.206 .. 154.200s): Sunday Sept 9 — Yahya Repulsed!
    // ------------------------------------------------------------------------
    if (t < 154.200) {
      const sIn  = sst(148.21, 148.58, t);
      const sOut = 1 - sst(153.82, 154.20, t);
      const yPush    = easeOut3(sst(148.55, 150.70, t));
      const bCounter = easeOut3(sst(150.75, 152.95, t));
      const clashHit = sst(151.15, 151.65, t) * (1 - sst(151.85, 153.20, t));

      // Dramatic Opus 5.5 Crimson-Indigo Dawn Battle Backdrop!
      Z.drawSky(ctx, 'dawn', 600, t);
      Z.drawBgCover(ctx, 'bg_marsh', {
        zoom: lerp(1.04, 1.10, sst(148.21, 154.20, t)),
        alpha: 0.48,
        dim: 0.14,
        tint: 'rgba(66, 36, 62, 0.14)',
        subShade: 0.52,
      });

      // Warm sunlit dawn battlefield ground strip beneath the cavalry-infantry clash
      const fieldG = ctx.createLinearGradient(0, 595, 0, H);
      fieldG.addColorStop(0.00, '#6E4C42');
      fieldG.addColorStop(0.32, '#4A3332');
      fieldG.addColorStop(0.75, '#2A1D24');
      fieldG.addColorStop(1.00, '#16111B');
      ctx.fillStyle = fieldG;
      ctx.fillRect(0, 595, W, H - 595);

      // Dynamic Clash Zone in Center: Crimson Zanj surge vs Abbasid Steel-Blue Shield Wall!
      const clashX = lerp(1120, 910, yPush) + bCounter * 235;

      // Crimson attack wave from right
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const rg = ctx.createLinearGradient(1780, 480, clashX - 60, 480);
      rg.addColorStop(0, 'rgba(220, 52, 36, 0.08)');
      rg.addColorStop(0.6, `rgba(228, 56, 34, ${(0.34 * (1 - bCounter * 0.45)).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(228, 56, 34, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(clashX - 80, 180, 1860 - clashX, 580);

      // Steel-blue defensive wave & curved shield wall from left (Bughraj + Burayh!)
      if (bCounter > 0.01) {
        const bg = ctx.createLinearGradient(160, 480, clashX + 70, 480);
        bg.addColorStop(0, 'rgba(58, 123, 213, 0.08)');
        bg.addColorStop(0.65, `rgba(74, 156, 250, ${(0.44 * bCounter).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(132, 198, 255, 0)');
        ctx.fillStyle = bg;
        ctx.fillRect(140, 180, clashX - 60, 580);

        // Forged steel-blue curved shield arc slamming Yahya backward!
        ctx.strokeStyle = `rgba(156, 212, 255, ${(0.92 * bCounter).toFixed(3)})`;
        ctx.shadowColor = '#3A7BD5'; ctx.shadowBlur = 24;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(clashX - 245, 490, 280, -0.58, 0.58);
        ctx.stroke();
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = 'rgba(236, 248, 255, 0.86)';
        ctx.beginPath();
        ctx.arc(clashX - 235, 490, 270, -0.50, 0.50);
        ctx.stroke();
      }

      // Steel-blue & gold collision sparks right at the impact arc
      if (clashHit > 0.01) {
        const rSp = rng(87109091);
        for (let i = 0; i < 36; i++) {
          const ang = (rSp() - 0.5) * Math.PI * 1.4;
          const dist = (25 + rSp() * 195) * (1 - clashHit * 0.35 + (t - 151.15) * 0.7);
          const sx = clashX + 20 + Math.cos(ang) * dist;
          const sy = 485 + Math.sin(ang) * dist;
          ctx.strokeStyle = i % 2 === 0
            ? `rgba(176, 224, 255, ${(clashHit * 0.94).toFixed(3)})`
            : `rgba(255, 216, 122, ${(clashHit * 0.86).toFixed(3)})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - Math.cos(ang) * 18, sy - Math.sin(ang) * 18);
          ctx.stroke();
        }
      }
      ctx.restore();

      // RIGHT: Yahya al-Azraq portrait (pushes left, then physically forced backward!)
      const yX = lerp(1610, 1410, yPush) + bCounter * 145;
      const yA = sst(148.35, 148.95, t) * sOut;
      Z.drawPortrait(ctx, 'yahya_azraq', {
        x: yX,
        y: 515,
        h: 725,
        rimColor: 'rgba(225, 56, 38, 0.42)',
        breath: t,
        alpha: yA,
      });

      // LEFT: Bughraj portrait surging forward to defend Basra
      const bX = lerp(290, 455, bCounter);
      const bA = sst(150.55, 151.15, t) * sOut;
      Z.drawPortrait(ctx, 'bughraj', {
        x: bX,
        y: 515,
        h: 725,
        rimColor: 'rgba(92, 168, 255, 0.48)',
        breath: t,
        alpha: bA,
      });

      // LIVELY FOREGROUND BATTLE CLASH: Colored Abbasid Horsemen driving back Colored Crimson Zanj Foot Warriors!
      // 1. Mid-ground Basra/Abbasid infantry defenders bracing behind Bughraj's cavalry
      for (let m = 0; m < 4; m++) {
        const mx = lerp(520, clashX - 180, Math.max(0.25, bCounter)) - m * 76;
        const my = 768 + (m % 2) * 34;
        Z.drawArticulatedChar(ctx, mx, my, 128 + (m % 2) * 14, Object.assign({}, Z.POSE.clash(t * 5.8 + m * 1.1), { face: 1 }), {
          robe: Z.FACTION_ROBES.abbasid[m % Z.FACTION_ROBES.abbasid.length],
          sash: '#E6F2FF',
          turban: '#C8D8EA',
          helm: true,
          spear: 0.24,
          rim: '#CBE8FF',
          outline: '#121022',
          t,
        });
      }

      // 2. Colored Articulated Crimson Zanj Foot Warriors surging & being driven back rightward!
      for (let z = 0; z < 8; z++) {
        const row = z % 2;
        const col = Math.floor(z / 2);
        const zx = clashX + 42 + col * 88 + row * 42 + bCounter * 52;
        const zy = 758 + row * 52 + (col % 2) * 16;
        const zh = 132 + row * 18;
        const clashPose = Object.assign({}, Z.POSE.clash(t * 6.4 + z * 1.25), { face: -1 });
        // Slight recoil lean when Abbasid cavalry pushes back
        clashPose.lean -= bCounter * 0.22;
        ctx.fillStyle = 'rgba(20, 12, 18, 0.36)';
        ctx.beginPath(); ctx.ellipse(zx, zy + 3, 28, 6, 0, 0, Math.PI * 2); ctx.fill();
        Z.drawArticulatedChar(ctx, zx, zy, zh, clashPose, {
          robe: Z.FACTION_ROBES.zanj[z % Z.FACTION_ROBES.zanj.length],
          sash: '#FFE8A8',
          turban: '#F6EBD5',
          spear: z % 2 === 0 ? 0.26 : false,
          sword: z % 2 === 1,
          banner: z === 2,
          bannerColor: '#D9362C',
          rim: '#FFE69E',
          outline: '#160E1E',
          t,
        });
      }

      // 3. 4 Colored Articulated Abbasid Horsemen charging LEFT -> RIGHT into the Zanj line!
      for (let k = 0; k < 4; k++) {
        const chargeProg = Math.max(0.18, bCounter);
        const hx = lerp(390, clashX - 72, chargeProg) - k * 112;
        const hy = 720 + (k % 2) * 52;
        Z.drawHorseman(ctx, hx, hy, 0.92 + (k % 2) * 0.12, 1, t * 11.2 + k * 1.95, {
          faction: 'abbasid',
          horseColor: k % 2 === 0 ? '#8C623E' : '#68472D',
          cloakColor: k % 2 === 0 ? '#3A7BD5' : '#4E94E8',
          tunicColor: '#DCE8F5',
          turbanColor: '#C4D6E8',
          rimColor: '#D6ECFF',
          lance: true,
        });
      }

      // Tactical outcome pill centered cleanly at y=220
      const repA = sst(151.65, 152.20, t) * sOut;
      if (repA > 0.01) {
        ctx.save();
        ctx.globalAlpha = repA;
        const txt = '布格拉吉 50骑 + 布莱民兵 · 拼死击退叶海亚';
        ctx.font = `700 24px ${FONT_SERIF}`;
        const tw = ctx.measureText(txt).width + 52;
        const bx = W * 0.5 - tw * 0.5, by = 205;
        ctx.fillStyle = 'rgba(8, 14, 26, 0.88)';
        ctx.fillRect(bx, by, tw, 46);
        ctx.strokeStyle = 'rgba(132, 190, 255, 0.68)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx, by, tw, 46);
        ctx.fillStyle = '#D6EBFF';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, W * 0.5, by + 24);
        ctx.restore();
      }

      // Nameplates cleanly above subtitle zone (y=850)
      Z.drawNameCard(ctx, 110, 850, '布格拉吉', '阿拔斯正规军 · 仅50骑', 'abbasid', bA);
      Z.drawNameCard(ctx, 1410, 850, '叶海亚·阿兹拉克', '赞吉西路大将 · 另一路攻城', 'zanj', yA);

      Z.drawChapterHeader(ctx, '第四幕 · 称量吧（kīlū）', '9月9日 周日 · 最后的抵抗', sIn * sOut);
      Z.drawTruthStamp(ctx, '史实', sIn * sOut);

      const bk = Math.max(1 - sIn, 1 - sOut);
      if (bk > 0.005) {
        ctx.fillStyle = `rgba(5,7,11,${bk.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ------------------------------------------------------------------------
    // SEGMENT 4B (154.200 .. 160.800s): Monday Sept 10 — Collapse & Retreat
    // ------------------------------------------------------------------------
    else if (t < 160.800) {
      const sIn  = sst(154.20, 154.60, t);
      const sOut = 1 - sst(160.40, 160.80, t);
      const shatterP = sst(154.55, 156.55, t);
      const retreatP = sst(156.75, 160.20, t);

      // Cold ash-blue dawn mist
      Z.drawBgCover(ctx, 'bg_desert', {
        zoom: lerp(1.03, 1.09, sst(154.20, 160.80, t)),
        dim: 0.68,
        tint: 'rgba(14, 24, 40, 0.48)',
        subShade: 0.80,
      });

      // Cold morning fog rolling across the unguarded Basra walls
      Z.drawSmokeLayer(ctx, t, 740, 320, 0.28, 402);

      // Fracturing & Dissolving Steel-Blue Defensive Shield Line (center-upper, y=380)
      {
        const cx = 780, cy = 440;
        const rSh = rng(87109101);
        ctx.save();
        for (let i = 0; i < 14; i++) {
          const a0 = -0.62 + (i / 14) * 1.24;
          const a1 = a0 + 0.075;
          const drift = easeOut3(shatterP) * (45 + rSh() * 190);
          const da = (rSh() - 0.5) * 0.8 * shatterP;
          const shardA = (1 - sst(0.35, 1.0, shatterP)) * 0.85 * sIn;
          if (shardA <= 0.01) continue;
          ctx.save();
          ctx.translate(cx + Math.cos(a0) * 240 + drift * (rSh() - 0.3), cy + Math.sin(a0) * 240 + drift * (rSh() - 0.5));
          ctx.rotate(da);
          ctx.strokeStyle = `rgba(124, 180, 240, ${shardA.toFixed(3)})`;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(0, -14); ctx.lineTo(4, 16);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // LEFT: Burayh Flees — broken receding dashed trails & muted slate tag
      const burA = sst(156.65, 157.25, t) * sOut;
      if (burA > 0.01) {
        const rx = lerp(640, 250, easeOut3(retreatP));
        drawTacticalArrow(ctx, 640, 460, 450, 425, rx, 485, sst(156.7, 158.8, t), {
          color: '#6E7F94', glow: 'rgba(110, 127, 148, 0.35)', width: 5, headSize: 16, dashed: true,
        });
        drawTacticalArrow(ctx, 610, 520, 430, 540, rx + 25, 590, sst(156.9, 159.1, t), {
          color: '#5B6A7D', glow: 'rgba(91, 106, 125, 0.30)', width: 4, headSize: 14, dashed: true,
        });

        ctx.save();
        ctx.globalAlpha = burA;
        const bx = 185, by = 335, bw = 375, bh = 84;
        ctx.fillStyle = 'rgba(11, 14, 20, 0.86)';
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeStyle = 'rgba(130, 148, 170, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, by, bw, bh);
        ctx.fillStyle = '#6E7F94';
        ctx.fillRect(bx, by, 4, bh);
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.font = `700 26px ${FONT_SERIF}`;
        ctx.fillStyle = '#CFD8E4';
        ctx.fillText('民兵首领 · 布莱逃跑', bx + 20, by + 13);
        ctx.font = `500 16px ${FONT_SANS}`;
        ctx.fillStyle = '#8FA0B5';
        ctx.fillText('巴士拉城内防线彻底瓦解', bx + 20, by + 50);
        ctx.restore();
      }

      // RIGHT: Bughraj portrait slowly receding & dimming into cold fog + sparse cavalry withdrawing
      const bgAlpha = lerp(0.92, 0.24, easeInOut3(sst(157.4, 160.5, t))) * sIn * sOut;
      const bgX = lerp(1280, 1445, easeInOut3(sst(157.2, 160.6, t)));
      Z.drawPortrait(ctx, 'bughraj', {
        x: bgX,
        y: 525,
        h: 725,
        rimColor: 'rgba(110, 152, 204, 0.22)',
        breath: t,
        alpha: bgAlpha,
      });

      // Sparse withdrawing Abbasid horsemen riding out into dawn mist
      for (let k = 0; k < 4; k++) {
        const hx = 1040 + k * 95 + retreatP * 290;
        const hy = 720 + (k % 2) * 24;
        ctx.save();
        ctx.globalAlpha = clamp(0.84 * (1 - retreatP * 0.55) * sIn, 0, 1);
        Z.drawHorseman(ctx, hx, hy, 0.78, 1, t * 7.2 + k * 1.4, {
          faction: 'abbasid',
          horseColor: '#6E4B32',
          cloakColor: '#3B7AD2',
          rimColor: '#C4E0FF',
          lance: true,
        });
        ctx.restore();
      }

      // Subtle solemn label for Bughraj retreat
      Z.drawNameCard(ctx, 1185, 848, '布格拉吉', '率仅存残部撤出巴士拉', 'abbasid', sst(157.15, 157.75, t) * sOut);

      // Center-lower silent unguarded Basra silhouette
      const emptyA = sst(158.0, 159.0, t) * sOut;
      if (emptyA > 0.01) {
        ctx.save();
        ctx.globalAlpha = emptyA;
        ctx.font = `700 26px ${FONT_SERIF}`;
        ctx.fillStyle = '#B8C4D4';
        ctx.textAlign = 'center';
        ctx.shadowColor = '#000'; ctx.shadowBlur = 12;
        ctx.fillText('周一清晨 · 巴士拉已成空城', 660, 745);
        ctx.restore();
      }

      Z.drawChapterHeader(ctx, '第四幕 · 防线崩塌', '9月10日 周一 · 守军散尽', sIn * sOut);
      Z.drawTruthStamp(ctx, '史实', sIn * sOut);

      const bk = Math.max(1 - sIn, 1 - sOut);
      if (bk > 0.005) {
        ctx.fillStyle = `rgba(5,7,11,${bk.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ------------------------------------------------------------------------
    // SEGMENT 4C (160.800 .. 167.800s): Yahya Enters & Ibrahim's Amān Plea
    // ------------------------------------------------------------------------
    else if (t < 167.800) {
      const sIn  = sst(160.80, 161.20, t);
      const sOut = 1 - sst(167.40, 167.80, t);
      const yA = sst(160.95, 161.55, t) * sOut;
      const iA = sst(162.75, 163.50, t) * sOut;
      const scrollUnroll = easeOut3(sst(165.15, 166.35, t));
      const sealStamp    = sst(166.35, 166.85, t);

      Z.drawBgCover(ctx, 'bg_samarra', {
        zoom: lerp(1.03, 1.09, sst(160.80, 167.80, t)),
        dim: 0.65,
        tint: 'rgba(32, 20, 12, 0.36)',
        subShade: 0.78,
      });

      // Dramatic face-to-face diplomatic tableau:
      // Left: Cold, unreadable Yahya al-Azraq
      Z.drawPortrait(ctx, 'yahya_azraq', {
        x: lerp(395, 455, easeOut3(sst(160.95, 162.1, t))),
        y: 525,
        h: 745,
        rimColor: 'rgba(200, 40, 30, 0.28)',
        breath: t,
        alpha: yA,
      });

      // Right: Dignified, sorrowful elder Ibrahim al-Muhallabi stepping forward
      Z.drawPortrait(ctx, 'ibrahim', {
        x: lerp(1525, 1465, easeOut3(sst(162.75, 163.85, t))),
        y: 525,
        h: 765,
        rimColor: 'rgba(240, 192, 96, 0.38)',
        breath: t,
        alpha: iA,
      });

      // Center (x=960, y=425): Unrolling Antique Parchment Scroll ("安全保证 · Amān")
      if (scrollUnroll > 0.005) {
        const halfW = lerp(16, 218, scrollUnroll);
        const sx = 960, sy = 420, sh = 248;

        ctx.save();
        ctx.globalAlpha = sst(165.10, 165.45, t) * sOut;

        // Soft warm candlelight glow behind scroll
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const sg = ctx.createRadialGradient(sx, sy, 15, sx, sy, 260);
        sg.addColorStop(0, 'rgba(245, 202, 112, 0.24)');
        sg.addColorStop(1, 'rgba(217, 164, 65, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(sx, sy, 260, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Parchment sheet body
        const pg = ctx.createLinearGradient(sx - halfW, sy - sh * 0.5, sx + halfW, sy + sh * 0.5);
        pg.addColorStop(0, '#C9B182');
        pg.addColorStop(0.5, '#E4D0A6');
        pg.addColorStop(1, '#B89B68');
        ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 28;
        ctx.fillStyle = pg;
        ctx.fillRect(sx - halfW, sy - sh * 0.5, halfW * 2, sh);
        ctx.shadowBlur = 0;

        // Inner ornamental ink border
        ctx.strokeStyle = 'rgba(72, 46, 20, 0.55)';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(sx - halfW + 12, sy - sh * 0.5 + 12, Math.max(0, halfW * 2 - 24), sh - 24);

        // Clipped calligraphy inside unrolling parchment
        ctx.save();
        ctx.beginPath();
        ctx.rect(sx - halfW + 14, sy - sh * 0.5, Math.max(0, halfW * 2 - 28), sh);
        ctx.clip();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 42px ${FONT_ARAB}`;
        ctx.fillStyle = '#3B220E';
        ctx.fillText('أَمَان', sx, sy - 64);

        ctx.font = `900 34px ${FONT_SERIF}`;
        ctx.fillStyle = '#1E140B';
        ctx.fillText('安 全 保 证', sx, sy - 10);

        ctx.strokeStyle = 'rgba(138, 92, 36, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(sx - 120, sy + 20); ctx.lineTo(sx + 120, sy + 20); ctx.stroke();

        ctx.font = `600 17px ${FONT_SANS}`;
        ctx.fillStyle = '#4B331C';
        ctx.fillText('Amān · 承诺保全合城百姓性命', sx, sy + 48);
        ctx.restore();

        // Carved wooden scroll rollers on left & right ends
        for (const side of [-1, 1]) {
          const rx = sx + side * halfW;
          const rg = ctx.createLinearGradient(rx - 9, 0, rx + 9, 0);
          rg.addColorStop(0, '#2B1B0F');
          rg.addColorStop(0.5, '#6B4828');
          rg.addColorStop(1, '#1E120A');
          ctx.fillStyle = rg;
          ctx.fillRect(rx - 9, sy - sh * 0.5 - 16, 18, sh + 32);
          ctx.fillStyle = '#D9A441';
          ctx.fillRect(rx - 11, sy - sh * 0.5 - 20, 22, 8);
          ctx.fillRect(rx - 11, sy + sh * 0.5 + 12, 22, 8);
        }

        // Fragile golden wax seal stamped on lower-right corner of scroll!
        if (sealStamp > 0.01) {
          const sc = lerp(1.9, 1.0, easeOut3(sealStamp));
          const wx = sx + 148, wy = sy + 76;
          ctx.save();
          ctx.translate(wx, wy);
          ctx.scale(sc, sc);
          ctx.globalAlpha = clamp(sealStamp * 1.4, 0, 1) * sOut;
          const wg = ctx.createRadialGradient(-4, -4, 3, 0, 0, 26);
          wg.addColorStop(0, '#FFE48C');
          wg.addColorStop(0.55, '#C98E2C');
          wg.addColorStop(1, '#6E4312');
          ctx.fillStyle = wg;
          ctx.shadowColor = 'rgba(255, 206, 86, 0.65)'; ctx.shadowBlur = 14;
          ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#FFF2C2';
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.stroke();
          ctx.font = `700 15px ${FONT_SERIF}`;
          ctx.fillStyle = '#3B2006';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('诺', 0, 1);
          ctx.restore();
        }
        ctx.restore();
      }

      // Nameplates cleanly above y=850
      Z.drawNameCard(ctx, 130, 848, '叶海亚·阿兹拉克', '赞吉攻城主将 · 不战而入', 'zanj', yA);
      Z.drawNameCard(ctx, 1260, 848, '易卜拉欣·伊本·叶海亚', '穆哈拉比名门长老 · 为民请命', 'basra', iA);

      Z.drawChapterHeader(ctx, '第四幕 · 为民请命', '9月10日 · 易卜拉欣求得安全保证', sIn * sOut);
      Z.drawTruthStamp(ctx, '史实', sIn * sOut);

      const bk = Math.max(1 - sIn, 1 - sOut);
      if (bk > 0.005) {
        ctx.fillStyle = `rgba(5,7,11,${bk.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ------------------------------------------------------------------------
    // SEGMENT 4D (167.800 .. 175.800s): Heralds' Call & Starving Multitude Converging
    // ------------------------------------------------------------------------
    else if (t < 175.800) {
      const sIn  = sst(167.80, 168.20, t);
      const sOut = 1 - sst(175.40, 175.80, t);
      const planTex = getMansionPlanTex();
      const local = t - 167.80;
      const z = lerp(1.00, 1.07, sst(167.80, 175.80, t));

      ctx.save();
      ctx.translate(W * 0.5, H * 0.5);
      ctx.scale(z, z);
      ctx.drawImage(planTex, -W * 0.5, -H * 0.5);

      const mx = 0, my = 445 - H * 0.5; // courtyard center in centered coords

      // 1. Concentric Warm-Amber Herald Sound Rings (168.0..173.4s)
      const callA = sst(167.95, 168.50, t) * (1 - sst(172.8, 174.4, t));
      if (callA > 0.01) {
        for (let i = 0; i < 4; i++) {
          const rp = ((local * 0.45 + i * 0.25) % 1);
          const rad = 60 + rp * 640;
          const ra = (1 - rp) * 0.52 * callA;
          ctx.strokeStyle = `rgba(245, 198, 96, ${ra.toFixed(3)})`;
          ctx.lineWidth = 2.6 * (1 - rp * 0.55);
          ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.stroke();
        }
      }

      // 2. 250+ Deterministic Warm-Amber Citizen Lantern Dots Converging from Every Alley!
      const flowProg = sst(169.05, 175.45, t);
      if (flowProg > 0.005) {
        const paths = [
          [[0, 290], [420, 320], [560, 560], [640, 705], [960, 710]],
          [[0, 685], [380, 705], [640, 715], [960, 710]],
          [[1920, 275], [1510, 315], [1365, 555], [1280, 705], [960, 710]],
          [[1920, 695], [1545, 715], [1280, 715], [960, 710]],
          [[420, 0], [510, 185], [560, 560], [640, 705], [960, 710]],
          [[1510, 0], [1425, 190], [1365, 555], [1280, 705], [960, 710]],
          [[480, 880], [640, 715], [960, 710]],
          [[1440, 880], [1280, 715], [960, 710]],
        ];

        function samplePolyline(pts, u) {
          const cu = clamp(u, 0, 1) * (pts.length - 1);
          const idx = Math.min(pts.length - 2, Math.floor(cu));
          const frac = cu - idx;
          return [lerp(pts[idx][0], pts[idx + 1][0], frac), lerp(pts[idx][1], pts[idx + 1][1], frac)];
        }

        const rP = rng(87109105);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 135 dots packing the INTERIOR courtyard + 125 packing the OUTER street & alleys!
        for (let i = 0; i < 260; i++) {
          const path = paths[i % paths.length];
          const delay = rP() * 0.52;
          const speed = 0.65 + rP() * 0.55;
          const p = clamp((flowProg - delay) * speed * 1.9, 0, 1);
          if (p <= 0.005) continue;

          const goesInside = i < 125;
          let px, py;
          if (p < 0.72) {
            const [sx, sy] = samplePolyline(path, p / 0.72);
            px = sx + (rP() - 0.5) * 32;
            py = sy + (rP() - 0.5) * 30;
          } else {
            const settle = easeOut3((p - 0.72) / 0.28);
            const [gx, gy] = samplePolyline(path, 1);
            if (goesInside) {
              // Flood through south mansion gate (960, 620) into courtyard interior!
              const tx = 735 + rP() * 450;
              const ty = 328 + rP() * 238;
              px = lerp(gx + (rP() - 0.5) * 36, tx, settle);
              py = lerp(635, ty, settle);
            } else {
              // Jam densely outside the mansion gate across the entire wide street!
              const tx = 585 + rP() * 750;
              const ty = 640 + rP() * 145;
              px = lerp(gx + (rP() - 0.5) * 48, tx, settle);
              py = lerp(gy + (rP() - 0.5) * 36, ty, settle);
            }
          }

          const wx = px - W * 0.5, wy = py - H * 0.5;
          const rad = 2.6 + rP() * 2.8;
          const flick = 0.72 + 0.28 * Math.sin(t * 5.2 + i * 1.3);
          ctx.fillStyle = `rgba(255, 204, 102, ${(0.76 * flick).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(wx, wy, rad, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(255, 162, 54, ${(0.20 * flick).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(wx, wy, rad * 2.6, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // 3. Subtle ominous dark-crimson Zanj encirclement dots creeping at outer alley mouths (174.1..175.8s)
      const trapA = sst(174.10, 175.50, t);
      if (trapA > 0.01) {
        const cordon = [
          [420, 705], [450, 725], [485, 685],
          [1490, 705], [1465, 728], [1435, 685],
          [555, 555], [1365, 555],
          [605, 815], [1315, 815],
        ];
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const [cx, cy] of cordon) {
          const wx = cx - W * 0.5, wy = cy - H * 0.5;
          ctx.fillStyle = `rgba(218, 38, 28, ${(0.82 * trapA).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(wx, wy, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(218, 38, 28, ${(0.28 * trapA).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(wx, wy, 18, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // Architectural map labels inside transformed space
      ctx.save();
      ctx.textAlign = 'center';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 12;
      ctx.font = `700 24px ${FONT_SERIF}`;
      ctx.fillStyle = C.goldBright;
      ctx.fillText('易卜拉欣宅院', 0, 250 - H * 0.5);
      ctx.font = `600 17px ${FONT_SANS}`;
      ctx.fillStyle = '#FFE4A8';
      ctx.fillText('▲ 宅院大门', 0, 608 - H * 0.5);
      if (flowProg > 0.45) {
        ctx.globalAlpha = sst(0.45, 0.85, flowProg);
        ctx.font = `700 21px ${FONT_SERIF}`;
        ctx.fillStyle = '#FFD996';
        ctx.fillText('饥饿的市民挤满庭院与长街', 0, 816 - H * 0.5);
      }
      ctx.restore();

      ctx.restore(); // end map zoom

      // Floating herald proclamation quote banner cleanly at top-center (y=132)
      const qA = sst(168.25, 168.90, t) * (1 - sst(172.30, 173.10, t));
      if (qA > 0.01) {
        ctx.save();
        ctx.globalAlpha = qA;
        const txt = '传令官高呼：「都到易卜拉欣宅院集合，保你们平安！」';
        ctx.font = `700 25px ${FONT_SERIF}`;
        const tw = ctx.measureText(txt).width + 58;
        const bx = W * 0.5 - tw * 0.5, by = 132;
        ctx.fillStyle = 'rgba(18, 13, 9, 0.90)';
        ctx.fillRect(bx, by, tw, 50);
        ctx.strokeStyle = 'rgba(245, 210, 122, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx, by, tw, 50);
        ctx.fillStyle = '#F5D27A';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, W * 0.5, by + 26);
        ctx.restore();
      }

      Z.drawChapterHeader(ctx, '第四幕 · 传令集结', '易卜拉欣宅院 · 百姓涌入', sIn * sOut);
      Z.drawTruthStamp(ctx, '史实', sIn * sOut);

      const bk = Math.max(1 - sIn, 1 - sOut);
      if (bk > 0.005) {
        ctx.fillStyle = `rgba(5,7,11,${bk.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ------------------------------------------------------------------------
    // SEGMENT 4E (175.800 .. 182.400s): THE 20 GLOWING CLAY BREAD OVENS (False Hope!)
    // ------------------------------------------------------------------------
    else if (t < 182.400) {
      const sIn  = sst(175.80, 176.22, t);
      const sOut = 1 - sst(182.12, 182.40, t);
      const local = t - 175.80;
      const hopeBright = 1 - sst(180.85, 182.35, t) * 0.42;
      const encirclement = sst(180.35, 182.25, t);

      // Bright luminous golden-sunset Basra courtyard (Opus 5.5 upgrade — bg_mosque at dim ~0.24!)
      Z.drawSky(ctx, 'sunset', 520, t);
      Z.drawBgCover(ctx, 'bg_mosque', {
        zoom: lerp(1.04, 1.11, sst(175.80, 182.40, t)),
        panX: lerp(-25, 25, sst(175.80, 182.40, t)),
        alpha: 0.80,
        dim: lerp(0.22, 0.30, encirclement),
        tint: `rgba(255, 176, 78, ${(0.14 * hopeBright).toFixed(3)})`,
        subShade: 0.52,
      });

      // Rich golden sunset light shafts & warm oven-glow streaming diagonally across the courtyard!
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let s = 0; s < 5; s++) {
        const sx = 240 + s * 360;
        const sg = ctx.createLinearGradient(sx + 160, 0, sx - 180, 820);
        sg.addColorStop(0, `rgba(255, 226, 138, ${(0.24 * hopeBright).toFixed(3)})`);
        sg.addColorStop(0.6, `rgba(255, 176, 82, ${(0.10 * hopeBright).toFixed(3)})`);
        sg.addColorStop(1, 'rgba(240, 130, 40, 0)');
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(sx + 90, 0); ctx.lineTo(sx + 235, 0);
        ctx.lineTo(sx - 110, 860); ctx.lineTo(sx - 255, 860);
        ctx.closePath();
        ctx.fill();
      }
      const hg = ctx.createRadialGradient(W * 0.5, 650, 70, W * 0.5, 650, 920);
      hg.addColorStop(0, `rgba(255, 206, 108, ${(0.32 * hopeBright).toFixed(3)})`);
      hg.addColorStop(0.55, `rgba(235, 138, 48, ${(0.14 * hopeBright).toFixed(3)})`);
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Warm golden-amber sunlit courtyard stone floor
      const courtG = ctx.createLinearGradient(0, 620, 0, H);
      courtG.addColorStop(0, 'rgba(196, 142, 86, 0)');
      courtG.addColorStop(0.32, 'rgba(156, 106, 62, 0.36)');
      courtG.addColorStop(0.78, 'rgba(92, 58, 34, 0.56)');
      courtG.addColorStop(1, 'rgba(24, 15, 12, 0.80)');
      ctx.fillStyle = courtG;
      ctx.fillRect(0, 620, W, H - 620);

      // Soft warm incense / baking mist layers
      Z.drawSmokeLayer(ctx, t, 740, 310, 0.16, 412);

      // ---- 20 COLORFUL ARTICULATED LABORERS CARRYING GLOWING TERRACOTTA OVENS (Tannūr) ----
      // Layer 1 (Far): 7 laborers
      for (let i = 0; i < 7; i++) {
        const rawX = i * 310 + local * 26 + Math.sin(i * 1.7) * 24;
        const x = ((rawX + 140) % 2170) - 140;
        const y = 660 + (i % 2) * 14;
        ctx.save();
        ctx.globalAlpha = 0.90;
        drawOvenBearer(ctx, x, y, 0.66, t * 3.2 + i * 1.2, t, 10 + i, hopeBright * 0.90);
        ctx.restore();
      }

      // Soft warm golden atmospheric depth veil between far & mid rows
      const midMist = ctx.createLinearGradient(0, 420, 0, 860);
      midMist.addColorStop(0, 'rgba(245, 178, 96, 0)');
      midMist.addColorStop(0.45, 'rgba(224, 154, 82, 0.14)');
      midMist.addColorStop(1, 'rgba(180, 112, 52, 0)');
      ctx.fillStyle = midMist;
      ctx.fillRect(0, 420, W, 440);

      // Layer 2 (Mid): 7 laborers
      for (let i = 0; i < 7; i++) {
        const rawX = 80 + i * 315 + local * 38 + Math.cos(i * 2.1) * 22;
        const x = ((rawX + 150) % 2205) - 150;
        const y = 732 + (i % 2) * 16;
        drawOvenBearer(ctx, x, y, 0.86, t * 3.5 + i * 1.5, t, 30 + i, hopeBright * 0.96);
      }

      // Layer 3 (Foreground): 6 prominent laborers (total = 20 glowing clay ovens!)
      for (let i = 0; i < 6; i++) {
        const rawX = 40 + i * 360 + local * 52;
        const x = ((rawX + 160) % 2160) - 160;
        const y = 806 + (i % 2) * 14;
        drawOvenBearer(ctx, x, y, 1.06, t * 3.7 + i * 1.9, t, 60 + i, hopeBright);
      }

      // Foreground COLORFUL ARTICULATED TOWNSFOLK reaching eagerly upward toward the warm bread-steam!
      const crowdA = sst(176.40, 177.80, t) * sOut;
      if (crowdA > 0.01) {
        ctx.save();
        ctx.globalAlpha = crowdA;
        const reachPalette = ['#F5E8CC', '#FFB84D', '#2EC4B6', '#4A90E2', '#E5B45C', '#D96B43', '#EFE0BE'];
        const crowdXs = [95, 225, 365, 515, 675, 835, 1085, 1245, 1405, 1555, 1695, 1825];
        for (let i = 0; i < crowdXs.length; i++) {
          const cx = crowdXs[i] + Math.sin(i * 2.3) * 18;
          const cy = 874 + (i % 2) * 12;
          const ch = 132 + (i % 3) * 10;
          const face = cx < W * 0.5 ? 1 : -1;
          const reachWave = Math.sin(t * 2.6 + i * 1.3);
          const reachPose = {
            face,
            lean: -0.06,
            bob: 0.01 * Math.abs(reachWave),
            legB: [-0.10, 0.04],
            legF: [0.12, -0.04],
            armF: [2.42 + 0.16 * reachWave, -0.25],
            armB: [1.95 - 0.14 * reachWave, 0.28],
          };
          Z.drawArticulatedChar(ctx, cx, cy, ch, reachPose, {
            robe: reachPalette[i % reachPalette.length],
            sash: '#FFF2CC',
            turban: i % 2 === 0 ? '#FAF0D6' : '#E8D2A4',
            skin: '#D69968',
            legColor: '#3E2B1E',
            rim: '#FFE8A4',
            outline: '#160E1E',
            t,
          });
        }
        ctx.restore();
      }

      // Soft glowing hope-caption badge (179.75..181.85s, cleanly at y=195)
      const hopeTxtA = sst(179.75, 180.25, t) * (1 - sst(181.45, 182.05, t));
      if (hopeTxtA > 0.01) {
        ctx.save();
        ctx.globalAlpha = hopeTxtA;
        const txt = '二十余口烤炉冒着热气 · 人群以为有饭吃了，有活路了';
        ctx.font = `700 25px ${FONT_SERIF}`;
        const tw = ctx.measureText(txt).width + 58;
        const bx = W * 0.5 - tw * 0.5, by = 185;
        ctx.fillStyle = 'rgba(20, 13, 8, 0.86)';
        ctx.fillRect(bx, by, tw, 48);
        ctx.strokeStyle = 'rgba(255, 196, 92, 0.58)';
        ctx.lineWidth = 1.3;
        ctx.strokeRect(bx, by, tw, 48);
        ctx.fillStyle = '#FFE2A8';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(txt, W * 0.5, by + 25);
        ctx.restore();
      }

      // Ominous Crimson Encirclement + Dark Spear Forest quietly sealing the perimeter (180.35..182.4s)!
      if (encirclement > 0.01) {
        ctx.save();
        // Dark crimson creeping perimeter vignette
        const ev = ctx.createRadialGradient(W * 0.5, H * 0.48, H * 0.25, W * 0.5, H * 0.5, W * 0.62);
        ev.addColorStop(0, 'rgba(0,0,0,0)');
        ev.addColorStop(0.68, `rgba(92, 12, 8, ${(0.28 * encirclement).toFixed(3)})`);
        ev.addColorStop(1, `rgba(110, 10, 8, ${(0.72 * encirclement).toFixed(3)})`);
        ctx.fillStyle = ev;
        ctx.fillRect(0, 0, W, H);

        // Rising dark spear silhouettes at extreme left & right alley exits
        const spearRise = easeOut3(encirclement);
        for (const side of [-1, 1]) {
          for (let s = 0; s < 7; s++) {
            const sx = side < 0 ? (26 + s * 34) : (W - 26 - s * 34);
            const syTop = lerp(880, 340 + (s % 3) * 48, spearRise);
            ctx.strokeStyle = 'rgba(10, 6, 6, 0.92)';
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(sx, 960); ctx.lineTo(sx + side * 8, syTop); ctx.stroke();
            ctx.fillStyle = `rgba(218, 88, 62, ${(0.55 * spearRise).toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(sx + side * 8, syTop);
            ctx.lineTo(sx + side * 8 - 4, syTop + 22);
            ctx.lineTo(sx + side * 8 + 4, syTop + 22);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();
      }

      Z.drawChapterHeader(ctx, '第四幕 · 虚假的生机', '二十余口烤炉 · 仿佛来发救命粮', sIn * sOut);
      Z.drawTruthStamp(ctx, '史实 · 塔巴里载', sIn * sOut);

      const bk = Math.max(1 - sIn, 1 - sOut);
      if (bk > 0.005) {
        ctx.fillStyle = `rgba(5,7,11,${bk.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ------------------------------------------------------------------------
    // SEGMENT 4F (182.400 .. 190.488s): EXACT 184.195s GATE SLAM + 185.325s كِيلُوا!
    // ------------------------------------------------------------------------
    else if (t < 190.488) {
      const GATE_SLAM_T = (TL && TL.cues && TL.cues.gate_slam_t) || 184.195;
      const KILU_T      = (TL && TL.cues && TL.cues.kilu_t)      || 185.325;

      // Closing curve: slow dread (182.40..183.55) -> vicious accelerating slam dead shut at EXACT 184.195s!
      let closeProg = 1.0;
      if (t < GATE_SLAM_T) {
        const u1 = clamp((t - 182.40) / 1.15, 0, 1);
        const u2 = clamp((t - 183.55) / Math.max(0.01, GATE_SLAM_T - 183.55), 0, 1);
        closeProg = 0.08 + u1 * 0.34 + easeIn3(u2) * 0.58;
      }

      // Violent damped camera shake right on exact 184.195s impact!
      const slamDt = t - GATE_SLAM_T;
      let shx = 0, shy = 0;
      if (slamDt >= 0 && slamDt < 0.42) {
        const amp = Math.exp(-slamDt * 9.5) * 28;
        shx = Math.sin(slamDt * 98) * amp;
        shy = Math.cos(slamDt * 82) * amp * 0.68;
      }

      // Warm golden hope draining out rapidly as the gates shut
      const hopeDrain = 1 - sst(182.40, GATE_SLAM_T, t);
      // Dying razor-thin crack of amber light during the 1.0s silence (184.20..185.20s)
      const dyingSlit = (slamDt >= 0) ? Math.max(0, 1 - slamDt / 0.96) : 1;
      // Ominous firelight pulsing behind gate crevices after "门外的人，几乎无一幸免" (188.0..190.48s)
      const afterFire = sst(188.00, 189.85, t);
      const firePulse = 0.78 + 0.22 * Math.sin(t * 7.4);

      ctx.save();
      ctx.translate(shx, shy);

      // Background visible inside the closing gap (draining twilight street -> pitch black)
      if (closeProg < 0.999) {
        Z.drawBgCover(ctx, 'bg_mosque', {
          zoom: lerp(1.11, 1.16, closeProg),
          dim: lerp(0.45, 0.86, 1 - hopeDrain),
          tint: `rgba(180, 112, 40, ${(0.34 * hopeDrain).toFixed(3)})`,
          subShade: 0.75,
        });
        // Warm glow of the ovens shrinking away behind the closing gates
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const og = ctx.createRadialGradient(W * 0.5, 620, 20, W * 0.5, 620, 520 * hopeDrain + 60);
        og.addColorStop(0, `rgba(255, 198, 92, ${(0.55 * hopeDrain).toFixed(3)})`);
        og.addColorStop(1, 'rgba(200, 90, 24, 0)');
        ctx.fillStyle = og;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      } else {
        ctx.fillStyle = '#030305';
        ctx.fillRect(-40, -40, W + 80, H + 80);
      }

      // TWO COLOSSAL IRON-BANDED MANSION GATES SLAMMING DEAD SHUT AT x = 960!
      const halfGap = Math.max(0, lerp(780, 0, closeProg));
      const gateDark = t < GATE_SLAM_T ? lerp(0.54, 0.86, closeProg) : lerp(0.88, 0.94, sst(GATE_SLAM_T, KILU_T, t));
      const rimIntensity = t < GATE_SLAM_T
        ? 0.90 * hopeDrain
        : Math.max(dyingSlit * 0.55, afterFire * 0.82 * firePulse);
      const rimColor = afterFire > 0.1 ? 'rgba(240, 74, 24, 1)' : 'rgba(255, 186, 86, 1)';

      drawWoodenDoorLeaf(ctx, -1, W * 0.5 - halfGap, {
        dark: gateDark,
        heavy: true,
        knocker: true,
        ironBands: [160, 415, 675, 920],
        rimGlow: rimIntensity,
        rimColor,
      });
      drawWoodenDoorLeaf(ctx, 1, W * 0.5 + halfGap, {
        dark: gateDark,
        heavy: true,
        knocker: true,
        ironBands: [160, 415, 675, 920],
        rimGlow: rimIntensity,
        rimColor,
      });

      // Exact center seam light & impact shockwave at t = 184.195s!
      if (slamDt >= 0) {
        // Brief metallic clash flash (first 90ms)
        if (slamDt < 0.09) {
          const fl = 1 - slamDt / 0.09;
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = `rgba(255, 232, 186, ${(fl * 0.65).toFixed(3)})`;
          ctx.fillRect(W * 0.5 - 5, 0, 10, H);
          ctx.restore();
        }

        // Abrupt dust shockwave blasting outward from vertical center seam (0..0.55s)
        if (slamDt < 0.55) {
          const dp = slamDt / 0.55;
          const rSw = rng(87109109);
          ctx.save();
          for (let i = 0; i < 28; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            const dist = easeOut3(dp) * (40 + rSw() * 260);
            const sx = W * 0.5 + side * dist;
            const sy = 120 + rSw() * 760;
            const sr = 16 + rSw() * 36 + dp * 40;
            const sa = (1 - dp) * 0.24;
            const dg = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
            dg.addColorStop(0, `rgba(196, 176, 148, ${sa.toFixed(3)})`);
            dg.addColorStop(1, 'rgba(120, 104, 88, 0)');
            ctx.fillStyle = dg;
            ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // Dying razor-thin vertical amber crack during 1.0s silence (184.20..185.20s)
        if (dyingSlit > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const slitA = dyingSlit * dyingSlit * (0.75 + 0.25 * Math.sin(t * 28));
          const sg = ctx.createLinearGradient(W * 0.5 - 16, 0, W * 0.5 + 16, 0);
          sg.addColorStop(0, 'rgba(255, 162, 54, 0)');
          sg.addColorStop(0.5, `rgba(255, 206, 112, ${(slitA * 0.72).toFixed(3)})`);
          sg.addColorStop(1, 'rgba(255, 162, 54, 0)');
          ctx.fillStyle = sg;
          ctx.fillRect(W * 0.5 - 16, 80, 32, 820);
          ctx.fillStyle = `rgba(255, 238, 192, ${(slitA * 0.92).toFixed(3)})`;
          ctx.fillRect(W * 0.5 - 1.2, 80, 2.4, 820);
          ctx.restore();
        }

        // Ominous pulsing firelight & seeping smoke behind sealed iron cracks (188.0..190.48s)
        if (afterFire > 0.01) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          // Vertical crack fiery bleed
          const fg = ctx.createLinearGradient(W * 0.5 - 55, 0, W * 0.5 + 55, 0);
          fg.addColorStop(0, 'rgba(220, 48, 12, 0)');
          fg.addColorStop(0.5, `rgba(255, 98, 28, ${(afterFire * firePulse * 0.72).toFixed(3)})`);
          fg.addColorStop(1, 'rgba(220, 48, 12, 0)');
          ctx.fillStyle = fg;
          ctx.fillRect(W * 0.5 - 55, 0, 110, H);
          ctx.fillStyle = `rgba(255, 198, 102, ${(afterFire * firePulse * 0.92).toFixed(3)})`;
          ctx.fillRect(W * 0.5 - 1.6, 0, 3.2, H);

          // Bottom threshold orange fire glow seeping under the sealed gates
          const bg = ctx.createLinearGradient(0, 740, 0, 910);
          bg.addColorStop(0, 'rgba(235, 68, 18, 0)');
          bg.addColorStop(0.7, `rgba(235, 68, 18, ${(afterFire * firePulse * 0.36).toFixed(3)})`);
          bg.addColorStop(1, 'rgba(18, 6, 4, 0)');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 740, W, 170);
          ctx.restore();

          // Dark smoke curling upward past the sealed doors
          Z.drawSmokeLayer(ctx, t, 840, 560, afterFire * 0.38, 430);
        }
      }
      ctx.restore(); // end shake transform

      // ---- EXACT 185.325s REVEAL: كِيلُوا · kīlū · 「称量吧」 SEARED INTO THE DARKNESS! ----
      if (t >= KILU_T) {
        const kProg = sst(KILU_T, KILU_T + 0.38, t);
        const kFadeOut = 1 - sst(189.72, 190.488, t);
        const kAlpha = kProg * kFadeOut;
        const sc = lerp(1.12, 1.0, easeOut3(kProg));
        const bloodShift = sst(188.15, 189.40, t);

        if (kAlpha > 0.005) {
          ctx.save();
          ctx.globalAlpha = kAlpha;

          // Deep blood-gold branding-iron radial aura behind calligraphy
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const ag = ctx.createRadialGradient(W * 0.5, 445, 25, W * 0.5, 445, 460);
          ag.addColorStop(0, `rgba(${Math.round(lerp(225, 210, bloodShift))}, ${Math.round(lerp(116, 36, bloodShift))}, 24, 0.34)`);
          ag.addColorStop(0.55, 'rgba(148, 22, 12, 0.14)');
          ag.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ag;
          ctx.beginPath(); ctx.arc(W * 0.5, 445, 460, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

          ctx.translate(W * 0.5, 445);
          ctx.scale(sc, sc);
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';

          // 1. Arabic Script: كِيلُوا (88px crimson-gold glow)
          ctx.font = `700 92px ${FONT_ARAB}`;
          ctx.shadowColor = bloodShift > 0.3 ? 'rgba(218, 32, 18, 0.95)' : 'rgba(235, 118, 32, 0.92)';
          ctx.shadowBlur = 28;
          ctx.fillStyle = bloodShift > 0.45 ? '#F5A68E' : '#FFE29E';
          ctx.fillText('كِيلُوا', 0, -108);

          // 2. Spaced Transliteration: k ī l ū (40px)
          ctx.shadowBlur = 16;
          ctx.font = `600 40px ${FONT_SERIF}`;
          ctx.fillStyle = bloodShift > 0.45 ? '#E87358' : '#F5D27A';
          ctx.fillText('k   ī   l   ū', 0, -18);

          // 3. Expanding hairline crimson-gold divider
          ctx.shadowBlur = 0;
          const dw = lerp(0, 290, easeOut3(sst(KILU_T + 0.12, KILU_T + 0.62, t)));
          const dg = ctx.createLinearGradient(-dw, 0, dw, 0);
          dg.addColorStop(0, 'rgba(217, 164, 65, 0)');
          dg.addColorStop(0.5, 'rgba(224, 72, 42, 0.85)');
          dg.addColorStop(1, 'rgba(217, 164, 65, 0)');
          ctx.strokeStyle = dg;
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(-dw, 22); ctx.lineTo(dw, 22); ctx.stroke();

          // 4. Chinese Translation: 「 称 量 吧 」 (56px heavy serif)
          ctx.shadowColor = 'rgba(200, 32, 18, 0.85)';
          ctx.shadowBlur = 22;
          ctx.font = `900 58px ${FONT_SERIF}`;
          ctx.fillStyle = bloodShift > 0.45 ? '#FFD4C6' : '#F2E8D5';
          ctx.fillText('「 称  量  吧 」', 0, 78);

          // 5. Chilling historical footnote (fades in at 186.05s)
          const noteA = sst(KILU_T + 0.72, KILU_T + 1.35, t);
          if (noteA > 0.01) {
            ctx.globalAlpha = kAlpha * noteA;
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#000';
            ctx.font = `500 21px ${FONT_SANS}`;
            ctx.fillStyle = '#C8B89E';
            ctx.fillText('原本用来称量谷物的词 · 此刻成了屠杀的暗号', 0, 154);
          }

          ctx.restore();
        }
      }

      // Restrained Truth Stamp only before slam & after kilu reveal (keep 1.0s silence 100% pure!)
      const stampA = t < GATE_SLAM_T
        ? (1 - sst(183.7, GATE_SLAM_T, t)) * 0.82
        : sst(KILU_T + 0.3, KILU_T + 0.8, t) * (1 - sst(189.8, 190.48, t)) * 0.72;
      if (stampA > 0.01) {
        Z.drawTruthStamp(ctx, '史实 · 塔巴里载', stampA);
      }

      // Final dissolve at 190.10..190.488 into the 17-second elegy
      const endBk = sst(190.08, 190.488, t);
      if (endBk > 0.005) {
        ctx.fillStyle = `rgba(4,4,6,${endBk.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }

    // ------------------------------------------------------------------------
    // SEGMENT 4G (190.488 .. 207.438s): SIGNATURE SET-PIECE #2 —
    // 17-SECOND `we never` CHINESE VOCAL TRAGIC ELEGY (ZERO VO · ZERO GORE!)
    // ------------------------------------------------------------------------
    else {
      // Phase E1 (190.488 .. 196.200s): Fallen Wooden Bread Bowl + Scattered Flour + Flame Shadows
      // Cross-dissolves seamlessly into Phase E2 across 195.20..196.40s!
      const e1Out = 1 - sst(195.25, 196.40, t);
      if (t < 196.450 && e1Out > 0.005) {
        const e1In = sst(190.488, 191.15, t);
        const fireFlick = 0.82 + 0.18 * Math.sin(t * 5.6) + 0.08 * Math.sin(t * 11.3);

        ctx.save();
        ctx.globalAlpha = e1Out;

        // 1. Towering weathered mud-brick courtyard wall behind (y=0..635)
        Z.drawBgCover(ctx, 'bg_burning', {
          zoom: 1.18,
          panY: -45,
          dim: 0.72,
          tint: `rgba(88, 28, 10, ${(0.28 * fireFlick).toFixed(3)})`,
          subShade: 0,
        });

        // Subtle mud-brick plaster wall & arched shadow recess
        const wallG = ctx.createLinearGradient(0, 0, 0, 640);
        wallG.addColorStop(0, 'rgba(10, 7, 6, 0.72)');
        wallG.addColorStop(0.55, 'rgba(34, 18, 12, 0.56)');
        wallG.addColorStop(1, 'rgba(18, 11, 8, 0.82)');
        ctx.fillStyle = wallG;
        ctx.fillRect(0, 0, W, 640);

        // Recessed pointed Islamic courtyard arch silhouette on the mud-brick wall
        ctx.save();
        ctx.strokeStyle = 'rgba(224, 128, 56, 0.14)';
        ctx.lineWidth = 3;
        for (const ax of [420, 960, 1500]) {
          ctx.fillStyle = 'rgba(7, 5, 5, 0.42)';
          ctx.beginPath();
          ctx.moveTo(ax - 135, 640);
          ctx.lineTo(ax - 135, 310);
          ctx.quadraticCurveTo(ax - 135, 190, ax, 145);
          ctx.quadraticCurveTo(ax + 135, 190, ax + 135, 310);
          ctx.lineTo(ax + 135, 640);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();

        // GIANT SILENT FLICKERING FLAME & ASH SHADOWS DANCING ACROSS THE WALL (ZERO BODIES, ZERO GORE!)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const fireWash = ctx.createRadialGradient(220, 560, 40, 540, 480, 1180);
        fireWash.addColorStop(0, `rgba(255, 126, 36, ${(0.36 * fireFlick).toFixed(3)})`);
        fireWash.addColorStop(0.45, `rgba(196, 56, 16, ${(0.18 * fireFlick).toFixed(3)})`);
        fireWash.addColorStop(1, 'rgba(40, 10, 5, 0)');
        ctx.fillStyle = fireWash;
        ctx.fillRect(0, 0, W, 645);
        ctx.restore();

        // Giant undulating dark shadow tongues thrown upward onto the firelit wall
        const rWall = rng(87109190);
        for (let i = 0; i < 14; i++) {
          const sx = 140 + i * 138 + Math.sin(t * (1.8 + rWall() * 1.4) + i) * 42;
          const sh = 240 + rWall() * 340 + Math.sin(t * 3.1 + i * 1.7) * 48;
          const sw = 48 + rWall() * 75;
          const sg = ctx.createLinearGradient(sx, 640, sx, 640 - sh);
          sg.addColorStop(0, 'rgba(8, 4, 4, 0.52)');
          sg.addColorStop(0.65, 'rgba(12, 6, 5, 0.24)');
          sg.addColorStop(1, 'rgba(12, 6, 5, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.moveTo(sx - sw, 640);
          ctx.quadraticCurveTo(sx - sw * 0.35, 640 - sh * 0.6, sx + Math.sin(t * 2.4 + i) * 36, 640 - sh);
          ctx.quadraticCurveTo(sx + sw * 0.45, 640 - sh * 0.55, sx + sw, 640);
          ctx.closePath();
          ctx.fill();
        }

        // 2. Perspective Dusty Courtyard Stone Flagstone Floor (y=635..1080)
        const floorG = ctx.createLinearGradient(0, 635, 0, H);
        floorG.addColorStop(0, '#221610');
        floorG.addColorStop(0.35, '#150F0C');
        floorG.addColorStop(1, '#060505');
        ctx.fillStyle = floorG;
        ctx.fillRect(0, 635, W, H - 635);

        // Perspective flagstone mortar grid catching warm firelight along edges
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 162, 76, 0.10)';
        ctx.lineWidth = 1.4;
        for (let r = 0; r < 6; r++) {
          const ry = 640 + Math.pow(r / 5, 1.55) * 420;
          ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(W, ry); ctx.stroke();
        }
        for (let c = -6; c <= 6; c++) {
          ctx.beginPath();
          ctx.moveTo(W * 0.5 + c * 145, 635);
          ctx.lineTo(W * 0.5 + c * 390, H);
          ctx.stroke();
        }
        // Firelight reflection shimmer across left flagstones
        ctx.globalCompositeOperation = 'lighter';
        const refG = ctx.createRadialGradient(420, 745, 30, 620, 765, 680);
        refG.addColorStop(0, `rgba(255, 138, 42, ${(0.20 * fireFlick).toFixed(3)})`);
        refG.addColorStop(1, 'rgba(255, 100, 20, 0)');
        ctx.fillStyle = refG;
        ctx.fillRect(0, 635, W, H - 635);
        ctx.restore();

        // 3. THE FALLEN WOODEN BREAD BOWL (木粮碗) ROLLING SLOWLY & SCATTERING FLOUR DUST!
        // Rolls from x=360 (190.55s) -> x=865 (193.75s), then wobbles to a solemn halt!
        const rollU = clamp((t - 190.55) / 3.20, 0, 1);
        const rollEase = 1 - Math.pow(1 - rollU, 2.7);
        const bowlX = lerp(360, 865, rollEase);
        const bowlY = lerp(742, 772, rollEase);
        const wobbleDt = Math.max(0, t - 193.75);
        const wobble = rollU >= 1
          ? Math.exp(-wobbleDt * 2.1) * Math.sin(wobbleDt * 8.2) * 0.20
          : 0;
        const bowlRot = lerp(-3.6, 0.34, rollEase) + wobble;

        // Delicate scattered pale ivory flour-dust trail & crescent spill across the dark flagstones
        const flourSpread = sst(191.0, 194.2, t);
        if (flourSpread > 0.01) {
          ctx.save();
          // Soft translucent flour cloud halo settled on the stones beside the bowl
          const fg = ctx.createRadialGradient(845, 792, 12, 860, 796, 220 * flourSpread);
          fg.addColorStop(0, `rgba(236, 224, 200, ${(0.24 * flourSpread).toFixed(3)})`);
          fg.addColorStop(0.45, `rgba(214, 198, 170, ${(0.11 * flourSpread).toFixed(3)})`);
          fg.addColorStop(1, 'rgba(180, 160, 130, 0)');
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.ellipse(855, 795, 230 * flourSpread, 52 * flourSpread, 0.05, 0, Math.PI * 2); ctx.fill();

          // Fine deterministic flour dust grains along rolling path & crescent arc
          const rFl = rng(87109192);
          for (let i = 0; i < 110; i++) {
            const p = rFl();
            if (p > flourSpread) continue;
            const fx = lerp(495, 1020, p) + (rFl() - 0.5) * 95;
            const fy = lerp(755, 808, p) + (rFl() - 0.5) * 34;
            const fr = 0.8 + rFl() * 2.4;
            ctx.fillStyle = `rgba(242, 234, 214, ${(0.16 + rFl() * 0.36).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // Elongated contact shadow of the wooden bowl stretching away from the left firelight
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.beginPath();
        ctx.ellipse(bowlX + 52, bowlY + 34, 118, 22, 0.06, 0, Math.PI * 2);
        ctx.fill();

        // Sculpted Painterly Turned Olive-Wood Bread Bowl
        ctx.translate(bowlX, bowlY);
        ctx.rotate(bowlRot);

        // Outer carved bowl dome
        const bwG = ctx.createRadialGradient(-26, -18, 8, 0, 0, 92);
        bwG.addColorStop(0, '#7A4F2C');
        bwG.addColorStop(0.45, '#4A2D17');
        bwG.addColorStop(0.82, '#24140A');
        bwG.addColorStop(1, '#120905');
        ctx.fillStyle = bwG;
        ctx.beginPath();
        ctx.ellipse(0, 4, 82, 46, 0, 0, Math.PI);
        ctx.quadraticCurveTo(-82, -16, -74, -22);
        ctx.lineTo(74, -22);
        ctx.quadraticCurveTo(82, -16, 82, 4);
        ctx.closePath();
        ctx.fill();

        // Turned lathe woodgrain rings along exterior belly
        ctx.strokeStyle = 'rgba(220, 152, 82, 0.20)';
        ctx.lineWidth = 1.4;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.ellipse(0, 2 + k * 9, 76 - k * 8, 22 + k * 4, 0, 0.12, Math.PI - 0.12);
          ctx.stroke();
        }

        // Concave shadowed interior opening of the empty wooden bowl
        const inG = ctx.createRadialGradient(14, -18, 6, 0, -18, 76);
        inG.addColorStop(0, '#100905');
        inG.addColorStop(0.62, '#2B190D');
        inG.addColorStop(1, '#5E3B1E');
        ctx.fillStyle = inG;
        ctx.beginPath();
        ctx.ellipse(0, -18, 74, 24, 0, 0, Math.PI * 2);
        ctx.fill();

        // Subtle pale flour residue clinging inside the empty bowl rim
        ctx.strokeStyle = 'rgba(236, 226, 206, 0.26)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(0, -16, 62, 16, 0, 0.2, Math.PI * 0.85);
        ctx.stroke();

        // Warm flickering firelight specular rim along upper-left bevel
        ctx.strokeStyle = `rgba(255, 198, 108, ${(0.72 * fireFlick).toFixed(3)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(0, -18, 74, 24, 0, Math.PI * 0.85, Math.PI * 1.72);
        ctx.stroke();
        ctx.restore();

        // Slow mourning smoke & sparse upward drifting embers
        Z.drawSmokeLayer(ctx, t, 720, 460, 0.22, 441);
        Z.drawEmbers(ctx, t, 48, { alpha: 0.62, windX: 65, speedY: 68, seed: 87191 });

        // Gentle fade-in from 190.488s
        if (e1In < 0.995) {
          ctx.fillStyle = `rgba(4,4,6,${(1 - e1In).toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
        }
        ctx.restore();
      }

      // Phase E2 & E3 (195.250 .. 207.438s):
      // E2 (195.25..201.80s): Smoke Swallowing the Blood Moon Over Burning Basra + 140 Sweeping Embers
      // E3 (201.80..207.44s): Solemn Memorial Counter (0 -> 10,000+) & Gentle Exhale Into Act 5
      if (t >= 195.250) {
        const e2In  = sst(195.25, 196.40, t);
        const tiltP = sst(195.25, 202.20, t);
        const e3Dim = sst(201.60, 203.10, t);
        const exhale = sst(206.35, 207.438, t);

        ctx.save();
        ctx.globalAlpha = e2In;

        // Majestic slow upward tilt across burning Basra (bg_burning pans downward as camera tilts SKYWARD!)
        Z.drawBgCover(ctx, 'bg_burning', {
          zoom: lerp(1.03, 1.15, tiltP),
          panX: lerp(-18, 22, tiltP),
          panY: lerp(-38, 62, tiltP),
          dim: lerp(0.32, 0.74, e3Dim),
          tint: 'rgba(42, 10, 8, 0.24)',
          subShade: 0.74,
        });

        // Deep nocturnal sky wash upper half so blood moon & sweeping embers gleam with cinema contrast
        const skyWash = ctx.createLinearGradient(0, 0, 0, 560);
        skyWash.addColorStop(0, `rgba(6, 7, 13, ${lerp(0.76, 0.88, e3Dim).toFixed(3)})`);
        skyWash.addColorStop(0.65, `rgba(14, 10, 12, ${lerp(0.32, 0.65, e3Dim).toFixed(3)})`);
        skyWash.addColorStop(1, 'rgba(18, 8, 6, 0)');
        ctx.fillStyle = skyWash;
        ctx.fillRect(0, 0, W, 560);

        // Soft dark smoke veil masking bg_basra_burning's small painted moon around (1170, 175) so ONLY ONE Blood Moon rules the sky!
        const bgMoonMask = ctx.createRadialGradient(1175, 180, 24, 1175, 180, 175);
        bgMoonMask.addColorStop(0, 'rgba(9, 10, 16, 0.98)');
        bgMoonMask.addColorStop(0.55, 'rgba(10, 11, 17, 0.78)');
        bgMoonMask.addColorStop(1, 'rgba(10, 11, 17, 0)');
        ctx.fillStyle = bgMoonMask;
        ctx.fillRect(0, 0, W, 520);

        // Blood-Eclipsed Moon high in the midnight sky (slowly descending slightly in frame during upward tilt)
        const moonX = lerp(1395, 1350, tiltP);
        const moonY = lerp(255, 210, tiltP);
        ctx.save();
        ctx.globalAlpha = lerp(0.95, 0.42, e3Dim);
        Z.drawBloodMoon(ctx, moonX, moonY, 96, 0.88, t);
        ctx.restore();

        // Colossal Layered Volumetric Flames blazing along Basra's skyline below
        const fireY = lerp(785, 865, tiltP);
        const fireI = lerp(1.22, 0.42, e3Dim);
        Z.drawFireHorizon(ctx, t, fireY, fireI, 452);

        // Dense Billowing Smoke Plumes sweeping skyward and SWALLOWING THE BLOOD MOON (196.8..202.2s)!
        Z.drawSmokeLayer(ctx, t, 760, 680, lerp(0.46, 0.30, e3Dim), 455);
        const swallowP = sst(197.0, 201.6, t);
        if (swallowP > 0.01) {
          const rSm = rng(87109198);
          ctx.save();
          for (let i = 0; i < 16; i++) {
            const sp = clamp(swallowP * 1.25 - rSm() * 0.25, 0, 1);
            const sx = lerp(moonX - 420, moonX + 260, sp) + (rSm() - 0.5) * 260;
            const sy = moonY + (rSm() - 0.5) * 190 - sp * 45;
            const sr = 120 + rSm() * 190;
            const sa = Math.sin(sp * Math.PI * 0.85) * 0.52 * (1 - e3Dim * 0.45);
            const sg = ctx.createRadialGradient(sx, sy, 12, sx, sy, sr);
            sg.addColorStop(0, `rgba(18, 12, 12, ${sa.toFixed(3)})`);
            sg.addColorStop(0.55, `rgba(28, 18, 16, ${(sa * 0.55).toFixed(3)})`);
            sg.addColorStop(1, 'rgba(14, 10, 10, 0)');
            ctx.fillStyle = sg;
            ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // 140 LUMINOUS GOLDEN-RED EMBERS SWEEPING DIAGONALLY ACROSS THE ENTIRE FRAME!
        Z.drawEmbers(ctx, t, 140, {
          windX: lerp(175, 85, e3Dim),
          speedY: lerp(155, 82, e3Dim),
          alpha: lerp(0.95, 0.72, e3Dim) * (1 - exhale * 0.45),
          seed: 87199,
        });

        // ---- PHASE E3 (201.800 .. 207.438s): SOLEMN MUSEUM MEMORIAL COUNTER (10,000+) ----
        if (t >= 201.700) {
          const mIn  = sst(201.75, 202.75, t);
          const mOut = 1 - sst(206.30, 207.30, t);
          const mA   = mIn * mOut;

          if (mA > 0.005) {
            ctx.save();
            ctx.globalAlpha = mA;

            // Quiet centered dark radial cushion so memorial typography reads with museum purity
            const cg = ctx.createRadialGradient(W * 0.5, 480, 40, W * 0.5, 480, 560);
            cg.addColorStop(0, 'rgba(5, 5, 8, 0.62)');
            cg.addColorStop(1, 'rgba(5, 5, 8, 0)');
            ctx.fillStyle = cg;
            ctx.fillRect(360, 220, 1200, 520);

            // Top & bottom restrained hairline gold ornaments
            const ruleW = lerp(0, 320, easeOut3(sst(201.85, 203.10, t)));
            const drawRule = (ry) => {
              const rg = ctx.createLinearGradient(W * 0.5 - ruleW, ry, W * 0.5 + ruleW, ry);
              rg.addColorStop(0, 'rgba(217, 164, 65, 0)');
              rg.addColorStop(0.5, 'rgba(217, 164, 65, 0.55)');
              rg.addColorStop(1, 'rgba(217, 164, 65, 0)');
              ctx.strokeStyle = rg;
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(W * 0.5 - ruleW, ry);
              ctx.lineTo(W * 0.5 + ruleW, ry);
              ctx.stroke();
            };
            drawRule(308);
            drawRule(648);

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Eyebrow: 公元 871 年 9 月 10 日 · 巴士拉
            ctx.font = `600 22px ${FONT_SANS}`;
            ctx.fillStyle = C.gold;
            ctx.shadowColor = 'rgba(0,0,0,0.92)'; ctx.shadowBlur = 12;
            ctx.fillText('公 元  8 7 1  年  9  月  1 0  日  ·  巴 士 拉', W * 0.5, 348);

            // Smoothly climbing solemn counter: 0 -> 10,000+ (202.00..204.75s)
            const countU = clamp((t - 202.00) / 2.75, 0, 1);
            const countVal = Math.round(easeOut3(countU) * 10000);
            const plusA = sst(204.65, 205.25, t);
            const numStr = countVal.toLocaleString('en-US');

            ctx.font = `700 108px ${FONT_SERIF}`;
            ctx.fillStyle = '#F2E8D5';
            ctx.shadowColor = 'rgba(224, 112, 42, 0.42)'; ctx.shadowBlur = 26;
            const numW = ctx.measureText(numStr).width;
            const shiftX = plusA > 0.01 ? -22 * plusA : 0;
            ctx.fillText(numStr, W * 0.5 + shiftX, 464);

            if (plusA > 0.01) {
              ctx.save();
              ctx.globalAlpha = mA * plusA;
              ctx.fillStyle = '#E6A84C';
              ctx.font = `700 84px ${FONT_SERIF}`;
              ctx.fillText('+', W * 0.5 + shiftX + numW * 0.5 + 34, 452);
              ctx.restore();
            }

            // Primary historical memorial subline (y=566)
            const subA = sst(203.30, 204.35, t);
            if (subA > 0.01) {
              ctx.globalAlpha = mA * subA;
              ctx.shadowColor = '#000'; ctx.shadowBlur = 14;
              ctx.font = `600 27px ${FONT_SERIF}`;
              ctx.fillStyle = '#DECDB2';
              ctx.fillText('据塔巴里记载 · 遇难者逾万人 · 千年商都化作焦土', W * 0.5, 564);
            }

            // Secondary restrained historical note (y=612)
            const sub2A = sst(204.35, 205.35, t);
            if (sub2A > 0.01) {
              ctx.globalAlpha = mA * sub2A;
              ctx.font = `500 17px ${FONT_SANS}`;
              ctx.fillStyle = '#9C8D78';
              ctx.fillText('确切数字已不可考 · 史书唯余灰烬与哭声', W * 0.5, 610);
            }

            ctx.restore();
          }
        }

        // Gentle dark ember exhale into Act 5 at 206.35..207.438s
        if (exhale > 0.005) {
          ctx.fillStyle = `rgba(4, 5, 8, ${(exhale * 0.96).toFixed(3)})`;
          ctx.fillRect(0, 0, W, H);
          // Let a handful of quiet embers linger gently across the dark exhale
          Z.drawEmbers(ctx, t, 28, {
            windX: 55,
            speedY: 55,
            alpha: (1 - exhale) * 0.65,
            seed: 87207,
          });
        }

        ctx.restore();
      }
    }
  };
})(window);
