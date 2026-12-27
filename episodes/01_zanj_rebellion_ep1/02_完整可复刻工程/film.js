import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const W = 1920, H = 1080;
const LON0 = 38.0, LON1 = 58.0, LAT0 = 21.5, LAT1 = 38.0;
const HW = 2000, HH = 1650, HS = 1.22;
const CLON = 47.6, CLAT = 30.2;
const wx = lon => lon - CLON, wz = lat => CLAT - lat;

// Exact 3D Strategic Map Windows across 449.10s v2 timeline
const MAP_WINDOWS = [
  [7.60,   19.60],  // M0: Cold open — 4 failed revolts hyper-cut across Gulf & Iraq
  [51.90,  98.60],  // M1: Rewind to Varzin/Rayy -> Zagros -> Samarra
  [126.10, 176.70], // M2: Revolts #1 & #2 — Bahrain Hajar & al-Ahsa oasis
  [197.70, 221.50], // M3a: Revolt #3 — Basra Bilaliyyah vs Sa'diyyah
  [243.80, 257.60], // M3b: Flee into al-Batiha -> Umayr arrest -> chained to Wasit
  [308.70, 319.60], // M3c: Released from Wasit -> slip to Baghdad
  [432.20, 442.60], // M5: Wide ignition aftershock & Ep2 Battle of the Barges teaser
];

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function keyedPt(keys, t) {
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2], keys[0][3] || ''];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b[0]) {
      const u = sst(a[0], b[0], t);
      return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, u < 0.52 ? (a[3] || '') : (b[3] || a[3] || '')];
    }
  }
  const last = keys[keys.length - 1];
  return [last[1], last[2], last[3] || ''];
}
function hermiteKeys(keys, t) {
  const n = keys.length;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (keys[i + 1][0] < t) i++;
  const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(n - 1, i + 2)];
  const dt = k2[0] - k1[0], u = (t - k1[0]) / dt, u2 = u * u, u3 = u2 * u;
  const out = [];
  for (let j = 1; j < k1.length; j++) {
    const m1 = (k2[j] - k0[j]) / Math.max(1e-6, k2[0] - k0[0]) * dt * (i === 0 ? 0 : 1);
    const m2 = (k3[j] - k1[j]) / Math.max(1e-6, k3[0] - k1[0]) * dt * (i + 2 >= n ? 0 : 1);
    out.push((2 * u3 - 3 * u2 + 1) * k1[j] + (u3 - 2 * u2 + u) * m1 * 0.78 + (-2 * u3 + 3 * u2) * k2[j] + (u3 - u2) * m2 * 0.78);
  }
  return out;
}

const loadImg = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(i); i.src = src; });
const pinNames = ['ali_poet', 'ali_rebel', 'rayhan', 'abbasid_lord'];
const [imgC, imgH, imgL, r0, r1, r2, r3] = await Promise.all([
  loadImg('assets/color.jpg'),
  loadImg('assets/height.png'),
  loadImg('assets/land.png'),
  loadImg('assets/reg0.png'),
  loadImg('assets/reg1.png'),
  loadImg('assets/reg2.png'),
  loadImg('assets/reg3.png'),
  ...pinNames.map(n => loadImg(`img/${n}_pin.jpg`))
]);
const REG = await (await fetch('assets/regions.json')).json();

const cv = document.createElement('canvas'); cv.width = HW; cv.height = HH;
const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(imgH, 0, 0);
const hdat = cx.getImageData(0, 0, HW, HH).data;
function heightAt(lon, lat) {
  const x = clamp(Math.round((lon - LON0) / (LON1 - LON0) * (HW - 1)), 0, HW - 1);
  const y = clamp(Math.round((LAT1 - lat) / (LAT1 - LAT0) * (HH - 1)), 0, HH - 1);
  let m = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const k = (clamp(y + dy, 0, HH - 1) * HW + clamp(x + dx, 0, HW - 1)) * 4;
      m = Math.max(m, (hdat[k] * 256 + hdat[k + 1]) / 65535);
    }
  }
  return m * HS;
}
const P = (lon, lat, lift = 0.05) => new THREE.Vector3(wx(lon), heightAt(lon, lat) + lift, wz(lat));

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H, false); renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.96;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x04060a);
const camera = new THREE.PerspectiveCamera(30, W / H, 0.05, 420);

const tex = (img, srgb, nearest) => {
  const t = new THREE.Texture(img);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (nearest) { t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; }
  else { t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; }
  t.needsUpdate = true; return t;
};

const CITY = {
  varzin:   [51.43, 35.59],
  samarra:  [43.88, 34.20],
  baghdad:  [44.36, 33.31],
  kufa:     [44.40, 32.03],
  wasit:    [46.29, 32.19],
  batiha:   [46.90, 31.15],
  basra:    [47.82, 30.51],
  barankhal:[48.10, 30.42],
  ubulla:   [47.92, 30.44],
  ahwaz:    [48.67, 31.32],
  hajar:    [49.85, 25.88],
  alahsa:   [49.30, 25.05],
  desert:   [47.35, 25.75],
};

// High-Contrast Faction Color Palette
const C = {
  abbasid:  [0.24, 0.72, 1.62],
  attempt:  [1.76, 0.96, 0.16],
  split:    [1.26, 0.34, 1.48],
  zanj:     [1.92, 0.16, 0.10],
  origin:   [1.45, 1.15, 0.45],
  neutral:  [-1, -1, -1]
};

