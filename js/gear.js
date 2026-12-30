// Eklemli insan modeli, kademe kademe zırhlar, unique silahlar ve silah aurası.

// Halkalardan pürüzsüz gövde örer. st: [y, yarıçap x, yarıçap z, kayma x, kayma z]; kat: etek kıvrımı
function loft(st, n = 16, kat = 0, kapak = true) {
  if (st[0][0] > st[st.length - 1][0]) st = [...st].reverse();
  const pos = [], ix = [], R = st.length, top = st[R - 1][0], low = st[0][0];
  for (const [y, rx, rz, cx = 0, cz = 0] of st) for (let j = 0; j < n; j++) { const a = j / n * 6.28319, k = 1 + kat * Math.sin(a * Math.round(n / 3)) * (top - y) / (top - low || 1); pos.push(cx + Math.cos(a) * rx * k, y, cz + Math.sin(a) * rz * k); }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < n; j++) { const q = (j + 1) % n, a = i * n + j, b = (i + 1) * n + j, c = i * n + q, d = (i + 1) * n + q; ix.push(a, b, c, c, b, d); }
  const cap = (i, up) => { const [y, , , cx = 0, cz = 0] = st[i], o = pos.length / 3; pos.push(cx, y, cz); for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; up ? ix.push(o, b, a) : ix.push(o, a, b); } }; if (kapak) { cap(0, false); cap(R - 1, true); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// Halka arası sıklaştırma: kumaş bacakla birlikte yumuşak bükülsün
const dense = (st, k = 4) => st.flatMap((a, i) => i === st.length - 1 ? [a] : Array.from({ length: k }, (_, j) => [0, 1, 2, 3, 4].map(q => lerp(a[q] || 0, st[i + 1][q] || 0, j / k))));
// Ön yüze göre açısal levha (etek plakası, yanaklık, ense)
const arcPlate = (r0, r1, h, from, len, n = 10) => new THREE.CylinderGeometry(r0, r1, h, n, 1, true, from, len);
const rim = (rx, rz, t, c, p, r = [1.5708, 0, 0]) => P_(torus(1, t / rx, 6.2832, 20), c, K.metal, p, r, [rx, rz, rx]);

const capeMats = {}, capeMat = c => capeMats[c] || (capeMats[c] = newMat(0xffffff, { vertexColors: true, flatShading: false, side: THREE.DoubleSide }, 'cloth', 'CAPE'));
function capeGeo(c, long) {
  const g = new THREE.PlaneGeometry(1, 1, 12, 12), p = g.attributes.position, H = long ? 1.22 : 1.12;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = 0.5 - p.getY(i), w = lerp(0.42, 0.74, Math.pow(t, 0.7)); p.setXYZ(i, x * w, -t * H, -0.03 - t * 0.14 + (x * x * 0.42) * (1 - t * 0.4) - Math.cos(x * 22) * 0.022 * t); }
  g.computeVertexNormals(); return [{ ...P_(g, c, K.cloth), f: (x, y) => y < -H + 0.05 ? 1.7 : 1.08 + y * 0.32 }];
}

// ---- sınıf silueti ve boy görünümü ----
// Savaşçı ağır levhalı, okçu atkılı ve hançerli, büyücü yüksek yakalı, rahip uzun şeritli ve güneş nişanlı
const CL_BODY = {
  savasci: (at, C, A, T, E) => [P_(arcPlate(0.15, 0.2, 0.13, 1.75, 2.78, 16), A, K.metal, [0, 1.59, -0.01]), P_(arcPlate(0.203, 0.206, 0.014, 1.75, 2.78, 16), T, K.metal, [0, 1.657, -0.01]), ...[-1, 1].flatMap(s => [P_(tube([[s * 0.17, 1.48, 0.09], [s * 0.05, 1.25, 0.168], [-s * 0.14, 1.03, 0.11]], 0.017, 14), 0x3a2820, K.leather), P_(horn([[s * 0.17, 0.99, 0.05], [s * 0.225, 0.9, 0.06], [s * 0.235, 0.78, 0.07]], 0.04, tip(0.2), 10), A, K.metal)]), P_(cyl(0.062, 0.062, 0.03, 18), T, K.metal, [0, 0.975, 0.148], [1.57, 0, 0]), gem(E, 0.03, [0, 0.975, 0.168], [1, 1, 0.5])],
  okcu: (at, C, A, T) => [P_(loft([[1.49, 0.13, 0.12, 0, 0.005], [1.54, 0.145, 0.135, 0, 0.01], [1.6, 0.118, 0.115, 0, 0.012], [1.63, 0.1, 0.1, 0, 0.01]], 20, 0.03), C, K.cloth), P_(horn([[-0.06, 1.55, -0.12], [-0.1, 1.42, -0.2], [-0.07, 1.22, -0.23], [-0.12, 1.02, -0.27]], 0.055, tip(0.45), 14), C, K.cloth, [0, 0, 0], [0, 0, 0], [1, 1, 0.75]), P_(tube([[0.16, 1.48, 0.08], [0, 1.26, 0.172], [-0.15, 1.02, 0.12]], 0.02, 14), 0x4a2e22, K.leather), ...[0, 1, 2].map(i => P_(cyl(0.013, 0.013, 0.07, 7), i % 2 ? 0x8af04a : 0xc8443a, K.lit, [0.085 - i * 0.055, 1.38 - i * 0.075, 0.168], [0, 0, -0.7])), ...[-1, 1].flatMap(s => [{ g: blade([[-0.2, -0.001, 0.001, 0.001], [-0.14, -0.018, 0.018, 0.005], [0, -0.022, 0.022, 0.006]]), c: 0xb8c0ca, k: K.metal, p: [s * 0.19, 0.93, 0.0], r: [0, 1.3, s * 0.25] }, P_(cyl(0.013, 0.015, 0.1, 7), 0x3a2820, K.leather, [s * 0.178, 0.985, 0.0], [0, 0, s * 0.25])])],
  buyucu: (at, C, A, T, E) => [P_(arcPlate(0.13, 0.235, 0.24, 1.5, 3.28, 20), C, K.cloth, [0, 1.65, -0.02]), P_(arcPlate(0.237, 0.24, 0.016, 1.5, 3.28, 20), T, K.metal, [0, 1.768, -0.02]), P_(loft([[1.37, 0.265, 0.19], [1.44, 0.245, 0.17], [1.52, 0.165, 0.12], [1.565, 0.105, 0.1]], 24, 0.03), shade(C, 0.75), K.cloth), P_(loft([[1.362, 0.268, 0.193], [1.385, 0.262, 0.187]], 24, 0.03, false), T, K.metal), ...[-1, 1].map(s => P_(horn([[s * 0.13, 1.53, 0.1], [s * 0.06, 1.46, 0.165], [0, 1.42, 0.178]], 0.011, mid, 9), T, K.metal)), P_(torus(0.042, 0.009, 6.2832, 18), T, K.metal, [0, 1.39, 0.182]), gem(E, 0.036, [0, 1.39, 0.185], [1, 1.3, 0.5]), P_(box(0.07, 0.095, 0.03), 0x5a2a2c, K.leather, [-0.17, 0.88, 0.09], [0, -0.7, 0.1])],
  rahip: (at, C, A, T, E) => [...[-1, 1].flatMap(s => [P_(loft([[0.62, 0.038, 0.008, s * 0.078, 0.215], [0.95, 0.036, 0.008, s * 0.075, 0.155], [1.25, 0.036, 0.008, s * 0.08, 0.172], [1.45, 0.036, 0.008, s * 0.1, 0.142], [1.53, 0.036, 0.008, s * 0.1, 0.08]], 8), 0xefe4cc, K.cloth), P_(loft([[0.6, 0.042, 0.011, s * 0.078, 0.217], [0.65, 0.042, 0.011, s * 0.078, 0.211]], 8), GOLD, K.metal), P_(torus(0.02, 0.006, 6.2832, 12), GOLD, K.metal, [s * 0.078, 0.76, 0.2])]), P_(torus(0.05, 0.011, 6.2832, 20), GOLD, K.metal, [0, 1.35, 0.182]), P_(ball(0.03, 10, 8), 0xffe08a, K.lit, [0, 1.35, 0.182], [0, 0, 0], [1, 1, 0.5]), ...Array.from({ length: 8 }, (_, i) => P_(cone(0.011, 0.05, 4), GOLD, K.metal, [Math.cos(i * 0.785) * 0.077, 1.35 + Math.sin(i * 0.785) * 0.077, 0.182], [0, 0, i * 0.785 - 1.571])), P_(loft([[1.5, 0.15, 0.125], [1.56, 0.115, 0.105], [1.6, 0.108, 0.102]], 18), 0xefe4cc, K.cloth)],
};
const CL_ARM = {
  savasci: (s, at, C, A, T) => { const z = at > 0 ? 1 + at * 0.02 : 0.85; return [P_(half(0.165 * z, 18), A, at > 0 ? K.metal : K.leather, [s * 0.03, 0.045, 0], [0, 0, -s * 0.42], [1, 0.72, 1.05]), P_(torus(0.165 * z, 0.011, 6.2832, 24), T, K.metal, [s * 0.03, 0.045, 0], [1.5708, s * 0.42, 0], [1, 1.05, 1]), P_(horn([[s * 0.03, 0.12, 0], [s * 0.02, 0.21, 0], [-s * 0.02, 0.27, 0]], 0.035, tip(0.1), 9), T, K.metal), ...(at > 0 ? [-1, 0, 1].map(i => P_(ball(0.014, 7, 5), T, K.metal, [s * (0.155 + (i ? -0.015 : 0)) * z, 0.045, i * 0.075])) : [])]; },
  okcu: (s, at, C) => s < 0 ? [P_(half(0.115, 14), 0x4a2e22, K.leather, [s * 0.02, 0.02, 0], [0, 0, -s * 0.5], [1, 0.8, 1.05]), P_(torus(0.112, 0.008), GOLD, K.metal, [s * 0.02, 0.02, 0], [1.57, s * 0.5, 0])] : [],
  buyucu: (s, at, C, A, T) => [P_(horn([[s * 0.02, 0.09, 0], [s * 0.12, 0.13, 0], [s * 0.2, 0.24, -0.01]], 0.06, tip(0.05), 12), shade(C, 0.75), K.cloth), P_(torus(0.052, 0.008, 6.2832, 14), T, K.metal, [s * 0.1, 0.12, 0], [0, 1.57, 0.5 * s])],
  rahip: (s, at) => [P_(loft([[-0.12, 0.09, 0.095], [-0.02, 0.1, 0.105], [0.06, 0.07, 0.08]], 16, 0.02), 0xefe4cc, K.cloth), P_(loft([[-0.128, 0.093, 0.098], [-0.1, 0.092, 0.097]], 16, 0.02, false), GOLD, K.metal)],
};
const CL_HEAD = { // başlıksızken
  savasci: C => [P_(loft([[0.21, 0.113, 0.135, 0, -0.01], [0.235, 0.112, 0.134, 0, -0.011]], 20), C, K.cloth), P_(ball(0.02, 8, 6), GOLD, K.metal, [0, 0.222, 0.125], [0, 0, 0], [1.4, 1, 0.5])],
  okcu: C => [P_(loft([[0.02, 0.09, 0.104, 0, 0.018], [0.075, 0.1, 0.12, 0, 0.012], [0.1, 0.097, 0.122, 0, 0.01]], 18), C, K.cloth)],
  buyucu: () => [], rahip: () => [P_(loft([[0.2, 0.113, 0.136, 0, -0.008], [0.225, 0.113, 0.136, 0, -0.01]], 20), GOLD, K.metal), gem(0xffe08a, 0.022, [0, 0.215, 0.13], [1, 1.4, 0.5])],
};
// Karakurt Boyu: kül mavisi deri, alt dişler, sivri kulak, savaş boyası
const KURT_SKIN = 0x56806a, kurtFace = (S, C) => [...[-1, 1].flatMap(s => [P_(horn([[s * 0.03, 0.035, 0.1], [s * 0.042, 0.06, 0.125], [s * 0.044, 0.1, 0.128]], 0.0125, tip(0.1), 9), 0xf0e6cc, K.leather), P_(horn([[s * 0.09, 0.13, -0.01], [s * 0.15, 0.165, -0.04], [s * 0.2, 0.225, -0.075]], 0.028, tip(0.05), 10), S, K.skin, [0, 0, 0], [0, 0, 0], [1, 1, 1]), P_(box(0.012, 0.06, 0.012), C, K.cloth, [s * 0.052, 0.105, 0.1], [0, s * 0.5, s * 0.15]), P_(horn([[s * 0.012, 0.172, 0.118], [s * 0.045, 0.186, 0.114], [s * 0.078, 0.172, 0.085]], 0.013, mid, 8), S, K.skin)]), P_(ball(0.042, 9, 7), S, K.skin, [0, 0.012, 0.085], [0, 0, 0], [1.25, 0.75, 0.7])];

