import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080;
const MLON0 = 47.45, MLON1 = 48.55, MLAT0 = 30.00, MLAT1 = 30.82;
const SCALE_X = 18.0, SCALE_Z = 13.5, HS = 0.16;
const wx = lon => ((lon - MLON0) / (MLON1 - MLON0) - 0.5) * SCALE_X;
const wz = lat => (0.5 - (lat - MLAT0) / (MLAT1 - MLAT0)) * SCALE_Z;

const MARSH_WINDOWS = [
  [309.00, 325.90], // B1: Late afternoon — Barankhal fortress & Rayhan's flour supply line
  [356.40, 367.00], // B2: September 869 ignition — wildfire bonfires exploding across all canals!
];

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const loadImg = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = src; });
const [imgC, imgH] = await Promise.all([
  loadImg('assets/detail_marsh.jpg'),
  loadImg('assets/height_marsh.png'),
  loadImg('img/ali_rebel_pin.jpg'),
  loadImg('img/rayhan_pin.jpg'),
]);

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x160f0c);
scene.fog = new THREE.FogExp2(0x1a120d, 0.048);

const camera = new THREE.PerspectiveCamera(36, W / H, 0.05, 160);

const tex = (img, srgb, nearest) => {
  const t = new THREE.Texture(img);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (nearest) { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  else { t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; }
  t.needsUpdate = true; return t;
};

// Campfire bonfire beacon positions east of Shatt al-Arab along the canals
const CAMPS = [
  [48.02, 30.48, 0.00], // Barankhal ignition spark!
  [47.98, 30.51, 0.25],
  [48.07, 30.43, 0.45],
  [48.13, 30.38, 0.70],
  [48.08, 30.52, 0.95],
  [48.19, 30.42, 1.15],
  [48.14, 30.55, 1.35],
  [48.25, 30.33, 1.55],
  [48.04, 30.63, 1.80],
  [48.30, 30.45, 2.00],
  [48.34, 30.48, 2.25],
  [48.22, 30.22, 2.50],
  [47.92, 30.28, 2.75],
  [48.38, 30.31, 3.00],
  [48.28, 30.60, 3.25],
  [47.88, 30.67, 3.55],
  [48.42, 30.46, 3.85],
  [48.16, 30.18, 4.10],
];

const firePositions = CAMPS.map(c => new THREE.Vector3(wx(c[0]), 0.12, wz(c[1])));
const fireStrength = new Float32Array(CAMPS.length);

const marshMat = new THREE.ShaderMaterial({
  uniforms: {
    tColor: { value: tex(imgC, true, false) },
    tHeight: { value: tex(imgH, false, false) },
    uTime: { value: 0 },
    uNight: { value: 0 }, // 0=scorching hazy amber afternoon, 1=crimson-night wildfire
    uFirePos: { value: firePositions },
    uFireStr: { value: Array.from({ length: CAMPS.length }, () => 0) },
  },
  vertexShader: `
    uniform sampler2D tHeight;
    varying vec2 vUv; varying vec3 vW; varying float vWater;
    void main(){
      vUv = uv;
      vec4 h = texture2D(tHeight, uv);
      float hh = (h.r * 255. * 256. + h.g * 255.) / 65535.;
      vWater = h.b;
      vec3 p = position;
      p.z = hh * ${HS.toFixed(3)};
      vec4 w = modelMatrix * vec4(p, 1.);
      vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: `
    uniform sampler2D tColor;
    uniform float uTime, uNight;
    uniform vec3 uFirePos[${CAMPS.length}];
    uniform float uFireStr[${CAMPS.length}];
    varying vec2 vUv; varying vec3 vW; varying float vWater;

    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}

    void main(){
      vec3 base = texture2D(tColor, vUv).rgb;
      float w = smoothstep(0.18, 0.72, vWater);

      // Day scorching amber haze vs crimson-indigo dusk uprising
      vec3 dayTint = base * vec3(1.18, 1.02, 0.80);
      vec3 nightTint = base * vec3(0.38, 0.32, 0.44) + vec3(0.03, 0.01, 0.01);
      vec3 col = mix(dayTint, nightTint, uNight);

      // Animated shimmering brackish water reflection
      if (w > 0.01) {
        vec2 q = vW.xz * 2.8 + vec2(uTime * 0.25, -uTime * 0.14);
        float rp = noise(q) * 0.5 + noise(q * 2.3 - uTime * 0.2) * 0.5;
        vec3 V = normalize(cameraPosition - vW);
        float fres = pow(1.0 - max(V.y, 0.0), 3.0);
        vec3 daySky = vec3(0.95, 0.72, 0.44);
        vec3 nightSky = vec3(0.55, 0.18, 0.10);
        vec3 skyRef = mix(daySky, nightSky, uNight);
        float glint = smoothstep(0.62, 0.96, rp) * 0.35;
        col = mix(col, col * 0.7 + skyRef * (0.28 * fres + glint * 0.48), w);
      }

      // Dynamic flickering bonfire illumination across mudflats & canal water (controlled HDR so zero whiteout!)
      vec3 fl = vec3(0.0);
      for (int i = 0; i < ${CAMPS.length}; i++) {
        float st = uFireStr[i];
        if (st <= 0.001) continue;
        float d = length(vW.xz - uFirePos[i].xz);
        float flick = 0.84 + 0.16 * sin(uTime * 11.0 + float(i) * 3.1) * cos(uTime * 7.3 + float(i));
        float att = exp(-d * d * 2.8) * st * flick;
        fl += vec3(1.15, 0.36, 0.07) * att * (1.0 + 0.8 * w);
      }
      col += min(fl, vec3(1.25, 0.52, 0.18));

      float bx = min(vUv.x, 1.0 - vUv.x) * 18.0, by = min(vUv.y, 1.0 - vUv.y) * 18.0;
      col *= smoothstep(0.0, 1.0, min(bx, by));
      gl_FragColor = vec4(col, 1.0);
    }`
});

const mesh = new THREE.Mesh(new THREE.PlaneGeometry(SCALE_X, SCALE_Z, 360, 270), marshMat);
mesh.rotation.x = -Math.PI / 2;
scene.add(mesh);

// Glow sprite helper
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,220,1)'); r.addColorStop(0.22, 'rgba(255,140,35,0.85)');
  r.addColorStop(0.55, 'rgba(220,40,10,0.22)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const GT = glowTex();
const fireSprites = CAMPS.map(([lon, lat]) => {
  const m = new THREE.SpriteMaterial({ map: GT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const s = new THREE.Sprite(m);
  s.position.set(wx(lon), 0.24, wz(lat));
  s.scale.set(0.01, 0.01, 1);
  scene.add(s);
  return s;
});

// Rayhan flour supply route arrow along Shatt al-Arab -> Barankhal (shown in B1!)
const flourPts = [
  [47.82, 30.51], [47.88, 30.46], [47.96, 30.41], [48.02, 30.48], [48.12, 30.44]
].map(([lon, lat]) => new THREE.Vector3(wx(lon), 0.26, wz(lat)));
const flourCurve = new THREE.CatmullRomCurve3(flourPts);
const fGeo = new THREE.TubeGeometry(flourCurve, 80, 0.036, 8, false);
const fMat = new THREE.MeshBasicMaterial({ color: 0xf4a836, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const flourLine = new THREE.Mesh(fGeo, fMat);
scene.add(flourLine);

// Tiny moving reed skiff dot along the supply route
const boatGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GT, color: 0xffe488, blending: THREE.AdditiveBlending, depthWrite: false }));
boatGlow.scale.set(0.55, 0.55, 1);
scene.add(boatGlow);

// Rising embers across the whole salt marsh during B2
const NE = 420;
const eg = new THREE.BufferGeometry();
const epos = new Float32Array(NE * 3);
const evel = [];
let seed = 8699;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
for (let i = 0; i < NE; i++) {
  const c = CAMPS[i % CAMPS.length];
  evel.push({ x0: wx(c[0]) + (rnd() - 0.5) * 0.9, z0: wz(c[1]) + (rnd() - 0.5) * 0.9, phase: rnd(), spd: 0.22 + rnd() * 0.35, drift: (rnd() - 0.5) * 0.6 });
}
eg.setAttribute('position', new THREE.BufferAttribute(epos, 3));
const embers = new THREE.Points(eg, new THREE.PointsMaterial({ map: GT, color: 0xff9230, size: 0.14, transparent: true, opacity: 0.90, blending: THREE.AdditiveBlending, depthWrite: false }));
scene.add(embers);

const composer = new EffectComposer(renderer); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.26, 0.36, 0.92); composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      vec2 c = vUv - 0.5; float r = length(c * vec2(1.0, 0.65));
      col *= smoothstep(0.98, 0.22, r);
      col += (h(vUv * vec2(1920., 1080.) + fract(uTime * 6.3) * 100.) - 0.5) * 0.036;
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`
});
composer.addPass(grade);
composer.addPass(new OutputPass());

