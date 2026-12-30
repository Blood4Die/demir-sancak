// Arazi, çarpışma, kasaba, bitki örtüsü. Malzemeler ve ışıklar gfx.js içinde.

// ---- arazi ----
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - xi), v = f(z - zi);
  return lerp(lerp(hash(xi, zi), hash(xi + 1, zi), u), lerp(hash(xi, zi + 1), hash(xi + 1, zi + 1), u), v);
}
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ZB = zAt('bataklik'), ZC = zAt('col'), ZI = zAt('buz'), ZY = zAt('yanar'), ZH = zAt('harabe'), ZV = zAt('vadi'), ZF = zAt('orman') || zAt('kara'), RIM = MAP.rim, CAMPS = Object.values(MAP.camps || {}), PK = !!MAP.pk, LAIRS = ZONES.filter(q => q.boss);
const near01 = (q, x, z, a = 0.75, b = 1.25) => !q ? 0 : 1 - smooth(q.r * a, q.r * b, Math.hypot(x - q.x, z - q.z)); // bölgenin içinde 1, dışında 0
function rawHeight(x, z) {
  let h = noise(x / 34 + 9 + MAP.seed * 37, z / 34 + 4) * 9 + noise(x / 12, z / 12) * 1.6 - 4;
  h *= smooth(TOWN + 3, TOWN + 32, Math.max(Math.abs(x), Math.abs(z)));
  let k = near01(ZB, x, z); if (k) h = lerp(h, noise(x / 11, z / 11) * 3.4 - 3, k); // bataklık: çukurlar suyun altında kalır
  k = near01(ZC, x, z); if (k) h = lerp(h, 1 + Math.sin(x * 0.11 + Math.sin(z * 0.05) * 2) * 1.5 + noise(x / 20, z / 20) * 3, k); // kumullar
  k = near01(ZI, x, z); if (k) h = lerp(h, 7 + noise(x / 26, z / 26) * 5, k); // yüksek yayla
  k = near01(ZY, x, z); if (k) h = lerp(h, noise(x / 13 + 30, z / 13) * 4.4 - 3.4, k);
  k = near01(ZH, x, z, 0.8, 1.4); if (k) h = lerp(h, 3 + noise(x / 18, z / 18), k);
  k = near01(ZV, x, z, 0.3, 1.2); if (k) h = lerp(h, h * 0.4 - 2, k);
  for (const q of LAIRS) h = lerp(q.h, h, smooth(17, 30, Math.hypot(x - q.x, z - q.z)));
  for (const q of CAMPS) h = lerp(2.5, h, smooth(q.r + 4, q.r + 20, Math.hypot(x - q.x, z - q.z)));
  h += Math.pow(smooth(RIM, RIM + 60, Math.hypot(x, z)), 1.4) * 46 * (0.7 + noise(x / 15, z / 15) * 0.6);
  return h;
}
// Yollar: kapılardan bölgelere giden kırık çizgiler
const ROADS = MAP.roads.flatMap(l => l.slice(1).map((b, i) => [...l[i], ...b]));
const onRoad = (x, z) => {
  const r = Math.max(Math.abs(x), Math.abs(z)); if (r < TOWN && !PK) return Math.min(Math.abs(x), Math.abs(z)) < 3 || Math.hypot(x, z) < 11;
  const w = Math.sin((x + z) * 0.06) * 2.5 * smooth(TOWN, TOWN + 15, r), X = x + w, Z = z + w; for (const [a, b, c, d] of ROADS) { if (X < Math.min(a, c) - 3 || X > Math.max(a, c) + 3 || Z < Math.min(b, d) - 3 || Z > Math.max(b, d) + 3) continue; const u = c - a, v = d - b, t = clamp(((X - a) * u + (Z - b) * v) / (u * u + v * v), 0, 1); if (Math.hypot(X - a - u * t, Z - b - v * t) < 2.7) return true; } return false;
};
const RGB = {}, rgb = h => RGB[h] || (RGB[h] = new THREE.Color(h));
const zoneTint = { orman: 0x3f5a2c, mezar: 0x676153, sinir: 0x9a5c38, vadi: 0x8f7a48, bataklik: 0x37432a, col: 0xb4824a, buz: 0x9fb0c4, yanar: 0x33261f, harabe: 0x6d6672, kara: 0x2f4426, karakol: 0x8a5a3c, meydan: 0x5a2c26 }, tintZones = ZONES.filter(q => zoneTint[q.id]);
function groundColor(x, z) {
  const c = new THREE.Color(MAP.ground), n = noise(x / 9 + 50, z / 9);
  const mix = (hex, t) => { if (t > 0) c.lerp(rgb(hex), Math.min(t, 1)); };
  mix(MAP.dry, n * 0.75);
  for (const o of tintZones) mix(zoneTint[o.id], 1 - smooth(o.r * 0.7, o.r * 1.5, Math.hypot(x - o.x, z - o.z)));
  for (const q of LAIRS) mix({ magara: 0x4d403a, yuva: 0x2a2632, taht: 0x7fa4c4, saray: 0x3a2a3c, kan: 0x3a1416 }[q.id], 1 - smooth(16, 30, Math.hypot(x - q.x, z - q.z)));
  if (!PK && Math.max(Math.abs(x), Math.abs(z)) < TOWN + 1) mix(MAP.town, 0.6); for (const q of CAMPS) mix(0x7a6248, 1 - smooth(q.r - 3, q.r + 8, Math.hypot(x - q.x, z - q.z)));
  if (onRoad(x, z)) mix(0xb08a5e, 0.9);
  mix(0x7a5a58, smooth(RIM + 3, RIM + 40, Math.hypot(x, z)));
  return c;
}
const SIZE = 880, SEG = 293, CELL = SIZE / SEG, heights = new Float32Array((SEG + 1) * (SEG + 1)), CT = 880;
const colorTex = (() => { // zemin rengi + (alfa) çim yoğunluğu
  const d = new Uint8Array(CT * CT * 4);
  for (let j = 0; j < CT; j++) for (let i = 0; i < CT; i++) {
    const x = ((i + 0.5) / CT - 0.5) * SIZE, z = (0.5 - (j + 0.5) / CT) * SIZE, c = groundColor(x, z), r = Math.max(Math.abs(x), Math.abs(z)), R = Math.hypot(x, z);
    let g = onRoad(x, z) ? 0 : r < TOWN + 1 ? 0.12 : 0.95; if (R > RIM + 16) g = 0; for (const q of CAMPS) if (Math.hypot(x - q.x, z - q.z) < q.r) g = 0.08; for (const q of LAIRS) if (Math.hypot(x - q.x, z - q.z) < 27) g = 0;
    for (const q of tintZones) if (g && Math.hypot(x - q.x, z - q.z) < q.r * 1.1) g *= { mezar: 0.4, sinir: 0.35, orman: 0.75, vadi: 0.6, bataklik: 0.7, col: 0.06, buz: 0.05, yanar: 0, harabe: 0.4, kara: 0.8, karakol: 0.35, meydan: 0.3 }[q.id];
    d.set([c.r * 255, c.g * 255, c.b * 255, g * 255], (j * CT + i) * 4);
  }
  const t = new THREE.DataTexture(d, CT, CT, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
{
  const g = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, heights[i] = rawHeight(p.getX(i), p.getZ(i)));
  g.computeVertexNormals(); g.computeBoundingSphere();
  // 11x11 parça: ekranda görünmeyen arazi çizilmez
  const m = newMat(0xffffff, { map: colorTex, flatShading: false }, 'ground'), N = 11, parts = Array.from({ length: N * N }, () => []), ix = g.index.array;
  for (let q = 0; q < ix.length; q += 6) { const c = q / 6, k = Math.floor(Math.floor(c / SEG) / SEG * N) * N + Math.floor((c % SEG) / SEG * N); for (let e = 0; e < 6; e++) parts[k].push(ix[q + e]); }
  for (const l of parts) { const e = new THREE.BufferGeometry(), b = new THREE.Box3(), v = new V3(); for (const a in g.attributes) e.setAttribute(a, g.attributes[a]); e.setIndex(l); for (const i of l) b.expandByPoint(v.fromBufferAttribute(p, i)); e.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const t = new THREE.Mesh(e, m); t.receiveShadow = true; scene.add(t); }
}
// Tam olarak çizilen üçgenin yüksekliği
function groundY(x, z) {
  const gx = clamp((x + SIZE / 2) / CELL, 0, SEG - 0.001), gz = clamp((z + SIZE / 2) / CELL, 0, SEG - 0.001);
  const i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j, W = SEG + 1;
  const a = heights[j * W + i], d = heights[j * W + i + 1], b = heights[(j + 1) * W + i], c = heights[(j + 1) * W + i + 1];
  return u + v <= 1 ? a + u * (d - a) + v * (b - a) : c + (1 - u) * (b - c) + (1 - v) * (d - c);
}

// ---- çim: oyuncunun çevresinde sarılan tek parça ----
const GRASS_N = 12000, grass = (() => {
  const g = new THREE.InstancedBufferGeometry(), pos = [], uv = [], idx = [], off = new Float32Array(GRASS_N * 4);
  for (let b = 0; b < 5; b++) {
    const a = b * 2.4 + 0.4, r = 0.05 + b * 0.05, x = Math.cos(a * 1.7) * r, z = Math.sin(a * 1.7) * r, w = 0.034, h = 0.3 + ((b * 7) % 5) * 0.06, dx = Math.cos(a), dz = Math.sin(a), l = 0.1 + b * 0.02;
    const P = (s, t) => { const k = w * (1 - t) * s; pos.push(x + dx * k - dz * l * t * t, h * t, z + dz * k + dx * l * t * t); uv.push(0.5, t); };
    P(-1, 0); P(1, 0); P(1, 0.5); P(-1, 0.5); P(0, 1); const o = b * 5; idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o + 3, o + 2, o + 4);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((v, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(uv, 2));
  for (let i = 0; i < GRASS_N * 4; i++) off[i] = Math.random();
  g.setIndex(idx); g.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4)); g.instanceCount = GRASS_N;
  const tH = new THREE.DataTexture(heights, SEG + 1, SEG + 1, THREE.RedFormat, THREE.FloatType); tH.internalFormat = 'R32F'; tH.needsUpdate = true;
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = U.uT; s.uniforms.uP = U.uP; s.uniforms.uF = U.uF; s.uniforms.tH = { value: tH }; s.uniforms.tC = { value: colorTex };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 off; attribute vec2 aV; uniform sampler2D tH,tC; uniform float uT; uniform vec3 uP; uniform vec3 uF; varying vec3 vG;
float hh(vec2 i){ return texture2D(tH,(i+.5)/${SEG + 1}.).r; }
float gy(vec2 w){ vec2 g=(w+${SIZE / 2}.)/${CELL.toFixed(6)},i=floor(g),f=g-i; float a=hh(i),d=hh(i+vec2(1,0)),b=hh(i+vec2(0,1)),c=hh(i+vec2(1,1)); return f.x+f.y<=1.?a+f.x*(d-a)+f.y*(b-a):c+(1.-f.x)*(b-c)+(1.-f.y)*(d-c); }`)
      .replace('#include <begin_vertex>', `float L=56.; vec2 rel=mod(off.xy*L-uP.xz+L*.5,L)-L*.5,w=uP.xz+rel; vec3 transformed=vec3(0.,-99.,0.); vG=vec3(0.); if(dot(rel,uF.xy)>length(rel)*.3-uF.z){ vec4 gc=texture2D(tC,vec2(w.x/${SIZE}.+.5,.5-w.y/${SIZE}.));
float sz=(.55+.95*off.w)*step(off.z*.92+.05,gc.a)*(1.-smoothstep(.34*L,.49*L,length(rel))); float an=off.w*43.; vec3 q=position*vec3(sz,sz,sz); q.xz=mat2(cos(an),sin(an),-sin(an),cos(an))*q.xz;
float gu=sin(uT*1.6+w.x*.22+w.y*.17)*.6+sin(uT*4.1+w.x*.9+off.z*6.)*.25+.35; q.xz+=vec2(.8,.45)*gu*aV.y*aV.y*.2*sz;
vec2 pd=w-uP.xz; float pl=length(pd); q.xz+=pd/max(pl,.01)*smoothstep(1.1,.2,pl)*aV.y*.3;
transformed=vec3(w.x,gy(w)-.02,w.y)+q; vG=gc.rgb*mix(vec3(.5),mix(vec3(1.35,1.4,1.0),vec3(1.75,1.5,.95),off.z),aV.y); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <color_fragment>', 'diffuseColor.rgb=vG;').replace(/gl_FrontFacing/g, 'true');
  };
  const e = new THREE.Mesh(g, m); e.frustumCulled = false; e.receiveShadow = true; e.visible = renderer.capabilities.isWebGL2; scene.add(e); return e;
})();

// ---- çarpışma ----
const circles = [], boxes = [], GRID = 12, cgrid = new Map(), NONE = [];
const cellAt = (x, z) => cgrid.get(Math.floor(x / GRID) * 4096 + Math.floor(z / GRID)) || NONE; // yakındaki yuvarlak engeller
// y verilirse üstünden uçulan engeller sayılmaz
function collide(p, r, y = -1e9) {
  for (const c of cellAt(p.x, p.z)) {
    if (y > c.top) continue;
    const dx = p.x - c.x, dz = p.z - c.z, R = r + c.r;
    if (Math.abs(dx) > R || Math.abs(dz) > R) continue;
    const d = Math.hypot(dx, dz);
    if (d < R) { const k = R / (d || 0.001); p.x = c.x + (d ? dx * k : R); p.z = c.z + dz * k; }
  }
  if (Math.max(Math.abs(p.x), Math.abs(p.z)) > 50 && !(p.x > 120 && p.x < 140 && Math.abs(p.z) < 30)) return; // duvarlar yalnızca kasabada ve türbede
  for (const b of boxes) {
    if (y > b.top - 0.3) continue;
    const l = p.x - (b.x0 - r), q = b.x1 + r - p.x, t = p.z - (b.z0 - r), w = b.z1 + r - p.z;
    if (l <= 0 || q <= 0 || t <= 0 || w <= 0) continue;
    const m = Math.min(l, q, t, w);
    if (m === l) p.x -= l; else if (m === q) p.x += q; else if (m === t) p.z -= t; else p.z += w;
  }
}
function blocked(p) {
  for (const c of cellAt(p.x, p.z)) if (p.y < c.top && Math.hypot(p.x - c.x, p.z - c.z) < c.r) return true;
  for (const b of boxes) if (p.y < b.top && p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) return true;
  return p.y < groundY(p.x, p.z);
}
// Oyuncunun basabildiği zemin: arazi ya da altındaki duvarın, çatının üstü
function floorY(p) { let y = groundY(p.x, p.z); for (const b of boxes) if (b.top > y && p.y >= b.top - 0.35 && p.x > b.x0 - 0.25 && p.x < b.x1 + 0.25 && p.z > b.z0 - 0.25 && p.z < b.z1 + 0.25) y = b.top; return y; }
const solidCircle = (x, z, r, h = 6) => { const c = { x, z, r, top: groundY(x, z) + h }, m = r + 1.6; circles.push(c); for (let i = Math.floor((x - m) / GRID); i <= Math.floor((x + m) / GRID); i++) for (let j = Math.floor((z - m) / GRID); j <= Math.floor((z + m) / GRID); j++) { const k = i * 4096 + j; if (!cgrid.has(k)) cgrid.set(k, []); cgrid.get(k).push(c); } };
const solidBox = (x, z, w, d, h) => boxes.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top: groundY(x, z) + h });