// ---- insan ----
function human(o) {
  const S = o.skin, C = o.cloth, L = 0x5a3e2c, DK = 0x2f211b, M = K.metal, st = o.helm ? 0x9aa0ac : 0;
  // Zırh parçası başına görünüm no: 0 deri, 1 zincir, 2 kemik, 3 sınır beyi, 4 bozkurt, 5 evren
  const lk = o.look || (o.helm ? { armor: 1, helm: 1, glove: 1, pants: 1, boots: 1 } : {}), at = lk.armor ?? -1, ht = lk.helm ?? -1, gt = lk.glove ?? -1, pt = lk.pants ?? -1, bt = lk.boots ?? -1;
  const col = i => o.helm ? st : ARMC[i], trimOf = i => i === 1 && o.helm ? GOLD : ARMT[i] || GOLD, glowOf = i => ARML[i] || EMBER;
  const robe = !!o.robe, slim = o.hair && !o.beard && !o.robe && !o.quiver && at < 0, gob = !!o.ears, key = 'i' + JSON.stringify([gob, S, C, o.weapon, o.wtier, o.helm, o.hair, o.beard, at, ht, gt, pt, bt, robe, o.quiver, o.hood, slim, o.cl, o.kurt]);
  const au = o.aura, gx = au ? { emissive: au.c, emissiveIntensity: au.k } : {}, g = new THREE.Group(), m = multi(gx), ms = multi(gx); if (au) m.defines.GLOWM = ms.defines.GLOWM = 1; const u = { mats: [m, ms], aura: au, meshes: [], leg: new THREE.Vector4(), wind: { value: 0 } }; g.rotation.order = 'YXZ'; ms.defines.SKIRT = 1; ms.userData.leg = { value: u.leg }; ms.userData.wind = u.wind; // wind: uçarken kumaş toplanır
  const bone = (name, parent, at, make, mt = m) => { const b = name === 'body' ? g : new THREE.Group(); if (b !== g) { b.position.set(...at); parent.add(b); } u.meshes.push(add(b, cached(key + name, make), mt)); u[name] = b; return b; };

  bone('body', null, null, () => {
    const l = [], w = slim ? 0.86 : 1;
    l.push(P_(loft([[0.84, 0.158 * w, 0.122], [0.93, 0.166 * w, 0.126], [1.05, 0.148 * w, 0.11], [1.2, 0.174 * w, 0.124, 0, 0.005], [1.34, 0.202 * w, 0.138, 0, 0.01], [1.44, 0.207 * w, 0.124], [1.51, 0.15 * w, 0.096], [1.56, 0.066, 0.066]], 20), C, K.cloth), P_(loft([[1.5, 0.062, 0.062], [1.68, 0.053, 0.056]], 12), S, K.skin), P_(loft([[1.52, 0.1, 0.09], [1.57, 0.086, 0.08], [1.6, 0.092, 0.086]], 16), shade(C, 0.6), K.cloth));
    l.push(P_(loft([[0.945, 0.176 * w, 0.136], [1.0, 0.168 * w, 0.13]], 18), L, K.leather), P_(box(0.075, 0.07, 0.03), GOLD, M, [0, 0.972, 0.14]), P_(box(0.05, 0.045, 0.034), 0x3a2820, K.leather, [0, 0.972, 0.143]), P_(ball(0.055, 9, 7), L, K.leather, [0.15 * w, 0.9, 0.07], [0, 0, 0], [0.8, 1, 0.7]));
    if (at < 0 && !robe) l.push(P_(tube([[-0.15, 1.5, 0.07], [0, 1.25, 0.145], [0.13, 1.02, 0.12]], 0.018, 14), L, K.leather));
    if (robe) l.push(P_(tube([[-0.13, 1.5, 0.08], [-0.05, 1.3, 0.15], [-0.045, 0.98, 0.14]], 0.02, 14), GOLD, K.cloth), P_(tube([[0.13, 1.5, 0.08], [0.05, 1.3, 0.15], [0.045, 0.98, 0.14]], 0.02, 14), GOLD, K.cloth));
    if (at === 0) { // deri yelek
      const A = 0x7a5236; l.push(P_(loft([[0.99, 0.17, 0.132], [1.1, 0.165, 0.126], [1.25, 0.188, 0.142, 0, 0.008], [1.38, 0.212, 0.148, 0, 0.01], [1.47, 0.19, 0.122]], 20), A, K.leather), P_(tube([[0, 1.02, 0.138], [0, 1.25, 0.156], [0, 1.45, 0.145]], 0.008, 10), 0xd8c8a0, K.cloth)); for (let i = 0; i < 6; i++) l.push(P_(box(0.05, 0.007, 0.012), 0xd8c8a0, K.cloth, [0, 1.06 + i * 0.065, 0.15], [0, 0, i % 2 ? 0.5 : -0.5]));
    } else if (at > 0) {
      const A = col(at), T = trimOf(at), E = glowOf(at);
      l.push(P_(loft([[1.03, 0.166, 0.128], [1.1, 0.166, 0.13], [1.24, 0.196, 0.152, 0, 0.012], [1.36, 0.218, 0.16, 0, 0.016], [1.45, 0.205, 0.138, 0, 0.006], [1.52, 0.135, 0.102]], 22), A, M));
      l.push(P_(loft([[1.5, 0.112, 0.102], [1.57, 0.09, 0.088], [1.605, 0.1, 0.098]], 18), A, M), rim(0.1, 0.098, 0.009, T, [0, 1.605, 0]), P_(horn([[0, 1.06, 0.137], [0, 1.25, 0.168], [0, 1.44, 0.15]], 0.012, mid, 12), T, M));
      for (const s of [-1, 1]) l.push(P_(horn([[s * 0.02, 1.2, 0.168], [s * 0.1, 1.27, 0.155], [s * 0.17, 1.4, 0.1]], 0.009, mid, 12), T, M), P_(horn([[s * 0.02, 1.13, 0.155], [s * 0.1, 1.15, 0.137], [s * 0.16, 1.22, 0.085]], 0.007, mid, 10), T, M));
      for (let i = 0; i < 3; i++) l.push(P_(loft([[0.9 + i * 0.05, 0.184 - i * 0.004, 0.144 - i * 0.003], [0.965 + i * 0.05, 0.17 - i * 0.004, 0.132 - i * 0.003]], 20), i % 2 ? shade(A, 0.82) : A, M));
      if (at > 1) l.push(P_(torus(0.036, 0.009, 6.2832, 16), T, M, [0, 1.33, 0.176]), gem(E, 0.032, [0, 1.33, 0.18], [1, 1, 0.5]));
      if (at === 2) for (let i = 0; i < 4; i++) for (const s of [-1, 1]) l.push(P_(horn([[s * 0.03, 1.1 + i * 0.075, 0.158], [s * 0.12, 1.12 + i * 0.075, 0.14], [s * 0.19, 1.1 + i * 0.07, 0.05]], 0.013, mid, 10), 0xe6dcc0, K.leather));
      if (at === 4) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; l.push(P_(cone(0.05, 0.13, 5), i % 2 ? 0x8a8f9c : 0xb8bec9, K.fur, [Math.cos(a) * 0.15, 1.545, Math.sin(a) * 0.115], [Math.sin(a) * 1.9, 0, -Math.cos(a) * 1.9])); }
      if (at === 6) for (let r = 0; r < 4; r++) for (const s of [-1, 1]) l.push(P_(horn([[0, 1.13 + r * 0.075, 0.165], [s * 0.1, 1.17 + r * 0.075, 0.15], [s * 0.17, 1.13 + r * 0.075, 0.07]], 0.02, mid, 9), r % 2 ? T : shade(A, 1.25), K.leather));
      if (at === 7) { for (let i = 0; i < 5; i++) l.push(P_(cone(0.022, 0.11, 4), T, M, [(i - 2) * 0.045, 1.46 - Math.abs(i - 2) * 0.012, 0.15], [2.9, 0, 0])); for (const s of [-1, 1]) l.push(gem(E, 0.02, [s * 0.09, 1.36, 0.155], [1, 1, 0.5]), P_(horn([[s * 0.04, 1.08, 0.15], [s * 0.11, 1.18, 0.145], [s * 0.12, 1.3, 0.135]], 0.012, mid, 9), 0xc8443a, M)); }
      if (at === 8) for (const [x, y, h, a] of [[0.1, 1.42, 0.2, -0.5], [-0.1, 1.42, 0.2, 0.5], [0.05, 1.46, 0.15, -0.2], [-0.05, 1.46, 0.15, 0.2]]) l.push(P_(cone(0.032, h, 5), shade(A, 1.35), M, [x, y + 0.04, 0.13], [0.35, 0, a], [1, 1, 0.6]));
      if (at === 9) { for (const s of [-1, 1]) l.push(P_(horn([[s * 0.015, 1.06, 0.15], [s * 0.05, 1.2, 0.168], [s * 0.03, 1.3, 0.174]], 0.008, mid, 8), E, K.lit), P_(horn([[s * 0.04, 1.38, 0.165], [s * 0.1, 1.42, 0.14], [s * 0.17, 1.52, 0.09]], 0.024, tip(), 9), T, M)); }
      if (at === 5) for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) l.push(P_(cone(0.034, 0.075, 4), shade(A, 0.75 + (i + r) % 2 * 0.35), M, [(i - 2 + (r % 2) * 0.5) * 0.05, 1.12 + r * 0.055, 0.155 - Math.abs(i - 2) * 0.01], [2.9, 0, 0], [1, 1, 0.4]));
    }
    if (o.cl) l.push(...CL_BODY[o.cl](at, C, at > 0 ? col(at) : 0x7a5236, at > 0 ? trimOf(at) : GOLD, at > 0 ? glowOf(at) : 0xffc060));
    if (o.weapon === 'bow' || o.quiver) { l.push(P_(cyl(0.062, 0.05, 0.5, 12), L, K.leather, [0.08, 1.27, -0.2], [0.1, 0, -0.4]), P_(torus(0.062, 0.01), GOLD, M, [0.175, 1.5, -0.225], [1.5, 0.4, 0])); for (let i = 0; i < 5; i++) l.push(P_(cyl(0.005, 0.005, 0.2, 4), 0x8a6238, K.wood, [0.2 + (i % 3) * 0.02, 1.56, -0.23 + (i % 2) * 0.03], [0, 0, -0.4]), P_(box(0.03, 0.1, 0.006), i % 2 ? 0xf3ead8 : 0xc8443a, K.cloth, [0.23 + (i % 3) * 0.02, 1.64, -0.23 + (i % 2) * 0.03], [0, i, -0.4])); }
    return l;
  });

  // etek, cüppe ve bel altı levhalar: bacaklara göre şekil alır
  bone('skirt', g, [0, 0, 0], () => {
    const l = [], w = slim ? 0.86 : 1;
    if (robe || slim) l.push(P_(loft(dense([[0.1, 0.33, 0.3], [0.35, 0.27, 0.24], [0.65, 0.2, 0.17], [0.96, 0.168 * w, 0.126]]), 30, 0.07), C, K.cloth), P_(loft([[0.095, 0.336, 0.306], [0.15, 0.324, 0.292]], 30, 0.07, false), GOLD, K.cloth), P_(loft([[0.094, 0.33, 0.3], [0.1, 0.33, 0.3]], 30, 0.07), shade(C, 0.16), K.cloth), P_(loft(dense([[0.16, 0.09, 0.012, 0, 0.3], [0.35, 0.082, 0.012, 0, 0.252], [0.65, 0.07, 0.012, 0, 0.182], [0.96, 0.06, 0.012, 0, 0.137]]), 10), shade(C, 0.5), K.cloth));
    else l.push(P_(loft(dense([[0.6, 0.215, 0.185], [0.78, 0.192, 0.16], [0.95, 0.168, 0.128]], 3), 30, 0.07), C, K.cloth), P_(loft([[0.595, 0.213, 0.183], [0.6, 0.213, 0.183]], 30, 0.07), shade(C, 0.16), K.cloth));
    if (at > 0) { const A = col(at), T = trimOf(at);
      for (let i = 0; i < 6; i++) { const a = i * 1.0472 + 0.5236; l.push(P_(arcPlate(0.165, 0.225, 0.26, a - 0.42, 0.84, 6), A, M, [0, 0.79, 0], [0, 0, 0], [1.08, 1, 0.88]), P_(arcPlate(0.227, 0.23, 0.022, a - 0.42, 0.84, 6), T, M, [0, 0.665, 0], [0, 0, 0], [1.08, 1, 0.88])); }
      l.push(P_(loft([[0.52, 0.07, 0.01, 0, 0.215], [0.75, 0.062, 0.01, 0, 0.185], [0.95, 0.05, 0.01, 0, 0.142]], 10), C, K.cloth));
    }
    if (o.weapon === 'mace' && !o.helm) l.push(P_(loft([[0.55, 0.16, 0.012, 0, 0.2], [0.95, 0.14, 0.014, 0, 0.14], [1.4, 0.1, 0.012, 0, 0.152]], 12), L, K.leather)); // önlük
    return l;
  }, ms);

  bone('head', g, [0, 1.62, 0], () => {
    const l = [], D = shade(S, 0.62), hair = o.hair || 0x3a2820;
    if (gob) { face(o, l); if (o.weapon === 'staff') { l.push(P_(cone(0.2, 0.3, 12), C, K.cloth, [0, 0.42, -0.04], [-0.2, 0, 0])); for (let i = 0; i < 5; i++) l.push(P_(cone(0.03, 0.34, 5), [0xd0503a, 0xe0a030, 0x4a9a8a][i % 3], K.cloth, [(i - 2) * 0.07, 0.5, -0.06], [-0.3, 0, -(i - 2) * 0.28])); } return l; }
    l.push(P_(loft([[-0.015, 0.03, 0.03, 0, 0.055], [0.01, 0.06, 0.07, 0, 0.032], [0.06, 0.081, 0.098, 0, 0.012], [0.13, 0.093, 0.115], [0.2, 0.097, 0.121, 0, -0.004], [0.26, 0.088, 0.112, 0, -0.01], [0.305, 0.055, 0.072, 0, -0.014], [0.322, 0.015, 0.02, 0, -0.014]], 20), S, K.skin));
    l.push(P_(horn([[0, 0.165, 0.112], [0, 0.12, 0.135], [0, 0.092, 0.136], [0, 0.085, 0.108]], 0.017, t => 0.55 + 0.65 * Math.sin(t * 2.6), 10), S, K.skin), P_(ball(0.026, 9, 6), shade(S, 0.8), K.skin, [0, 0.056, 0.1], [0, 0, 0], [1.05, 0.32, 0.5]), P_(ball(0.03, 8, 6), S, K.skin, [0, 0.008, 0.082], [0, 0, 0], [1, 0.7, 0.7]));
    for (const s of [-1, 1]) l.push(P_(ball(0.0165, 9, 7), 0xf6f0e6, K.skin, [s * 0.036, 0.148, 0.1], [0, 0, 0], [1.15, 0.72, 0.8]), P_(ball(0.0085, 7, 5), 0x3a2416, K.skin, [s * 0.036, 0.148, 0.1125]), P_(horn([[s * 0.014, 0.172, 0.114], [s * 0.036, 0.179, 0.112], [s * 0.062, 0.17, 0.094]], 0.006, mid, 6), o.beard || o.hair || D, K.fur), P_(ball(0.022, 7, 6), S, K.skin, [s * 0.094, 0.135, -0.005], [0, 0, 0], [0.45, 1.2, 0.8]));
    if (o.kurt) l.push(...kurtFace(S, C));
    if (o.cl && ht < 0) l.push(...CL_HEAD[o.cl](C));
    if (o.hair) { // saç: tepe, ense, yanlar
      l.push(P_(loft([[0.17, 0.106, 0.105, 0, -0.03], [0.215, 0.108, 0.13, 0, -0.012], [0.27, 0.1, 0.128, 0, -0.013], [0.32, 0.067, 0.088, 0, -0.018], [0.34, 0.02, 0.03, 0, -0.02]], 20), hair, K.fur), P_(arcPlate(0.108, 0.1, 0.2, 1.35, 3.58, 14), hair, K.fur, [0, 0.13, -0.018], [0, 0, 0], [1, 1, 1.12]), P_(ball(0.09, 10, 8), hair, K.fur, [0, 0.12, -0.075], [0, 0, 0], [1, 1.25, 0.6]));
      for (let i = 0; i < 7; i++) l.push(P_(horn([[(i - 3) * 0.024, 0.3, 0.03], [(i - 3) * 0.032, 0.285, 0.105], [(i - 3) * 0.034, 0.215 + (i % 2) * 0.012, 0.122]], 0.02, tip(0.3), 8), hair, K.fur));
      if (slim) l.push(P_(horn([[0, 0.16, -0.12], [0.03, 0.02, -0.15], [0, -0.16, -0.15], [0.02, -0.34, -0.12]], 0.055, tip(0.2), 14), hair, K.fur)); else if (!o.beard) l.push(P_(horn([[0, 0.2, -0.13], [0, 0.12, -0.18], [0, -0.05, -0.17]], 0.034, tip(0.2), 10), hair, K.fur), P_(torus(0.03, 0.009), GOLD, M, [0, 0.165, -0.155], [0.9, 0, 0]));
    }
    if (o.beard) l.push(P_(loft([[-0.11, 0.012, 0.014, 0, 0.085], [-0.05, 0.045, 0.04, 0, 0.078], [0.01, 0.077, 0.075, 0, 0.04], [0.06, 0.09, 0.09, 0, 0.022], [0.09, 0.094, 0.04, 0, 0.0]], 16), o.beard, K.fur), P_(horn([[-0.05, 0.055, 0.1], [0, 0.074, 0.122], [0.05, 0.055, 0.1]], 0.013, mid, 8), o.beard, K.fur));
    if (o.hood) l.push(P_(loft([[0.19, 0.122, 0.13, 0, -0.035], [0.25, 0.12, 0.145, 0, -0.02], [0.31, 0.088, 0.115, 0, -0.03], [0.36, 0.03, 0.045, 0, -0.06]], 20), C, K.cloth), P_(arcPlate(0.122, 0.15, 0.3, 0.95, 4.38, 18), C, K.cloth, [0, 0.07, -0.028], [0, 0, 0], [1, 1, 1.1]), P_(horn([[-0.115, -0.06, 0.07], [-0.118, 0.12, 0.072], [-0.08, 0.265, 0.09], [0, 0.31, 0.1], [0.08, 0.265, 0.09], [0.118, 0.12, 0.072], [0.115, -0.06, 0.07]], 0.013, () => 1, 26), GOLD, K.cloth), P_(horn([[0, 0.33, -0.05], [0, 0.32, -0.17], [0, 0.2, -0.24]], 0.07, tip(), 10), C, K.cloth));
    if (ht === 0) l.push(P_(loft([[0.19, 0.115, 0.138, 0, -0.008], [0.26, 0.108, 0.13, 0, -0.012], [0.33, 0.06, 0.075, 0, -0.014], [0.35, 0.02, 0.02, 0, -0.014]], 18), 0x7a5236, K.leather), P_(loft([[0.17, 0.122, 0.146, 0, -0.008], [0.215, 0.124, 0.148, 0, -0.008]], 18), 0xb9a482, K.fur));
    if (ht > 0) {
      const A = col(ht), T = trimOf(ht), E = glowOf(ht);
      l.push(P_(loft([[0.17, 0.121, 0.146, 0, -0.006], [0.23, 0.121, 0.146, 0, -0.008], [0.29, 0.102, 0.124, 0, -0.012], [0.335, 0.062, 0.078, 0, -0.014], [0.36, 0.016, 0.02, 0, -0.014]], 22), A, M), P_(loft([[0.163, 0.126, 0.151, 0, -0.006], [0.195, 0.126, 0.151, 0, -0.006]], 22), T, M), P_(arcPlate(0.121, 0.13, 0.2, 1.0, 4.28, 18), A, M, [0, 0.07, -0.006], [0, 0, 0], [1, 1, 1.2]), P_(arcPlate(0.132, 0.15, 0.07, 1.5, 3.28, 14), A, M, [0, -0.045, -0.006], [0, 0, 0], [1, 1, 1.2]), P_(horn([[0, 0.2, 0.148], [0, 0.14, 0.152], [0, 0.09, 0.15]], 0.012, t => 1.1 - t * 0.35, 8), T, M), P_(horn([[0, 0.19, 0.147], [0, 0.3, 0.1], [0, 0.365, -0.01], [0, 0.3, -0.125]], 0.012, mid, 14), T, M));
      for (const s of [-1, 1]) l.push(P_(loft([[-0.03, 0.012, 0.03, s * 0.078, 0.085], [0.05, 0.012, 0.045, s * 0.098, 0.07], [0.17, 0.012, 0.05, s * 0.112, 0.06]], 10), A, M));
      if (ht === 1 || ht === 3) l.push(P_(horn([[0, 0.34, 0.1], [0, 0.46, 0.02], [0, 0.44, -0.13], [0, 0.26, -0.24], [0, 0.06, -0.25]], 0.062, t => 0.35 + 0.8 * Math.sin(Math.PI * Math.min(1, t * 1.05)), 22, 9), C, K.fur, [0, 0, 0], [0, 0, 0], [0.55, 1, 1]));
      for (const s of [-1, 1]) {
        if (ht === 2) l.push(P_(horn([[s * 0.11, 0.24, 0], [s * 0.21, 0.27, 0], [s * 0.25, 0.4, 0.03]], 0.032, tip(), 14), 0xe6dcc0, K.leather));
        if (ht === 3) for (let i = 0; i < 3; i++) l.push({ g: blade([[0, -0.026, 0.026, 0.006], [0.12, -0.02, 0.024, 0.005], [0.22 - i * 0.04, -0.001, 0.001, 0.001]]), c: T, k: M, p: [s * 0.122, 0.2 - i * 0.03, -0.02 - i * 0.03], r: [-0.5 - i * 0.25, s * 1.4, -s * 0.1] });
        if (ht === 6) l.push(P_(horn([[s * 0.1, 0.24, 0.04], [s * 0.2, 0.32, 0.02], [s * 0.2, 0.46, 0.08], [s * 0.12, 0.54, 0.14]], 0.032, tip(), 14), 0xe0dcb8, K.leather), P_(ball(0.014, 7, 5), E, K.lit, [s * 0.045, 0.23, 0.146]), P_(ball(0.01, 7, 5), E, K.lit, [s * 0.075, 0.245, 0.13]));
        if (ht === 7) l.push(P_(horn([[s * 0.12, 0.2, 0.05], [s * 0.15, 0.08, 0.03], [s * 0.13, -0.08, 0.02]], 0.03, mid, 10), 0xc8443a, K.cloth), ...[0, 1, 2].map(i => P_(cone(0.02, 0.15 + (i === 0 ? 0.08 : 0), 4), T === GOLD ? A : GOLD, M, [s * (0.02 + i * 0.04), 0.33 - i * 0.03, 0.11 - i * 0.02], [-0.25, 0, -s * i * 0.25])));
        if (ht === 8) l.push(...[0, 1, 2, 3].map(i => P_(cone(0.026, 0.26 - i * 0.045, 5), i % 2 ? 0xe6f6ff : shade(A, 1.35), M, [s * (0.02 + i * 0.032), 0.36 - i * 0.035, 0.05 - i * 0.05], [-0.12, 0, -s * (0.08 + i * 0.22)], [1, 1, 0.7])), P_(ball(0.012, 7, 5), E, K.lit, [s * 0.045, 0.228, 0.146]));
        if (ht === 9) l.push(P_(horn([[s * 0.09, 0.27, 0.03], [s * 0.21, 0.33, 0], [s * 0.27, 0.48, -0.04], [s * 0.2, 0.66, -0.02]], 0.038, tip(), 18), 0x1c1620, M), P_(horn([[s * 0.02, 0.33, 0.1], [s * 0.05, 0.42, 0.08], [s * 0.04, 0.52, 0.02]], 0.018, tip(), 8), T, M), P_(box(0.05, 0.011, 0.02), E, K.lit, [s * 0.045, 0.15, 0.147], [0, 0, s * 0.25]), P_(box(0.075, 0.13, 0.02), A, M, [s * 0.05, 0.08, 0.138], [0, s * 0.3, 0]));
        if (ht === 4) l.push(P_(cone(0.04, 0.12, 4), A, M, [s * 0.07, 0.38, 0.01], [-0.15, 0, -s * 0.2], [1, 1, 0.5]), P_(ball(0.013, 7, 5), E, K.lit, [s * 0.045, 0.235, 0.143]));
        if (ht === 5) l.push(P_(horn([[s * 0.08, 0.28, 0.02], [s * 0.16, 0.36, -0.06], [s * 0.15, 0.44, -0.2], [s * 0.1, 0.53, -0.3]], 0.034, tip(), 16), 0xe6d8b4, K.leather), P_(horn([[s * 0.12, 0.16, 0], [s * 0.18, 0.17, -0.07], [s * 0.19, 0.2, -0.16]], 0.02, tip(), 10), 0xe6d8b4, K.leather), P_(ball(0.013, 7, 5), E, K.lit, [s * 0.045, 0.225, 0.146]));
      }
      if (ht === 4) for (let i = 0; i < 9; i++) l.push(P_(cone(0.045, 0.17, 5), i % 2 ? 0x8a8f9c : 0xb8bec9, K.fur, [(i % 3 - 1) * 0.045, 0.3 - i * 0.045, -0.13 - Math.sin(i * 0.4) * 0.03], [-2.4, 0, 0]));
      if (ht > 1) l.push(gem(E, 0.022, [0, 0.215, 0.148], [1, 1.3, 0.5]));
    }
    return l;
  });

  for (const [N, s] of [['L', -1], ['R', 1]]) {
    const arm = bone('arm' + N, g, [s * (slim ? 0.225 : 0.255), 1.455, 0], () => {
      const l = [P_(loft([[-0.31, 0.046, 0.049], [-0.2, 0.057, 0.06], [-0.07, 0.066, 0.069], [0.02, 0.068, 0.07], [0.06, 0.04, 0.045]], 14), C, K.cloth)]; if (robe) l.push(P_(loft([[-0.32, 0.085, 0.09], [-0.2, 0.075, 0.08], [-0.02, 0.068, 0.07]], 16, 0.05), C, K.cloth));
      if (at === 0) l.push(P_(half(0.092, 14), 0x7a5236, K.leather, [s * 0.012, -0.01, 0], [0, 0, -s * 0.5], [1, 0.85, 1.05]));
      if (at > 0) { // üst üste binen omuzluklar
        const A = col(at), T = trimOf(at), E = glowOf(at), z = at > 2 ? 1.14 : 1;
        [[0.13, 0.035, 0.32], [0.112, -0.04, 0.5], [0.095, -0.105, 0.6]].forEach(([r, y, a], i) => l.push(P_(half(r * z, 18), i % 2 ? shade(A, 0.85) : A, M, [s * (0.02 + i * 0.012), y, 0], [0, 0, -s * a], [1, 0.8, 1.06]), P_(torus(r * z, 0.0075, 6.2832, 20), T, M, [s * (0.02 + i * 0.012), y, 0], [1.5708, s * a, 0], [1, 1.06, 1])));
        if (at === 2) for (let i = 0; i < 2; i++) l.push(P_(horn([[s * 0.06, 0.12, (i - 0.5) * 0.09], [s * 0.13, 0.19, (i - 0.5) * 0.12], [s * 0.15, 0.3, (i - 0.5) * 0.13]], 0.026, tip(), 10), 0xe6dcc0, K.leather));
        if (at === 3) l.push({ g: blade([[0, -0.07, 0.07, 0.012], [0.09, -0.085, 0.06, 0.01], [0.22, -0.002, 0.002, 0.002]]), c: T, k: M, p: [s * 0.045, 0.11, 0], r: [0, 1.5708, -s * 0.35] }, gem(E, 0.03, [s * 0.14, 0.06, 0], [0.6, 1, 1]));
        if (at === 4) { for (let i = 0; i < 9; i++) l.push(P_(cone(0.045, 0.15, 5), i % 2 ? 0x8a8f9c : 0xb8bec9, K.fur, [s * 0.01, 0.1, (i - 4) * 0.028], [(i - 4) * 0.35, 0, -s * 1.1])); l.push(...skull(0.95, 0.045, E, 0xc9d2e2, 0.0).map(e => ({ ...e, m: new THREE.Matrix4().makeRotationY(s * 1.57).setPosition(s * 0.11, 0.02, 0) }))); }
        if (at === 6) for (let i = 0; i < 4; i++) l.push(P_(horn([[s * (0.05 + i * 0.025), 0.12 - i * 0.045, (i % 2 - 0.5) * 0.08], [s * (0.14 + i * 0.02), 0.18 - i * 0.05, (i % 2 - 0.5) * 0.1], [s * (0.21 + i * 0.01), 0.3 - i * 0.07, (i % 2 - 0.5) * 0.08]], 0.026, tip(), 10), i % 2 ? T : 0xe0dcb8, K.leather));
        if (at === 7) { l.push(P_(torus(0.1, 0.018, 6.2832, 18), T, M, [s * 0.06, 0.1, 0], [1.57, s * 0.5, 0]), gem(E, 0.04, [s * 0.135, 0.06, 0], [0.6, 1.2, 1])); for (let i = 0; i < 5; i++) l.push(P_(cone(0.022, 0.13, 4), GOLD, M, [s * 0.1, 0.13, (i - 2) * 0.05], [(i - 2) * 0.28, 0, -s * 0.75])); }
        if (at === 8) for (let i = 0; i < 6; i++) l.push(P_(cone(0.04 - (i % 3) * 0.006, 0.34 - (i % 3) * 0.08, 5), i % 2 ? shade(A, 1.4) : 0xe6f6ff, M, [s * (0.04 + (i % 3) * 0.045), 0.17 - (i % 3) * 0.04, (i - 2.5) * 0.04], [(i - 2.5) * 0.16, 0, -s * (0.3 + (i % 3) * 0.35)], [1, 1, 0.7]));
        if (at === 9) { for (const [y, h] of [[0.12, 0.42], [0.05, 0.32], [-0.02, 0.24]]) l.push({ g: blade([[0, -0.05, 0.05, 0.012], [h * 0.4, -0.06, 0.035, 0.01], [h, -0.002, 0.002, 0.002]]), c: y > 0.1 ? T : A, k: M, p: [s * 0.05, y, -0.01], r: [0, 1.5708, -s * (1.0 - y * 4)] }); l.push(...skull(0.9, 0.03, E, 0x8a8090).map(e => ({ ...e, m: new THREE.Matrix4().makeRotationY(s * 1.57).setPosition(s * 0.12, 0.0, 0) }))); }
        if (at === 5) { for (let i = 0; i < 3; i++) l.push(P_(horn([[s * 0.05, 0.11 - i * 0.02, (i - 1) * 0.08], [s * 0.15, 0.17, (i - 1) * 0.11 - 0.02], [s * 0.2, 0.31 - i * 0.03, (i - 1) * 0.12 - 0.08]], 0.028, tip(), 12), 0xe6d8b4, K.leather)); l.push(gem(E, 0.032, [s * 0.145, 0.05, 0.03], [0.6, 1, 1])); }
      } if (o.cl) l.push(...CL_ARM[o.cl](s, at, C, at > 0 ? col(at) : 0x7a5236, at > 0 ? trimOf(at) : GOLD)); return l;
    });
    const fore = bone('fore' + N, arm, [0, -0.3, 0], () => {
      const l = [P_(loft([[-0.25, 0.033, 0.036], [-0.14, 0.045, 0.047], [-0.03, 0.05, 0.051], [0.03, 0.042, 0.045]], 14), robe || gob ? S : L, robe || gob ? K.skin : K.leather), P_(ball(0.045, 10, 8), S, K.skin, [0, -0.295, 0.008], [0, 0, 0], [0.72, 1.2, 0.95]), P_(horn([[s * -0.022, -0.265, 0.03], [s * -0.03, -0.3, 0.05], [s * -0.01, -0.33, 0.055]], 0.015, tip(0.6), 6), S, K.skin)];
      if (robe) l.push(P_(loft([[-0.21, 0.1, 0.11], [-0.1, 0.082, 0.088], [0.02, 0.07, 0.074]], 18, 0.06), C, K.cloth), P_(loft([[-0.215, 0.103, 0.113], [-0.185, 0.098, 0.107]], 18, 0.06), GOLD, K.cloth)); else l.push(P_(loft([[-0.06, 0.054, 0.055], [-0.03, 0.055, 0.056]], 14), DK, K.leather), P_(loft([[-0.215, 0.042, 0.045], [-0.19, 0.044, 0.047]], 14), DK, K.leather));
      if (gt === 0) l.push(P_(loft([[-0.24, 0.04, 0.043], [-0.1, 0.056, 0.058]], 14), 0x8a5e3e, K.leather));
      if (gt > 0) {
        const A = col(gt), T = trimOf(gt), E = glowOf(gt); l.push(P_(loft([[-0.245, 0.041, 0.044], [-0.13, 0.056, 0.058], [-0.035, 0.07, 0.072]], 16), A, M), rim(0.071, 0.073, 0.007, T, [0, -0.035, 0]), rim(0.044, 0.047, 0.006, T, [0, -0.24, 0]), P_(ball(0.048, 11, 8), A, M, [0, -0.292, 0.008], [0, 0, 0], [0.8, 1.15, 1]), P_(ball(0.052, 11, 8), A, M, [0, 0.0, -0.012], [0, 0, 0], [0.95, 0.9, 1]));
        if ([2, 5, 6, 8].includes(gt)) for (let i = 0; i < 3; i++) l.push(P_(horn([[s * 0.03, -0.29, (i - 1) * 0.024], [s * 0.05, -0.34, (i - 1) * 0.026], [s * 0.035, -0.39, (i - 1) * 0.026]], 0.01, tip(), 7), 0xe6dcc0, K.leather)); if (gt > 1) l.push(gem(E, 0.018, [s * 0.062, -0.12, 0], [0.5, 1.4, 1]));
        if ([3, 5, 7, 9].includes(gt)) l.push({ g: blade([[0, -0.03, 0.03, 0.006], [0.12, -0.001, 0.001, 0.001]]), c: T, k: M, p: [s * 0.055, -0.05, -0.02], r: [-0.6, 1.57, 0] });
      }
      if (o.helm && o.weapon === 'sword' && s < 0) { // kalkan
        const m4 = new THREE.Matrix4().makeRotationY(-1.5708).setPosition(-0.085, -0.13, 0.02), q = [P_(loft([[-0.42, 0.012, 0.01], [-0.25, 0.14, 0.024], [0, 0.225, 0.035], [0.2, 0.23, 0.035], [0.27, 0.2, 0.025]], 20), C, K.cloth), P_(loft([[-0.45, 0.01, 0.006], [-0.26, 0.16, 0.014], [0, 0.246, 0.02], [0.21, 0.25, 0.02], [0.295, 0.215, 0.014]], 20), st, M, [0, 0, -0.008]), P_(ball(0.06, 12, 8), GOLD, M, [0, 0.03, 0.03], [0, 0, 0], [1, 1, 0.6]), P_(box(0.03, 0.5, 0.012), GOLD, M, [0, -0.04, 0.034]), P_(box(0.36, 0.03, 0.012), GOLD, M, [0, 0.06, 0.034])]; q.forEach(e => l.push({ ...e, m: m4 }));
      }
      if (s > 0 && o.weapon) l.push(...(o.weapon === 'bow' ? weaponParts('bow', o.wtier || 0).map(e => ({ ...e, m: e.m ? GRIP_BOW.clone().multiply(e.m) : GRIP_BOW })) : place(weaponParts(o.weapon, o.wtier || 0), 0, -0.3, 0.02, 1.35).map((e, i) => e)));
      return l;
    });
    const leg = bone('leg' + N, g, [s * 0.098, 0.9, 0], () => {
      const p = gob ? S : pt === 0 ? 0x7a5236 : shade(L, 0.72), l = [P_(loft([[-0.43, 0.056, 0.062], [-0.26, 0.076, 0.08], [-0.08, 0.093, 0.1], [0.04, 0.088, 0.096]], 16), p, gob ? K.skin : pt === 0 ? K.leather : K.cloth)];
      if (pt > 0) { const A = col(pt), T = trimOf(pt); l.push(P_(loft([[-0.38, 0.066, 0.072, 0, 0.004], [-0.22, 0.086, 0.092, 0, 0.005], [-0.1, 0.1, 0.106]], 16), A, M), rim(0.067, 0.073, 0.007, T, [0, -0.375, 0.004]), P_(horn([[0, -0.37, 0.078], [0, -0.22, 0.1], [0, -0.1, 0.108]], 0.008, mid, 8), T, M)); } return l;
    });
    bone('shin' + N, leg, [0, -0.43, 0], () => {
      const B = bt > 0 ? shade(col(bt), 0.6) : bt === 0 ? 0x7a5236 : DK, l = [P_(loft([[-0.42, 0.045, 0.054], [-0.3, 0.049, 0.054, 0, -0.004], [-0.14, 0.063, 0.071, 0, -0.012], [0, 0.056, 0.061]], 16), B, K.leather), P_(loft([[-0.09, 0.07, 0.077, 0, -0.01], [-0.04, 0.073, 0.079, 0, -0.008]], 16), bt === 0 ? 0xb9a482 : L, bt === 0 ? K.fur : K.leather), P_(loft([[-0.462, 0.047, 0.125, 0, 0.045], [-0.43, 0.05, 0.125, 0, 0.042], [-0.39, 0.044, 0.085, 0, 0.018], [-0.35, 0.044, 0.05]], 18), B, K.leather), P_(loft([[-0.475, 0.052, 0.132, 0, 0.045], [-0.455, 0.052, 0.132, 0, 0.045]], 18), 0x1f1512, K.leather)];
      if (pt > 0) { const A = col(pt), T = trimOf(pt); l.push(P_(ball(0.062, 12, 9), A, M, [0, 0.005, 0.026], [0, 0, 0], [1, 1.1, 0.8]), P_({ 2: cone(0.02, 0.09, 6), 5: cone(0.022, 0.12, 6), 6: cone(0.022, 0.12, 6), 8: cone(0.028, 0.16, 5), 9: cone(0.026, 0.17, 4) }[pt] || ball(0.018, 8, 6), pt === 2 || pt === 5 || pt === 6 ? 0xe6dcc0 : T, pt === 2 || pt === 5 || pt === 6 ? K.leather : M, [0, 0.01, 0.085], [1.4, 0, 0])); }
      if (bt > 0) { const A = col(bt), T = trimOf(bt); l.push(P_(loft([[-0.37, 0.052, 0.058, 0, 0.004], [-0.22, 0.063, 0.069, 0, -0.002], [-0.08, 0.076, 0.082, 0, -0.006]], 16), A, M), rim(0.077, 0.083, 0.007, T, [0, -0.08, -0.006]), P_(horn([[0, -0.37, 0.064], [0, -0.22, 0.07], [0, -0.08, 0.078]], 0.009, mid, 8), T, M), P_(loft([[-0.45, 0.052, 0.13, 0, 0.046], [-0.415, 0.05, 0.115, 0, 0.038], [-0.37, 0.046, 0.066, 0, 0.012]], 18), A, M)); for (let i = 0; i < 3; i++) l.push(rim(0.05 - i * 0.002, 0.03, 0.005, T, [0, -0.425 + i * 0.012, 0.1 - i * 0.035], [0.5, 0, 0])); if (bt === 5 || bt === 4 || bt > 5) l.push(P_(horn([[0, -0.2, -0.07], [0, -0.17, -0.13], [0, -0.1, -0.17]], 0.018, tip(), 8), bt > 6 ? T : 0xe6d8b4, bt > 6 ? M : K.leather)); } return l;
    });
  }
  if (at > 0 || o.robe && at >= 0) { const c = new THREE.Group(); c.position.set(0, 1.5, -0.125); g.add(c); u.meshes.push(add(c, cached('pelerin' + C, () => capeGeo(C)), capeMat(C))); u.cape = c; }
  if (o.weapon === 'staff') { const s = glow(ORB[o.wtier || 0], 0.8, 0.6); s.position.set(0, -0.3 + Math.cos(1.35) * 1.31, 0.02 + Math.sin(1.35) * 1.31); u.foreR.add(s); }
  u.legL.rotation.z = -0.05; u.legR.rotation.z = 0.05; u.armL.rotation.z = -0.13; u.armR.rotation.z = 0.13; g.userData = u; bend(u); return g;
}
const GRIP_BOW = new THREE.Matrix4().makeBasis(new V3(0, -1, 0), new V3(0, 0, 1), new V3(-1, 0, 0)).setPosition(0, 0.01, 0.02);
// Diz, dirsek ve pelerin: kalça ile omzun açısından türetilir
// faz: yürüyüş fazı. Diz, bacak öne gelirken bükülür; arkada düzdür
function bend(u, speed = 0, dt = 0, faz = null) {
  if (!u.shinL) return; const run = clamp(speed / 6, 0, 1.3);
  for (const s of ['L', 'R']) { const a = u['leg' + s].rotation.x; u['shin' + s].rotation.x = faz === null || run < 0.05 ? 0.07 + Math.abs(a) * 0.3 : 0.1 + run * 1.05 * Math.pow(Math.max(0, (s === 'L' ? -1 : 1) * Math.cos(faz - 0.45)), 1.3); u['fore' + s].rotation.x = -0.24 - run * 0.35 - clamp(-u['arm' + s].rotation.x, 0, 1.6) * 0.28; }
  if (u.cape) { const w = 0.08 + Math.min(0.95, run * 0.72); u.cape.rotation.x = lerp(u.cape.rotation.x || 0.08, w, dt ? Math.min(1, dt * 5) : 1); }
  drape(u);
}
const drape = u => u.leg && u.leg.set(u.legL.rotation.x, u.legR.rotation.x, u.shinL.rotation.x, u.shinR.rotation.x);