// DOM overlays
const labDiv = document.getElementById('labels');
const pinsDiv = document.getElementById('pins');
const badgesDiv = document.getElementById('badges');
const capsDiv = document.getElementById('caps');
const blackEl = document.getElementById('black');
const flashEl = document.getElementById('flash');

const LABELS = [
  { n: '巴士拉城', lon: 47.82, lat: 30.51, hot: false },
  { n: '乌布拉港', lon: 47.90, lat: 30.43, hot: false },
  { n: '巴兰哈尔堡垒（起义起点）', lon: 48.02, lat: 30.48, hot: true },
  { n: '舒拉吉因盐碱奴隶营', lon: 48.19, lat: 30.42, hot: true },
  { n: '阿拉伯河 · 运河网', lon: 48.20, lat: 30.22, hot: false },
];
LABELS.forEach(l => {
  l.p = new THREE.Vector3(wx(l.lon), 0.25, wz(l.lat));
  l.el = document.createElement('div');
  l.el.className = 'lab' + (l.hot ? ' hot' : '');
  l.el.textContent = l.n;
  labDiv.appendChild(l.el);
});

const mkPin = (name, img, cls) => {
  const d = document.createElement('div');
  d.className = 'pin' + (cls ? ' ' + cls : '');
  d.innerHTML = `<div class="pname">${name}</div><div class="ring"><img src="img/${img}_pin.jpg"></div><div class="tip"></div>`;
  pinsDiv.appendChild(d);
  return d;
};
const pinAli = mkPin('阿里·伊本·穆罕默德', 'ali_rebel', 'rebel');
const pinRay = mkPin('雷汉（运粮内应）', 'rayhan', '');