// Güvenli yer: kasaba, cephede kendi ırkının kampı
const inTown = (p, nat) => { if (!PK) return Math.abs(p.x) < TOWN && Math.abs(p.z) < TOWN; const q = MAP.camps[nat || myNat()]; return Math.hypot(p.x - q.x, p.z - q.z) < q.r; };

// ---- sancaklar ve ateşler ----
const flags = [], fires = [], smokes = [], DS = { side: THREE.DoubleSide };
const nationMat = newMat(0xb3262e, DS, 'cloth', 'FLAG'), enemyMat = newMat(0x1f7a8c, DS, 'cloth', 'FLAG'), roofMat = newMat(0xb3262e, {}, 'roof'), awnMat = newMat(0xb3262e, {}, 'cloth');
const nationNow = { own: 0, enemy: 0 };
function setNation(n) { // yurtta bayrak yurdun sahibinin, Maradon'da şehrin, cephede oyuncunun ırkının
  const o = MAP.own || (PK ? n : null), a = o ? NATIONS[o].color : MAP.flag, e = o ? NATIONS[NATIONS[o].enemy].color : MAP.foe; nationNow.own = a; nationNow.enemy = e;
  nationMat.color.set(a); awnMat.color.set(a); roofMat.color.set(o ? a : MAP.roof).multiplyScalar(0.8); enemyMat.color.set(e);
  if (setNation.after) setNation.after();
}
function flag(parent, x, y, z, m, s = 1) {
  add(parent, cyl(0.07 * s, 0.09 * s, 5 * s, 7), 0x4a3324, x, y + 2.5 * s, z); add(parent, ball(0.14 * s, 8, 6), 0x9aa0a8, x, y + 5.05 * s, z);
  const pivot = new THREE.Group(); pivot.userData.dyn = 1; pivot.position.set(x, y + 4.1 * s, z);
  const f = add(pivot, new THREE.PlaneGeometry(2.4, 1.5, 16, 5), m, 1.2 * s, 0, 0); f.scale.setScalar(s);
  const e = add(pivot, new THREE.CircleGeometry(0.34, 6), newMat(0xf0c870, DS, 'cloth', 'FLAG'), 1.2 * s, 0, 0); e.scale.setScalar(s); e.visible = false;
  parent.add(pivot); flags.push(pivot);
}
function fire(x, z, s = 1, y = 0, logs = true) {
  const g = new THREE.Group(); g.position.set(x, groundY(x, z) + y, z);
  if (logs) {
    for (let i = 0; i < 5; i++) { const l = add(g, cyl(0.09, 0.12, 1.1, 7), 0x4a3324, Math.cos(i * 1.257) * 0.22, 0.24, Math.sin(i * 1.257) * 0.22); l.rotation.set(Math.sin(i * 1.257) * -0.95, 0, Math.cos(i * 1.257) * 0.95); }
    for (let i = 0; i < 9; i++) add(g, new THREE.IcosahedronGeometry(0.17, 0), 0x8d877c, Math.cos(i * 0.698) * 0.72, 0.06, Math.sin(i * 0.698) * 0.72);
  }
  g.scale.setScalar(s); scene.add(g); bakeStatic(g);
  const gl = glow(0xff7a2a, 3 * s, 0.4); gl.position.set(x, g.position.y + 0.6 * s, z); scene.add(gl);
  fires.push({ x, y: g.position.y, z, s, gl, acc: 0 });
}
const gable = (w, h, d) => { // beşik çatı
  const a = w / 2, b = d / 2, P = [[-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0], [a, 0, -b], [-a, 0, -b]], T = [[0, 1, 2], [0, 2, 3], [4, 5, 3], [4, 3, 2], [1, 4, 2], [5, 0, 3], [0, 5, 4], [0, 4, 1]];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.flat().flatMap(i => P[i]), 3)); g.computeVertexNormals(); return g;
};
const WINDOW = new THREE.MeshBasicMaterial({ color: 0xffc766 });
KIND[MAP.stone] = KIND[MAP.dark] = 'stone';
if (!PK) {
  const STONE = MAP.stone, DARK = MAP.dark, WOOD = 0x6a4630, IRON = 0x3b3a40, t = new THREE.Group();
  const lantern = (x, y, z) => { add(t, box(0.05, 0.05, 0.05), IRON, x, y + 0.28, z); add(t, cyl(0.03, 0.15, 0.12, 6), IRON, x, y + 0.2, z); add(t, box(0.16, 0.24, 0.16), WINDOW, x, y, z); add(t, box(0.22, 0.05, 0.22), IRON, x, y - 0.14, z); const g = glow(0xffa04a, 1.7, 0.5); g.position.set(x, y, z); scene.add(g); };
  const wall = (x, z, w, d) => {
    add(t, box(w, 5, d), STONE, x, 2.5, z); add(t, box(w + 0.3, 0.7, d + 0.3), DARK, x, 0.35, z); add(t, box(w + 0.24, 0.28, d + 0.24), DARK, x, 4.85, z); solidBox(x, z, w, d, 5);
    const n = Math.floor(Math.max(w, d) / 1.9), h = w > d;
    for (let i = 0; i < n; i++) { const o = (i + 0.5) / n - 0.5; add(t, h ? box(1, 0.95, 1.6) : box(1.6, 0.95, 1), STONE, x + (h ? o * w : 0), 5.45, z + (h ? 0 : o * d)); add(t, h ? box(1.12, 0.14, 1.72) : box(1.72, 0.14, 1.12), DARK, x + (h ? o * w : 0), 5.98, z + (h ? 0 : o * d)); }
    for (const o of [-0.25, 0.25]) add(t, h ? box(1.3, 4.2, 0.6) : box(0.6, 4.2, 1.3), STONE, x + (h ? o * w : -Math.sign(x) * 0.8), 2.1, z + (h ? -Math.sign(z) * 0.8 : o * d));
  };
  const tower = (x, z, h, r) => {
    add(t, cyl(r, r * 1.1, h, 14), STONE, x, h / 2, z); add(t, cyl(r * 1.16, r * 1.22, 0.8, 14), DARK, x, 0.4, z); add(t, cyl(r * 1.24, r * 1.02, 0.7, 14), DARK, x, h - 0.25, z); add(t, cyl(r * 1.24, r * 1.24, 0.5, 14), STONE, x, h + 0.3, z);
    add(t, cone(r * 1.5, r * 2.1, 14), roofMat, x, h + 0.55 + r * 1.05, z); add(t, cyl(0.03, 0.05, 1.1, 5), IRON, x, h + 0.9 + r * 2.1, z); add(t, ball(0.11, 7, 5), 0x9aa0a8, x, h + 1.4 + r * 2.1, z);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78, b = add(t, box(0.24, 0.95, 0.3), i % 2 ? WINDOW : 0x2a2228, x + Math.sin(a) * r * 0.99, h * 0.7, z + Math.cos(a) * r * 0.99); b.rotation.y = a; }
    if (MAP.own === 'karakurt') for (let i = 0; i < 6; i++) { const a = i * 1.047, q = add(t, cone(0.24, 2.2, 6), 0x2e2628, x + Math.sin(a) * r * 1.35, h + 0.9, z + Math.cos(a) * r * 1.35); q.rotation.set(Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); }
    solidCircle(x, z, r * 1.1, h);
  };
  for (const s of [-1, 1]) for (const q of [-1, 1]) {
    wall(s * (TOWN + 5) / 2, q * TOWN, TOWN - 5, 1.5); wall(q * TOWN, s * (TOWN + 5) / 2, 1.5, TOWN - 5); tower(s * 25, q * TOWN, 8, 1.7); tower(q * TOWN, s * 25, 8, 1.7);
    tower(s * 5.6, q * TOWN, 7.5, 1.5); tower(q * TOWN, s * 5.6, 7.5, 1.5); tower(s * TOWN, q * TOWN, 9, 2.4);
    lantern(s * 3.8, 2.7, q * (TOWN - 0.2)); lantern(q * (TOWN - 0.2), 2.7, s * 3.8);
  }
  for (const q of [-1, 1]) {
    fire(q * 24, 5.5, 0.9); solidCircle(q * 24, 5.5, 0.7, 1); fire(5.5, q * 38, 0.9); solidCircle(5.5, q * 38, 0.7, 1); add(t, box(9, 0.5, 1.5), WOOD, 0, 5.6, q * TOWN); add(t, box(9, 0.9, 1.1), STONE, 0, 6.3, q * TOWN); add(t, box(1.5, 0.5, 9), WOOD, q * TOWN, 5.6, 0); add(t, box(1.1, 0.9, 9), STONE, q * TOWN, 6.3, 0);
    for (let i = -3; i <= 3; i++) { add(t, cyl(0.06, 0.02, 1.1, 5), IRON, i * 1.1, 4.95, q * TOWN); add(t, cyl(0.06, 0.02, 1.1, 5), IRON, q * TOWN, 4.95, i * 1.1); }
    const a = add(t, box(1.7, 2.3, 0.05), awnMat, 0, 4.9, q * (TOWN - 1)); a.rotation.x = q * 0.06;
  }
  const house = (x, z, w, d, h, roof) => {
    add(t, box(w, h, d), 0xc9ab83, x, h / 2, z); add(t, box(w + 0.3, 0.9, d + 0.3), STONE, x, 0.45, z); solidBox(x, z, w, d, h + 2);
    const along = w >= d, rw = along ? w : d, rd = along ? d : w, gb = add(t, gable(rw + 1.1, 3.3, rd + 1.4), roof, x, h - 0.1, z); if (!along) gb.rotation.y = Math.PI / 2;
    add(t, along ? box(rw + 1.3, 0.2, 0.3) : box(0.3, 0.2, rw + 1.3), WOOD, x, h + 3.2, z);
    for (const a of [-1, 1]) {
      const p = add(t, gable(0.14, 2.9, rd + 0.1), 0xc9ab83, x + (along ? a * (rw / 2 + 0.5) : 0), h - 0.05, z + (along ? 0 : a * (rw / 2 + 0.5))); if (!along) p.rotation.y = Math.PI / 2;
      for (const b of [-1, 1]) { add(t, box(0.34, h, 0.34), WOOD, x + a * w / 2, h / 2, z + b * d / 2); }
      for (const o of [-0.17, 0.17]) { add(t, box(0.22, h, 0.2), WOOD, x + o * w, h / 2, z + a * d / 2); add(t, box(0.2, h, 0.22), WOOD, x + a * w / 2, h / 2, z + o * d); }
      for (const o of [-0.33, 0.33]) { const e = add(t, box(0.16, h * 0.62, 0.14), WOOD, x + o * w, h * 0.72, z + a * d / 2); e.rotation.z = Math.sign(o) * 0.7; }
    }
    for (const y of [h * 0.5, h - 0.15]) add(t, box(w + 0.16, 0.26, d + 0.16), WOOD, x, y, z);
    const side = x > 0 ? -1 : 1, X = x + side * w / 2;
    add(t, box(0.2, 2.3, 1.35), WOOD, X, 1.15, z); add(t, box(0.26, 2, 1.05), 0x2a2228, X, 1, z); add(t, ball(0.07, 6, 5), 0x9aa0a8, X + side * 0.16, 1.05, z + 0.36); add(t, box(0.9, 0.2, 1.7), STONE, X + side * 0.4, 0.1, z); lantern(X + side * 0.35, 2.35, z + 0.95);
    for (const o of [-1, 1]) { const Z = z + o * d * 0.33; add(t, box(0.16, 0.95, 0.85), WINDOW, X, h * 0.73, Z); add(t, box(0.22, 1.1, 0.1), WOOD, X, h * 0.73, Z); add(t, box(0.22, 0.09, 1), WOOD, X, h * 0.73, Z); add(t, box(0.36, 0.12, 1.15), WOOD, X, h * 0.73 - 0.55, Z); for (const e of [-1, 1]) add(t, box(0.1, 1, 0.42), WOOD, X + side * 0.05, h * 0.73, Z + e * 0.66); }
    add(t, box(0.9, 3.4, 0.9), STONE, x - side * w * 0.28, h + 2, z + d * 0.2); add(t, box(1.1, 0.25, 1.1), DARK, x - side * w * 0.28, h + 3.7, z + d * 0.2); smokes.push([x - side * w * 0.28, h + 3.9, z + d * 0.2]);
  };
  house(-20, -20, 8, 7, 4, 0x8a4a34); house(-21, 20, 7, 9, 4.4, 0x7a4032); house(21, 21, 8, 7, 4, 0x8a4a34); house(22, 9.5, 6, 5, 3.4, 0x94543a);
  for (const [x, z, w, d, h, c] of [[-35, -35, 9, 8, 4.4, 0x7a4032], [-36, -19, 7, 9, 4, 0x8a4a34], [-36, 15, 7, 8, 4.2, 0x94543a], [-35, 33, 9, 8, 4.6, 0x8a4a34], [-20, 35, 8, 7, 4, 0x7a4032], [20, 35, 8, 7, 4.2, 0x94543a], [35, 34, 9, 8, 4.4, 0x8a4a34], [36, 17, 7, 8, 4, 0x7a4032], [36, -34, 8, 8, 4.4, 0x94543a], [-20, -36, 8, 7, 4.2, 0x94543a], [12, -36, 8, 6, 3.8, 0x8a4a34]]) house(x, z, w, d, h, c);
  // satıcı tezgâhları. a: önünün baktığı yön. mal(g): tezgâhın üstü
  const stall = (x, z, a, c2, goods, w = 4) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = a; add(g, box(w, 0.95, 1.1), WOOD, 0, 0.48, 0); add(g, box(w + 0.3, 0.12, 1.4), 0x4a3324, 0, 1, 0); const n = Math.round(w / 0.7), m = newMat(c2, {}, 'cloth');
    for (let i = 0; i < n; i++) { const X = (i - (n - 1) / 2) * (w + 0.5) / n, k = i % 2 ? m : 0xefe0c4, q = add(g, box((w + 0.5) / n, 0.07, 3.1), k, X, 3.1, -0.4); q.rotation.x = 0.17; const e = add(g, cyl((w + 0.5) / n / 2, (w + 0.5) / n / 2, 0.05, 10), k, X, 2.74, 1.1); e.rotation.x = 1.57; }
    for (const X of [-1, 1]) for (const Z of [0.95, -1.7]) add(g, cyl(0.08, 0.1, 3.1, 7), WOOD, X * w / 2, 1.5, Z); goods(g); t.add(g); const s = Math.abs(Math.sin(a)) > 0.7; solidBox(x, z, s ? 1.1 : w, s ? w : 1.1, 1.1);
  };
  const ST = 0xaab2ba, GO = 0xd8a440;
  stall(-9, 21, Math.PI / 2, 0xa83a2a, g => { for (let i = 0; i < 5; i++) { const q = add(g, box(0.09, 1.1, 0.03), ST, -1.5 + i * 0.42, 1.13, 0.1); q.rotation.set(1.5, 0, 0.25); add(g, box(0.26, 0.06, 0.06), GO, -1.5 + i * 0.42, 1.12, 0.62); } add(g, box(3.4, 0.1, 0.1), WOOD, 0, 2.2, -1.6); for (let i = 0; i < 6; i++) { add(g, box(0.08, 1.2, 0.03), ST, -1.4 + i * 0.55, 1.6, -1.55); add(g, box(0.3, 0.06, 0.06), i % 2 ? GO : IRON, -1.4 + i * 0.55, 2.1, -1.55); } const b = add(g, new THREE.TorusGeometry(0.55, 0.04, 6, 16, 3.4), WOOD, 1.2, 1.2, 0.1); b.rotation.set(1.4, 0, 0.2); });
  stall(9, 21, -Math.PI / 2, 0x2f6a8a, g => { for (const [X, c] of [[-1.3, ST], [0, 0x9a6c3e], [1.3, 0xc4b792]]) { add(g, cyl(0.3, 0.22, 0.6, 12), c, X, 1.36, 0); for (const s of [-1, 1]) add(g, ball(0.14, 9, 7), c, X + s * 0.3, 1.6, 0); add(g, cyl(0.05, 0.05, 0.3, 7), WOOD, X, 1.75, 0); add(g, new THREE.SphereGeometry(0.19, 12, 7, 0, 6.3, 0, 1.6), c, X, 1.85, 0); } for (let i = 0; i < 4; i++) { const q = add(g, cyl(0.42, 0.42, 0.07, 16), i % 2 ? awnMat : IRON, -1.4 + i * 0.95, 1.7, -1.6); q.rotation.x = 1.57; add(g, ball(0.12, 8, 6), GO, -1.4 + i * 0.95, 1.7, -1.55); } });
  stall(9, 31, -Math.PI / 2, 0x7a4a9a, g => { [0xff5a5a, 0x5ac8ff, 0x8af05a, 0xffc85a, 0xd07aff].forEach((c, i) => { const X = -1.4 + i * 0.7; add(g, box(0.5, 0.12, 0.5), 0x3a2030, X, 1.12, 0); add(g, new THREE.OctahedronGeometry(0.13), newMat(c, { emissive: c, emissiveIntensity: 0.5 }, 'skin'), X, 1.36, 0); const r = add(g, new THREE.TorusGeometry(0.11, 0.025, 6, 14), GO, X, 1.24, 0.42); r.rotation.x = 1.2; }); });
  { // terbiyecinin ağılı
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; if (i === 0 || i === 1) continue; const x = -13 + Math.cos(a) * 4, z = 31 + Math.sin(a) * 3.4; add(t, cyl(0.09, 0.11, 1.3, 7), WOOD, x, 0.65, z); const b = i / 9 * 6.28 + 0.35, q = add(t, box(0.1, 0.13, 2.9), WOOD, -13 + Math.cos(b) * 3.85, 0.95, 31 + Math.sin(b) * 3.25); q.rotation.y = -b; const e = add(t, box(0.1, 0.13, 2.9), WOOD, -13 + Math.cos(b) * 3.85, 0.5, 31 + Math.sin(b) * 3.25); e.rotation.y = -b; }
    add(t, box(1.7, 1.2, 1.5), 0x7a5436, -15, 0.6, 31.5); add(t, gable(2.1, 0.9, 2), 0x8a4a34, -15, 1.2, 31.5); add(t, box(0.05, 0.8, 0.7), 0x2a2228, -14.12, 0.45, 31.5); solidBox(-15, 31.5, 1.7, 1.5, 2); add(t, cyl(0.35, 0.28, 0.18, 12), 0x8a5430, -12, 0.09, 32.6);
  }
  // pazar meydanı
  stall(30, -6.6, 0, 0xc8842a, g => { [0xc8443a, 0x4a9a8a, 0xe0a030, 0x6a7ac8].forEach((c, i) => { const q = add(g, cyl(0.17, 0.17, 0.9, 10), newMat(c, {}, 'cloth'), -1.8 + i * 0.5, 1.22, 0); q.rotation.z = 1.57; q.rotation.y = 1.57; }); add(g, box(0.9, 0.5, 0.6), 0x7a5436, 1.4, 1.3, 0); add(g, box(0.94, 0.08, 0.64), GO, 1.4, 1.5, 0); }, 5);
  stall(37.5, -6.6, 0, 0x3a8a5a, g => { for (let i = 0; i < 7; i++) add(g, ball(0.16, 9, 7), newMat([0xd84a2a, 0xe8b03a, 0x7aa83a][i % 3], {}, 'skin'), -1.2 + i * 0.4, 1.2, (i % 2) * 0.3 - 0.1); }, 4);
  for (const s of [-1, 1]) flag(t, 30 + s * 4.4, 0, -3.6, nationMat, 0.8);
  // iç kale
  add(t, box(11, 9, 9), STONE, 19.5, 4.5, -20); add(t, box(11.4, 1, 9.4), DARK, 19.5, 0.5, -20); solidBox(19.5, -20, 11, 9, 9); add(t, box(12, 0.8, 10), DARK, 19.5, 9.1, -20);
  for (let i = 0; i < 6; i++) for (const q of [-1, 1]) add(t, box(1, 1, 0.8), STONE, 14.5 + i * 2, 9.9, -20 + q * 4.6);
  add(t, box(3, 3.8, 0.4), WOOD, 19.5, 1.9, -15.45); add(t, box(2.4, 3.3, 0.5), 0x2a2228, 19.5, 1.65, -15.42); for (const o of [-2.6, 2.6]) { add(t, box(0.6, 1.6, 0.2), WINDOW, 19.5 + o, 6, -15.45); add(t, box(1.1, 3.4, 0.06), awnMat, 19.5 + o * 0.62, 6.4, -15.3); lantern(19.5 + o * 0.7, 2.9, -15.2); }
  tower(14, -15.5, 12, 1.5); tower(25, -15.5, 12, 1.5); flag(t, 19.5, 9.5, -20, nationMat, 1.4);
  // meydan
  add(t, cyl(2.5, 2.8, 0.3, 16), DARK, 0, 0.15, 0); add(t, cyl(2.1, 2.3, 0.8, 16), STONE, 0, 0.6, 0); add(t, cyl(1.5, 1.6, 0.4, 16), DARK, 0, 1.15, 0); add(t, cyl(0.55, 0.8, 1.6, 8), STONE, 0, 2, 0); add(t, cyl(0.8, 0.6, 0.3, 8), DARK, 0, 2.8, 0); solidCircle(0, 0, 2.5, 3); flag(t, 0, 2.8, 0, nationMat, 1.3);
  // demirci
  const rf = add(t, gable(6, 1.7, 5.4), 0x7a4032, -13.5, 3.2, -8); rf.rotation.y = 0; for (const a of [-2.4, 2.4]) for (const b of [-1.9, 1.9]) { add(t, box(0.26, 3.3, 0.26), WOOD, -13.5 + a, 1.6, -8 + b); add(t, box(0.42, 0.4, 0.42), STONE, -13.5 + a, 0.2, -8 + b); }
  add(t, cyl(0.36, 0.42, 0.62, 10), WOOD, -12, 0.31, -8); add(t, box(0.4, 0.2, 0.3), IRON, -12, 0.7, -8); add(t, box(0.9, 0.24, 0.42), IRON, -12, 0.92, -8); const horn = add(t, cone(0.13, 0.5, 8), IRON, -11.35, 0.95, -8); horn.rotation.z = -1.57; solidCircle(-12, -8, 0.6, 1.2);
  add(t, box(2, 1.1, 2), DARK, -15, 0.55, -8.5); add(t, box(2.2, 0.2, 2.2), STONE, -15, 1.15, -8.5); add(t, box(1.3, 2.6, 0.6), DARK, -15, 2.4, -9.4); add(t, box(1, 3, 0.7), STONE, -15, 4.6, -9.4); solidBox(-15, -8.5, 2, 2, 1.5); smokes.push([-15, 6.3, -9.4]);
  add(t, box(2.2, 0.12, 0.5), WOOD, -13, 1.6, -10); for (let i = 0; i < 5; i++) { add(t, box(0.07, 1.1, 0.03), 0x9aa0a8, -13.8 + i * 0.4, 1.15, -9.75); add(t, box(0.24, 0.05, 0.05), WOOD, -13.8 + i * 0.4, 1.7, -9.75); }
  // iksirci tezgâhı
  add(t, box(3.6, 0.95, 1.1), WOOD, 12.6, 0.48, -7); add(t, box(3.9, 0.12, 1.4), 0x4a3324, 12.6, 1, -7); solidBox(12.6, -7, 3.6, 1.1, 1.1);
  for (let i = 0; i < 6; i++) { const a = add(t, box(0.72, 0.07, 3), i % 2 ? awnMat : 0xefe0c4, 10.8 + i * 0.72, 3.05, -7.3); a.rotation.x = 0.17; const b = add(t, cyl(0.36, 0.36, 0.05, 10), i % 2 ? awnMat : 0xefe0c4, 10.8 + i * 0.72, 2.72, -5.85); b.rotation.x = 1.57; }
  for (const a of [-1.9, 1.9]) for (const b of [-6.1, -8.7]) add(t, cyl(0.08, 0.1, 3.1, 7), WOOD, 12.6 + a, 1.5, b);
  [0xe04040, 0x4a86ff, 0xe04040, 0x62d04a, 0x4a86ff, 0xc060ff].forEach((c, i) => { const x = 11.2 + i * 0.54, m = newMat(c, { emissive: c, emissiveIntensity: 0.5 }, 'skin'); add(t, ball(0.13, 9, 7), m, x, 1.2, -7); add(t, cyl(0.045, 0.06, 0.16, 7), m, x, 1.38, -7); add(t, cyl(0.05, 0.05, 0.07, 7), WOOD, x, 1.48, -7); });
  // öteberi: fıçı, sandık, saman, çit
  const barrel = (x, z, s = 1) => { add(t, cyl(0.34 * s, 0.34 * s, 0.95 * s, 12), WOOD, x, 0.48 * s, z); add(t, cyl(0.41 * s, 0.41 * s, 0.4 * s, 12), WOOD, x, 0.48 * s, z); for (const y of [0.2, 0.76]) add(t, cyl(0.38 * s, 0.38 * s, 0.07 * s, 12), IRON, x, y * s, z); solidCircle(x, z, 0.45 * s, 1); };
  const crate = (x, z, s, a = 0) => { const g = new THREE.Group(); g.position.set(x, s / 2, z); g.rotation.y = a; add(g, box(s, s, s), 0x7a5436); for (const q of [-1, 1]) for (const e of [-1, 1]) { add(g, box(s * 1.06, s * 0.13, s * 1.06), WOOD, 0, q * s * 0.44, 0); add(g, box(s * 0.13, s, s * 0.13), WOOD, q * s * 0.47, 0, e * s * 0.47); } t.add(g); solidCircle(x, z, s * 0.6, s); };
  barrel(-16.8, -6.2); barrel(-17.5, -7); barrel(-16, -16.2); barrel(17.6, 6.6); barrel(16.9, 7.3, 0.85); barrel(15.4, -7.2); barrel(8, -28); crate(-15.4, 17, 1.1, 0.3); crate(-15.6, 15.6, 0.8, 0.8); crate(16, 17.6, 1.2, 0.2); crate(9.6, -8.4, 0.8, 0.5); crate(-8, -27.7, 1.1, 0.1); crate(27.5, 15.5, 1.1, 0.4);
  const HAY = newMat(0xc9a040, {}, 'leaf'); for (const [x, z, a] of [[-26, 10, 0.3], [-26.4, 12, 1.2], [-25, 11.2, 0.8]]) { const h = add(t, cyl(0.75, 0.75, 1.2, 14), HAY, x, 0.72, z); h.rotation.set(1.57, 0, a); solidCircle(x, z, 0.8, 1.4); }
  bakeStatic(t); scene.add(t);
  fire(-15, -8.4, 0.75, 1.15, false);
  for (const [x, z] of [[-6, 9], [7, 9]]) { fire(x, z, 1); solidCircle(x, z, 0.75, 1); }
}