// ---- unique silahlar ----
const feather = (n, x, y, s, c, len = 0.26) => Array.from({ length: n }, (_, i) => ({ g: blade([[0, -0.03, 0.03, 0.007], [len * 0.45, -0.034, 0.03, 0.006], [len - i * 0.045, -0.001, 0.001, 0.001]]), c, k: K.metal, p: [s * (x + i * 0.02), y - i * 0.035, 0], r: [0, 0, -s * (0.75 + i * 0.36)] }));
const UNIQUE_PARTS = {
  sword: (E, D) => [E_(blade([[0.2, -0.05, 0.05, 0.018], [0.27, -0.062, 0.062, 0.021], [0.31, -0.15, 0.15, 0.012, 0.5], [0.38, -0.086, 0.086, 0.021], [0.62, -0.066, 0.066, 0.02], [0.98, -0.076, 0.076, 0.018], [1.18, -0.098, 0.098, 0.014], [1.3, -0.062, 0.062, 0.013], [1.62, -0.001, 0.001, 0.001]]), 0xaeb6c4, 0.018, 0.66), P_(blade([[0.24, -0.012, 0.012, 0.0245, 0.2], [0.7, -0.022, 0.022, 0.0235, 0.2], [1.2, -0.014, 0.014, 0.018, 0.2], [1.45, -0.002, 0.002, 0.011, 0.2]]), E, K.lit), ...[0.48, 0.66, 0.84, 1.02].flatMap((y, i) => [-1, 1].map(s => P_(box(0.05, 0.008, 0.044 - i * 0.003), E, K.lit, [s * 0.034, y + 0.02, 0], [0, 0, s * 0.85]))),
    ...[-1, 1].flatMap(s => [...feather(4, 0.05, 0.2, s, GOLD, 0.3), P_(horn([[s * 0.02, 0.17, 0], [s * 0.14, 0.12, 0], [s * 0.25, 0.05, 0]], 0.026, tip(), 12), D, K.metal)]), P_(cyl(0.07, 0.07, 0.07, 18), D, K.metal, [0, 0.17, 0], [1.57, 0, 0]), P_(torus(0.066, 0.011, 6.2832, 20), GOLD, K.metal, [0, 0.17, 0.036]), P_(torus(0.066, 0.011, 6.2832, 20), GOLD, K.metal, [0, 0.17, -0.036]), P_(ball(0.046, 14, 10), E, K.lit, [0, 0.17, 0], [0, 0, 0], [1, 1, 1.05]), ...grip(-0.2, 0.1, 0.028, D, GOLD), P_(torus(0.036, 0.012), GOLD, K.metal, [0, -0.205, 0], [1.57, 0, 0]), gem(E, 0.045, [0, -0.265, 0], [0.8, 1.3, 0.8])],
  mace: (E, D) => [P_(cyl(0.022, 0.028, 0.95, 12), D, K.metal, [0, 0.33, 0]), ...[0.2, 0.36, 0.52, 0.68].map(y => P_(torus(0.03, 0.01, 6.2832, 14), GOLD, K.metal, [0, y, 0], [1.57, 0, 0])), P_(ball(0.1, 16, 12), E, K.lit, [0, 0.98, 0]), ...flange(6, 0.98, 0.215, 0.2, 0xb4bcca, 0.016, 0.085), ...flange(6, 0.98, 0.15, 0.13, GOLD, 0.012, 0.085).map(e => ({ ...e, r: [0, e.r[1] + 0.5236, 0] })), P_(torus(0.225, 0.014, 6.2832, 30), GOLD, K.metal, [0, 0.98, 0], [1.57, 0, 0]), P_(cone(0.05, 0.26, 12), 0xb4bcca, K.metal, [0, 1.29, 0]), P_(torus(0.05, 0.013, 6.2832, 16), GOLD, K.metal, [0, 1.18, 0], [1.57, 0, 0]), P_(cyl(0.085, 0.032, 0.12, 14), GOLD, K.metal, [0, 0.78, 0]), ...Array.from({ length: 6 }, (_, i) => gem(E, 0.028, [Math.cos(i * 1.047) * 0.245, 0.98, Math.sin(i * 1.047) * 0.245])), ...grip(-0.16, 0.14, 0.029, D, GOLD), P_(ball(0.045, 12, 9), GOLD, K.metal, [0, -0.19, 0]), gem(E, 0.035, [0, -0.25, 0])],
  staff: (E, D) => [P_(horn([[0, -0.62, 0], [0, 0.3, 0], [0, 1.06, 0]], 0.026, t => 1.15 - 0.25 * t, 20, 12), D, K.metal), ...[-0.45, -0.2, 0.3, 0.55, 0.8, 1.0].map(y => P_(torus(0.033, 0.01, 6.2832, 14), GOLD, K.metal, [0, y, 0], [1.57, 0, 0])), P_(tube(Array.from({ length: 15 }, (_, i) => [Math.cos(i * 0.9) * 0.032, 0.25 + i * 0.054, Math.sin(i * 0.9) * 0.032]), 0.006, 50), E, K.lit), P_(new THREE.TorusGeometry(0.235, 0.024, 10, 40, 4.7), GOLD, K.metal, [0, 1.36, 0], [0, 0, -0.78]), P_(new THREE.TorusGeometry(0.17, 0.009, 8, 34), E, K.lit, [0, 1.36, 0], [1.1, 0.4, 0]), P_(new THREE.IcosahedronGeometry(0.105, 0), E, K.lit, [0, 1.36, 0]), ...[-1, 1].flatMap(s => feather(3, 0.05, 1.14, s, 0xb4bcca, 0.34)), ...[0, 1, 2, 3, 4].map(i => { const a = -0.75 + i * 1.16; return gem(E, 0.03, [Math.cos(a) * 0.29, 1.36 + Math.sin(a) * 0.29, 0], [0.7, 1.3, 0.7]); }), P_(cyl(0.06, 0.03, 0.1, 14), GOLD, K.metal, [0, 1.1, 0]), P_(cone(0.035, 0.2, 8), GOLD, K.metal, [0, -0.7, 0], [3.1416, 0, 0]), ...grip(-0.14, 0.18, 0.035, D, GOLD)],
  bow: (E, D) => [...[-1, 1].flatMap(s => [limb(s, [[0.31, 0], [0.37, 0.17], [0.27, 0.44], [0.07, 0.64], [-0.03, 0.72]], 0.036, D, K.metal), limb(s, [[0.02, 0.67], [-0.09, 0.77], [-0.06, 0.9], [0.08, 0.99]], 0.026, GOLD, K.metal, tip()), limb(s, [[0.352, 0.1], [0.385, 0.2], [0.295, 0.43], [0.1, 0.62]], 0.011, E, K.lit, () => 1), ...[0, 1, 2, 3, 4].map(i => ({ g: blade([[0, -0.032, 0.032, 0.007], [0.14, -0.026, 0.026, 0.006], [0.34 - i * 0.045, -0.001, 0.001, 0.001]]), c: i % 2 ? GOLD : 0xb4bcca, k: K.metal, p: [0.38 - i * 0.045, s * (0.13 + i * 0.09), 0], r: [0, 0, s > 0 ? -0.7 + i * 0.2 : -2.44 - i * 0.2] })), P_(torus(0.04, 0.012, 6.2832, 14), GOLD, K.metal, [0.318, s * 0.12, 0], [1.57, 0, 0]), gem(E, 0.028, [0.24, s * 0.5, 0.022])]), P_(ball(0.045, 14, 10), E, K.lit, [0.375, 0, 0]), P_(torus(0.056, 0.012, 6.2832, 18), GOLD, K.metal, [0.375, 0, 0], [0, 1.57, 0]), string(0.72, E, K.lit), ...grip(-0.11, 0.11, 0.032, D, GOLD).map(e => ({ ...e, m: new THREE.Matrix4().setPosition(0.31, 0, 0) }))],
};
const EL_DARK = { fire: 0x3a1c1c, ice: 0x24344e, storm: 0x2a2448, holy: 0x5a4020, venom: 0x20341e };