const cap1 = document.createElement('div'); cap1.className = 'cap';
cap1.innerHTML = `<div class="yr">869 年 夏 · 巴 士 拉 城 外 盐 碱 沼 泽</div><br><div class="big">潜伏巴兰哈尔 · 截获粮草线</div>`;
capsDiv.appendChild(cap1);

const cap2 = document.createElement('div'); cap2.className = 'cap';
cap2.innerHTML = `<div class="yr">869 年 九 月 · 烽 火 沿 运 河 炸 开</div><br><div class="big">赞吉星火 · 沼泽燎原</div>`;
capsDiv.appendChild(cap2);

const badge1 = document.createElement('div'); badge1.className = 'badge';
badge1.textContent = '雷汉与拉菲克 · 掌控城外运面粉水道';
badge1.style.left = '960px'; badge1.style.top = '825px';
badgesDiv.appendChild(badge1);

const badge2 = document.createElement('div'); badge2.className = 'badge red';
badge2.textContent = '数十座盐沼奴隶营连环起火 · 断绝哈里发东南财源';
badge2.style.left = '960px'; badge2.style.top = '825px';
badgesDiv.appendChild(badge2);

function proj(vec) {
  const v = vec.clone().project(camera);
  if (v.z > 1) return null;
  return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H];
}

