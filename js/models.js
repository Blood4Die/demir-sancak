// Silah, insan, yaratık modelleri ve büyü efektleri. Her uzuv tek geometride birleşir ve türler arasında paylaşılır.
const K = { cloth: 0, metal: 1, skin: 2, fur: 3, rock: 4, wood: 5, leather: 6, lit: 9 };
const shade = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();
const torus = (r, t, a = 6.2832, n = 14) => new THREE.TorusGeometry(r, t, 6, n, a);
const half = (r, n = 10) => new THREE.SphereGeometry(r, n, 5, 0, 6.2832, 0, 1.5708);
const tube = (pts, r, n = 20) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), n, r, 6);
const P_ = (g, c, k, p, r, s) => ({ g, c, k, p, r, s });
const multi = extra => newMat(0xffffff, { vertexColors: true, flatShading: false, ...extra }, 'multi');

// Eğri boyunca incelip kalınlaşan boru: boynuz, yay kolu, kabza siperi
function horn(pts, r, f, n = 14, m = 7) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), g = new THREE.TubeGeometry(c, n, r, m), p = g.attributes.position, o = new V3(), v = new V3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const k = f(i / n); for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; v.fromBufferAttribute(p, q).sub(o).multiplyScalar(k).add(o); p.setXYZ(q, v.x, v.y, v.z); } }
  return g;
}
const tip = (a = 0) => t => Math.max(0.03, 1 - Math.pow(t, 1.6) * (1 - a)), mid = t => 0.35 + 0.65 * Math.sin(Math.PI * t);
// Pahlı namlu. st: [y, sol kenar, sağ kenar, yarı kalınlık, pah oranı]
function blade(st) {
  const L = st.map(([y, a, b, t, w = 0.32]) => { const d = (b - a) * w; return [[a, y, 0], [a + d, y, t], [b - d, y, t], [b, y, 0], [b - d, y, -t], [a + d, y, -t]]; }), pos = [];
  for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < 6; j++) { const k = (j + 1) % 6, A = L[i][j], B = L[i][k], C = L[i + 1][k], D = L[i + 1][j]; pos.push(...A, ...B, ...C, ...A, ...C, ...D); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}
const edge = (t, dark = 0.72) => (x, y, z) => Math.abs(z) < t * 0.5 ? 1.18 : dark; // ağız parlak, sırt koyu
const E_ = (g, c, t, dark, p, r, s) => ({ g, c, k: K.metal, p, r, s, f: p || r ? undefined : edge(t, dark) });
const skull = (s, y, eye, c = 0xe0d6bc, z = 0) => [P_(ball(0.075 * s, 10, 8), c, K.leather, [0, y, z], [0, 0, 0], [0.95, 1, 1.05]), P_(box(0.085 * s, 0.05 * s, 0.08 * s), c, K.leather, [0, y - 0.065 * s, z + 0.022 * s]), ...[-1, 1].flatMap(q => [P_(ball(0.022 * s, 7, 5), 0x1c1210, K.cloth, [q * 0.03 * s, y - 0.002, z + 0.064 * s]), P_(ball(0.012 * s, 6, 4), eye, K.lit, [q * 0.03 * s, y - 0.002, z + 0.08 * s])])];
const grip = (y0, y1, r, c = 0x4a2e22, w = 0x2a1812) => { const l = [P_(cyl(r * 0.92, r, y1 - y0, 9), c, K.leather, [0, (y0 + y1) / 2, 0])], n = Math.round((y1 - y0) / 0.034); for (let i = 0; i < n; i++) l.push(P_(torus(r * 1.02, r * 0.17, 6.2832, 9), w, K.leather, [0, y0 + (i + 0.5) * (y1 - y0) / n, 0], [1.38, 0, 0])); return l; };
const gem = (c, r, p, s = [1, 1, 1]) => P_(new THREE.OctahedronGeometry(r), c, K.lit, p, [0, 0.4, 0], s);