// ---- aura: silahın üstünde akan enerji kabuğu ----
const auraMats = {};
function auraMat(c, k) {
  const id = c + '-' + k; return auraMats[id] || (auraMats[id] = new THREE.ShaderMaterial({
    uniforms: { uT: U.uT, uN: U.uN, uC: { value: new THREE.Color(c) }, uK: { value: k } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    vertexShader: 'attribute float aK; uniform float uT; varying vec3 p,n,v; varying float k; void main(){ p=position; k=(aK>.5&&aK<1.5)||aK>8.5?1.:0.; vec4 m=modelViewMatrix*vec4(position+normal*(.012+.008*sin(uT*3.+position.y*7.)),1.); n=normalMatrix*normal; v=-m.xyz; gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float uT,uK; uniform vec3 uC; varying vec3 p,n,v; varying float k;${NOISE}
 void main(){ if(k<.5) discard; float f=fb(vec3(p.xz*11.,p.y*5.5-uT*1.9)),r=pow(1.-abs(dot(normalize(n),normalize(v))),1.6); float a=(smoothstep(.42,.8,f)*.55+r*.45)*uK; gl_FragColor=vec4(mix(uC,vec3(1.),a*a*.35)*a,a); }`,
  }));
}
// Silahın görünen parıltısı: { c renk, k güç, el element }
// Reverse eşya kademe kademe parlar: +1 hafif, +5 orta, +11 belirgin, +21 göz alıcı
const REB_AURA = [[21, 0xffe9a0, 1.3, 'holy'], [11, 0xff3a2a, 1.05, 'fire'], [5, 0xb04aff, 0.85, 'storm'], [1, 0x3affc8, 0.68, 'ice']];
function auraOf(it) {
  if (!it) return null; const el = elementOf(it), p = it.plus, R = it.reb && REB_AURA.find(q => it.reb >= q[0]); if (el) return { c: ELEMENT[el].c, k: R ? R[2] + 0.15 : 0.62 + Math.max(0, p - 4) * 0.07, el, big: R && it.reb > 10 }; if (R) return { c: R[1], k: R[2], el: R[3], big: it.reb > 10 };
  return p >= 10 ? { c: 0xffc23a, k: 1.05, el: 'holy' } : p >= 9 ? { c: 0xff5a20, k: 0.9, el: 'fire' } : p === 8 ? { c: 0x9a6cff, k: 0.72, el: 'storm' } : p === 7 ? { c: 0x3f8cff, k: 0.6, el: 'ice' } : null;
}
// Zırhın parıltısı: en az üç parça +7 olunca başlar, beş parçanın en düşüğü yükseldikçe güçlenir
function bodyAura(eq) {
  const l = DEF_SLOTS.map(s => eq[s]).filter(i => i && i.plus >= 7).sort((a, b) => (b.reb || 0) - (a.reb || 0) || b.plus - a.plus); if (l.length < 3) return null; const a = auraOf({ ...l[2], slot: 'x' }); return { c: a.c, k: (0.1 + a.k * 0.24) * (l.length / 5), full: l.length === 5 && a.k > 0.85 };
}
function weaponFor(it, kind) {
  const g = new THREE.Group(), el = elementOf(it), au = auraOf(it), tier = it ? it.tier : 0, parts = () => el ? UNIQUE_PARTS[kind](ELEMENT[el].c, EL_DARK[el]) : weaponParts(kind, tier), geo = cached((el ? 'wU' + kind + el : 'w' + kind + tier) + (kind === 'bow' ? 'g' : ''), () => parts().filter(e => !e.str));
  const m = multi(au ? { emissive: au.c, emissiveIntensity: 0.06 + au.k * 0.2 } : {}); if (au) m.defines.GLOWM = 1; if (it && it.rar >= 2) m.defines.GLINT = 1; add(g, geo, m);
  if (au) { const s = add(g, geo, auraMat(au.c, au.k), 0, 0, 0, false); s.receiveShadow = false; s.renderOrder = 3; }
  if (kind === 'staff') { const s = glow(au ? au.c : ORB[tier], 0.6 + tier * 0.1 + (el ? 0.35 : 0), 0.45); s.position.y = 1.33; g.add(s); }
  if (au) for (const y of kind === 'bow' ? [-0.5, 0, 0.5] : [0.4, 0.8, 1.2]) { const s = glow(au.c, 0.6 + au.k * 0.25, 0.05 + au.k * 0.06); s.position.set(kind === 'bow' ? 0.2 : 0, y, 0); g.add(s); }
  g.userData = { au, kind }; g.visible = !!it; if (kind === 'bow') { const s = strOf[el || tier] || (strOf[el || tier] = parts().find(e => e.str)); rigBow(g, s.str, s.c); } return g;
}
const strOf = {};
// Silahtan çıkan kıvılcım, buz, zehir damlası
const fxP = new V3(); let fxAcc = 0;
function weaponFx(dt, g, big, body) {
  if (body && body.full && rnd() < dt * 9) { const a = rand(0, 6.28), q = body.at; emit(q.x + Math.cos(a) * 0.45, q.y + rand(0.1, 1.2), q.z + Math.sin(a) * 0.45, 0, rand(0.4, 0.9), 0, rnd() < 0.3 ? 0xffffff : body.c, { life: rand(0.6, 1.1), size: rand(0.05, 0.11), end: 0.2, a: 0.8 }); }
  const au = g && g.userData.au; if (!au) return; fxAcc += dt * (10 + au.k * 22); if (fxAcc < 1) return; g.updateWorldMatrix(true, false);
  for (; fxAcc >= 1; fxAcc--) {
    const bow = g.userData.kind === 'bow'; fxP.set(bow ? rand(0.05, 0.36) : rand(-0.05, 0.05), bow ? rand(-0.8, 0.8) : g.userData.kind === 'sword' ? rand(0.3, 1.45) : rand(0.75, 1.45), rand(-0.02, 0.02)).applyMatrix4(g.matrixWorld); const z = big ? 1 : 0.42, r = () => rand(-0.15, 0.15) * z, e = au.el;
    if (e === 'fire') emit(fxP.x, fxP.y, fxP.z, r(), rand(0.3, 0.9) * z, r(), rnd() < 0.5 ? au.c : 0xffb050, { life: rand(0.3, 0.7), size: rand(0.07, 0.15) * z, end: 0.1, a: 0.75 });
    else if (e === 'ice') emit(fxP.x, fxP.y, fxP.z, r(), rand(-0.45, -0.1) * z, r(), rnd() < 0.4 ? 0xffffff : au.c, { life: rand(0.6, 1.1), size: rand(0.035, 0.08) * z, end: 0.3, a: 0.9 });
    else if (e === 'storm') { for (let i = 0; i < 3; i++) emit(fxP.x + r() * 0.8, fxP.y + r() * 0.8, fxP.z + r() * 0.8, 0, 0, 0, i ? au.c : 0xffffff, { life: rand(0.06, 0.16), size: rand(0.05, 0.12) * z }); }
    else if (e === 'venom') emit(fxP.x, fxP.y, fxP.z, r() * 0.4, 0, r() * 0.4, au.c, { life: rand(0.5, 0.9), size: rand(0.05, 0.1) * z, end: 0.4, g: 2.2 * z, a: 0.85 });
    else emit(fxP.x, fxP.y, fxP.z, r() * 0.5, rand(0.1, 0.35) * z, r() * 0.5, rnd() < 0.4 ? 0xfff6d8 : au.c, { life: rand(0.5, 1), size: rand(0.045, 0.1) * z, end: 0.2, a: 0.85 });
  }
}