window.renderFrame = function(t) {
  const w0 = MARSH_WINDOWS[0], w1 = MARSH_WINDOWS[1];
  const isB1 = t >= w0[0] - 0.05 && t <= w0[1] + 0.05;
  const isB2 = t >= w1[0] - 0.05 && t <= w1[1] + 0.05;
  if (!isB1 && !isB2) return false;

  marshMat.uniforms.uTime.value = t;
  grade.uniforms.uTime.value = t;

  if (isB1) {
    const u = clamp((t - w0[0]) / (w0[1] - w0[0]), 0, 1);
    marshMat.uniforms.uNight.value = sst(0.1, 0.9, u) * 0.42;
    scene.fog.color.setHex(0x2a1f16);
    scene.fog.density = 0.042;
    scene.background.setHex(0x261c14);

    // Smooth cinematic glide centered cleanly inside the marsh plane (no edge ever visible!)
    const tx = -1.2 + u * 2.4;
    const tz = -0.8 + u * 0.9;
    camera.position.set(tx - 1.6 + Math.sin(u * 2.0) * 0.5, 4.3 - u * 0.45, tz + 4.8 - u * 0.5);
    camera.lookAt(tx, 0.08, tz - 0.1);

    flourLine.visible = true;
    fMat.opacity = sst(0.18, 0.35, u) * 0.88;
    boatGlow.visible = u > 0.15;
    boatGlow.scale.set(0.32, 0.32, 1);
    boatGlow.position.copy(flourCurve.getPointAt(clamp((u - 0.12) / 0.72, 0.02, 0.98)));

    CAMPS.forEach((c, i) => {
      const s = i < 2 ? 0.35 : 0.0;
      marshMat.uniforms.uFireStr.value[i] = s;
      fireSprites[i].scale.set(0.01 + s * 0.78, 0.01 + s * 0.78, 1);
    });
    embers.visible = false;

    const pA = proj(new THREE.Vector3(wx(48.02), 0.35, wz(30.48)));
    const pR = proj(flourCurve.getPointAt(clamp((u - 0.12) / 0.72, 0.02, 0.98)));
    pinAli.style.opacity = pA ? sst(0.08, 0.25, u) : 0;
    if (pA) { pinAli.style.left = pA[0] + 'px'; pinAli.style.top = (pA[1] - 12) + 'px'; }
    pinRay.style.opacity = pR ? sst(0.20, 0.36, u) : 0;
    if (pR) { pinRay.style.left = pR[0] + 'px'; pinRay.style.top = (pR[1] - 12) + 'px'; }

    cap1.style.opacity = sst(0.03, 0.14, u) * (1 - sst(0.86, 0.96, u));
    cap2.style.opacity = 0;
    badge1.style.opacity = sst(0.32, 0.44, u) * (1 - sst(0.88, 0.98, u));
    badge2.style.opacity = 0;
    flashEl.style.opacity = 0;
    blackEl.style.opacity = Math.max(1 - sst(w0[0], w0[0] + 0.45, t), sst(w0[1] - 0.42, w0[1], t));
  } else {
    // B2: Night-to-Crimson Wildfire Ignition!
    const ut = t - w1[0];
    const u = clamp(ut / (w1[1] - w1[0]), 0, 1);
    marshMat.uniforms.uNight.value = 0.88;
    scene.fog.color.setHex(0x1b0b09);
    scene.fog.density = 0.036;
    scene.background.setHex(0x140808);

    // Pull up & sweep slowly over the canal network (tight framing, zero edge visible)
    const dist = 4.9 + u * 2.8;
    const ang = -0.32 + u * 0.52;
    camera.position.set(1.2 + Math.sin(ang) * dist, 3.4 + u * 1.9, Math.cos(ang) * dist);
    camera.lookAt(1.3, 0.08, -0.2);

    flourLine.visible = false;
    boatGlow.visible = false;
    pinAli.style.opacity = 0;
    pinRay.style.opacity = 0;

    CAMPS.forEach((c, i) => {
      const lit = sst(c[2], c[2] + 0.85, ut);
      const flick = 0.84 + 0.16 * Math.sin(t * 14 + i * 2.7);
      marshMat.uniforms.uFireStr.value[i] = lit * 0.95;
      const sc = lit * (0.42 + 0.16 * flick);
      fireSprites[i].scale.set(Math.max(0.01, sc), Math.max(0.01, sc), 1);
    });

    embers.visible = true;
    const pos = embers.geometry.attributes.position.array;
    for (let i = 0; i < NE; i++) {
      const v = evel[i];
      const age = (v.phase + ut * v.spd) % 1;
      const c = CAMPS[i % CAMPS.length];
      const lit = sst(c[2], c[2] + 0.5, ut);
      pos[i * 3] = v.x0 + v.drift * age * 2.0 + Math.sin(age * 8 + i) * 0.12;
      pos[i * 3 + 1] = lit > 0.05 ? (0.15 + age * 2.8) : -10;
      pos[i * 3 + 2] = v.z0 + age * 0.45;
    }
    embers.geometry.attributes.position.needsUpdate = true;

    cap1.style.opacity = 0;
    cap2.style.opacity = sst(0.04, 0.16, u) * (1 - sst(0.86, 0.96, u));
    badge1.style.opacity = 0;
    badge2.style.opacity = sst(0.24, 0.38, u) * (1 - sst(0.86, 0.96, u));
    flashEl.style.opacity = ut < 0.45 ? Math.exp(-ut * 8) * 0.55 : 0;
    blackEl.style.opacity = Math.max(1 - sst(w1[0], w1[0] + 0.35, t), sst(w1[1] - 0.38, w1[1], t));
  }

  for (const l of LABELS) {
    const p2 = proj(l.p);
    if (!p2 || p2[0] < 80 || p2[0] > 1840 || p2[1] < 100 || p2[1] > 940) {
      l.el.style.opacity = 0;
    } else {
      l.el.style.opacity = 0.92;
      l.el.style.left = p2[0] + 'px';
      l.el.style.top = p2[1] + 'px';
    }
  }

  composer.render();
  return true;
};

window.READY = true;