const METAL = [0x9a8f88, 0xd3dae2, 0xddd4bc, 0xaaa4b6], WOODS = [0x7a5236, 0x8a5430, 0x5a4648, 0x3e2a2c], ORB = [0xffa04a, 0xa8f05a, 0x8fd4ff, 0xff6a2a], GOLD = 0xd8a440, SOUL = 0x9cf0cc, EMBER = 0xff7a28, IRONC = 0x6a666a;
const SWORD = [
  () => [ // Paslı Kılıç: kısa, çentikli, demir siperli
    E_(blade([[0.2, -0.05, 0.05, 0.013], [0.5, -0.047, 0.047, 0.012], [0.53, -0.038, 0.046, 0.012], [0.57, -0.046, 0.045, 0.012], [0.86, -0.042, 0.042, 0.011], [0.9, -0.042, 0.033, 0.011], [0.94, -0.04, 0.039, 0.01], [1.08, -0.03, 0.03, 0.009], [1.2, -0.001, 0.001, 0.001]]), 0xa07c68, 0.012, 0.66),
    P_(box(0.3, 0.036, 0.05), IRONC, K.metal, [0, 0.185, 0]), P_(box(0.036, 0.06, 0.06), IRONC, K.metal, [-0.15, 0.19, 0]), P_(box(0.036, 0.06, 0.06), IRONC, K.metal, [0.15, 0.19, 0]), ...grip(-0.1, 0.17, 0.025), P_(cyl(0.045, 0.045, 0.035, 10), IRONC, K.metal, [0, -0.125, 0], [1.57, 0, 0])],
  () => { // Çelik Pala: eğri Türk kılıcı, ucu genişleyen
    const st = [], c = t => 0.2 * t * t - 0.05 * t; for (let i = 0; i <= 13; i++) { const t = i / 13, w = 0.036 + 0.008 * t + (t > 0.66 ? 0.022 * Math.sin((t - 0.66) / 0.34 * Math.PI) : 0); st.push(t < 1 ? [0.2 + t * 1.08, -c(t) - w * (t > 0.9 ? 0.55 : 1), -c(t) + w * (t > 0.9 ? 0.5 : 1), 0.013 * (1 - t * 0.45), 0.4] : [1.32, -c(1) - 0.012, -c(1) - 0.01, 0.001]); }
    return [E_(blade(st), METAL[1], 0.012, 0.74), P_(tube([[-0.012, 0.26, 0.012], [-0.005, 0.6, 0.012], [-0.06, 0.95, 0.009]], 0.005, 12), 0x5a5f6a, K.metal), P_(horn([[-0.2, 0.17, 0], [-0.12, 0.19, 0], [0, 0.18, 0], [0.12, 0.19, 0], [0.2, 0.17, 0]], 0.022, mid, 14), GOLD, K.metal), P_(ball(0.032, 8, 6), GOLD, K.metal, [-0.205, 0.17, 0]), P_(ball(0.032, 8, 6), GOLD, K.metal, [0.205, 0.17, 0]), P_(cone(0.03, 0.14, 4), GOLD, K.metal, [0, 0.27, 0], [0, 0.78, 0], [1, 1, 0.8]), P_(box(0.07, 0.07, 0.055), GOLD, K.metal, [0, 0.185, 0]), ...grip(-0.06, 0.15, 0.026, 0x5a1c1e, 0xb98a3a), P_(horn([[0, -0.05, 0], [0.01, -0.11, 0], [0.06, -0.15, 0], [0.1, -0.14, 0]], 0.032, tip(0.55), 8), 0x4a2e22, K.leather), P_(torus(0.03, 0.008, 6.2832, 10), GOLD, K.metal, [0, -0.07, 0], [1.57, 0, 0]), P_(ball(0.013, 6, 5), 0xe04a4a, K.lit, [0, 0.185, 0.032])]; },
  () => [ // Mezar Bekçisi: geniş, kancalı namlu, kemik siper, ruh yazıtları
    E_(blade([[0.2, -0.05, 0.05, 0.016], [0.3, -0.052, 0.052, 0.018], [0.33, -0.13, 0.13, 0.016, 0.42], [0.37, -0.075, 0.075, 0.018], [0.42, -0.066, 0.066, 0.018], [0.95, -0.08, 0.08, 0.016], [1.12, -0.074, 0.074, 0.013], [1.4, -0.002, 0.002, 0.002]]), METAL[2], 0.016, 0.62),
    P_(blade([[0.42, -0.018, 0.018, 0.0195, 0.2], [1, -0.02, 0.02, 0.0185, 0.2], [1.12, -0.004, 0.004, 0.015, 0.2]]), 0x3f4a48, K.metal), ...[0.5, 0.63, 0.76, 0.89].flatMap((y, i) => [P_(box(0.008, 0.075, 0.042), SOUL, K.lit, [0, y, 0]), P_(box(0.026, 0.008, 0.042), SOUL, K.lit, [0, y + (i % 2 ? 0.018 : -0.012), 0], [0, 0, i % 2 ? 0.7 : -0.7])]),
    ...[-1, 1].flatMap(s => [P_(horn([[s * 0.02, 0.17, 0], [s * 0.12, 0.15, 0], [s * 0.21, 0.19, 0], [s * 0.25, 0.3, 0]], 0.028, tip(), 12), 0xe0d6bc, K.leather), P_(horn([[s * 0.06, 0.16, 0], [s * 0.12, 0.1, 0], [s * 0.13, 0.04, 0]], 0.016, tip(), 8), 0xe0d6bc, K.leather)]), ...skull(1.05, 0.19, SOUL, 0xe0d6bc, 0.02), ...grip(-0.13, 0.13, 0.027, 0x34403c, 0x1c2422), P_(torus(0.036, 0.013, 6.2832, 10), 0xc8bfa4, K.metal, [0, -0.135, 0], [1.57, 0, 0]), gem(SOUL, 0.04, [0, -0.185, 0], [0.8, 1.2, 0.8])],
  () => { // Gorum Yaran: dalgalı, içinden kor geçen büyük kılıç
    const st = [[0.2, -0.06, 0.06, 0.02], [0.3, -0.066, 0.066, 0.022]]; for (let i = 0; i <= 12; i++) { const y = 0.36 + i * 0.075, o = Math.sin(i * 1.571) * 0.02, w = 0.088 - i * 0.0026; st.push([y, o - w, o + w, 0.022 - i * 0.0007, 0.36]); } st.push([1.4, -0.035, 0.035, 0.012, 0.36], [1.52, -0.001, 0.001, 0.001]);
    return [E_(blade(st), METAL[3], 0.02, 0.5), P_(blade([[0.28, -0.012, 0.012, 0.0245, 0.2], [0.6, -0.017, 0.017, 0.0235, 0.2], [1.05, -0.012, 0.012, 0.019, 0.2], [1.36, -0.002, 0.002, 0.014, 0.2]]), EMBER, K.lit), ...[0.45, 0.6, 0.75, 0.9, 1.05].flatMap((y, i) => [-1, 1].map(s => P_(box(0.045, 0.007, 0.043 - i * 0.002), EMBER, K.lit, [s * 0.027, y + 0.016, 0], [0, 0, s * 0.8]))),
      ...[-1, 1].flatMap(s => [P_(horn([[s * 0.03, 0.17, 0], [s * 0.15, 0.13, 0.01], [s * 0.26, 0.2, 0], [s * 0.27, 0.35, 0], [s * 0.21, 0.43, 0]], 0.036, tip(), 16), 0x3a3238, K.metal), P_(horn([[s * 0.13, 0.14, 0], [s * 0.2, 0.08, 0], [s * 0.21, 0.0, 0]], 0.02, tip(), 8), 0x3a3238, K.metal), P_(torus(0.036, 0.009, 6.2832, 9), GOLD, K.metal, [s * 0.12, 0.14, 0], [0, 1.4, 0])]),
      P_(cyl(0.075, 0.055, 0.09, 6), 0x3a3238, K.metal, [0, 0.17, 0], [1.57, 0, 0], [1, 1, 1]), P_(torus(0.052, 0.01, 6.2832, 12), GOLD, K.metal, [0, 0.17, 0.045]), gem(EMBER, 0.045, [0, 0.17, 0.045], [1, 1, 0.6]), gem(EMBER, 0.045, [0, 0.17, -0.045], [1, 1, 0.6]), ...grip(-0.17, 0.12, 0.029, 0x2a1a1c, 0x8a3a20), P_(horn([[0, -0.16, 0], [0, -0.22, 0], [0, -0.3, 0]], 0.042, tip(), 8, 5), 0x3a3238, K.metal), P_(torus(0.04, 0.011, 6.2832, 10), GOLD, K.metal, [0, -0.18, 0], [1.57, 0, 0])]; },
];
const flange = (n, y, r, h, c, t = 0.012, r0 = 0.05) => Array.from({ length: n }, (_, i) => ({ g: blade([[-h, r0, r0 + 0.02, t], [-h * 0.45, r0, r * 0.86, t, 0.25], [0, r0, r, t, 0.25], [h * 0.45, r0, r * 0.86, t, 0.25], [h, r0, r0 + 0.02, t]]), c, k: K.metal, p: [0, y, 0], r: [0, i * 6.2832 / n, 0] }));
const MACE = [
  () => [P_(horn([[0, -0.16, 0], [0, 0.4, 0], [0.01, 0.8, 0], [0, 1.02, 0]], 0.1, t => 0.27 + 0.73 * Math.pow(t, 2.2) * (t > 0.93 ? 0.8 : 1), 20, 9), 0x8a6040, K.wood), P_(ball(0.09, 9, 6), 0x8a6040, K.wood, [0, 1.01, 0], [0, 0, 0], [1, 0.55, 1]), P_(cyl(0.082, 0.07, 0.045, 10), IRONC, K.metal, [0, 0.74, 0]), P_(cyl(0.1, 0.095, 0.045, 10), IRONC, K.metal, [0, 0.93, 0]), ...Array.from({ length: 7 }, (_, i) => { const a = i * 0.9; return P_(cone(0.022, 0.08, 5), 0xb0a8a0, K.metal, [Math.cos(a) * 0.115, 0.84 + (i % 2) * 0.04, -Math.sin(a) * 0.115], [0, a, -1.57]); }), ...grip(-0.1, 0.14, 0.031)],
  () => [P_(cyl(0.021, 0.026, 0.86, 9), 0x5c4a40, K.wood, [0, 0.34, 0]), P_(cyl(0.032, 0.032, 0.05, 10), GOLD, K.metal, [0, 0.42, 0]), P_(cyl(0.038, 0.026, 0.1, 10), 0xb9c0c8, K.metal, [0, 0.72, 0]), P_(cyl(0.055, 0.055, 0.24, 10), 0xaab2ba, K.metal, [0, 0.88, 0]), ...flange(7, 0.88, 0.155, 0.13, METAL[1]), P_(cone(0.042, 0.13, 8), METAL[1], K.metal, [0, 1.07, 0]), P_(torus(0.05, 0.012), GOLD, K.metal, [0, 1.005, 0], [1.57, 0, 0]), P_(torus(0.05, 0.012), GOLD, K.metal, [0, 0.755, 0], [1.57, 0, 0]), ...grip(-0.12, 0.15, 0.027), P_(ball(0.044, 9, 7), GOLD, K.metal, [0, -0.15, 0])],
  () => [P_(cyl(0.023, 0.028, 0.9, 9), 0x4a5450, K.metal, [0, 0.33, 0]), ...[0.3, 0.46, 0.62].map(y => P_(torus(0.03, 0.009, 6.2832, 9), 0xd9cfb0, K.leather, [0, y, 0], [1.57, 0, 0])), ...[0, 1, 2, 3].map(i => { const a = i * 1.571 + 0.785, c = Math.cos(a), s = Math.sin(a); return P_(horn([[c * 0.03, 0.72, s * 0.03], [c * 0.15, 0.8, s * 0.15], [c * 0.16, 0.98, s * 0.16], [c * 0.07, 1.14, s * 0.07]], 0.026, tip(), 12), 0xe0d6bc, K.leather); }), ...skull(1.7, 0.92, SOUL), ...skull(1.7, 0.92, SOUL).map(e => ({ ...e, m: new THREE.Matrix4().makeRotationY(Math.PI) })), P_(cyl(0.06, 0.035, 0.09, 8), 0x4a5450, K.metal, [0, 0.76, 0]), gem(SOUL, 0.04, [0, 1.13, 0], [0.8, 1.5, 0.8]), ...grip(-0.13, 0.15, 0.028, 0x34403c, 0x1c2422), gem(SOUL, 0.035, [0, -0.17, 0])],
  () => [P_(cyl(0.023, 0.029, 0.92, 10), 0x4a2c2c, K.wood, [0, 0.34, 0]), ...[0.22, 0.5, 0.66].map(y => P_(torus(0.03, 0.01, 6.2832, 10), GOLD, K.metal, [0, y, 0], [1.57, 0, 0])), P_(ball(0.078, 12, 9), 0xffd070, K.lit, [0, 0.95, 0]), ...flange(8, 0.95, 0.17, 0.16, 0xf0c25a, 0.011, 0.066), P_(torus(0.2, 0.013, 6.2832, 24), GOLD, K.metal, [0, 0.95, 0], [1.57, 0, 0]), ...Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * 0.7854; return P_(cone(0.018, 0.1, 4), 0xffdf90, K.metal, [Math.cos(a) * 0.245, 0.95, -Math.sin(a) * 0.245], [0, a, -1.57]); }), P_(cone(0.045, 0.22, 8), 0xf0c25a, K.metal, [0, 1.2, 0]), P_(cyl(0.07, 0.03, 0.1, 8), GOLD, K.metal, [0, 0.77, 0]), ...grip(-0.13, 0.15, 0.029, 0x6a2430, 0xd0a040), P_(ball(0.045, 9, 7), GOLD, K.metal, [0, -0.165, 0]), gem(0xffd070, 0.024, [0, -0.165, 0.04])],
];
const shaft = (c, r = 0.027, y = 1.14) => P_(horn([[0, -0.56, 0], [0.014, -0.1, 0.01], [-0.014, 0.4, 0], [0.012, 0.85, -0.01], [0, y, 0]], r, t => 0.8 + 0.3 * t + 0.12 * Math.sin(t * 40), 30), c, K.wood);
const STAFF = [
  () => [shaft(0x7a5236, 0.03), ...[0, 1, 2].map(i => { const a = i * 2.094, c = Math.cos(a), s = Math.sin(a); return P_(horn([[c * 0.02, 1.08, s * 0.02], [c * 0.13, 1.19, s * 0.13], [c * 0.13, 1.33, s * 0.13], [c * 0.05, 1.46, s * 0.05]], 0.02, tip(), 10), 0x7a5236, K.wood); }), P_(horn([[0, 0.7, 0], [0.09, 0.76, 0.02], [0.12, 0.86, 0]], 0.014, tip(), 8), 0x7a5236, K.wood), ...grip(-0.12, 0.14, 0.036), gem(ORB[0], 0.075, [0, 1.3, 0], [0.85, 1.3, 0.85])],
  () => [shaft(0x8a5430, 0.03), ...[-1, 1].flatMap(s => [P_(horn([[0, 1.1, 0], [s * 0.16, 1.17, 0], [s * 0.24, 1.34, 0.02], [s * 0.17, 1.56, 0.04]], 0.026, tip(), 14), 0xe0d2b0, K.leather), P_(horn([[s * 0.2, 1.24, 0], [s * 0.3, 1.3, 0.02], [s * 0.33, 1.4, 0]], 0.014, tip(), 8), 0xe0d2b0, K.leather)]), ...[-1, 0, 1].flatMap(i => [P_(cyl(0.004, 0.004, 0.16, 4), 0xe6dcc4, K.cloth, [i * 0.045, 0.98, 0.045]), P_(blade([[-0.17, -0.002, 0.002, 0.002], [-0.1, -0.024, 0.024, 0.004], [0, -0.012, 0.012, 0.003]]), [0xc8443a, 0x4a9a8a, 0xe0a030][i + 1], K.cloth, [i * 0.045, 0.9, 0.05])]), P_(torus(0.05, 0.014, 6.2832, 10), GOLD, K.metal, [0, 1.08, 0], [1.57, 0, 0]), ...grip(-0.12, 0.14, 0.036), gem(ORB[1], 0.08, [0, 1.3, 0], [0.9, 1.25, 0.9])],
  () => [P_(cyl(0.023, 0.028, 1.62, 9), 0x6a6472, K.metal, [0, 0.27, 0]), ...[-0.5, 0.35, 0.7, 1].map(y => P_(torus(0.032, 0.011, 6.2832, 10), 0xd9cfb0, K.metal, [0, y, 0], [1.57, 0, 0])), P_(horn(Array.from({ length: 8 }, (_, i) => { const a = -2.15 + i * 0.614; return [Math.sin(a) * 0.21, 1.33 - Math.cos(a) * 0.21 * -1, 0]; }).reverse().map(([x, y]) => [x, 2.66 - y, 0]), 0.034, mid, 22), 0xe6ddc4, K.metal), ...[[0, 1.33, 0.095], [0.105, 1.54, 0.03], [-0.105, 1.54, 0.03], [0, 1.64, 0.035]].map(([x, y, r]) => gem(ORB[2], r, [x, y, 0], [0.7, 1.5, 0.7])), P_(cone(0.035, 0.16, 6), 0x6a6472, K.metal, [0, -0.6, 0], [3.14, 0, 0]), ...grip(-0.12, 0.14, 0.034, 0x2c3850, 0x8fb4d8)],
  () => [shaft(0x3e2a2c, 0.032), ...[0, 1, 2, 3].map(i => { const a = i * 1.571 + 0.785, c = Math.cos(a), s = Math.sin(a); return P_(horn([[c * 0.02, 1.06, s * 0.02], [c * 0.18, 1.14, s * 0.18], [c * 0.21, 1.34, s * 0.21], [c * 0.09, 1.54, s * 0.09]], 0.03, tip(), 14), 0x3a3238, K.metal); }), ...[0, 1, 2, 3].map(i => { const a = i * 1.571 + 0.785; return P_(torus(0.028, 0.008, 6.2832, 8), GOLD, K.metal, [Math.cos(a) * 0.17, 1.13, Math.sin(a) * 0.17], [0.6, -a, 1]); }), P_(new THREE.IcosahedronGeometry(0.115, 1), ORB[3], K.lit, [0, 1.33, 0]), P_(torus(0.17, 0.009, 6.2832, 22), 0xffc060, K.lit, [0, 1.33, 0], [1.2, 0.3, 0]), P_(tube([[0.035, -0.3, 0], [0, 0, 0.036], [-0.035, 0.3, 0], [0, 0.6, -0.036], [0.034, 0.9, 0]], 0.007, 26), EMBER, K.lit), P_(cyl(0.06, 0.035, 0.09, 8), GOLD, K.metal, [0, 1.06, 0]), ...grip(-0.12, 0.14, 0.038, 0x2a1a1c, 0x8a3a20)],
];
// Yay kolları: +x öne doğru, kiriş x=-0.03'te
const limb = (s, pts, r, c, k, f = t => 1.1 - 0.72 * t) => P_(horn(pts.map(([x, y, z = 0]) => [x, s * y, z]), r, f, 20), c, k, [0, 0, 0], [0, 0, 0], [1, 1, 1]);
const string = (h, c = 0xf3ead8, k = K.cloth) => ({ ...P_(cyl(0.004, 0.004, h * 2, 4), c, k, [-0.03, 0, 0]), str: h }); // str: oyuncunun yayında yerini gerilen kiriş alır
const BOW = [
  () => [...[-1, 1].map(s => limb(s, [[0.31, 0], [0.3, 0.14], [0.2, 0.38], [0.06, 0.56], [-0.03, 0.66]], 0.024, 0x8a6038, K.wood)), string(0.64), ...grip(-0.1, 0.1, 0.03).map(e => ({ ...e, m: new THREE.Matrix4().setPosition(0.31, 0, 0) })), ...[-1, 1].map(s => P_(torus(0.022, 0.006, 6.2832, 8), 0xd8c8a0, K.cloth, [0.2, s * 0.38, 0], [1.1 * s, 0, 0]))],
  () => [...[-1, 1].flatMap(s => [limb(s, [[0.31, 0], [0.3, 0.14], [0.2, 0.36], [0.06, 0.52], [-0.03, 0.6]], 0.03, 0x4a3230, K.wood), limb(s, [[0.0, 0.57], [-0.03, 0.61], [0, 0.7], [0.08, 0.77]], 0.022, 0xe6d8b4, K.leather, tip()), P_(torus(0.03, 0.009, 6.2832, 10), GOLD, K.metal, [0.31, s * 0.13, 0], [1.57, 0, 0]), P_(torus(0.024, 0.007, 6.2832, 10), GOLD, K.metal, [0.17, s * 0.4, 0], [1, 0, 0])]), string(0.61), ...grip(-0.11, 0.11, 0.032).map(e => ({ ...e, m: new THREE.Matrix4().setPosition(0.31, 0, 0) }))],
  () => [...[-1, 1].flatMap(s => [limb(s, [[0.31, 0], [0.34, 0.16], [0.24, 0.4], [0.06, 0.56], [-0.03, 0.64]], 0.032, 0xe0d6bc, K.leather), limb(s, [[0.02, 0.6], [-0.05, 0.68], [-0.02, 0.78], [0.06, 0.82]], 0.02, 0xe0d6bc, K.leather, tip()), ...[0.2, 0.32, 0.44].map((y, i) => P_(cone(0.018, 0.11 - i * 0.02, 5), 0xe0d6bc, K.leather, [0.36 - i * 0.075, s * y, 0], [0, 0, -1.2 + (s < 0 ? -0.75 : 0) + i * 0.1])), gem(SOUL, 0.026, [0.3, s * 0.25, 0.022])]), ...skull(0.72, 0, SOUL).map(e => ({ ...e, m: new THREE.Matrix4().makeRotationY(1.57).setPosition(0.36, 0, 0) })), string(0.64, SOUL, K.lit), ...grip(-0.1, 0.1, 0.03, 0x34403c, 0x1c2422).map(e => ({ ...e, m: new THREE.Matrix4().setPosition(0.31, 0, 0) }))],
  () => [...[-1, 1].flatMap(s => [limb(s, [[0.31, 0], [0.35, 0.16], [0.24, 0.42], [0.05, 0.6], [-0.03, 0.68]], 0.034, 0x3e4660, K.metal), limb(s, [[0.02, 0.63], [-0.07, 0.72], [-0.04, 0.84], [0.07, 0.9]], 0.022, GOLD, K.metal, tip()), limb(s, [[0.345, 0.12], [0.36, 0.2], [0.26, 0.41], [0.08, 0.58]], 0.009, 0x9adcff, K.lit, () => 1), ...[0, 1, 2].map(i => ({ g: blade([[0, -0.03, 0.03, 0.006], [0.1, -0.022, 0.022, 0.005], [0.25 - i * 0.05, -0.001, 0.001, 0.001]]), c: 0xc8d4ea, k: K.metal, p: [0.36 - i * 0.05, s * (0.16 + i * 0.11), 0], r: [0, 0, s > 0 ? -0.75 + i * 0.22 : -2.39 - i * 0.22] })), P_(torus(0.036, 0.01, 6.2832, 10), GOLD, K.metal, [0.315, s * 0.12, 0], [1.57, 0, 0])]), gem(0x9adcff, 0.035, [0.365, 0, 0]), string(0.68, 0x9adcff, K.lit), ...grip(-0.11, 0.11, 0.032, 0x26304a, 0xc09a40).map(e => ({ ...e, m: new THREE.Matrix4().setPosition(0.31, 0, 0) }))],
];
function weaponParts(kind, tier = 0) {
  const T = { sword: SWORD, mace: MACE, staff: STAFF, bow: BOW }[kind]; if (T) return T[tier]();
  const W = WOODS[tier], l = [P_(cyl(0.12, 0.045, 1.05, 8), W, K.wood, [0, 0.4, 0]), P_(ball(0.15, 9, 6), W, K.wood, [0, 0.9, 0]), P_(cyl(0.105, 0.095, 0.06, 9), 0x6a6a70, K.metal, [0, 0.62, 0])];
  for (let i = 0; i < 7; i++) { const a = i * 0.9, y = 0.72 + (i % 3) * 0.1; l.push(P_(cone(0.035, 0.16, 5), 0xc8c0b0, K.metal, [Math.cos(a) * 0.17, y, -Math.sin(a) * 0.17], [0, a, -1.57])); }
  return l;
}
// Zırh ve takıların envanter simgesi için küçük modelleri
const ARMC = [0x7a5236, 0xa4abb5, 0xc4b792, 0x6a6474, 0x56719a, 0xa03430]; // 4: Bozkurt, 5: Evren (unique)
function gearParts(kind, t) {
  const C = ARMC[t], uq = t > 3, look = t, M = t ? K.metal : K.leather, T = t === 4 ? 0xdfe6f2 : t > 1 ? GOLD : t ? 0x6a7078 : 0x4a2e22, L = t === 4 ? 0x7fd0ff : t === 5 || t === 3 ? EMBER : SOUL, l = []; if (uq) t = 3; const pair = f => [-1, 1].forEach(s => l.push(...f(s)));
  if (kind === 'armor') { l.push(P_(cyl(0.33, 0.25, 0.56, 14), C, M, [0, 0, 0], [0, 0, 0], [1, 1, 0.66]), P_(box(0.05, 0.5, 0.05), T, K.metal, [0, 0.01, 0.205], [-0.13, 0, 0]), P_(cyl(0.255, 0.265, 0.08, 14), T, K.metal, [0, -0.27, 0], [0, 0, 0], [1, 1, 0.68]), P_(cyl(0.15, 0.2, 0.09, 12, true), T, K.metal, [0, 0.31, 0])); pair(s => [P_(half(0.16, 12), C, M, [s * 0.36, 0.17, 0], [0, 0, -s * 0.4]), P_(torus(0.15, 0.016), T, K.metal, [s * 0.36, 0.17, 0], [1.57, s * 0.4, 0]), ...(t > 1 ? [P_(cone(0.04, 0.18, 5), t === 2 ? 0xe0d6bc : 0x3a3238, M, [s * 0.43, 0.36, 0], [0, 0, -s * 0.5])] : [])]); for (let i = 0; i < 5; i++) l.push(P_(box(0.12, 0.2, 0.03), C, M, [(i - 2) * 0.115, -0.4, 0.17 - Math.abs(i - 2) * 0.035], [-0.12, (i - 2) * 0.25, 0])); if (t > 1) l.push(gem(L, 0.05, [0, 0.1, 0.24], [1, 1, 0.6])); }
  else if (kind === 'helm') { l.push(P_(half(0.3, 16), C, M, [0, 0, 0], [0, 0, 0], [0.95, 1.2, 1.02]), P_(cyl(0.292, 0.3, 0.09, 16), T, K.metal, [0, 0, 0], [0, 0, 0], [0.97, 1, 1.04])); if (t) { l.push(P_(box(0.045, 0.24, 0.04), C, M, [0, -0.09, 0.31]), P_(cone(0.045, 0.2, 6), T, K.metal, [0, 0.42, 0]), P_(cyl(0.28, 0.3, 0.3, 16, true), shade(C, 0.7), M, [0, -0.17, -0.05])); pair(s => [P_(box(0.03, 0.26, 0.2), C, M, [s * 0.265, -0.16, 0.1]), ...(t > 1 ? [P_(horn([[s * 0.24, 0.12, 0], [s * 0.42, 0.2, 0], [s * 0.47, 0.42, 0.03]], 0.05, tip(), 12), t === 2 ? 0xe0d6bc : 0x3a3238, t === 2 ? K.leather : K.metal)] : [])]); if (t > 1) l.push(gem(L, 0.045, [0, 0.06, 0.31], [1, 1, 0.6])); } else l.push(P_(cyl(0.3, 0.32, 0.1, 14), 0xb9a482, K.fur, [0, -0.02, 0], [0, 0, 0], [1, 1, 1.05])); }
  else if (kind === 'pants') { l.push(P_(cyl(0.2, 0.22, 0.2, 12), C, M, [0, 0.33, 0], [0, 0, 0], [1, 1, 0.7]), P_(cyl(0.21, 0.21, 0.06, 12), T, K.metal, [0, 0.42, 0], [0, 0, 0], [1, 1, 0.72])); pair(s => [P_(cyl(0.125, 0.095, 0.42, 10), C, M, [s * 0.12, 0.08, 0], [0, 0, s * 0.06]), P_(cyl(0.095, 0.075, 0.36, 10), shade(C, 0.8), M, [s * 0.145, -0.3, 0]), ...(t ? [P_(ball(0.09, 9, 6), T, K.metal, [s * 0.135, -0.12, 0.05], [0, 0, 0], [1, 1.1, 0.8])] : [])]); }
  else if (kind === 'glove') { l.push(P_(cyl(0.17, 0.12, 0.3, 12), C, M, [0, -0.24, 0]), P_(cyl(0.18, 0.18, 0.04, 12), T, K.metal, [0, -0.38, 0]), P_(ball(0.14, 10, 8), C, M, [0, 0, 0], [0, 0, 0], [1, 1.05, 0.55])); for (let i = 0; i < 4; i++) l.push(P_(cyl(0.032, 0.036, 0.22, 8), shade(C, 0.9), M, [(i - 1.5) * 0.068, 0.2 - Math.abs(i - 1.4) * 0.025, 0], [0, 0, -(i - 1.5) * 0.1]), P_(t === 2 ? cone(0.026, 0.12, 5) : ball(0.032, 7, 5), t === 2 ? 0xe0d6bc : C, t === 2 ? K.leather : M, [(i - 1.5) * 0.079, 0.32 - Math.abs(i - 1.4) * 0.03, 0])); l.push(P_(cyl(0.034, 0.04, 0.2, 8), shade(C, 0.9), M, [-0.17, 0.05, 0.02], [0, 0, 0.75])); if (t > 1) l.push(gem(L, 0.04, [0, 0, 0.09], [1, 1, 0.6])); }
  else if (kind === 'boots') pair(s => [P_(cyl(0.12, 0.095, 0.46, 11), C, M, [s * 0.17, 0.08, -0.05]), P_(cyl(0.135, 0.125, 0.07, 11), T, t ? K.metal : K.fur, [s * 0.17, 0.31, -0.05]), P_(ball(0.12, 10, 7), C, M, [s * 0.19, -0.2, 0.05], [0, s * 0.2, 0], [0.9, 0.65, 1.7]), P_(box(0.17, 0.035, 0.38), 0x2a1c18, K.leather, [s * 0.19, -0.275, 0.05], [0, s * 0.2, 0]), ...(t ? [P_(box(0.05, 0.3, 0.03), T, K.metal, [s * 0.17, 0.08, 0.06], [0.07, 0, 0])] : [])]);
  else if (kind === 'neck') { const c = uq ? L : [0xb87a4a, 0xe0d2b0, SOUL, EMBER][t]; l.push(P_(tube([[-0.24, 0.34, 0], [-0.25, 0.1, 0.03], [-0.1, -0.12, 0.05], [0, -0.17, 0.06], [0.1, -0.12, 0.05], [0.25, 0.1, 0.03], [0.24, 0.34, 0]], 0.013, 30), t ? GOLD : 0x4a2e22, t ? K.metal : K.leather)); if (t === 1) for (let i = -2; i <= 2; i++) l.push(P_(cone(0.03, 0.17 - Math.abs(i) * 0.02, 6), c, K.leather, [i * 0.085, -0.2 + i * i * 0.022, 0.06], [3.14, 0, 0])); else if (!t) for (let i = -3; i <= 3; i++) l.push(P_(ball(0.045, 8, 6), i % 2 ? c : 0x4a8a8a, K.metal, [i * 0.075, -0.16 + i * i * 0.02, 0.06])); else l.push(P_(torus(0.1, 0.022, 6.2832, 16), GOLD, K.metal, [0, -0.29, 0.06]), gem(c, 0.085, [0, -0.29, 0.06], [0.9, 1.1, 0.6])); }
  else if (kind === 'ring') { const c = look === 4 ? 0xdfe6f2 : [0xb87a4a, 0xc8d0d8, GOLD, GOLD][t], q = uq ? L : [0x7a4a30, 0x9ab0c0, SOUL, EMBER][t]; l.push(P_(torus(0.23, 0.042, 6.2832, 26), c, K.metal, [0, -0.08, 0], [0, 0.5, 0]), P_(cyl(0.1, 0.06, 0.08, 8), c, K.metal, [0, 0.17, 0]), P_(new THREE.OctahedronGeometry(0.1), q, t > 1 ? K.lit : K.metal, [0, 0.24, 0], [0, 0.5, 0], [1, 0.95, 1])); if (t === 3) pair(s => [P_(horn([[s * 0.16, 0.08, 0.06], [s * 0.17, 0.2, 0.08], [s * 0.08, 0.32, 0.05]], 0.026, tip(), 8), c, K.metal)]); }
  else if (kind === 'hp' || kind === 'mp') { const c = kind === 'hp' ? 0xe03a3a : 0x3a7ae8; l.push(P_(ball(0.24, 14, 10), c, K.lit, [0, -0.1, 0]), P_(cyl(0.07, 0.09, 0.2, 10), shade(c, 0.6), K.metal, [0, 0.17, 0]), P_(torus(0.085, 0.022), GOLD, K.metal, [0, 0.11, 0], [1.57, 0, 0]), P_(cyl(0.065, 0.055, 0.1, 9), 0x9a6c3e, K.wood, [0, 0.31, 0]), P_(ball(0.05, 7, 5), 0xffffff, K.lit, [-0.1, 0.02, 0.18], [0, 0, 0], [0.7, 1.2, 0.5])); }
  else l.push(P_(cyl(0.075, 0.075, 0.62, 12), 0xe6d6ac, K.cloth, [0, 0, 0], [0, 0, 0.9]), P_(cyl(0.05, 0.05, 0.74, 10), 0x7a4a30, K.wood, [0, 0, 0], [0, 0, 0.9]), P_(torus(0.082, 0.02), 0xb3262e, K.cloth, [0, 0, 0], [1.57, 0.9, 0]), P_(cyl(0.06, 0.06, 0.03, 10), 0xc8303a, K.lit, [0, 0, 0.085], [1.57, 0, 0]));
  return l;
}
const geoCache = {}, cached = (key, make) => geoCache[key] || (geoCache[key] = bake(make(), true));
// Kemik adlarına göre parça listelerinden iskelet kurar.
function rig(key, bones, at) {
  const g = new THREE.Group(), m = multi(), u = { mats: [m], meshes: [] }; g.rotation.order = 'YXZ'; // önce yön, sonra eğim: devrilme hep kendi önüne ya da arkasına
  for (const b in bones) {
    const geo = cached(key + b, () => bones[b]), p = b === 'body' ? g : new THREE.Group();
    u.meshes.push(add(p, geo, m)); if (p !== g) { p.position.set(...at[b]); g.add(p); } u[b] = p;
  }
  g.userData = u; return g;
}
// Kol öne kalkınca yayı dik tutan duruş
const BOW_GRIP = new THREE.Matrix4().makeBasis(new V3(0, -1, 0), new V3(0, 0, 1), new V3(-1, 0, 0)).setPosition(0, -0.38, 0.03);
const place = (list, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).setPosition(x, y, z); return list.map(e => ({ ...e, m })); };

