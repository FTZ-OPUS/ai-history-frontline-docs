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

// Exact 4 3D Strategic Map Windows matching v3 timeline.json EDL (Ep 3 + Historical Evaluation)
const MAP_WINDOWS = [
  [38.70,   54.9333], // Map 1: 869-871 Encirclement
  [91.50,   98.70  ], // Map 2: Aug 31 Bedouin + Zanj pincer
  [234.70,  242.7333],// Map 3: Sept 7-10 Fall + Sept 20 night raid
  [286.3667,291.1667],// Map 4: Ep 4 Cliffhanger — Zanj cavalry surges north to Baghdad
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
    out.push((2 * u3 - 3 * u2 + 1) * k1[j] + (u3 - 2 * u2 + u) * m1 * 0.72 + (-2 * u3 + 3 * u2) * k2[j] + (u3 - u2) * m2 * 0.72);
  }
  return out;
}

const loadImg = src => new Promise(r => {
  const i = new Image();
  i.onload = () => r(i);
  i.onerror = () => r(i);
  i.src = src;
});

const pinNames = ['ali_rebel', 'ali_aban', 'yahya_azraq', 'bughraj', 'abbasid_lord'];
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
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.94;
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
  samarra:       [43.88, 34.20],
  baghdad:       [44.36, 33.31],
  wasit:         [46.29, 32.19],
  batiha:        [46.90, 31.15],
  khayzuraniyya: [47.30, 30.88],
  basra:         [47.82, 30.51],
  ubulla:        [47.96, 30.43],
  mukhtara:      [48.14, 30.47],
  maqil:         [47.93, 30.58],
  jubba:         [48.42, 30.78],
  ahwaz:         [48.67, 31.32],
  bedouinWest:   [46.95, 30.05],
};

// High-Contrast Faction Color Palette
const C = {
  abbasid:  [0.24, 0.68, 1.56],
  basraGold:[1.62, 1.12, 0.34],
  zanj:     [1.92, 0.16, 0.10],
  neutral:  [-1, -1, -1]
};