// ---- bitki örtüsü ve bölge süsleri ----
// 60 m'lik karolara böler: görünmeyen ya da uzak karo hiç çizilmez.
const chunks = [];
// low verilirse 62 m'den uzaktaki karolar sade modelle çizilir.
function instanced(geo, material, list, cast = true, far = 190, low = null) {
  const by = {}, o = new THREE.Object3D(), c = new THREE.Color(), S = far < 120 ? 40 : 52;
  for (const e of list) { const k = Math.floor(e.x / S) + ',' + Math.floor(e.z / S); (by[k] = by[k] || []).push(e); }
  for (const k in by) {
    const l = by[k], mid = l.reduce((s, e) => s.add(new V3(e.x, e.y, e.z)), new V3()).divideScalar(l.length), r = Math.max(...l.map(e => Math.hypot(e.x - mid.x, e.y - mid.y, e.z - mid.z))) + 6;
    const make = src => {
      const g = new THREE.BufferGeometry(); for (const a in src.attributes) g.setAttribute(a, src.attributes[a]); g.boundingSphere = new THREE.Sphere(mid, r);
      const m = new THREE.InstancedMesh(g, material, l.length);
      l.forEach((e, i) => { o.position.set(e.x, e.y, e.z); o.rotation.set(e.rx || 0, e.ry || 0, e.rz || 0); o.scale.set(e.s, e.sy || e.s, e.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(e.c)); });
      m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m;
    };
    chunks.push({ m: make(geo), lo: low && make(low), x: mid.x, z: mid.z, r, far });
  }
}
const VC = { vertexColors: true };
function jag(r, h, n, seed) { // sarkık dallı çam katmanı
  const g = new THREE.ConeGeometry(r, h, n * 2, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), R = Math.hypot(x, z); if (R < 0.01) continue; const a = Math.round((Math.atan2(z, x) + 6.2832) / 6.2832 * n * 2) % (n * 2), k = a % 2 ? 0.66 : 0.95 + hash(a, seed) * 0.22, t = R / r; p.setXYZ(i, x * lerp(1, k, t), p.getY(i) - (a % 2 ? 0 : 0.28 * t * r / 2) - (t > 0.8 ? hash(a, seed + 2) * 0.12 : 0), z * lerp(1, k, t)); }
  return g;
}
function lump(r, seed, d = 1) { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.8 + 0.4 * hash(Math.round(x * 50) + seed, Math.round(y * 50) * 3 + Math.round(z * 50) * 7); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }
{
  const pines = [], oaks = [], dead = [], rocks = [], flowers = [], bushes = [];
  let s = 1 + MAP.seed * 20011; const SPAN = (RIM + 18) * 2, R = () => hash(s++, 7.3);
  const free = (x, z, m) => (PK || Math.max(Math.abs(x), Math.abs(z)) > TOWN + 6) && CAMPS.every(q => Math.hypot(x - q.x, z - q.z) > q.r + 5) && !onRoad(x, z) && LAIRS.every(q => Math.hypot(x - q.x, z - q.z) > 24) && Math.hypot(x, z) < RIM + 33 && cellAt(x, z).every(c => Math.hypot(c.x - x, c.z - z) > m);
  const zoneAt = (x, z) => ZONES.find(q => Math.hypot(x - q.x, z - q.z) < q.r * 1.15);
  for (let i = 0; i < 2600 && pines.length + oaks.length + dead.length < 760; i++) {
    const wood = ZF && i < 230, snow = ZI && i >= 230 && i < 330, bog = ZB && i >= 330 && i < 420, x = wood ? ZF.x + (R() - 0.5) * 110 : snow ? ZI.x + (R() - 0.5) * 130 : bog ? ZB.x + (R() - 0.5) * 125 : (R() - 0.5) * SPAN, z = wood ? ZF.z + (R() - 0.5) * 110 : snow ? ZI.z + (R() - 0.5) * 130 : bog ? ZB.z + (R() - 0.5) * 125 : (R() - 0.5) * SPAN;
    const q = zoneAt(x, z)?.id;
    if (!free(x, z, 3.4) || q === 'col' || (!wood && !snow && !bog && q && q !== ZF?.id && R() < 0.85)) continue;
    const e = { x, y: groundY(x, z) - 0.1, z, s: 0.8 + R() * 0.75, ry: R() * 6, ice: q === 'buz' };
    (PK && R() < 0.8 || ['mezar', 'sinir', 'yanar', 'harabe', 'bataklik', 'karakol', 'meydan'].includes(q) ? dead : q !== 'buz' && !wood && R() < 0.45 ? oaks : pines).push(e); solidCircle(x, z, 0.42 * e.s, 5);
  }
  const bark = newMat(0xffffff, VC, 'wood'), leaf = newMat(0xffffff, VC, 'leaf', 'WIND');
  const col = (a, seed) => (e, i) => ({ ...e, c: e.ice ? (i % 3 ? 0xc4d6e2 : 0x9ab8c8) : a[Math.floor(hash(i, seed) * a.length)] });
  const roots = (r, n = 4) => Array.from({ length: n }, (_, i) => ({ g: cone(r * 0.55, r * 3.4, 5), p: [Math.cos(i * 6.28 / n) * r * 0.9, 0.12, Math.sin(i * 6.28 / n) * r * 0.9], r: [Math.sin(i * 6.28 / n) * 0.75, 0, -Math.cos(i * 6.28 / n) * -0.75] }));
  instanced(bake([{ g: cyl(0.1, 0.34, 6, 8), p: [0, 3, 0] }, ...roots(0.34)]), bark, pines.map(e => ({ ...e, c: 0x6a4732 })), true, 190, bake([{ g: cyl(0.12, 0.36, 3, 5, true), p: [0, 1.5, 0] }]));
  instanced(bake([0, 1, 2, 3, 4, 5].map(k => { const r = 2.15 - k * 0.33, y = 1.75 + k * 0.95, h = 1.75 - k * 0.08; return { g: jag(r, h, 7, k), p: [0, y + h / 2 - 0.4, 0], r: [0, k * 0.7, 0], f: (x, yy, z) => (0.5 + 0.62 * Math.min(1, Math.hypot(x, z) / r)) * (0.78 + k * 0.07) }; })), leaf, pines.map(col(MAP.leaf || [0x3f6a3a, 0x4c7a3a, 0x37603c, 0x5f8038, 0x4c7a3a, 0xb0702c], 3)), true, 190,
    bake([0, 1, 2, 3].map(k => { const r = 2.1 - k * 0.5, h = 2.3 - k * 0.12; return { g: new THREE.ConeGeometry(r, h, 7, 1, true), p: [0, 2.1 + k * 1.42 + h / 2 - 0.6, 0], r: [0, k * 0.7, 0], f: (x, yy, z) => (0.5 + 0.55 * Math.min(1, Math.hypot(x, z) / r)) * (0.78 + k * 0.1) }; })));
  instanced(bake([{ g: cyl(0.17, 0.36, 2.9, 8), p: [0, 1.4, 0] }, { g: cyl(0.07, 0.14, 1.7, 6), p: [0.45, 3, 0.1], r: [0, 0, -0.7] }, { g: cyl(0.06, 0.13, 1.6, 6), p: [-0.4, 2.9, -0.2], r: [0.3, 0, 0.75] }, ...roots(0.36, 5)]), bark, oaks.map(e => ({ ...e, c: 0x7a5c48 })), true, 190, bake([{ g: cyl(0.18, 0.38, 3, 5, true), p: [0, 1.5, 0] }]));
  instanced(bake([[0, 4.5, 0, 1.55], [1.2, 3.7, 0.3, 1.1], [-1.15, 3.6, -0.3, 1.15], [0.2, 3.7, 1.15, 1.05], [-0.1, 3.8, -1.2, 1.1], [0.6, 5.2, -0.5, 0.9]].map(([x, y, z, r], k) => ({ g: lump(r, k + 1), p: [x, y, z], s: [1, 0.85, 1], f: (a, b) => 0.45 + 0.65 * smooth(2.6, 5.6, b) }))), leaf, oaks.map(col(MAP.leaf || [0xa8a03a, 0xc98a34, 0x8a9a3c, 0xd0702e, 0x7a963e], 5)), true, 190, bake([[0, 4.5, 0, 1.55], [1.2, 3.7, 0.3, 1.1], [-1.15, 3.6, -0.3, 1.15], [0.2, 3.7, 1.15, 1.05], [-0.1, 3.8, -1.2, 1.1], [0.6, 5.2, -0.5, 0.9]].map(([x, y, z, r], k) => ({ g: lump(r * 1.12, k + 1, 0), p: [x, y, z], s: [1, 0.85, 1], f: (a, b) => 0.45 + 0.65 * smooth(2.6, 5.6, b) }))));
  const db = [{ g: cyl(0.12, 0.36, 4.2, 7), p: [0, 2, 0] }, ...roots(0.34)]; [[0.7, 2.6, 0.9, 1.9], [-0.7, 3, -1, 1.7], [0.2, 3.6, 0.55, 1.5], [-0.3, 2.3, -0.7, 1.2], [0.4, 3.9, -0.4, 1.1]].forEach(([x, y, a, l], i) => { db.push({ g: cyl(0.025, 0.1, l, 5), p: [Math.sin(a) * l / 2, y + Math.cos(a) * l / 2, (i % 2 ? 1 : -1) * 0.12], r: [(i % 2 ? 1 : -1) * 0.3, 0, -a] }, { g: cyl(0.01, 0.04, l * 0.6, 4), p: [Math.sin(a) * l * 0.95, y + Math.cos(a) * l * 0.8 + 0.25, (i % 2 ? 1 : -1) * 0.25], r: [0, 0, -a * 0.35] }); });
  instanced(bake(db), bark, dead.map(e => ({ ...e, c: 0x5d4f48 })));

  for (let i = 0; i < 820; i++) {
    const x = (R() - 0.5) * SPAN, z = (R() - 0.5) * SPAN, e = { x, z, s: 0.35 + R() * R() * 2, ry: R() * 6, rx: R() };
    if (!free(x, z, e.s + 1.5)) continue;
    e.y = groundY(x, z) + e.s * 0.15; { const q = zoneAt(x, z)?.id; e.c = q === 'col' ? 0xc8945a : q === 'yanar' ? 0x4a3a36 : q === 'buz' ? 0xb8ccd8 : q === 'bataklik' ? 0x5a6048 : pick([0x9c9088, 0x8a7f77, 0xab9c8c]); } rocks.push(e); if (e.s > 0.7) solidCircle(x, z, e.s * 0.85, e.s);
  }
  instanced(bake([{ g: lump(1, 3), s: [1.1, 0.85, 1] }, { g: lump(0.45, 8), p: [0.95, -0.3, 0.4] }]), newMat(0xffffff, VC, 'rock'), rocks, true, 95, bake([{ g: lump(1, 3, 0), s: [1.15, 0.9, 1.05] }]));
  for (let i = 0; i < 1000; i++) { const x = (R() - 0.5) * SPAN, z = (R() - 0.5) * SPAN, q = zoneAt(x, z)?.id; if (!free(x, z, 1.6) || ['mezar', 'sinir', 'col', 'buz', 'yanar', 'harabe', 'karakol', 'meydan', 'kan'].includes(q)) continue; bushes.push({ x, y: groundY(x, z) + 0.15, z, s: 0.55 + R() * 0.7, ry: R() * 6 }); }
  instanced(bake([[0, 0.3, 0, 0.7], [0.55, 0.15, 0.2, 0.5], [-0.45, 0.2, 0.35, 0.55], [0.1, 0.15, -0.5, 0.5]].map(([x, y, z, r], k) => ({ g: lump(r, k + 11), p: [x, y, z], f: (a, b) => 0.45 + 0.7 * smooth(-0.3, 0.9, b) }))), newMat(0xffffff, VC, 'leaf'), bushes.map(col(MAP.leaf || [0x5a7a34, 0x6f8a38, 0x8a8a38, 0x4c6c34], 9)), true, 65, bake([[0, 0.3, 0, 0.8], [0.45, 0.15, 0.2, 0.55]].map(([x, y, z, r], k) => ({ g: lump(r, k + 11, 0), p: [x, y, z], f: (a, b) => 0.45 + 0.7 * smooth(-0.3, 0.9, b) }))));
  for (let i = 0; i < (PK ? 0 : 3600); i++) {
    const a = R() * 6.28, r = TOWN + 3 + R() * 150, x = Math.cos(a) * r, z = Math.sin(a) * r, q = zoneAt(x, z)?.id;
    if (Math.max(Math.abs(x), Math.abs(z)) < TOWN + 3 || onRoad(x, z) || ['mezar', 'magara', 'sinir', 'karakol'].includes(q) || (q !== 'cayir' && noise(x / 10, z / 10) < 0.6)) continue;
    flowers.push({ x, y: groundY(x, z), z, s: 0.8 + R() * 0.7, ry: R() * 6, c: [0xffd23f, 0xff7f66, 0xfff2e0, 0xb58cff, 0xff5f7a][Math.floor(noise(x / 14 + 3, z / 14) * 5.99) % 5] });
  }
  const petals = []; for (let i = 0; i < 5; i++) petals.push({ g: ball(0.05, 5, 3), p: [Math.cos(i * 1.257) * 0.055, 0.47, Math.sin(i * 1.257) * 0.055], s: [1, 0.35, 1] });
  instanced(bake(petals), newMat(0xffffff, { ...VC, emissive: 0x332a22 }, 'skin'), flowers, false, 25);
  instanced(bake([{ g: cyl(0.008, 0.014, 0.46, 4), p: [0, 0.23, 0] }, { g: ball(0.034, 5, 4), c: 0xffb020, p: [0, 0.485, 0] }]), newMat(0xffffff, VC, 'skin'), flowers.map(e => ({ ...e, c: 0x86a848 })), false, 25);

  const deco = new THREE.Group(), GRAVE = 0x8d877c;
  if (zAt('mezar')) for (let i = 0; i < 52; i++) {
    const a = R() * 6.28, r = 7 + R() * 34, x = 108 + Math.cos(a) * r, z = 5 + Math.sin(a) * r;
    if (!free(x, z, 1.8)) continue;
    const g = new THREE.Group(); g.position.set(x, groundY(x, z), z); g.rotation.set((R() - 0.5) * 0.28, R() * 0.6, (R() - 0.5) * 0.28);
    if (i % 3) { add(g, box(0.92, 1, 0.24), GRAVE, 0, 0.5, 0); const c = add(g, cyl(0.46, 0.46, 0.24, 14), GRAVE, 0, 1, 0); c.rotation.x = 1.57; add(g, box(0.5, 0.06, 0.28), 0x5f5650, 0, 0.95, 0); add(g, box(0.06, 0.4, 0.28), 0x5f5650, 0, 0.9, 0); }
    else { add(g, box(0.24, 1.9, 0.24), GRAVE, 0, 0.85, 0); add(g, box(0.98, 0.24, 0.24), GRAVE, 0, 1.25, 0); const c = add(g, new THREE.TorusGeometry(0.3, 0.05, 5, 12), GRAVE, 0, 1.25, 0); }
    add(g, box(1.15, 0.2, 0.5), GRAVE, 0, 0.05, 0); if (i % 4 === 0) { const d = add(g, lump(0.7, i), 0x5f5650, 0, -0.1, 1.1); d.scale.set(0.8, 0.35, 1.4); }
    deco.add(g); solidCircle(x, z, 0.45, 1.2);
  }
  if (zAt('mezar')) { // türbe
    const y = groundY(124, -10), S = 0x7f7a72; add(deco, box(8, 5, 7), S, 124, y + 2, -10); add(deco, box(9, 0.7, 8), S, 124, y + 0.1, -10); add(deco, box(8.8, 0.5, 7.8), S, 124, y + 4.6, -10); add(deco, gable(9.2, 2.6, 8.4), 0x5a5560, 124, y + 4.8, -10);
    for (const o of [-1, 1]) for (const q of [0.38, 1]) add(deco, cyl(0.3, 0.36, 4.4, 10), S, 119.6, y + 2.3, -10 + o * q * 3); add(deco, box(0.3, 3, 1.8), 0x2a2228, 119.95, y + 1.6, -10); solidBox(124, -10, 8.8, 7, 7);
    for (const o of [-1.7, 1.7]) fire(118.6, -10 + o, 0.45, 1.3, false); for (const o of [-1.7, 1.7]) { add(deco, cyl(0.24, 0.14, 0.3, 8), 0x3b3a40, 118.6, groundY(118.6, -10 + o) + 1.2, -10 + o); add(deco, cyl(0.06, 0.1, 1.3, 6), 0x3b3a40, 118.6, groundY(118.6, -10 + o) + 0.6, -10 + o); }
  }
  // goblin çadırları
  const HIDE = newMat(0x9a7248, {}, 'cloth');
  if (zAt('orman')) for (const [x, z] of [[-112, 0], [-120, 12], [-100, 16], [-124, -10], [-96, -14]]) {
    const y = groundY(x, z), a = Math.atan2(-109 - x, 8 - z); add(deco, cone(2.5, 3.6, 9), HIDE, x, y + 1.6, z);
    for (let i = 0; i < 5; i++) { const p = add(deco, cyl(0.05, 0.07, 1.6, 5), 0x4a3324, x + Math.cos(i * 1.26) * 0.16, y + 3.7, z + Math.sin(i * 1.26) * 0.16); p.rotation.set(Math.sin(i * 1.26) * 0.35, 0, -Math.cos(i * 1.26) * 0.35); }
    const d = add(deco, cone(0.75, 2, 3), 0x2a2228, x + Math.sin(a) * 1.55, y + 0.9, z + Math.cos(a) * 1.55); d.rotation.set(-0.5 * Math.cos(a), a, 0.5 * Math.sin(a)); solidCircle(x, z, 2, 3);
    const px = x + Math.cos(a) * 2.8, pz = z - Math.sin(a) * 2.8, py = groundY(px, pz); add(deco, cyl(0.05, 0.07, 2.2, 6), 0x4a3324, px, py + 1.1, pz); add(deco, ball(0.2, 8, 6), 0xd9d2bd, px, py + 2.25, pz);
  }
  if (zAt('orman')) fire(-109, 8, 1.4); const BORDER = zAt('sinir') || zAt('karakol');
  // sınır: düşman sancakları ve kazıklar
  if (BORDER) for (const [x, z] of [[-14, -78], [14, -78], [-24, -104], [22, -108], [-8, -128], [9, -128]]) { flag(deco, x, groundY(x, z), z, enemyMat, 1.2); solidCircle(x, z, 0.25, 5); }
  if (BORDER) for (let i = 0; i < 26; i++) {
    const x = (i - 12.5) * 2.6; if (Math.abs(x) < 6) continue;
    const z = -72 + Math.sin(i) * 0.8, y = groundY(x, z); for (const o of [-0.7, 0, 0.7]) { const m = add(deco, cone(0.17, 3 + hash(i, o), 7), 0x5a3c28, x + o, y + 1.1, z + hash(o, i) * 0.4); m.rotation.x = 0.45 + hash(i, o + 4) * 0.2; } const b = add(deco, cyl(0.09, 0.09, 2.7, 6), 0x4a3324, x, y + 0.9, z + 0.1); b.rotation.z = 1.57; solidCircle(x, z, 0.4, 2);
  }
  if (BORDER) { fire(-14, -96, 1.3); fire(16, -92, 1.3); }
  // çukur: rünlü dikilitaşlar
  const RUNE = new THREE.MeshBasicMaterial({ color: 0xff7a34 });
  if (zAt('magara')) for (let i = 0; i < 14; i++) {
    const a = i / 14 * 6.28 + 0.22; if (Math.sin(a) > 0.93) continue;
    const x = Math.cos(a) * 20, z = -162 + Math.sin(a) * 20, h = 5 + hash(i, 3) * 4, g = new THREE.Group(); g.position.set(x, groundY(x, z) + h / 2 - 0.6, z); g.rotation.set(0.05, -a, (hash(i, 9) - 0.5) * 0.25);
    add(g, cyl(0.75, 1.15, h, 6), 0x5f5650); const c = add(g, lump(0.8, i), 0x5f5650, 0, -h / 2 + 0.5, 0.7); c.scale.y = 0.6;
    for (let k = 0; k < 3; k++) { const r = add(g, box(0.05, 0.5, 0.1), RUNE, -0.98 + k * 0.045, -0.3 + k * 0.75, 0); r.rotation.x = k - 1; add(g, box(0.05, 0.1, 0.34), RUNE, -0.98 + k * 0.045, -0.2 + k * 0.75, 0); }
    deco.add(g); solidCircle(x, z, 1.1, h);
  }
  // ---- yeni bölgeler ----
  const spot = (q, n, m, f, k = 0.95) => { if (!q) return; for (let i = 0, c = 0; i < n * 6 && c < n; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * q.r * k, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r; if (free(x, z, m)) { f(x, groundY(x, z), z, c); c++; } } };
  const pool = (q, y, m) => { if (!q) return; const e = new THREE.Mesh(new THREE.CircleGeometry(q.r * 1.15, 40).rotateX(-Math.PI / 2), m); e.position.set(q.x, y, q.z); e.receiveShadow = true; scene.add(e); };
  pool(ZB, -1.55, newMat(0x2c3a26, { transparent: true, opacity: 0.86, shininess: 120, specular: 0x8aa07a, flatShading: false }, 'skin')); pool(ZY, -1.75, newMat(0x3a1206, { emissive: 0xd8300a, emissiveIntensity: 0.75, flatShading: false }, 'rock'));
  if (ZB) { const cap = [], stem = []; spot(ZB, 70, 1, (x, y, z) => { if (y < -1.5) return; const s = 0.5 + R() * 1.1; stem.push({ x, y, z, s, ry: R() * 6, c: 0xc8bfa4 }); cap.push({ x, y, z, s, ry: R() * 6, c: R() < 0.5 ? 0x8a3a5a : 0x5a8a4a }); }); instanced(bake([{ g: cyl(0.07, 0.11, 0.6, 7), p: [0, 0.3, 0] }]), newMat(0xffffff, VC, 'skin'), stem, false, 60); instanced(bake([{ g: new THREE.SphereGeometry(0.36, 10, 6, 0, 6.3, 0, 1.6), p: [0, 0.52, 0], s: [1, 0.75, 1] }]), newMat(0xffffff, { ...VC, emissive: 0x2a3a1a }, 'skin'), cap, true, 60); }
  if (ZC) { const cac = []; spot(ZC, 46, 2.4, (x, y, z) => { const s = 0.7 + R() * 0.7; cac.push({ x, y, z, s, ry: R() * 6, c: 0x6a8a48 }); solidCircle(x, z, 0.35 * s, 3); }, 1.15); instanced(bake([{ g: cyl(0.26, 0.32, 3, 9), p: [0, 1.5, 0] }, { g: ball(0.27, 9, 6), p: [0, 3, 0] }, { g: cyl(0.16, 0.17, 0.8, 8), p: [0.5, 1.5, 0], r: [0, 0, 1.57] }, { g: cyl(0.15, 0.17, 1, 8), p: [0.85, 1.95, 0] }, { g: ball(0.16, 8, 6), p: [0.85, 2.45, 0] }, { g: cyl(0.15, 0.16, 0.7, 8), p: [-0.45, 1.9, 0], r: [0, 0, 1.57] }, { g: cyl(0.14, 0.16, 0.7, 8), p: [-0.75, 2.2, 0] }, { g: ball(0.15, 8, 6), p: [-0.75, 2.55, 0] }]), newMat(0xffffff, VC, 'leaf'), cac, true, 150); }
  spot(ZC, 5, 4, (x, y, z) => { const a = R() * 6; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const q = add(deco, new THREE.TorusGeometry(1.1 - i * 0.1, 0.07, 5, 9, 1.7), 0xd9d2bd, x + Math.sin(a) * i * 0.7, y - 0.1, z + Math.cos(a) * i * 0.7); q.rotation.set(0, a, s > 0 ? 0.1 : 1.35); } solidCircle(x, z, 0.6, 1.5); });
  const ICE = new THREE.MeshPhongMaterial({ color: 0x9ad4f0, emissive: 0x1c4a70, specular: 0xffffff, shininess: 100, transparent: true, opacity: 0.88, flatShading: true }), spike = (x, y, z, h, m, tilt = 0.35) => { const q = add(deco, cone(h * 0.17, h, 5), m, x, y + h * 0.4, z); q.rotation.set((R() - 0.5) * tilt * 2, R() * 6, (R() - 0.5) * tilt * 2); };
  spot(ZI, 26, 3, (x, y, z) => { for (let i = 0; i < 4; i++) spike(x + (R() - 0.5) * 1.6, y, z + (R() - 0.5) * 1.6, 1.4 + R() * 2.8, ICE); solidCircle(x, z, 0.8, 3); });
  const COAL = newMat(0x2e2422, {}, 'rock'); spot(ZY, 24, 3, (x, y, z) => { for (let i = 0; i < 3; i++) spike(x + (R() - 0.5) * 1.4, y - 0.2, z + (R() - 0.5) * 1.4, 2 + R() * 3.6, COAL, 0.25); solidCircle(x, z, 0.8, 4); }); if (ZY) for (const [a, r] of [[0.6, 20], [2.4, 26], [4.4, 22]]) fire(ZY.x + Math.cos(a) * r, ZY.z + Math.sin(a) * r, 1.5, 0, false);
  if (ZH) { // kayıp tapınak: sütunlar, yıkık duvarlar, mor ateşler
    const S = 0x8d877c; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28 + 0.17, r = 33, x = ZH.x + Math.cos(a) * r, z = ZH.z + Math.sin(a) * r; if (onRoad(x, z)) continue; const y = groundY(x, z), h = i % 3 === 1 ? 2.2 + R() * 1.5 : 6.5; add(deco, box(2, 0.5, 2), S, x, y + 0.2, z); add(deco, cyl(0.6, 0.72, h, 12), S, x, y + h / 2 + 0.4, z); if (h > 5) { add(deco, box(1.9, 0.5, 1.9), S, x, y + h + 0.6, z); } else { const q = add(deco, cyl(0.55, 0.6, 2.4, 12), S, x + 1.8, y + 0.5, z + 0.8); q.rotation.set(1.57, 0, R() * 3); } solidCircle(x, z, 0.95, h); }
    spot(ZH, 14, 3.5, (x, y, z, i) => { const w = 3 + R() * 3, h = 1.2 + R() * 2.2, q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = i % 2 ? 0 : 1.57; add(q, box(w, h, 0.8), 0x7f7a72, 0, h / 2 - 0.2, 0); add(q, box(w * 0.5, h * 0.5, 0.8), 0x7f7a72, -w * 0.2, h + h * 0.2, 0); deco.add(q); solidCircle(x, z, w * 0.36, h); }, 0.8);
  }
  spot(ZV, 5, 4, (x, y, z) => { add(deco, cone(2.3, 3.2, 7), HIDE, x, y + 1.4, z); add(deco, cyl(0.05, 0.05, 1.2, 5), 0x4a3324, x, y + 3.4, z); solidCircle(x, z, 1.8, 3); }, 0.7); if (ZV) { fire(ZV.x + 6, ZV.z + 12, 1.3); fire(ZV.x - 14, ZV.z - 12, 1.2); }
  // boss alanlarını çevreleyen taşlar
  for (const [id, c, m] of [['yuva', 0xc04aff, 0x3a3440], ['taht', 0x7fe0ff, ICE], ['saray', 0xff3a5a, 0x5f5650], ['kan', 0xff2a3a, 0x3a2426]]) { const q = zAt(id); if (!q) continue; const L = new THREE.MeshBasicMaterial({ color: c }), inA = id === 'kan' ? 1.5708 : Math.atan2(-q.z, -q.x); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + 0.2, d = Math.abs(Math.atan2(Math.sin(a - inA), Math.cos(a - inA))); if (d < 0.4 || id === 'kan' && d > 2.7) continue; const x = q.x + Math.cos(a) * 20, z = q.z + Math.sin(a) * 20, h = 5 + hash(i, 5) * 5, y = groundY(x, z), e = add(deco, id === 'saray' || id === 'kan' ? box(1.5, h, 1.5) : cyl(0.3, 1.1, h, 6), m, x, y + h / 2 - 0.5, z); e.rotation.set((hash(i, 2) - 0.5) * 0.2, -a, (hash(i, 9) - 0.5) * 0.2); add(deco, new THREE.OctahedronGeometry(0.35), L, x - Math.cos(a) * 0.9, y + h * 0.55, z - Math.sin(a) * 0.9); solidCircle(x, z, 1.1, h); } }
  bakeStatic(deco); scene.add(deco);
}
const rnd = Math.random;