function face(o, l) {
  const S = o.skin, D = shade(S, 0.72);
  l.push(P_(ball(0.18, 12, 9), S, K.skin, [0, 0.2, 0], [0, 0, 0], [0.92, 1.14, 1]), P_(ball(0.11, 9, 6), S, K.skin, [0, 0.07, 0.055], [0, 0, 0], [1.05, 0.8, 1]), P_(cone(0.034, 0.11, 5), S, K.skin, [0, 0.185, 0.185], [-0.25, 0, 0]), P_(box(0.085, 0.014, 0.02), shade(S, 0.5), K.skin, [0, 0.075, 0.155]));
  for (const s of [-1, 1]) {
    l.push(P_(ball(0.031, 7, 5), o.ears ? 0xffd23a : 0xf4ece0, o.ears ? K.lit : K.skin, [s * 0.066, 0.225, 0.15]), P_(ball(0.015, 6, 4), 0x20140f, K.skin, [s * 0.066, 0.225, 0.178]), P_(box(0.075, 0.018, 0.035), o.hair || o.beard || D, K.fur, [s * 0.066, 0.272, 0.16], [0, 0, s * (o.ears ? 0.4 : -0.08)]));
    if (o.ears) l.push(P_(cone(0.07, 0.36, 5), S, K.skin, [s * 0.3, 0.25, -0.02], [0, 0, -s * 1.35], [1, 1, 0.4]), P_(cone(0.014, 0.06, 4), 0xf0e6d0, K.skin, [s * 0.035, 0.1, 0.165])); else l.push(P_(ball(0.04, 6, 5), S, K.skin, [s * 0.168, 0.19, 0], [0, 0, 0], [0.5, 1, 0.8]));
  }
  if (o.ears) l.push(P_(cone(0.045, 0.2, 5), S, K.skin, [0, 0.17, 0.25], [1.75, 0, 0]));
  if (o.hair) { l.push(P_(half(0.2), o.hair, K.fur, [0, 0.225, -0.015], [-0.18, 0, 0], [0.98, 1.08, 1.05]), P_(ball(0.17, 9, 7), o.hair, K.fur, [0, 0.13, -0.07], [0, 0, 0], [1.05, o.beard ? 1 : 1.35, 0.8])); if (!o.beard) l.push(P_(cyl(0.07, 0.03, 0.5, 7), o.hair, K.fur, [0, -0.12, -0.17], [0.12, 0, 0])); }
  if (o.beard) l.push(P_(ball(0.13, 9, 7), o.beard, K.fur, [0, 0.02, 0.085], [0, 0, 0], [1, 1.15, 0.75]), P_(cone(0.08, 0.2, 7), o.beard, K.fur, [0, -0.1, 0.1], [3.1, 0, 0]), P_(box(0.12, 0.028, 0.04), o.beard, K.fur, [0, 0.105, 0.172]));
}
function humanoid(o) {
  if (!o.thin) return human(o); // insanlar gear.js içinde, eklemli
  const key = 'h' + JSON.stringify([o.skin, o.cloth, o.weapon, o.wtier, o.ears, o.thin, o.helm, o.hair, o.beard, o.iron, o.ironA, o.ironL, o.ironH, o.quiver, o.robe, o.spike, o.hood, o.boot]), S = o.skin, C = o.cloth, L = 0x5a3e2c, DK = 0x35261f, IS = o.helm ? 0x9a9ea8 : 0, I = IS || o.iron, IA = IS || o.ironA, IL = IS || o.ironL, IH = IS || o.ironH, body = [], head = [], armL = [], armR = [], legL = [], legR = [];
  if (o.thin) { // iskelet
    for (let i = 0; i < 7; i++) body.push(P_(ball(0.05, 6, 4), S, K.leather, [0, 0.95 + i * 0.09, -0.04]));
    for (let i = 0; i < 5; i++) { const r = 0.2 - Math.abs(i - 1.6) * 0.022; body.push(P_(torus(r, 0.02, 5.2, 14), S, K.leather, [0, 1.46 - i * 0.075, 0.03], [1.45, 0, 4.17], [1.08, 0.72, 1])); }
    body.push(P_(box(0.05, 0.32, 0.03), S, K.leather, [0, 1.34, 0.17]), P_(tube([[-0.38, 1.5, 0], [-0.15, 1.53, 0.05], [0, 1.5, 0.08], [0.15, 1.53, 0.05], [0.38, 1.5, 0]], 0.028, 12), S, K.leather), P_(torus(0.14, 0.05, 6.2832, 10), S, K.leather, [0, 0.9, 0], [1.4, 0, 0], [1.15, 0.8, 1]));
    body.push(P_(cyl(0.19, 0.25, 0.4, 9, true), C === S ? 0x5a3f34 : C, K.cloth, [0, 0.76, 0], [0, 0, 0], [1, 1, 0.75]), P_(cyl(0.2, 0.2, 0.07, 9), L, K.leather, [0, 0.95, 0], [0, 0, 0], [1, 1, 0.78]));
    head.push(P_(ball(0.18, 11, 8), S, K.leather, [0, 0.23, 0], [0, 0, 0], [0.92, 1, 1.06]), P_(box(0.19, 0.12, 0.17), S, K.leather, [0, 0.1, 0.07]), P_(box(0.17, 0.05, 0.16), S, K.leather, [0, 0.0, 0.07], [0.15, 0, 0]), P_(cone(0.026, 0.05, 3), DK, K.cloth, [0, 0.15, 0.17]), P_(cyl(0.04, 0.04, 0.12, 6), S, K.leather, [0, 0.01, -0.03]));
    for (const s of [-1, 1]) { head.push(P_(ball(0.05, 7, 5), 0x1c1210, K.cloth, [s * 0.07, 0.215, 0.145]), P_(ball(0.022, 6, 4), 0xff5a2a, K.lit, [s * 0.07, 0.215, 0.18])); for (let i = 0; i < 3; i++) head.push(P_(box(0.02, 0.035, 0.02), 0xf4ecd8, K.skin, [s * (0.013 + i * 0.026), 0.035, 0.155])); }
    if (o.weapon === 'sword') head.push(P_(half(0.2), 0x6a625c, K.metal, [0, 0.25, 0]), P_(cyl(0.205, 0.215, 0.05, 11), 0x5a4a40, K.metal, [0, 0.25, 0]), P_(box(0.03, 0.14, 0.02), 0x5a4a40, K.metal, [0, 0.2, 0.2])); else head.push(P_(cone(0.25, 0.42, 9), C, K.cloth, [0, 0.35, -0.05], [-0.25, 0, 0]));
    for (const a of [armL, armR]) a.push(P_(cyl(0.034, 0.028, 0.32, 6), S, K.leather, [0, -0.16, 0]), P_(ball(0.045, 6, 5), S, K.leather, [0, -0.33, 0]), P_(cyl(0.028, 0.034, 0.32, 6), S, K.leather, [0, -0.5, 0]), P_(ball(0.055, 6, 5), S, K.leather, [0, -0.69, 0]), P_(ball(0.06, 6, 5), S, K.leather, [0, 0, 0]));
    for (const a of [legL, legR]) a.push(P_(cyl(0.045, 0.036, 0.42, 6), S, K.leather, [0, -0.2, 0]), P_(ball(0.055, 6, 5), S, K.leather, [0, -0.42, 0.01]), P_(cyl(0.036, 0.04, 0.4, 6), S, K.leather, [0, -0.63, 0]), P_(box(0.09, 0.06, 0.24), S, K.leather, [0, -0.84, 0.06]));
    armL.push(P_(half(0.13), 0x6a625c, K.metal, [-0.03, 0.02, 0]));
  } else {
    const slim = o.robe !== undefined ? o.robe : o.hair && !o.beard;
    body.push(P_(cyl(0.31, 0.225, 0.56, 12), C, K.cloth, [0, 1.25, 0], [0, 0, 0], [slim ? 0.86 : 1, 1, 0.64]), P_(ball(0.3, 12, 6), C, K.cloth, [0, 1.49, 0], [0, 0, 0], [slim ? 0.88 : 1.04, 0.36, 0.6]), P_(cyl(0.22, slim ? 0.4 : 0.34, slim ? 0.72 : 0.42, 12, true), C, K.cloth, [0, slim ? 0.65 : 0.8, 0], [0, 0, 0], [1, 1, 0.76]), P_(cyl(0.24, 0.24, 0.09, 12), L, K.leather, [0, 0.99, 0], [0, 0, 0], [1, 1, 0.72]), P_(box(0.09, 0.08, 0.03), GOLD, K.metal, [0, 0.99, 0.175]), P_(cyl(0.08, 0.095, 0.16, 8), S, K.skin, [0, 1.6, 0]), P_(box(0.12, 0.14, 0.09), L, K.leather, [0.24, 0.9, 0.06]), P_(cyl(0.12, 0.14, 0.05, 10), shade(C, 0.6), K.cloth, [0, 1.57, 0]));
    face(o, head);
    for (const [a, s] of [[armL, -1], [armR, 1]]) a.push(P_(ball(0.115, 9, 6), C, K.cloth, [0, -0.02, 0]), P_(cyl(0.1, 0.08, 0.34, 9), C, K.cloth, [0, -0.18, 0]), P_(cyl(0.075, 0.06, 0.32, 9), o.ears ? S : L, o.ears ? K.skin : K.leather, [0, -0.48, 0]), P_(cyl(0.08, 0.08, 0.05, 9), DK, K.leather, [0, -0.36, 0]), P_(ball(0.068, 8, 6), S, K.skin, [0, -0.69, 0.01], [0, 0, 0], [0.8, 1.1, 1]));
    for (const a of [legL, legR]) a.push(P_(cyl(0.125, 0.095, 0.44, 9), o.ears ? S : shade(L, 0.8), o.ears ? K.skin : K.cloth, [0, -0.2, 0]), P_(cyl(0.105, 0.085, 0.4, 9), o.boot || DK, o.boot ? K.metal : K.leather, [0, -0.6, 0]), P_(cyl(0.12, 0.115, 0.07, 9), L, K.leather, [0, -0.42, 0]), P_(ball(0.11, 9, 6), o.boot || DK, o.boot ? K.metal : K.leather, [0, -0.82, 0.05], [0, 0, 0], [0.85, 0.55, 1.5]));
    if (o.ears) { body.push(P_(torus(0.2, 0.022, 6.2832, 12), 0xe6dcc4, K.leather, [0, 1.5, 0.03], [1.25, 0, 0]), P_(tube([[-0.28, 1.52, 0.05], [0, 1.25, 0.23], [0.24, 1, 0.1]], 0.03, 10), DK, K.leather)); for (let i = 0; i < 5; i++) body.push(P_(cone(0.02, 0.08, 4), 0xf0e6d0, K.skin, [(i - 2) * 0.06, 1.42, 0.2], [3.3, 0, 0])); if (o.weapon === 'staff') { head.push(P_(cone(0.2, 0.3, 8), C, K.cloth, [0, 0.42, -0.04], [-0.2, 0, 0])); for (let i = 0; i < 5; i++) head.push(P_(cone(0.03, 0.34, 4), [0xd0503a, 0xe0a030, 0x4a9a8a][i % 3], K.cloth, [(i - 2) * 0.07, 0.5, -0.06], [-0.3, 0, -(i - 2) * 0.28])); } }
    if (o.weapon === 'mace') body.push(P_(box(0.4, 0.75, 0.03), L, K.leather, [0, 1.05, 0.215])); // önlük
    if (I) {
      body.push(P_(cyl(0.325, 0.245, 0.44, 12), I, K.metal, [0, 1.31, 0], [0, 0, 0], [1, 1, 0.68]), P_(box(0.05, 0.4, 0.05), GOLD, K.metal, [0, 1.32, 0.205], [-0.12, 0, 0]), P_(cyl(0.15, 0.2, 0.09, 12), I, K.metal, [0, 1.55, 0]));
      for (let i = 0; i < 6; i++) body.push(P_(box(0.15, 0.28, 0.03), I, K.metal, [Math.sin(i * 1.047 + 0.52) * 0.29, 0.84, Math.cos(i * 1.047 + 0.52) * 0.22], [-0.15, i * 1.047 + 0.52, 0]));
      const cape = new THREE.PlaneGeometry(0.72, 1.2, 6, 5), q = cape.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), t = 0.5 - q.getY(i) / 1.2; q.setXYZ(i, x * (0.85 + t * 0.45), q.getY(i), -t * 0.2 - Math.cos(x * 16) * 0.03 * t); }
      cape.computeVertexNormals(); const back = cape.clone(); back.index.array.reverse(); back.computeVertexNormals(); for (const e of [cape, back]) body.push(P_(e, C, K.cloth, [0, 0.96, -0.22]));
      for (const [a, s] of [[armL, -1], [armR, 1]]) a.push(P_(half(0.165, 12), I, K.metal, [s * 0.02, -0.03, 0], [0, 0, -s * 0.35]), P_(torus(0.155, 0.016), GOLD, K.metal, [s * 0.02, -0.03, 0], [1.57, s * 0.35, 0]));
      if (o.spike) for (const [a, s] of [[armL, -1], [armR, 1]]) a.push(P_(horn([[s * 0.1, 0.06, 0], [s * 0.22, 0.14, 0], [s * 0.25, 0.28, 0]], 0.035, tip(), 8), o.spike, K.leather));
    }
    if (IA) for (const a of [armL, armR]) a.push(P_(cyl(0.092, 0.075, 0.28, 10), IA, K.metal, [0, -0.5, 0]), P_(ball(0.074, 8, 6), IA, K.metal, [0, -0.67, 0.01], [0, 0, 0], [0.85, 0.9, 1]));
    if (IH) {
      head.push(P_(half(0.225, 14), IH, K.metal, [0, 0.24, 0], [0, 0, 0], [0.95, 1.15, 1.02]), P_(cyl(0.222, 0.228, 0.06, 14), GOLD, K.metal, [0, 0.25, 0], [0, 0, 0], [0.96, 1, 1.03]), P_(box(0.035, 0.17, 0.03), IH, K.metal, [0, 0.19, 0.225]), P_(cone(0.035, 0.16, 6), GOLD, K.metal, [0, 0.55, 0]), P_(cyl(0.21, 0.24, 0.26, 12, true), shade(IH, 0.7), K.metal, [0, 0.12, -0.035]));
      for (let i = 0; i < 6; i++) head.push(P_(ball(0.06, 6, 5), C, K.fur, [0, 0.54 - i * i * 0.012, -0.03 - i * 0.055], [0, 0, 0], [0.6, 1.3, 1]));
    }
    if (IL) { for (const a of [legL, legR]) a.push(P_(cyl(0.118, 0.098, 0.34, 10), IL, K.metal, [0, -0.6, 0]), P_(ball(0.08, 8, 6), IL, K.metal, [0, -0.41, 0.06])); }
    if (o.hood) head.push(P_(half(0.235, 14), C, K.cloth, [0, 0.2, -0.03], [-0.35, 0, 0], [0.95, 1.25, 1.08]), P_(cone(0.13, 0.26, 8), C, K.cloth, [0, 0.38, -0.2], [-1.15, 0, 0]), P_(torus(0.2, 0.022, 6.2832, 16), GOLD, K.metal, [0, 0.19, 0.045], [0.32, 0, 0], [0.98, 1.25, 1]), P_(cyl(0.22, 0.27, 0.24, 12, true), C, K.cloth, [0, 0.03, -0.05]));
    if (o.helm) { if (o.weapon === 'sword') { const X = -0.13; armL.push(P_(cyl(0.33, 0.33, 0.05, 18), C, K.cloth, [X, -0.48, 0.04], [0, 0, 1.57]), P_(torus(0.33, 0.026, 6.2832, 20), I, K.metal, [X, -0.48, 0.04], [0, 1.57, 0]), P_(ball(0.09, 9, 6), GOLD, K.metal, [X - 0.03, -0.48, 0.04], [0, 0, 0], [0.6, 1, 1]), P_(box(0.03, 0.6, 0.05), I, K.metal, [X - 0.03, -0.48, 0.04]), P_(box(0.03, 0.05, 0.6), I, K.metal, [X - 0.03, -0.48, 0.04])); } }
    if (o.weapon === 'bow' || o.quiver) { body.push(P_(cyl(0.08, 0.065, 0.55, 8), L, K.leather, [0.1, 1.3, -0.27], [0, 0, -0.35])); for (let i = 0; i < 4; i++) body.push(P_(box(0.05, 0.14, 0.012), 0xf3ead8, K.cloth, [0.17 + i * 0.025, 1.64, -0.27 + (i % 2) * 0.04], [0, i, -0.35])); }
  }
  if (o.weapon) armR.push(...(o.weapon === 'bow' ? weaponParts('bow', o.wtier || 0).map(e => ({ ...e, m: e.m ? BOW_GRIP.clone().multiply(e.m) : BOW_GRIP })) : place(weaponParts(o.weapon, o.wtier || 0), 0, -0.68, 0.05, 1.35)));
  const g = rig(key, { body, head, armL, armR, legL, legR }, { head: [0, 1.62, 0], armL: [o.thin ? -0.36 : -0.34, 1.49, 0], armR: [o.thin ? 0.36 : 0.34, 1.49, 0], legL: [-0.13, 0.88, 0], legR: [0.13, 0.88, 0] });
  if (o.weapon === 'staff') { g.userData.armR.rotation.x = -0.5; const s = glow(ORB[o.wtier || 0], 0.8, 0.6); s.position.set(0, -0.68 + Math.cos(1.35) * 1.31, 0.05 + Math.sin(1.35) * 1.31); g.userData.armR.add(s); }
  return g;
}
function golem(o) { // Gorum: taş gövde, içinden kor sızan çatlaklar
  const S = shade(o.skin, 1.45), D = shade(S, 0.75), H = 0xff6a24, r = (R, s, p, c = S, sc) => P_(lump(R, s), c, K.rock, p, [s, s * 2, 0], sc);
  const body = [r(0.42, 1, [0, 1.28, 0], S, [1.1, 0.95, 0.8]), r(0.3, 2, [-0.26, 1.46, 0.02]), r(0.3, 3, [0.26, 1.46, 0.02]), r(0.3, 4, [0, 0.93, 0], D, [1.1, 0.8, 0.9]), r(0.22, 5, [0, 1.52, -0.2]), P_(ball(0.13, 9, 7), H, K.lit, [0, 1.25, 0.28], [0, 0, 0], [1, 1, 0.5]), P_(cone(0.1, 0.42, 5), D, K.rock, [-0.2, 1.72, -0.18], [-0.5, 0, 0.3]), P_(cone(0.1, 0.5, 5), D, K.rock, [0.05, 1.78, -0.22], [-0.6, 0, 0]), P_(cone(0.09, 0.38, 5), D, K.rock, [0.27, 1.7, -0.18], [-0.5, 0, -0.35])];
  for (const [a, b] of [[[0, 1.25, 0.3], [-0.24, 1.45, 0.27]], [[0, 1.25, 0.3], [0.22, 1.5, 0.27]], [[0, 1.25, 0.3], [0.08, 0.98, 0.26]], [[0, 1.25, 0.3], [-0.2, 1.05, 0.26]]]) body.push(P_(tube([a, [(a[0] + b[0]) / 2 + 0.03, (a[1] + b[1]) / 2 - 0.02, 0.32], b], 0.016, 5), H, K.lit));
  const head = [r(0.2, 6, [0, 0.2, 0], S, [1, 1.05, 1]), r(0.14, 7, [0, 0.05, 0.08], D, [1.3, 0.7, 1]), P_(box(0.34, 0.07, 0.12), D, K.rock, [0, 0.29, 0.14], [0.2, 0, 0])];
  for (const s of [-1, 1]) head.push(P_(ball(0.034, 7, 5), H, K.lit, [s * 0.075, 0.21, 0.17]), P_(cone(0.06, 0.3, 5), D, K.rock, [s * 0.18, 0.4, -0.02], [0, 0, -s * 0.6]));
  const arm = s => [r(0.2, 8 + s, [s * 0.05, 0.02, 0]), r(0.14, 10 + s, [0, -0.24, 0], D, [0.95, 1.2, 0.95]), r(0.18, 12 + s, [0, -0.5, 0], S, [0.9, 1.2, 0.95]), r(0.14, 14 + s, [0, -0.72, 0.02], D), P_(torus(0.12, 0.014, 6.2832, 10), H, K.lit, [0, -0.35, 0], [1.57, 0, 0])];
  const leg = s => [r(0.18, 16 + s, [0, -0.16, 0], S, [1, 1.25, 1]), r(0.17, 18 + s, [0, -0.5, 0.01], D, [1, 1.2, 1]), r(0.19, 20 + s, [0, -0.78, 0.05], S, [1, 0.6, 1.3])];
  const armR = arm(1); armR.push(...place(weaponParts('club', 2), 0, -0.68, 0.05, 1.35));
  return rig('golem', { body, head, armL: arm(-1), armR, legL: leg(-1), legR: leg(1) }, { head: [0, 1.66, 0.06], armL: [-0.5, 1.5, 0], armR: [0.5, 1.5, 0], legL: [-0.2, 0.88, 0], legR: [0.2, 0.88, 0] });
}
function quadruped(o) {
  const C = o.color, D = shade(C, 0.62), L = shade(C, 1.35), T = o.tusk, F = K.fur, body = [], head = [], leg = f => {
    const l = [P_(ball(f ? 0.13 : 0.16, 8, 6), C, F, [0, -0.04, 0], [0, 0, 0], [0.75, 1.25, 1.05]), P_(cyl(0.075, 0.05, 0.3, 7), C, F, [0, -0.2, f ? 0 : -0.02], [f ? 0 : 0.25, 0, 0]), P_(cyl(0.045, 0.04, 0.24, 7), D, F, [0, -0.4, f ? 0 : -0.04]), P_(ball(0.065, 7, 5), T ? 0x2a1e1a : D, T ? K.leather : F, [0, -0.52, 0.03], [0, 0, 0], [0.9, 0.55, 1.3])]; return l; };
  body.push(P_(ball(0.29, 11, 8), C, F, [0, 0.8, 0.3], [0, 0, 0], [T ? 1.08 : 0.9, T ? 1.12 : 1.05, 1.1]), P_(ball(0.25, 11, 8), C, F, [0, 0.76, -0.36], [0, 0, 0], [T ? 1.05 : 0.88, 1, 1.15]), P_(cyl(0.24, T ? 0.29 : 0.22, 0.62, 10), C, F, [0, 0.77, -0.02], [1.57, 0, 0], [T ? 1.05 : 0.88, 1, 1]), P_(cyl(0.17, 0.25, 0.4, 9), C, F, [0, 0.95, 0.52], [0.95, 0, 0]), P_(ball(0.2, 9, 6), L, F, [0, 0.62, 0.36], [0, 0, 0], [0.75, 0.6, 1.1]));
  for (let i = 0; i < 11; i++) body.push(P_(cone(T ? 0.045 : 0.06, T ? 0.26 : 0.2, 4), D, F, [(i % 2 ? 1 : -1) * 0.03, 1.06 + Math.sin(i * 0.33) * 0.06 - i * 0.012, 0.55 - i * 0.115], [-0.75, 0, (i % 2 ? -1 : 1) * 0.18]));
  if (T) body.push(P_(tube([[0, 0.86, -0.64], [0.02, 0.92, -0.76], [0, 0.82, -0.84]], 0.022, 8), D, F)); else body.push(P_(tube([[0, 0.86, -0.6], [0, 0.78, -0.82], [0, 0.6, -1.02]], 0.06, 8), C, F), P_(ball(0.1, 7, 6), D, F, [0, 0.58, -1.04], [0.6, 0, 0], [0.75, 0.8, 1.7]));
  head.push(P_(ball(0.18, 10, 8), C, F, [0, 0.02, 0.05], [0, 0, 0], [1, 0.95, 1.1]), P_(cyl(T ? 0.085 : 0.058, 0.125, 0.32, 8), T ? C : L, F, [0, -0.045, 0.3], [1.62, 0, 0], [1, 1, 0.85]), P_(cyl(0.045, 0.07, 0.24, 7), D, F, [0, -0.135, 0.24], [1.75, 0, 0]), P_(T ? cyl(0.09, 0.085, 0.04, 9) : ball(0.036, 7, 5), T ? 0x9a6a5a : 0x1c1412, K.skin, [0, T ? -0.045 : -0.015, 0.465], T ? [1.62, 0, 0] : [0, 0, 0]));
  for (const s of [-1, 1]) {
    head.push(P_(cone(0.075, T ? 0.17 : 0.23, 5), D, F, [s * 0.115, 0.215, -0.02], [T ? 0.4 : -0.1, 0, -s * 0.28], [1, 1, 0.5]), P_(ball(0.027, 7, 5), T ? 0xff7a34 : 0xffc23a, K.lit, [s * 0.098, 0.05, 0.195]), P_(box(0.08, 0.022, 0.05), D, F, [s * 0.095, 0.088, 0.19], [0, 0, s * 0.35]), P_(ball(0.1, 7, 5), L, F, [s * 0.13, -0.05, 0.02], [0, 0, 0], [0.6, 1, 0.9]));
    if (T) head.push(P_(tube([[s * 0.06, -0.12, 0.36], [s * 0.13, -0.1, 0.44], [s * 0.14, 0.03, 0.46]], 0.018, 8), 0xf4ead2, K.leather)); else for (const z of [0.33, 0.42]) head.push(P_(cone(0.012, 0.05, 4), 0xf4ead2, K.skin, [s * 0.036, -0.115, z], [3.14, 0, 0]));
  }
  const g = rig('q' + C, { body, head, l0: leg(0), l1: leg(1), l2: leg(0), l3: leg(1) }, { head: [0, 0.98, 0.72], l0: [-0.17, 0.55, -0.42], l1: [-0.17, 0.55, 0.36], l2: [0.17, 0.55, -0.42], l3: [0.17, 0.55, 0.36] }), u = g.userData;
  u.legs = [u.l0, u.l1, u.l2, u.l3]; return g;
}