// Territory Tide Events: [regionId, colorName, originLonLat, t0, t1]
const EV = [
  // Initial Abbasid imperial dominance
  [0,  'abbasid', CITY.samarra, -20, -19],
  [9,  'abbasid', CITY.baghdad, -20, -19],
  [10, 'abbasid', CITY.samarra, -20, -19],

  // M0 Cold Open flashes (7.6..19.6) — synced to L02 & L03!
  [2,  'attempt', CITY.hajar,     7.7,   9.6],
  [2,  'neutral', CITY.hajar,     9.9,  10.5],
  [3,  'attempt', CITY.alahsa,   10.7,  12.6],
  [3,  'neutral', CITY.alahsa,   13.0,  13.4],
  [5,  'attempt', CITY.basra,    13.6,  15.3],
  [5,  'neutral', CITY.basra,    15.7,  16.2],
  [5,  'zanj',    CITY.basra,    16.5,  18.5],
  [5,  'neutral', CITY.basra,    19.0,  19.5],

  // M1 (51.9..98.6): Varzin/Rayy (R1) -> Samarra
  [1,  'origin',  CITY.varzin,   58.6,  66.8],
  [1,  'neutral', CITY.varzin,   91.4,  95.4],

  // M2 (126.1..176.7): 1st Revolt Hajar (R2) -> splits -> 2nd Revolt al-Ahsa (R3)
  [2,  'attempt', CITY.hajar,   132.2, 139.6],
  [2,  'split',   CITY.hajar,   150.5, 155.4],
  [2,  'neutral', CITY.hajar,   156.6, 159.0],
  [3,  'attempt', CITY.alahsa,  160.5, 169.4],
  [4,  'split',   CITY.desert,  171.6, 176.5],
  [3,  'neutral', CITY.alahsa,  176.5, 176.7],
  [4,  'neutral', CITY.desert,  176.5, 176.7],

  // M3a (197.7..221.5): 3rd Revolt Basra (R5) clash
  [5,  'attempt', CITY.basra,   203.0, 209.6],
  [5,  'split',   CITY.basra,   211.0, 216.6],
  [5,  'neutral', CITY.basra,   218.5, 221.0],

  // M3b (243.8..257.6): Flee Batiha & capture Wasit (R6)
  [6,  'abbasid', CITY.wasit,   249.6, 255.8],

  // M5 (432.2..442.6): Zanj Salt Marsh Wildfire EXPLODES across East Basra (R7, R8)!!
  [7,  'zanj',    CITY.barankhal, 432.2, 434.8],
  [8,  'zanj',    CITY.barankhal, 434.0, 440.0],
];

const MAXE = EV.length;
EV.forEach(e => {
  let m = 0;
  for (const p of REG[e[0]]) m = Math.max(m, Math.hypot(p[0] - e[2][0], p[1] - e[2][1]));
  e.maxD = m + 2.2;
});

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vnoise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
`;

const terrainMat = new THREE.ShaderMaterial({
  uniforms: {
    tColor: { value: tex(imgC, true, false) },
    tHeight: { value: tex(imgH, false, true) },
    tLand: { value: tex(imgL, false, false) },
    tR0: { value: tex(r0, false, false) },
    tR1: { value: tex(r1, false, false) },
    tR2: { value: tex(r2, false, false) },
    tR3: { value: tex(r3, false, false) },
    uTime: { value: 0 },
    eA: { value: Array.from({ length: MAXE }, () => new THREE.Vector4()) },
    eB: { value: Array.from({ length: MAXE }, () => new THREE.Vector4()) },
    uWarm: { value: 0 },
    uDesat: { value: 0 }
  },
  vertexShader: `
    uniform sampler2D tHeight; varying vec2 vUv; varying vec3 vW;
    void main(){
      vUv = uv;
      ivec2 ip = ivec2(round(uv.x * ${HW - 1}.), round((1. - uv.y) * ${HH - 1}.));
      vec4 h = texelFetch(tHeight, ip, 0);
      float hh = (h.r * 255. * 256. + h.g * 255.) / 65535.;
      vec3 p = position; p.z = hh * ${HS.toFixed(3)};
      vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: `
    uniform sampler2D tColor, tLand, tR0, tR1, tR2, tR3;
    uniform float uTime, uWarm, uDesat;
    uniform vec4 eA[${MAXE}]; uniform vec4 eB[${MAXE}];
    varying vec2 vUv; varying vec3 vW;
    ${NOISE}
    void main(){
      vec3 base = texture2D(tColor, vUv).rgb * 0.80;
      float land = smoothstep(0.35, 0.65, texture2D(tLand, vUv).r);
      vec2 p = vec2(${LON0.toFixed(1)} + vUv.x * ${(LON1 - LON0).toFixed(1)}, ${LAT0.toFixed(1)} + vUv.y * ${(LAT1 - LAT0).toFixed(1)});
      float t = uTime;
      vec2 wp = p * 0.65 + vec2(fbm(p * 0.8 + t * 0.04), fbm(p * 0.8 - t * 0.035 + 5.0)) * 1.1;
      float n1 = fbm(wp), n2 = fbm(p * 2.6 + vec2(t * 0.06, 0.0)), n3 = fbm(p * 6.5 + 3.0), n4 = fbm(p * 24.0 + 7.0);

      vec3 a = texture2D(tR0, vUv).rgb, b = texture2D(tR1, vUv).rgb, c3 = texture2D(tR2, vUv).rgb, d = texture2D(tR3, vUv).rgb;
      float reg[12];
      reg[0]=a.r; reg[1]=a.g; reg[2]=a.b;
      reg[3]=b.r; reg[4]=b.g; reg[5]=b.b;
      reg[6]=c3.r; reg[7]=c3.g; reg[8]=c3.b;
      reg[9]=d.r; reg[10]=d.g; reg[11]=d.b;

      vec3 terr = vec3(1.0); float own = 0.0; vec3 glow = vec3(0.0);
      for(int i = 0; i < ${MAXE}; i++){
        vec4 A = eA[i], B = eB[i];
        if(A.w <= 0.0) continue;
        int rid = int(B.w);
        float r = reg[rid];
        if(r < 0.01) continue;
        float dist = length(p - A.xy) + (n1 - 0.5) * 1.15 + (n2 - 0.5) * 0.38;
        float R = A.w * A.z;
        float cov = (A.w >= 1.0 ? 1.0 : smoothstep(-0.16, 0.16, R - dist)) * smoothstep(0.20, 0.62, r);
        bool neu = B.x < 0.0;
        if(rid == 10 && !neu) { cov *= 0.38; }
        terr = mix(terr, neu ? terr : B.rgb, cov);
        own  = mix(own,  neu ? 0.0  : (rid == 10 ? 0.38 : 1.0), cov);
        if(A.w < 1.0){
          vec3 gc = neu ? vec3(0.85, 0.75, 0.62) : B.rgb;
          glow += normalize(gc + 0.001) * 0.92 * exp(-pow((R - dist) / 0.16, 2.0)) * smoothstep(0.24, 0.62, r) * (0.5 + 0.5 * n2);
        }
      }

      float lum = dot(base, vec3(0.3, 0.59, 0.11));
      vec3 neutralC = mix(vec3(lum), base, 0.68) * 0.62;
      float tx = 0.84 + 0.34 * (n3 - 0.5) + 0.24 * (n2 - 0.5) + 0.26 * (n4 - 0.5);
      vec3 ownC = mix(base * 0.52, lum * terr * tx + 0.04 * terr * 0.45, 0.78);
      vec3 c = mix(base, mix(neutralC, ownC, own), land);
      c += glow * land;

      if(land < 0.999){
        vec3 V = normalize(cameraPosition - vW);
        vec2 q = p * 1.45; float e = 0.08; vec2 tt = vec2(t * 0.20, t * 0.09);
        float h0 = fbm(q + tt), hx = fbm(q + vec2(e, 0.0) + tt), hy = fbm(q + vec2(0.0, e) + tt);
        vec3 N = normalize(vec3(-(hx - h0) / e * 0.16, 1.0, -(hy - h0) / e * 0.16));
        vec3 S = normalize(vec3(-0.46, 0.55, -0.74));
        float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        float spec = pow(max(dot(reflect(-S, N), V), 0.0), 56.0);
        vec3 sea = base * 0.94 + vec3(0.08, 0.22, 0.35) * fres * 0.54 + vec3(1.2, 1.02, 0.82) * spec * 0.32 + vec3(0.02, 0.04, 0.08) * (h0 - 0.5);
        c = mix(sea, c, land);
      }

      c *= mix(vec3(1.0), vec3(1.16, 0.90, 0.64), uWarm);
      float l2 = dot(c, vec3(0.3, 0.59, 0.11));
      c = mix(c, vec3(l2) * vec3(0.86, 0.90, 1.04), uDesat);
      float bx = min(vUv.x, 1.0 - vUv.x) * 28.0, by = min(vUv.y, 1.0 - vUv.y) * 28.0;
      c *= smoothstep(0.0, 1.8, min(bx, by));
      gl_FragColor = vec4(c, 1.0);
    }`
});