// ---- canlılık: ateş, baca dumanı, uçuşan tozlar ----
function ambience(dt, f) {
  for (const q of fires) {
    const d = Math.hypot(q.x - f.x, q.z - f.z); q.gl.visible = d < 120; if (d > 75) continue;
    for (q.acc += dt * 26; q.acc > 1; q.acc--) {
      const r = 0.24 * q.s; emit(q.x + rand(-r, r), q.y + 0.2 * q.s, q.z + rand(-r, r), rand(-0.15, 0.15), rand(1, 2) * q.s, rand(-0.15, 0.15), rnd() < 0.5 ? 0xff6a1a : 0xffa834, { life: rand(0.4, 0.8), size: 0.75 * q.s, end: 0.2, a: 0.4 });
      if (rnd() < 0.12) emit(q.x, q.y + 0.7 * q.s, q.z, rand(-0.6, 0.6), rand(1.5, 3), rand(-0.6, 0.6), 0xffb050, { life: rand(1, 2.2), size: 0.07, end: 0.3, drag: 0.4 });
      if (rnd() < 0.1) emit(q.x, q.y + 1.2 * q.s, q.z, rand(0, 0.4), rand(0.8, 1.3), rand(-0.1, 0.3), 0x5a4a50, { life: 3, size: 0.6 * q.s, end: 3.2, add: 0, a: 0.2 });
    }
  }
  for (const [x, y, z] of smokes) if (rnd() < dt * 3 && Math.hypot(x - f.x, z - f.z) < 90) emit(x, y, z, rand(0.2, 0.6), rand(0.7, 1.2), rand(0.1, 0.4), 0x8a7478, { life: rand(4, 6), size: 0.7, end: 4, add: 0, a: 0.26 });
  if (mode !== 'play') return;
  const zone = inTown(f) ? '' : ZONES.find(q => Math.hypot(q.x - f.x, q.z - f.z) < q.r + 8)?.id;
  if (rnd() < dt * 16) {
    const a = rnd() * 6.28, r = rand(2, 20), x = f.x + Math.cos(a) * r, z = f.z + Math.sin(a) * r, y = groundY(x, z);
    if (zone === 'mezar') emit(x, y + rand(0.2, 1), z, rand(-0.3, 0.3), 0.1, rand(-0.3, 0.3), rnd() < 0.2 ? 0x7affc0 : 0x9a94a0, rnd() < 0.2 ? { life: 5, size: 0.14, end: 0.5 } : { life: 6, size: 3, end: 2, add: 0, a: 0.09 });
    else if (zone === 'orman' || zone === 'kara') emit(x, y + rand(3, 6), z, rand(0.3, 1), rand(-0.9, -0.5), rand(-0.3, 0.5), pick([0xc98a34, 0xa8a03a, 0xb0602c]), { life: 5, size: 0.11, end: 1, add: 0 });
    else if (zone === 'buz' || zone === 'taht') emit(x, y + rand(3, 7), z, rand(0.4, 1.4), rand(-1.4, -0.7), rand(-0.3, 0.6), 0xf4f8ff, { life: 5, size: 0.09, end: 1, add: 0, a: 0.9 });
    else if (zone === 'bataklik' || zone === 'yuva') emit(x, y + rand(0.1, 0.8), z, rand(-0.2, 0.2), 0.12, rand(-0.2, 0.2), rnd() < 0.3 ? 0xa6f04a : 0x6a7a5a, rnd() < 0.3 ? { life: 5, size: 0.09, end: 0.5 } : { life: 6, size: 3, end: 2, add: 0, a: 0.09 });
    else if (zone === 'col') emit(x, y + rand(0, 1.4), z, rand(2.5, 5), rand(-0.1, 0.3), rand(0.3, 1), 0xe0b070, { life: 3, size: rand(0.06, 1.6), end: 1.6, add: 0, a: 0.13 });
    else if (zone === 'harabe' || zone === 'saray') emit(x, y + rand(0, 3), z, rand(-0.2, 0.2), rand(0.2, 0.7), rand(-0.2, 0.2), 0xc04aff, { life: 4, size: 0.08, end: 0.4 });
    else if (['sinir', 'magara', 'yanar', 'karakol', 'meydan', 'kan'].includes(zone)) emit(x, y + rand(0, 3), z, rand(0.3, 1), rand(0.2, 0.9), rand(-0.2, 0.4), 0xff7a34, { life: 4, size: 0.07, end: 0.4 });
    else emit(x, y + rand(0.4, 3), z, rand(0.1, 0.5), rand(-0.1, 0.15), rand(-0.1, 0.3), 0xffe2a0, { life: 5, size: 0.05, end: 0.6, a: 0.7 });
  }
}
function updateWorld(t, focus, dt = 0.016) {
  U.uT.value = t; U.uP.value.copy(focus); U.uF.value.set(-Math.sin(pl.yaw), -Math.cos(pl.yaw), 3 + (pl.camD || 0) * 1.1); for (const c of chunks) { const d = Math.hypot(c.x - focus.x, c.z - focus.z), on = d < c.far * (quality.level > 1 ? 0.75 : 1) + c.r, near = !c.lo || d - c.r < (quality.level ? 26 : 60); c.m.visible = on && near; if (c.lo) c.lo.visible = on && !near; } sky.position.set(camera.position.x, 0, camera.position.z);
  grass.geometry.instanceCount = Math.floor(GRASS_N * quality.grass); grass.visible = quality.grass > 0 && mode !== 'menu' && post.ok;
  const x = Math.round(focus.x / 3) * 3, z = Math.round(focus.z / 3) * 3;
  sun.target.position.set(x, 0, z); sun.position.set(x, 0, z).addScaledVector(SUN_DIR, 95);
  flags.forEach((f, i) => { f.rotation.y = 0.5 + Math.sin(t * 0.7 + i) * 0.16; });
  const near = fires.map(q => [Math.hypot(q.x - focus.x, q.z - focus.z), q]).sort((a, b) => a[0] - b[0]);
  lamps.forEach((l, i) => { const [d, q] = near[i]; l.position.set(q.x, q.y + 1.1 * q.s, q.z); l.intensity = d > 60 ? 0 : (0.8 + Math.sin(t * 11 + i * 3) * 0.16 + Math.sin(t * 23.7) * 0.1) * Math.min(1.2, 0.5 + q.s * 0.6); });
  fires.forEach((q, i) => q.gl.material.opacity = 0.36 + Math.sin(t * 9 + i * 2) * 0.07);
  spell.intensity = Math.max(0, spell.intensity - dt * 7);
  ambience(dt, focus);
}