// ---- büyü ve darbe efektleri ----
function burst(p, color, n = 8, force = 4, size = 1) {
  const c = new THREE.Color(color), lit = Math.max(c.r, c.g, c.b) > 0.8;
  while (n--) emit(p.x, p.y, p.z, rand(-1, 1) * force, rand(0.1, 1.4) * force, rand(-1, 1) * force, color, { life: rand(0.3, 0.75), size: (lit ? 0.26 : 0.11) * size * rand(0.6, 1.4), end: lit ? 0.1 : 0.5, g: lit ? 5 : 13, drag: 1, add: lit ? 1 : 0 });
}
const rings = [], ringGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
function ring(p, r, color, life = 0.45, grow = true) {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, color, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  m.position.set(p.x, groundY(p.x, p.z) + 0.25, p.z);
  const e = 1.5, nx = groundY(p.x - e, p.z) - groundY(p.x + e, p.z), nz = groundY(p.x, p.z - e) - groundY(p.x, p.z + e); m.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(nx, 2 * e, nz).normalize());
  scene.add(m); rings.push({ m, r: r * 1.1, life, max: life, grow });
  if (grow) { flash(p, color, 1.8); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; emit(p.x, m.position.y, p.z, Math.cos(a) * r * 1.6, rand(0.3, 1.2), Math.sin(a) * r * 1.6, color, { life: 0.55, size: 0.3, drag: 1.5 }); } }
}
function boom(p, r, color) {
  flash(p, color, 4); const y = p.y + 0.4;
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, f = rand(0.3, 1) * r; emit(p.x, y, p.z, Math.cos(a) * f * 1.5, rand(0.5, 1.6) * r * 0.6, Math.sin(a) * f * 1.5, rnd() < 0.5 ? color : 0xffc860, { life: rand(0.3, 0.7), size: r * rand(0.25, 0.5), end: 0.3, drag: 2.5, a: 0.8 }); }
  for (let i = 0; i < 12; i++) emit(p.x + rand(-1, 1), y, p.z + rand(-1, 1), rand(-1, 1) * r * 0.4, rand(0.8, 2.2), rand(-1, 1) * r * 0.4, 0x4a3a3c, { life: rand(1.2, 2.2), size: r * 0.28, end: 2.4, drag: 1, add: 0, a: 0.15 });
  for (let i = 0; i < 16; i++) emit(p.x, y, p.z, rand(-1, 1) * r * 2, rand(2, 7), rand(-1, 1) * r * 2, 0xffa040, { life: rand(0.6, 1.3), size: 0.11, end: 0.4, g: 11 });
}
function updateFx(dt) {
  updateParticles(dt);
  for (let i = rings.length; i--;) {
    const r = rings[i]; r.life -= dt; const k = 1 - Math.max(0, r.life) / r.max; r.m.rotateY(dt * (r.grow ? 0.5 : 1.2));
    r.m.scale.setScalar(r.r * (r.grow ? 0.15 + 0.85 * (1 - (1 - k) * (1 - k)) : 1)); r.m.material.opacity = r.grow ? 1 - k : 0.65 + 0.3 * Math.sin(k * 25);
    if (r.life <= 0) { scene.remove(r.m); r.m.material.dispose(); rings.splice(i, 1); }
  }
}