// Territory Tide Events: [regionId, colorName, originLonLat, t0, t1]
const EV = [
  // Base Abbasid heartland & Wasit
  [0,  'abbasid',  CITY.samarra,  -20,   -19],
  [6,  'abbasid',  CITY.wasit,    -20,   -19],
  [10, 'abbasid',  CITY.samarra,  -20,   -19],
  // Basra isolated gold bastion at start of 871
  [5,  'basraGold',CITY.basra,    -20,   -19],
  // Eastern marshes (al-Mukhtara / Shatt) already Zanj red by 871
  [7,  'zanj',     CITY.mukhtara, -20,   -19],
  // Map 1 sequential falls: Ubulla -> Jubba -> Ahwaz
  [8,  'zanj',     CITY.jubba,    43.8,  46.2],
  [9,  'zanj',     CITY.ahwaz,    46.0,  48.4],
  // Map 3: Sept 7-10 Basra itself turns Zanj crimson!
  [5,  'zanj',     CITY.basra,    235.1, 237.4],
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
      vec3 base = texture2D(tColor, vUv).rgb * 0.78;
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
        float dist = length(p - A.xy) + (n1 - 0.5) * 0.85 + (n2 - 0.5) * 0.28;
        float R = A.w * A.z;
        float cov = (A.w >= 1.0 ? 1.0 : smoothstep(-0.14, 0.14, R - dist)) * smoothstep(0.20, 0.62, r);
        bool neu = B.x < 0.0;
        if(rid == 10 && !neu) { cov *= 0.34; }
        terr = mix(terr, neu ? terr : B.rgb, cov);
        own  = mix(own,  neu ? 0.0  : (rid == 10 ? 0.34 : 1.0), cov);
        if(A.w < 1.0){
          vec3 gc = neu ? vec3(0.85, 0.75, 0.62) : B.rgb;
          glow += normalize(gc + 0.001) * 0.96 * exp(-pow((R - dist) / 0.14, 2.0)) * smoothstep(0.24, 0.62, r) * (0.5 + 0.5 * n2);
        }
      }

      float lum = dot(base, vec3(0.3, 0.59, 0.11));
      vec3 neutralC = mix(vec3(lum), base, 0.66) * 0.58;
      float tx = 0.84 + 0.34 * (n3 - 0.5) + 0.24 * (n2 - 0.5) + 0.26 * (n4 - 0.5);
      vec3 ownC = mix(base * 0.50, lum * terr * tx + 0.045 * terr * 0.45, 0.78);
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
        vec3 sea = base * 0.90 + vec3(0.07, 0.20, 0.33) * fres * 0.54 + vec3(1.15, 0.95, 0.72) * spec * 0.30 + vec3(0.02, 0.04, 0.08) * (h0 - 0.5);
        c = mix(sea, c, land);
      }

      c *= mix(vec3(1.0), vec3(1.16, 0.88, 0.64), uWarm);
      float l2 = dot(c, vec3(0.3, 0.59, 0.11));
      c = mix(c, vec3(l2) * vec3(0.86, 0.90, 1.04), uDesat);
      float bx = min(vUv.x, 1.0 - vUv.x) * 28.0, by = min(vUv.y, 1.0 - vUv.y) * 28.0;
      c *= smoothstep(0.0, 1.8, min(bx, by));
      gl_FragColor = vec4(c, 1.0);
    }`
});

const terrain = new THREE.Mesh(
  new THREE.PlaneGeometry(LON1 - LON0, LAT1 - LAT0, Math.floor(HW / 2) - 1, Math.floor(HH / 2) - 1),
  terrainMat
);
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
  constructor(pts, color, t0, t1, width = 0.12, hold = 3.0) {
    this.t0 = t0; this.t1 = t1; this.hold = hold; this.color = new THREE.Color(color);
    this.curve = new THREE.CatmullRomCurve3(pts.map(p => P(p[0], p[1], 0.055)), false, 'centripetal');
    const N = 160, pos = [], au = [], av = [], idx = [];
    const sp = this.curve.getSpacedPoints(N);
    for (let i = 0; i <= N; i++) {
      const a = sp[i], tg = this.curve.getTangentAt(i / N);
      const nrm = new THREE.Vector3(-tg.z, 0, tg.x).normalize();
      const taper = width * (0.35 + 0.65 * Math.min(1, i / N * 3));
      for (const s of [-1, 1]) {
        const q = a.clone().addScaledVector(nrm, s * taper);
        q.y = Math.max(q.y, heightAt(q.x + CLON, CLAT - q.z) + 0.045);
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
    this.headGlow = sprite(this.color.clone().multiplyScalar(1.35), width * 4.8);
    this.NP = 80;
    const pg = new THREE.BufferGeometry(); this.pp = new Float32Array(this.NP * 3); this.pa = new Float32Array(this.NP);
    pg.setAttribute('position', new THREE.BufferAttribute(this.pp, 3)); pg.setAttribute('pa', new THREE.BufferAttribute(this.pa, 1));
    this.pmat = new THREE.ShaderMaterial({
      uniforms: { col: { value: this.color }, sz: { value: width * 48 } },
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
    const fade = sst(this.t0 - 0.22, this.t0 + 0.22, t) * (1 - sst(this.t1 + this.hold, this.t1 + this.hold + 1.1, t));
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
      const spread = this.width * (0.4 + age * 2.4);
      this.pp[i * 3] = q.x + r2 * spread; this.pp[i * 3 + 1] = q.y + 0.02 + age * 0.18 * Math.abs(r3); this.pp[i * 3 + 2] = q.z + r3 * spread;
      this.pa[i] = (1 - age) * fade * (prog < 1 ? 1 : 1 - sst(this.t1, this.t1 + this.hold, t));
    }
    this.pts.geometry.attributes.position.needsUpdate = true; this.pts.geometry.attributes.pa.needsUpdate = true;
  }
}

const GOLD = 0xffb838, RED = 0xf22818, BLUE = 0x3b9eff;
const arrows = [
  // Map 1 (38.7..54.93): Encirclement arrows swallowing Ubulla, Jubba, Ahwaz + cutting Basra's lifelines
  new Arrow([CITY.mukhtara, CITY.ubulla], RED, 43.2, 44.8, 0.085, 9.0),
  new Arrow([CITY.mukhtara, [48.32, 30.62], CITY.jubba], RED, 44.4, 46.0, 0.095, 8.0),
  new Arrow([CITY.jubba, [48.55, 31.05], CITY.ahwaz], RED, 45.8, 47.4, 0.105, 7.0),
  // Severed grain supply lines (gold -> fading) & red stranglehold arc
  new Arrow([CITY.wasit, [47.15, 31.25], [47.55, 30.72]], GOLD, 47.9, 49.4, 0.08, 1.2),
  new Arrow([CITY.jubba, [48.08, 30.88], [47.56, 30.72]], RED, 49.0, 51.4, 0.095, 3.8),
  new Arrow([CITY.mukhtara, [48.02, 30.34], [47.82, 30.48]], RED, 51.8, 54.0, 0.10, 2.0),

  // Map 2 (91.5..98.7): Aug 31 Bedouin cavalry + Zanj two-pronged pincer on Basra!
  new Arrow([CITY.bedouinWest, [47.30, 30.28], [47.72, 30.49]], GOLD, 94.1, 97.4, 0.082, 2.2),
  new Arrow([CITY.jubba, [48.12, 30.76], [47.88, 30.56]], RED, 94.3, 97.6, 0.088, 2.2),
  new Arrow([CITY.mukhtara, CITY.maqil, [47.86, 30.52]], RED, 94.9, 97.9, 0.082, 2.2),

  // Map 3 (234.7..242.73): Sept 20 Muhammad al-Muwallad relief column crushed by Yahya night raid!
  new Arrow([CITY.samarra, CITY.baghdad, CITY.wasit, [47.18, 31.18], CITY.ubulla], BLUE, 238.1, 240.3, 0.135, 0.8),
  new Arrow([CITY.mukhtara, [48.20, 30.52], CITY.ubulla], RED, 240.1, 241.3, 0.13, 2.2),

  // Map 4 (286.37..291.17): Ep 4 Cliffhanger — Massive Zanj crimson spearhead surging north to Baghdad!
  new Arrow([CITY.basra, [47.15, 31.25], CITY.wasit, [45.25, 32.78], CITY.baghdad], RED, 286.45, 289.85, 0.22, 3.0),
  new Arrow([CITY.ahwaz, [47.40, 32.05], CITY.wasit], RED, 286.95, 289.45, 0.14, 3.0),
];

const ringMat = new THREE.ShaderMaterial({
  uniforms: { a: { value: 0 }, col: { value: new THREE.Color(3.2, 1.2, 0.3) } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: `varying vec2 vU; void main(){vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float a; uniform vec3 col; varying vec2 vU; void main(){float r=length(vU-.5)*2.; float ring=exp(-pow((r-0.9)/0.055,2.))+0.28*exp(-pow((r-0.72)/0.12,2.)); gl_FragColor=vec4(col*ring, ring*a);}`
});
const shock = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), ringMat); shock.rotation.x = -Math.PI / 2; scene.add(shock);

const SHOCK_EVENTS = [
  [44.65, CITY.ubulla, 1.35, new THREE.Color(2.2, 0.38, 0.15)],
  [45.85, CITY.jubba,  1.65, new THREE.Color(2.2, 0.35, 0.15)],
  [46.95, CITY.ahwaz,  1.95, new THREE.Color(2.2, 0.32, 0.14)],
  [52.45, CITY.basra,  1.80, new THREE.Color(2.4, 0.24, 0.12)],
  [97.20, CITY.basra,  1.60, new THREE.Color(2.3, 0.52, 0.18)],
  [235.2, CITY.basra,  2.80, new THREE.Color(2.4, 0.22, 0.12)],
  [240.5, CITY.ubulla, 2.40, new THREE.Color(2.4, 0.38, 0.14)],
  [289.5, CITY.baghdad,3.20, new THREE.Color(2.4, 0.25, 0.12)],
];

// Ambient golden-ember dust motes — ALWAYS with soft circular map: GT (no square pixels!)
const ND = 360;
const dg = new THREE.BufferGeometry(); const dpos = new Float32Array(ND * 3);
let dSeed = 8719;
for (let i = 0; i < ND; i++) {
  const rnd = () => { dSeed = (dSeed * 16807) % 2147483647; return dSeed / 2147483647; };
  dpos[i * 3] = (rnd() - 0.5) * 22; dpos[i * 3 + 1] = rnd() * 4.5 + 0.25; dpos[i * 3 + 2] = (rnd() - 0.5) * 20;
}
dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
const dust = new THREE.Points(dg, new THREE.PointsMaterial({
  map: GT, color: new THREE.Color(1.0, 0.78, 0.45), size: 0.12,
  transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false
}));
scene.add(dust);

const composer = new EffectComposer(renderer); composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
const bokeh = new BokehPass(scene, camera, { focus: 10, aperture: 0.00038, maxblur: 0.0018 }); composer.addPass(bokeh);
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.26, 0.42, 0.95); composer.addPass(bloom);
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 1 } },
  vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uVig; varying vec2 vUv;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec2 c = vUv - 0.5; float r = length(c * vec2(1.0, 0.62));
      vec2 off = c * 0.0016 * r * 2.0;
      vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      col *= mix(1.0, smoothstep(0.96, 0.18, r), 0.80 * uVig);
      col = mix(col, col * vec3(1.05, 0.99, 0.92), 0.42);
      float g = h(vUv * vec2(1920., 1080.) + fract(uTime * 7.31) * 100.) - 0.5;
      col += g * 0.038 * (0.4 + 0.6 * (1.0 - dot(col, vec3(0.33))));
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
  if (t < 60) {
    items = [['#eb2a1c', '赞吉控制区（已蚕食）'], ['#e3a73b', '孤立的巴士拉'], ['#2e8fff', '阿拔斯帝国腹地']];
  } else if (t < 105) {
    items = [['#eb2a1c', '赞吉主力双路合围'], ['#ffb838', '雇佣贝都因骑兵'], ['#2e8fff', '巴士拉孤军守备']];
  } else {
    items = [['#eb2a1c', '赞吉战火北扩'], ['#2e8fff', '阿拔斯帝国防线']];
  }
  legDiv.innerHTML = items.map(([c, n]) => `<div class="lg-item"><span class="lg-dot" style="background:${c}"></span>${n}</div>`).join('');
}

const CITIES = [
  { n: '巴士拉', lon: 47.82, lat: 30.51, wins: [[38.7, 55.0], [91.5, 98.7], [234.7, 242.8], [286.3, 291.2]] },
  { n: '穆赫塔拉（赞吉新都）', lon: 48.20, lat: 30.42, wins: [[38.7, 55.0], [91.5, 98.7]] },
  { n: '乌布拉港', lon: 47.96, lat: 30.36, wins: [[42.0, 54.9], [238.0, 242.8]] },
  { n: '朱巴', lon: 48.42, lat: 30.78, wins: [[43.0, 54.9], [91.5, 98.7]] },
  { n: '阿瓦士', lon: 48.67, lat: 31.32, wins: [[43.5, 54.9], [286.3, 291.2]] },
  { n: '马基勒运河', lon: 47.95, lat: 30.61, wins: [[91.5, 98.7]] },
  { n: '海祖拉尼耶', lon: 47.30, lat: 30.88, wins: [[91.5, 98.7]] },
  { n: '瓦西特', lon: 46.29, lat: 32.19, wins: [[47.5, 53.5], [234.7, 242.8], [286.3, 291.2]] },
  { n: '巴格达', lon: 44.36, lat: 33.31, wins: [[237.5, 242.8], [286.3, 291.2]] },
  { n: '萨马拉（帝国新都）', lon: 43.88, lat: 34.20, wins: [[237.5, 242.8]] },
];
for (const c of CITIES) {
  c.p = P(c.lon, c.lat, 0.05);
  c.el = document.createElement('div'); c.el.className = 'lab'; c.el.textContent = c.n;
  labDiv.appendChild(c.el);
  c.dot = sprite(new THREE.Color(1.30, 0.98, 0.56), 0.085); c.dot.position.copy(c.p);
}

const REG_TITLES = [
  { n: '胡齐斯坦（已陷落）', cls: 'red',  lon: 49.30, lat: 31.05, wins: [[47.0, 54.8]] },
  { n: '两河下游 · 赞吉燎原', cls: 'red',  lon: 48.60, lat: 29.75, wins: [[286.4, 291.2]] },
  { n: '阿拔斯帝国腹地',     cls: 'blue', lon: 42.15, lat: 32.35, wins: [[286.4, 291.2]] },
];
for (const r of REG_TITLES) {
  r.p = P(r.lon, r.lat, 0.14);
  r.el = document.createElement('div'); r.el.className = `lab region ${r.cls}`; r.el.textContent = r.n;
  labDiv.appendChild(r.el);
}

const STAMPS = [
  { txt: '乌布拉 · 陷落', lon: 47.96, lat: 30.18, t0: 44.55, t1: 45.75 },
  { txt: '朱巴 · 陷落',   lon: 48.65, lat: 30.62, t0: 45.75, t1: 46.90 },
  { txt: '阿瓦士 · 陷落', lon: 48.88, lat: 31.26, t0: 46.90, t1: 48.65 },
  { txt: '巴士拉 · 陷落', lon: 47.82, lat: 30.18, t0: 235.3, t1: 238.1 },
  { txt: '9.20 夜袭击溃', lon: 48.35, lat: 30.10, t0: 240.3, t1: 242.7 },
];
for (const s of STAMPS) {
  s.p = P(s.lon, s.lat, 0.30);
  s.el = document.createElement('div'); s.el.className = 'failstamp'; s.el.textContent = s.txt;
  stampsDiv.appendChild(s.el);
}

const HEROES = [
  // Map 1 (well-spaced triad around Basra)
  { name: '赞吉之主·阿里', img: 'ali_rebel', cls: 'rebel', t0: 38.8, t1: 54.8, path: [[38.8, 48.28, 30.26, '穆赫塔拉']] },
  { name: '阿里·伊本·阿班', img: 'ali_aban', cls: 'rebel', t0: 44.2, t1: 54.8, path: [[44.2, 48.52, 30.92, '坐镇朱巴']] },
  { name: '叶海亚', img: 'yahya_azraq', cls: 'rebel', t0: 45.5, t1: 54.8, path: [[45.5, 47.62, 30.86, '封锁运河']] },
  // Map 2 (well-spaced 3-point encirclement around Basra)
  { name: '布格拉吉', img: 'bughraj', cls: 'enemy', t0: 91.6, t1: 98.6, path: [[91.6, 47.62, 30.48, '50骑守城']] },
  { name: '阿里·伊本·阿班', img: 'ali_aban', cls: 'rebel', t0: 92.2, t1: 98.6, path: [[92.2, 48.46, 30.86, '朱巴出师'], [97.8, 48.08, 30.78, '步骑合流']] },
  { name: '叶海亚', img: 'yahya_azraq', cls: 'rebel', t0: 92.6, t1: 98.6, path: [[92.6, 48.36, 30.32, '运河东路'], [97.8, 48.10, 30.38, '逼近城垣']] },
  // Map 3 (clear separation at Ubulla night raid)
  { name: '穆瓦拉德（援军）', img: 'abbasid_lord', cls: 'enemy', t0: 238.1, t1: 242.6, path: [[238.1, 44.20, 33.60, '萨马拉南下'], [240.3, 47.46, 30.78, '乌布拉遇袭'], [242.2, 47.18, 31.18, '残军北溃']] },
  { name: '叶海亚', img: 'yahya_azraq', cls: 'rebel', t0: 239.2, t1: 242.6, path: [[239.2, 48.38, 30.44, '奇兵夜出'], [240.5, 48.20, 30.48, '夜袭破阵']] },
  // Map 4 (clean north surge toward Baghdad)
  { name: '赞吉之主·阿里', img: 'ali_rebel', cls: 'rebel', t0: 286.4, t1: 291.2, path: [[286.4, 47.82, 30.51, '挥师北指'], [290.2, 46.15, 32.30, '直逼中枢']] },
  { name: '阿拔斯中枢', img: 'abbasid_lord', cls: 'enemy', t0: 286.5, t1: 291.2, path: [[286.5, 44.36, 33.31, '巴格达震动']] },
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
  { txt: '周边村镇尽焚 · 粮道切断 · 城内粮价飞涨', cls: 'red',  lon: 47.45, lat: 31.12, t0: 48.0, t1: 52.3 },
  { txt: '孤城巴士拉 · 只剩最后一口',             cls: 'gold', lon: 47.55, lat: 30.10, t0: 52.3, t1: 54.8 },
  { txt: '曼苏尔·伊本·贾法尔部被牵制于外',       cls: 'blue', lon: 47.24, lat: 30.94, t0: 91.8, t1: 95.4 },
  { txt: '雇佣贝都因骑兵 · 步骑合流直扑巴士拉',   cls: 'gold', lon: 47.26, lat: 30.12, t0: 94.3, t1: 98.5 },
  { txt: '9月7日—10日 · 四日血战 · 千年重镇易手', cls: 'red',  lon: 47.48, lat: 29.82, t0: 235.1, t1: 238.2 },
];
for (const b of BADGES) {
  b.p = P(b.lon, b.lat, 0.12);
  b.el = document.createElement('div'); b.el.className = `badge ${b.cls}`; b.el.textContent = b.txt;
  badgesDiv.appendChild(b.el);
}

const CAPS = [
  { t0: 38.8,  t1: 44.5,  yr: '公 元 8 6 9 — 8 7 1 年 · 两 年 蚕 食', big: '围困巴士拉 · 边缘尽失', cls: 'gold' },
  { t0: 48.2,  t1: 54.7,  yr: '粮 道 断 绝 · 孤 城 待 破',          big: '只剩最后一口',         cls: 'red' },
  { t0: 91.7,  t1: 98.5,  yr: '公 元 8 7 1 年 8 月 3 1 日',         big: '步骑合流 · 双路扑城',   cls: 'red' },
  { t0: 234.9, t1: 238.3, yr: '公 元 8 7 1 年 9 月 7 — 1 0 日',     big: '四日血战 · 巴士拉陷落', cls: 'red' },
  { t0: 238.5, t1: 242.6, yr: '9 月 2 0 日 · 萨 马 拉 援 军 覆 没', big: '叶海亚夜袭破穆瓦拉德', cls: 'gold' },
  { t0: 286.4, t1: 291.1, yr: '下 集 预 告 · 战 火 北 燃',          big: '赞吉铁骑 · 兵临巴格达', cls: 'red' },
];
for (const c of CAPS) {
  const d = document.createElement('div'); d.className = 'cap';
  d.innerHTML = `<div class="yr">${c.yr}</div><br><div class="big ${c.cls}">${c.big}</div>`;
  capsDiv.appendChild(d); c.el = d;
}

// Camera Keyframes [t, lon, lat, logDist, elevDeg, azDeg]
const CK = [
  // Map 1 (38.70..54.93): Tight Lower Iraq + Khuzestan -> zoom into isolated Basra
  [38.70, 48.10, 30.65, Math.log(4.8),  44, -10],
  [44.50, 48.25, 30.78, Math.log(4.4),  42,  -4],
  [47.50, 48.20, 30.88, Math.log(4.9),  43,   4],
  [51.50, 47.92, 30.62, Math.log(3.9),  40,   8],
  [54.94, 47.82, 30.51, Math.log(3.2),  37,   2],

  // Map 2 (91.50..98.70): Aug 31 Pincer on Basra
  [91.50, 47.78, 30.55, Math.log(4.3),  42, -10],
  [95.00, 47.72, 30.50, Math.log(3.8),  40,  -2],
  [98.70, 47.82, 30.51, Math.log(3.1),  37,   6],

  // Map 3 (234.70..242.73): Basra falls -> pull back to Samarra -> slam back to Ubulla night raid!
  [234.70, 47.82, 30.51, Math.log(3.6),  39,  -8],
  [237.80, 47.65, 30.75, Math.log(5.0),  43,   0],
  [239.40, 46.15, 32.35, Math.log(9.8),  50,   6],
  [241.00, 47.65, 30.72, Math.log(5.2),  42,  -6],
  [242.74, 47.85, 30.54, Math.log(4.5),  40,  -2],

  // Map 4 (286.37..291.17): Wide sweep from blazing Basra straight up to Baghdad!
  [286.36, 47.10, 31.30, Math.log(8.4),  46,  -8],
  [289.00, 45.85, 32.35, Math.log(10.8), 50,   2],
  [291.20, 45.20, 32.75, Math.log(11.6), 52,   8],
];

const flashEl = document.getElementById('flash');
const blackEl = document.getElementById('black');

function proj(vec) {
  const v = vec.clone().project(camera);
  if (v.z > 1) return null;
  return [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H];
}
function winAlpha(wins, t, f = 0.40) {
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
  terrainMat.uniforms.uWarm.value = (t > 234) ? 0.28 : 0.14;
  terrainMat.uniforms.uDesat.value = 0.04;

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
    if (t >= st0 && t <= st0 + 1.8) {
      const u = (t - st0) / 1.8;
      const sc = 0.18 + smax * (1 - Math.pow(1 - u, 3));
      shock.position.copy(P(pos[0], pos[1], 0.07));
      shock.scale.set(sc, sc, 1);
      ringMat.uniforms.col.value.copy(scol);
      ringMat.uniforms.a.value = (1 - u) * 0.94;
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
    const a = winAlpha(c.wins, t, 0.35);
    const p2 = a > 0.01 ? proj(c.p) : null;
    if (!p2 || p2[1] > 890 || p2[1] < 115 || p2[0] < 120 || p2[0] > 1800) { c.el.style.opacity = 0; c.dot.visible = false; continue; }
    c.el.style.opacity = a; c.el.style.left = p2[0] + 'px'; c.el.style.top = p2[1] + 'px';
    c.dot.visible = true; c.dot.material.opacity = a * 0.92;
  }
  for (const r of REG_TITLES) {
    const a = winAlpha(r.wins, t, 0.45);
    const p2 = a > 0.01 ? proj(r.p) : null;
    if (!p2 || p2[1] > 880) { r.el.style.opacity = 0; continue; }
    r.el.style.opacity = a * 0.88; r.el.style.left = p2[0] + 'px'; r.el.style.top = p2[1] + 'px';
  }
  for (const s of STAMPS) {
    const a = sst(s.t0, s.t0 + 0.14, t) * (1 - sst(s.t1 - 0.18, s.t1, t));
    const p2 = a > 0.01 ? proj(s.p) : null;
    if (!p2) { s.el.style.opacity = 0; continue; }
    const sc = 1 + 1.05 * Math.pow(1 - clamp((t - s.t0) / 0.18, 0, 1), 3);
    s.el.style.opacity = a;
    s.el.style.left = clamp(p2[0], 260, 1660) + 'px';
    s.el.style.top = clamp(p2[1] - 28, 220, 820) + 'px';
    s.el.style.transform = `translate(-50%, -50%) rotate(-10deg) scale(${sc})`;
  }
  for (const h of HEROES) {
    const a = sst(h.t0 - 0.06, h.t0 + 0.30, t) * (1 - sst(h.t1 - 0.30, h.t1 + 0.06, t));
    if (a < 0.01) { h.el.style.opacity = 0; continue; }
    const [lon, lat, loc] = keyedPt(h.path, t);
    const p2 = proj(P(lon, lat, 0.10));
    if (!p2) { h.el.style.opacity = 0; continue; }
    h.el.style.opacity = a;
    h.el.style.left = clamp(p2[0], 120, 1800) + 'px';
    h.el.style.top = clamp(p2[1] - 12, 160, 870) + 'px';
    h.locEl.textContent = loc;
  }
  for (const b of BADGES) {
    const a = sst(b.t0, b.t0 + 0.35, t) * (1 - sst(b.t1 - 0.35, b.t1, t));
    const p2 = a > 0.01 ? proj(b.p) : null;
    if (!p2) { b.el.style.opacity = 0; continue; }
    b.el.style.opacity = a;
    b.el.style.left = clamp(p2[0], 300, 1620) + 'px';
    b.el.style.top = clamp(p2[1], 210, 855) + 'px';
  }
  for (const c of CAPS) {
    const a = sst(c.t0, c.t0 + 0.38, t) * (1 - sst(c.t1 - 0.38, c.t1, t));
    c.el.style.opacity = a;
  }

  let fl = 0;
  for (const ft of [44.65, 45.80, 46.90, 235.4, 240.4]) {
    if (t >= ft && t <= ft + 0.32) fl = Math.max(fl, Math.exp(-(t - ft) * 11) * 0.42);
  }
  flashEl.style.opacity = fl;

  let bk = 0;
  for (const [w0, w1] of MAP_WINDOWS) {
    if (t >= w0 - 0.05 && t <= w1 + 0.05) {
      bk = Math.max(1 - sst(w0, w0 + 0.34, t), sst(w1 - 0.34, w1, t));
    }
  }
  blackEl.style.opacity = clamp(bk, 0, 1);
  return true;
};

window.READY = true;