const terrain = new THREE.Mesh(new THREE.PlaneGeometry(LON1 - LON0, LAT1 - LAT0, Math.floor(HW / 2) - 1, Math.floor(HH / 2) - 1), terrainMat);
terrain.rotation.x = -Math.PI / 2;
terrain.position.x = (LON0 + LON1) / 2 - CLON;
terrain.position.z = CLAT - (LAT0 + LAT1) / 2;
scene.add(terrain);

function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,0.82)');
  r.addColorStop(0.45, 'rgba(255,255,255,0.22)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
const GT = glowTex();
function sprite(color, scale) {
  const m = new THREE.SpriteMaterial({ map: GT, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, depthTest: false });
  const s = new THREE.Sprite(m); s.scale.set(scale, scale, 1); scene.add(s); return s;
}

const arrowMatProto = {
  vertexShader: `attribute float au; attribute float av; varying float vu; varying float vv; void main(){vu=au;vv=av;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float prog,alpha,uTime; uniform vec3 col; varying float vu; varying float vv;
    void main(){ if(vu>prog) discard; float edge=1.-abs(vv); float core=smoothstep(0.,0.6,edge);
      float flow=0.55+0.45*smoothstep(.3,1.,fract(vu*18.-uTime*1.8));
      float head=smoothstep(prog-0.25,prog,vu); float tail=smoothstep(0.,0.08,vu);
      gl_FragColor=vec4(col*(0.9+2.2*head)*flow*(0.5+core), alpha*core*tail*(0.45+0.55*head)); }`
};
class Arrow {
  constructor(pts, color, t0, t1, width = 0.14, hold = 3.0) {
    this.t0 = t0; this.t1 = t1; this.hold = hold; this.color = new THREE.Color(color);
    this.curve = new THREE.CatmullRomCurve3(pts.map(p => P(p[0], p[1], 0.06)), false, 'centripetal');
    const N = 160, pos = [], au = [], av = [], idx = [];
    const sp = this.curve.getSpacedPoints(N);
    for (let i = 0; i <= N; i++) {
      const a = sp[i], tg = this.curve.getTangentAt(i / N);
      const nrm = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
      const taper = width * (0.35 + 0.65 * Math.min(1, i / N * 3));
      for (const s of [-1, 1]) {
        const q = a.clone().addScaledVector(nrm, s * taper);
        q.y = Math.max(q.y, heightAt(q.x + CLON, CLAT - q.z) + 0.05);
        pos.push(q.x, q.y, q.z); au.push(i / N); av.push(s);
      }
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('au', new THREE.Float32BufferAttribute(au, 1));
    g.setAttribute('av', new THREE.Float32BufferAttribute(av, 1));
    g.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({ ...arrowMatProto, uniforms: { prog: { value: 0 }, alpha: { value: 0 }, uTime: { value: 0 }, col: { value: this.color } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(g, this.mat); scene.add(this.mesh);
    const hs = new THREE.Shape(); hs.moveTo(0, width * 2.1); hs.lineTo(-width * 1.35, -width * 0.45); hs.lineTo(0, 0); hs.lineTo(width * 1.35, -width * 0.45); hs.lineTo(0, width * 2.1);
    const hg = new THREE.ShapeGeometry(hs); hg.rotateX(-Math.PI / 2);
    this.head = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: this.color.clone().multiplyScalar(1.75), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    scene.add(this.head);
    this.headGlow = sprite(this.color.clone().multiplyScalar(1.35), width * 5.0);
    this.NP = 90;
    const pg = new THREE.BufferGeometry(); this.pp = new Float32Array(this.NP * 3); this.pa = new Float32Array(this.NP);
    pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); pg.setAttribute('pa', new THREE.BufferAttribute(this.pa, 1));
    this.pmat = new THREE.ShaderMaterial({
      uniforms: { col: { value: this.color }, sz: { value: width * 50 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `attribute float pa; varying float va; uniform float sz; void main(){ va=pa; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=sz*(0.4+pa)*(15./-mv.z); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 col; varying float va; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(col*(1.5+2.*va), smoothstep(.5,0.,d)*va); }`
    });
    this.pts = new THREE.Points(pg, this.pmat); this.pts.frustumCulled = false; scene.add(this.pts);
    this.width = width;
  }
  update(t) {
    const prog = clamp((t - this.t0) / (this.t1 - this.t0), 0, 1);
    const pe = 1 - Math.pow(1 - prog, 2.2);
    const fade = sst(this.t0 - 0.25, this.t0 + 0.25, t) * (1 - sst(this.t1 + this.hold, this.t1 + this.hold + 1.4, t));
    this.mat.uniforms.prog.value = pe; this.mat.uniforms.alpha.value = fade; this.mat.uniforms.uTime.value = t;
    const vis = fade > 0.002;
    this.mesh.visible = this.head.visible = this.pts.visible = this.headGlow.visible = vis;
    if (!vis) return;
    const u = clamp(pe, 0.002, 0.998);
    const hp = this.curve.getPointAt(u), tg = this.curve.getTangentAt(u);
    this.head.position.copy(hp); this.head.position.y += 0.02;
    this.head.rotation.set(0, Math.atan2(-tg.x, -tg.z) + Math.PI, 0);
    this.head.material.opacity = fade;
    this.headGlow.position.copy(hp); this.headGlow.material.opacity = fade * (0.78 + 0.22 * Math.sin(t * 18));
    for (let i = 0; i < this.NP; i++) {
      const r1 = Math.sin(i * 12.9898) * 43758.5453 % 1, r2 = Math.sin(i * 78.233) * 12345.678 % 1, r3 = Math.sin(i * 39.42) * 9876.54 % 1;
      const age = ((i / this.NP) + t * 0.85 + Math.abs(r1)) % 1;
      const uu = clamp(u - age * 0.24, 0, 1);
      const q = this.curve.getPointAt(uu);
      const spread = this.width * (0.4 + age * 2.5);
      this.pp[i * 3] = q.x + r2 * spread; this.pp[i * 3 + 1] = q.y + 0.02 + age * 0.20 * Math.abs(r3); this.pp[i * 3 + 2] = q.z + r3 * spread;
      this.pa[i] = (1 - age) * fade * (prog < 1 ? 1 : 1 - sst(this.t1, this.t1 + this.hold, t));
    }
    this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.pa.needsUpdate = true;
  }
}

const GOLD = 0xffb236, RED = 0xf22818, BLUE = 0x3b9eff, PURPLE = 0xc952ff;
const arrows = [
  // M0 Cold Open (7.6..19.6)
  new Arrow([CITY.samarra, [47.2, 30.2], CITY.hajar], GOLD, 7.7, 9.4, 0.16, 1.4),
  new Arrow([CITY.hajar, CITY.alahsa], GOLD, 10.6, 12.2, 0.15, 1.4),
  new Arrow([CITY.alahsa, [48.2, 27.6], CITY.basra], GOLD, 13.5, 15.1, 0.15, 1.5),
  new Arrow([CITY.basra, CITY.barankhal], RED, 16.5, 18.2, 0.17, 1.8),

  // M1: Varzin/Rayy west across Zagros to Samarra (51.9..98.6)
  new Arrow([CITY.varzin, [49.4, 34.8], [46.8, 34.3], CITY.samarra], GOLD, 91.6, 97.0, 0.16, 3.0),

  // M2: Samarra south to Bahrain Hajar -> al-Ahsa -> Desert scatter (126.1..176.7)
  new Arrow([CITY.samarra, [44.9, 32.8], [47.5, 29.5], CITY.hajar], GOLD, 126.4, 131.6, 0.16, 8.0),
  new Arrow([CITY.hajar, CITY.alahsa], GOLD, 160.2, 164.2, 0.16, 9.0),
  new Arrow([CITY.alahsa, [48.0, 25.3], CITY.desert], PURPLE, 172.6, 176.2, 0.13, 1.5),

  // M3a: Desert/Bahrain north to Basra (197.7..221.5)
  new Arrow([CITY.desert, [47.6, 28.1], CITY.basra], GOLD, 198.0, 202.8, 0.16, 6.0),

  // M3b: Flee Basra -> Batiha Marshes -> arrested by Umayr -> chained to Wasit (243.8..257.6)
  new Arrow([CITY.basra, CITY.batiha, CITY.wasit], BLUE, 244.2, 251.2, 0.16, 5.5),

  // M3c: Released from Wasit -> slip into Baghdad (308.7..319.6)
  new Arrow([CITY.wasit, [45.2, 32.7], CITY.baghdad], GOLD, 309.0, 314.2, 0.16, 4.8),

  // M5: Finale aftershock (432.2..442.6)
  new Arrow([CITY.barankhal, CITY.ubulla, CITY.basra], RED, 432.4, 435.8, 0.18, 6.0),
  new Arrow([CITY.basra, [47.1, 31.3], CITY.wasit], RED, 435.2, 440.8, 0.12, 3.0),
];

const ringMat = new THREE.ShaderMaterial({
  uniforms: { a: { value: 0 }, col: { value: new THREE.Color(3.2, 1.2, 0.3) } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vU; void main(){vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float a; uniform vec3 col; varying vec2 vU; void main(){float r=length(vU-.5)*2.; float ring=exp(-pow((r-0.9)/0.055,2.))+0.28*exp(-pow((r-0.72)/0.12,2.)); gl_FragColor=vec4(col*ring, ring*a);}`
});
const shock = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat); shock.rotation.x = -Math.PI / 2; scene.add(shock);

const SHOCK_EVENTS = [
  [9.85,  CITY.hajar,     2.6, new THREE.Color(1.9, 0.55, 0.18)],
  [12.97, CITY.alahsa,    2.6, new THREE.Color(1.9, 0.55, 0.18)],
  [15.59, CITY.basra,     2.5, new THREE.Color(1.9, 0.55, 0.18)],
  [19.00, CITY.basra,     3.2, new THREE.Color(2.2, 0.30, 0.14)],
  [59.90, CITY.varzin,    2.8, new THREE.Color(1.9, 1.35, 0.48)],
  [132.2, CITY.hajar,     2.6, new THREE.Color(1.9, 1.15, 0.32)],
  [160.9, CITY.alahsa,    2.5, new THREE.Color(1.9, 1.05, 0.28)],
  [251.2, CITY.wasit,     2.9, new THREE.Color(0.6, 1.25, 2.2)],
  [433.0, CITY.barankhal, 3.8, new THREE.Color(2.2, 0.45, 0.18)],
];

// Ambient desert golden dust motes
const ND = 380;
const dg = new THREE.BufferGeometry(); const dpos = new Float32Array(ND * 3);
let dSeed = 8691;
for (let i = 0; i < ND; i++) {
  const rnd = () => { dSeed = (dSeed * 16807) % 2147483647; return dSeed / 2147483647; };
  dpos[i * 3] = (rnd() - 0.5) * 24; dpos[i * 3 + 1] = rnd() * 5 + 0.3; dpos[i * 3 + 2] = (rnd() - 0.5) * 22;
}
dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: new THREE.Color(1.0, 0.85, 0.58), size: 0.04, transparent: true, opacity: 0.30, blending: THREE.AdditiveBlending, depthWrite: false }));
scene.add(dust);

const composer = new EffectComposer(renderer); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 12, aperture: 0.00045, maxblur: 0.0022 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.28, 0.42, 0.96); composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig; varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec2 c = vUv - 0.5; float r = length(c * vec2(1.0, 0.62));
      vec2 off = c * 0.0018 * r * 2.0;
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      col *= mix(1.0, smoothstep(0.96, 0.18, r), 0.80 * uVig);
      col = mix(col, col * vec3(1.05, 1.0, 0.93), 0.42);
      float g = h(vUv * vec2(1920., 1080.) + fract(uTime * 7.31) * 100.) - 0.5;
      col += g * 0.042 * (0.4 + 0.6 * (1.0 - dot(col, vec3(0.33))));
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`
});
composer.addPass(grade);
composer.addPass(new OutputPass());

// ---------- DOM Overlays ----------
const labDiv = document.getElementById('labels');
const pinsDiv = document.getElementById('pins');
const stampsDiv = document.getElementById('stamps');
const badgesDiv = document.getElementById('badges');
const capsDiv = document.getElementById('caps');
const legDiv = document.getElementById('legend');

function updateLegend(t) {
  let items;
  if (t < 20) {
    items = [['#2e8fff', '阿拔斯帝国'], ['#ff9e2c', '阿里四次起事'], ['#eb2a1c', '赞吉大起义']];
  } else if (t < 330) {
    items = [['#2e8fff', '阿拔斯哈里发帝国'], ['#ff9e2c', '阿里起事足迹'], ['#b84eff', '宗族 / 部落反噬']];
  } else {
    items = [['#eb2a1c', '赞吉起义燎原'], ['#2e8fff', '阿拔斯帝国']];
  }
  legDiv.innerHTML = items.map(([c, n]) => `<div class="lg-item"><span class="lg-dot" style="background:${c}"></span>${n}</div>`).join('');
}

const CITIES = [
  { n: '瓦尔津 · 雷伊', lon: 51.43, lat: 35.59, wins: [[51.9, 98.6]] },
  { n: '萨马拉（新都）', lon: 43.88, lat: 34.20, wins: [[7.6, 10.6], [51.9, 98.6], [126.1, 134.0]] },
  { n: '巴格达', lon: 44.36, lat: 33.31, wins: [[7.6, 19.5], [87.4, 98.6], [308.7, 319.6], [432.2, 442.6]] },
  { n: '瓦西特', lon: 46.29, lat: 32.19, wins: [[243.8, 257.6], [308.7, 319.6], [432.2, 442.6]] },
  { n: '巴蒂哈沼泽', lon: 46.90, lat: 31.15, wins: [[243.8, 257.6]] },
  { n: '巴士拉', lon: 47.82, lat: 30.51, wins: [[13.3, 19.6], [197.7, 221.5], [243.8, 257.6]] },
  { n: '巴兰哈尔 · 盐碱沼泽', lon: 48.35, lat: 30.22, wins: [[16.4, 19.6], [432.2, 442.6]] },
  { n: '海杰尔（巴林）', lon: 49.85, lat: 25.88, wins: [[7.6, 11.4], [126.1, 161.4]] },
  { n: '阿哈萨绿洲', lon: 49.30, lat: 25.05, wins: [[10.4, 14.2], [156.4, 176.7]] },
  { n: '阿拉伯荒漠', lon: 47.35, lat: 25.75, wins: [[170.5, 176.7]] },
  { n: '扎格罗斯山脉', lon: 47.65, lat: 33.80, wins: [[89.4, 98.2]] },
  { n: '胡齐斯坦（阿瓦士）', lon: 48.67, lat: 31.32, wins: [[432.2, 442.6]] },
];
for (const c of CITIES) {
  c.p = P(c.lon, c.lat, 0.05);
  c.el = document.createElement('div'); c.el.className = 'lab'; c.el.textContent = c.n;
  labDiv.appendChild(c.el);
  c.dot = sprite(new THREE.Color(1.25, 0.98, 0.56), 0.11); c.dot.position.copy(c.p);
}

const REG_TITLES = [
  { n: '阿拔斯帝国腹地', cls: 'blue',  lon: 43.2, lat: 32.8, wins: [[52.5, 61.5], [433.2, 442.2]] },
  { n: '波斯 · 雷伊高原', cls: 'amber', lon: 51.8, lat: 34.4, wins: [[58.9, 81.4]] },
  { n: '东阿拉伯 · 巴林', cls: 'amber', lon: 49.4, lat: 27.0, wins: [[127.4, 141.5]] },
  { n: '赞吉盐沼燎原',   cls: 'red',   lon: 48.85, lat: 29.25, wins: [[433.2, 442.6]] },
];
for (const r of REG_TITLES) {
  r.p = P(r.lon, r.lat, 0.14);
  r.el = document.createElement('div'); r.el.className = `lab region ${r.cls}`; r.el.textContent = r.n;
  labDiv.appendChild(r.el);
}

// 4 Giant "惨败" Red Stamp Seals in Cold Open (synced to L02 & L03!)
const STAMPS = [
  { txt: '一败 · 分裂', lon: 49.85, lat: 25.88, t0: 9.72,  t1: 10.65 },
  { txt: '二败 · 散伙', lon: 49.10, lat: 25.15, t0: 12.82, t1: 13.55 },
  { txt: '三败 · 冷眼', lon: 47.82, lat: 30.51, t0: 15.45, t1: 16.40 },
  { txt: '四败 · 死寂', lon: 47.82, lat: 30.51, t0: 18.78, t1: 19.60 },
];
for (const s of STAMPS) {
  s.p = P(s.lon, s.lat, 0.35);
  s.el = document.createElement('div'); s.el.className = 'failstamp'; s.el.textContent = s.txt;
  stampsDiv.appendChild(s.el);
}

// Hero Portrait Pins
const HEROES = [
  { name: '青年阿里', img: 'ali_poet', cls: '', t0: 58.9, t1: 98.6, path: [[58.9, 51.43, 35.59, '瓦尔津出身'], [91.4, 51.43, 35.59, '西行求仕'], [97.6, 43.88, 34.20, '初入萨马拉']] },
  { name: '阿里·伊本·穆罕默德', img: 'ali_poet', cls: '', t0: 126.1, t1: 176.7, path: [[126.1, 43.88, 34.20, '离都南下'], [131.9, 49.85, 25.88, '海杰尔起事'], [160.1, 49.30, 25.05, '阿哈萨称先知'], [176.0, 47.35, 25.75, '荒漠散伙']] },
  { name: '阿里·伊本·穆罕默德', img: 'ali_poet', cls: '', t0: 197.7, t1: 221.5, path: [[197.7, 47.55, 27.6, '北返巴士拉'], [202.7, 47.82, 30.51, '挑动两派失败']] },
  { name: '阿里（逃亡）', img: 'ali_poet', cls: '', t0: 243.8, t1: 257.6, path: [[243.8, 47.82, 30.51, '家破逃亡'], [248.2, 46.90, 31.15, '巴蒂哈被擒'], [251.4, 46.29, 32.19, '锁入瓦西特']] },
  { name: '阿里（脱身）', img: 'ali_poet', cls: '', t0: 308.7, t1: 319.6, path: [[308.7, 46.29, 32.19, '舌辩获释'], [314.0, 44.36, 33.31, '巴格达潜伏']] },
  { name: '赞吉之主·阿里', img: 'ali_rebel', cls: 'rebel', t0: 432.2, t1: 442.6, path: [[432.2, 48.10, 30.42, '烽火燎原'], [439.2, 47.86, 30.48, '逼近谢坦']] },
  { name: '阿拔斯中枢', img: 'abbasid_lord', cls: 'enemy', t0: 433.7, t1: 442.6, path: [[433.7, 44.36, 33.31, '帝国震动']] },
];
for (const h of HEROES) {
  const d = document.createElement('div');
  d.className = 'pin' + (h.cls ? ' ' + h.cls : '');
  d.innerHTML = `<div class="pname">${h.name}</div><div class="ring"><img src="img/${h.img}_pin.jpg"><div class="ploc"></div></div><div class="tip"></div>`;
  pinsDiv.appendChild(d);
  h.el = d;
  h.locEl = d.querySelector('.ploc');
}

const BADGES = [
  { txt: '身世成谜 · 或系栽德派乱党之后与信德混血', cls: 'gold', lon: 51.4, lat: 34.4, t0: 68.0, t1: 80.4 },
  { txt: '精通文法 · 诗歌 · 占星与伊斯兰秘术', cls: 'gold', lon: 50.8, lat: 35.0, t0: 80.7, t1: 91.2 },
  { txt: '核心班底：萨尔姆·卡萨布 / 阿里·达拉布 / 布莱什·库拉伊', cls: 'gold', lon: 50.4, lat: 26.8, t0: 139.6, t1: 149.7 },
  { txt: '海杰尔宗族拔刀内讧 · 第一把火未出城即熄', cls: 'red', lon: 49.9, lat: 25.4, t0: 150.1, t1: 159.7 },
  { txt: '阿哈萨 · 沙马斯部落：自称先知、代断是非收税', cls: 'gold', lon: 49.1, lat: 24.5, t0: 166.7, t1: 176.2 },
  { txt: '比拉里耶 vs 萨阿迪耶 · 帮派只抢地盘无视大饼', cls: 'red', lon: 47.6, lat: 29.7, t0: 204.0, t1: 221.0 },
  { txt: '巴希拉族巡吏乌迈尔截获 · 与萨尔姆 / 叶海亚 / 苏莱曼同押瓦西特', cls: 'blue', lon: 46.8, lat: 31.6, t0: 245.4, t1: 257.2 },
  { txt: '灯下黑潜伏巴格达一年 · 精修圣裔谱系', cls: 'gold', lon: 44.8, lat: 32.8, t0: 309.5, t1: 319.2 },
  { txt: '下集预告 · 869.10.24 谢坦运河「船舶日之战」', cls: 'red', lon: 47.2, lat: 31.8, t0: 433.7, t1: 442.4 },
];
for (const b of BADGES) {
  b.p = P(b.lon, b.lat, 0.12);
  b.el = document.createElement('div'); b.el.className = `badge ${b.cls}`; b.el.textContent = b.txt;
  badgesDiv.appendChild(b.el);
}

const CAPS = [
  { t0: 52.4,  t1: 63.4,  yr: '公 元 850 年 代 · 时 光 回 溯', big: '波斯小村 · 瓦尔津', cls: 'gold' },
  { t0: 91.4,  t1: 98.4,  yr: '西 越 扎 格 洛 斯 山 脉', big: '奔赴帝国新都 · 萨马拉', cls: 'gold' },
  { t0: 126.4, t1: 137.4, yr: '公 元 863 年 · 第 一 次 起 义', big: '南下巴林 · 绿洲海杰尔', cls: 'gold' },
  { t0: 160.2, t1: 170.0, yr: '第 二 次 起 义 · 阿 哈 萨 绿 洲', big: '沙马斯部 · 托名神启', cls: 'red' },
  { t0: 198.0, t1: 209.0, yr: '公 元 868 年 · 第 三 次 起 义', big: '北返巴士拉 · 借壳火并', cls: 'red' },
  { t0: 244.2, t1: 257.2, yr: '逃 亡 巴 蒂 哈 · 落 网 瓦 西 特', big: '铁链锁身 · 绝境押解', cls: 'red' },
  { t0: 309.0, t1: 319.0, yr: '瓦 西 特 当 堂 获 释', big: '灯下黑 · 潜伏巴格达一年', cls: 'gold' },
  { t0: 432.4, t1: 442.4, yr: '公 元 869 年 九 月 · 盐 沼 爆 裂', big: '野火烧穿帝国腹部', cls: 'red' },
];
for (const c of CAPS) {
  const d = document.createElement('div'); d.className = 'cap';
  d.innerHTML = `<div class="yr">${c.yr}</div><br><div class="big ${c.cls}">${c.big}</div>`;
  capsDiv.appendChild(d); c.el = d;
}

// Camera Keyframes [t, lon, lat, logDist, elevDeg, azDeg]
const CK = [
  // M0 Cold Open (7.6..19.6)
  [7.6,  48.2, 27.6, Math.log(12.2), 50,  -8],
  [9.8,  49.8, 25.9, Math.log(6.6),  44,   6],
  [10.8, 49.5, 25.3, Math.log(6.0),  42,  -6],
  [13.0, 49.2, 25.0, Math.log(6.4),  44,  10],
  [13.8, 47.9, 30.3, Math.log(5.5),  42, -10],
  [16.0, 47.8, 30.5, Math.log(5.0),  40,   8],
  [18.8, 48.0, 30.4, Math.log(4.4),  38,  -4],
  [19.6, 48.1, 30.4, Math.log(4.7),  40,  -6],

  // M1 Rewind Varzin/Rayy -> Zagros -> Samarra (51.9..98.6)
  [51.9, 47.2, 32.4, Math.log(14.5), 55,   4],
  [59.4, 51.2, 34.5, Math.log(7.2),  48, -10],
  [73.4, 51.0, 34.4, Math.log(7.6),  48,  -4],
  [87.4, 49.4, 34.2, Math.log(8.8),  48,   8],
  [94.9, 46.2, 34.0, Math.log(8.4),  46,   4],
  [98.6, 43.9, 34.0, Math.log(5.6),  42,  -8],

  // M2 Bahrain Hajar & al-Ahsa (126.1..176.7)
  [126.1,45.8, 31.2, Math.log(13.2), 54,   6],
  [132.2,49.7, 26.0, Math.log(6.6),  44, -10],
  [145.5,49.8, 25.8, Math.log(6.2),  42,   2],
  [156.8,49.5, 25.4, Math.log(6.4),  43,  10],
  [162.0,49.3, 25.0, Math.log(5.6),  42,  -6],
  [170.5,48.9, 25.1, Math.log(6.4),  44,   6],
  [176.7,47.5, 25.6, Math.log(7.8),  45,  14],

  // M3a Basra Revolt #3 (197.7..221.5)
  [197.7,47.6, 28.0, Math.log(10.8), 52,   4],
  [203.5,47.8, 30.5, Math.log(4.8),  40, -10],
  [216.5,47.8, 30.5, Math.log(4.4),  38,   8],
  [221.5,47.8, 30.5, Math.log(4.2),  36,   4],

  // M3b Escape Batiha -> Wasit (243.8..257.6)
  [243.8,47.8, 30.6, Math.log(5.4),  42,  -6],
  [250.5,46.6, 31.8, Math.log(5.8),  42,  10],
  [257.6,46.3, 32.2, Math.log(5.0),  40,   4],

  // M3c Wasit -> Baghdad (308.7..319.6)
  [308.7,46.2, 32.2, Math.log(5.6),  42,  -4],
  [314.0,44.7, 33.1, Math.log(6.2),  44,   8],
  [319.6,44.4, 33.3, Math.log(5.8),  42,   2],

  // M5 Ignition aftershock & Ep2 teaser (432.2..442.6) — keep BOTH Baghdad & Basra comfortably inside frame!
  [432.2,47.6, 31.0, Math.log(8.2),  44,  -6],
  [437.7,46.6, 31.8, Math.log(10.6), 49,   4],
  [442.6,46.2, 32.0, Math.log(11.8), 52,   8],
];

const flashEl = document.getElementById('flash');
const blackEl = document.getElementById('black');

function proj(vec) {
  const v = vec.clone().project(camera);
  if (v.z > 1) return null;
  return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H];
}
function winAlpha(wins, t, f = 0.45) {
  let a = 0;
  for (const [t0, t1] of wins) a = Math.max(a, sst(t0 - 0.1, t0 + f, t) * (1 - sst(t1 - f, t1 + 0.1, t)));
  return a;
}

window.renderFrame = function(t) {
  const inWin = MAP_WINDOWS.some(([a, b]) => t >= a - 0.05 && t <= b + 0.05);
  if (!inWin) return false;

  const [clon, clat, ldist, elevD, azD] = hermiteKeys(CK, t);
  const dist = Math.exp(ldist);
  const el = THREE.MathUtils.degToRad(elevD), az = THREE.MathUtils.degToRad(azD);
  const tgt = P(clon, clat, 0.05);
  camera.position.set(
    tgt.x + dist * Math.cos(el) * Math.sin(az),
    tgt.y + dist * Math.sin(el),
    tgt.z + dist * Math.cos(el) * Math.cos(az)
  );
  camera.lookAt(tgt);
  bokeh.uniforms['focus'].value = dist;
  terrainMat.uniforms.uTime.value = t;
  terrainMat.uniforms.uWarm.value = (t > 125 && t < 177) ? 0.35 : (t > 431 ? 0.25 : 0.08);
  terrainMat.uniforms.uDesat.value = (t > 243 && t < 258) ? 0.35 : 0.0;

  EV.forEach((e, i) => {
    const [rid, cname, orig, t0, t1] = e;
    const prog = t < t0 ? 0 : (t >= t1 ? 1 : (t - t0) / (t1 - t0));
    terrainMat.uniforms.eA.value[i].set(orig[0], orig[1], e.maxD, prog);
    const col = C[cname];
    terrainMat.uniforms.eB.value[i].set(col[0], col[1], col[2], rid);
  });

  arrows.forEach(a => a.update(t));

  let sActive = false;
  for (const [st0, pos, smax, scol] of SHOCK_EVENTS) {
    if (t >= st0 && t <= st0 + 2.0) {
      const u = (t - st0) / 2.0;
      const sc = 0.2 + smax * (1 - Math.pow(1 - u, 3));
      shock.position.copy(P(pos[0], pos[1], 0.07));
      shock.scale.set(sc, sc, 1);
      ringMat.uniforms.col.value.copy(scol);
      ringMat.uniforms.a.value = (1 - u) * 0.92;
      shock.visible = true;
      sActive = true;
      break;
    }
  }
  if (!sActive) shock.visible = false;

  dust.rotation.y = t * 0.015;
  grade.uniforms.uTime.value = t;
  composer.render();

  updateLegend(t);

  for (const c of CITIES) {
    const a = winAlpha(c.wins, t, 0.45);
    const p2 = a > 0.01 ? proj(c.p) : null;
    if (!p2) { c.el.style.opacity = 0; c.dot.visible = false; continue; }
    c.el.style.opacity = a; c.el.style.left = p2[0] + 'px'; c.el.style.top = p2[1] + 'px';
    c.dot.visible = true; c.dot.material.opacity = a * 0.9;
  }
  for (const r of REG_TITLES) {
    const a = winAlpha(r.wins, t, 0.55);
    const p2 = a > 0.01 ? proj(r.p) : null;
    if (!p2) { r.el.style.opacity = 0; continue; }
    r.el.style.opacity = a * 0.9; r.el.style.left = p2[0] + 'px'; r.el.style.top = p2[1] + 'px';
  }
  for (const s of STAMPS) {
    const a = sst(s.t0, s.t0 + 0.14, t) * (1 - sst(s.t1 - 0.16, s.t1, t));
    const p2 = a > 0.01 ? proj(s.p) : null;
    if (!p2) { s.el.style.opacity = 0; continue; }
    const sc = 1 + 1.15 * Math.pow(1 - clamp((t - s.t0) / 0.18, 0, 1), 3);
    s.el.style.opacity = a;
    s.el.style.left = p2[0] + 'px';
    s.el.style.top = (p2[1] - 32) + 'px';
    s.el.style.transform = `translate(-50%, -50%) rotate(-12deg) scale(${sc})`;
  }
  for (const h of HEROES) {
    const a = sst(h.t0 - 0.08, h.t0 + 0.35, t) * (1 - sst(h.t1 - 0.35, h.t1 + 0.08, t));
    if (a < 0.01) { h.el.style.opacity = 0; continue; }
    const [lon, lat, loc] = keyedPt(h.path, t);
    const p2 = proj(P(lon, lat, 0.12));
    if (!p2) { h.el.style.opacity = 0; continue; }
    h.el.style.opacity = a;
    h.el.style.left = p2[0] + 'px';
    h.el.style.top = (p2[1] - 12) + 'px';
    h.locEl.textContent = loc;
  }
  for (const b of BADGES) {
    const a = sst(b.t0, b.t0 + 0.40, t) * (1 - sst(b.t1 - 0.40, b.t1, t));
    const p2 = a > 0.01 ? proj(b.p) : null;
    if (!p2) { b.el.style.opacity = 0; continue; }
    b.el.style.opacity = a; b.el.style.left = clamp(p2[0], 280, 1640) + 'px'; b.el.style.top = clamp(p2[1], 190, 860) + 'px';
  }
  for (const c of CAPS) {
    const a = sst(c.t0, c.t0 + 0.45, t) * (1 - sst(c.t1 - 0.45, c.t1, t));
    c.el.style.opacity = a;
  }

  let fl = 0;
  for (const ft of [9.72, 12.82, 15.45, 18.78, 433.0]) {
    if (t >= ft && t <= ft + 0.35) fl = Math.max(fl, Math.exp(-(t - ft) * 11) * 0.48);
  }
  flashEl.style.opacity = fl;

  let bk = 0;
  for (const [w0, w1] of MAP_WINDOWS) {
    if (t >= w0 - 0.05 && t <= w1 + 0.05) {
      bk = Math.max(1 - sst(w0, w0 + 0.42, t), sst(w1 - 0.42, w1, t));
      if (w0 === 7.60) bk = Math.max(1 - sst(w0, w0 + 0.22, t), sst(w1 - 0.22, w1, t));
    }
  }
  blackEl.style.opacity = clamp(bk, 0, 1);
  return true;
};

window.READY = true;
