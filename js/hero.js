// Oyuncunun görünen hâli: birinci şahısta eller, üçüncü şahısta gövde. Ayrıca kamera ve nişan.
const CAMKEY = 'demir-sancak-kamera', CAM_MAX = 9;
let hero = null;
pl.camT = 0; pl.camG = 0; pl.camD = 0; pl.walk = 0; pl.hyaw = 0; pl.combo = 0; pl.deadT = 0; // camT: istenen uzaklık (0 = kendi gözünden)
try { pl.camT = pl.camG = clamp(+localStorage.getItem(CAMKEY) || 0, 0, CAM_MAX); } catch (e) { }
function setCam(d) { pl.camT = d < 1.8 ? 0 : Math.min(CAM_MAX, d); if (pl.camT) pl.camLast = pl.camT; try { localStorage.setItem(CAMKEY, pl.camT); } catch (e) { } }
const toggleCam = () => { setCam(pl.camT ? 0 : pl.camLast || 4.2); log(pl.camT ? 'Üçüncü şahıs kamera. Tekerlekle yaklaş, uzaklaş.' : 'Kendi gözünden bakış'); };
const third = () => pl.camD > 0.6;

// ---- üçüncü şahıs gövde ----
function heroModel(c, nation, eq) { // kendi karakterimiz ve odadaki oyuncular
  const T = s => lookOf(eq[s]), bare = T('helm') < 0 && c !== 'buyucu', look = {}; for (const s of DEF_SLOTS) look[s] = T(s);
  const g = humanoid({ skin: nation === 'karakurt' ? KURT_SKIN : 0xc99a74, kurt: nation === 'karakurt', cl: c, aura: bodyAura(eq), cloth: NATIONS[nation].color, look, hair: bare ? { savasci: 0x33211a, okcu: 0x6b4226, rahip: 0x8a7a68 }[c] : undefined, beard: bare || T('helm') === 0 ? { savasci: 0x33211a, rahip: 0x8a7a68 }[c] : undefined, robe: c === 'buyucu' || c === 'rahip', quiver: c === 'okcu', hood: c === 'buyucu' && T('helm') < 0 });
  const kind = CLASSES[c].weapon, w = weaponFor(eq.weapon, kind), u = g.userData; u.weapon = w;
  if (kind === 'bow') { GRIP_BOW.decompose(w.position, w.quaternion, w.scale); u.foreL.add(w); } else { w.position.set(0, -0.3, 0.02); w.rotation.x = kind === 'staff' ? 1.15 : 1.45; u.foreR.add(w); } return g;
}
function refreshHero() {
  const ry = hero ? hero.rotation.y : pl.yaw + Math.PI; if (hero) scene.remove(hero); hero = heroModel(P.cls, P.nation, P.eq); const u = hero.userData; if (NET.on) NET.specDirty = true;
  const s = new THREE.Mesh(slash.geometry, slash.material); s.position.set(0, 1.2, 0.15); s.scale.setScalar(1.35); s.visible = false; hero.add(s); u.slash = s;
  hero.rotation.y = ry; hero.visible = false; hero.position.copy(pl.pos); scene.add(hero); heroWings();
}
const ease = t => t * t * (3 - 2 * t);
function animHero(dt, speed) {
  if (!hero) return; hero.visible = third(); if (!hero.visible) return;
  const u = hero.userData, kind = hand.userData.kind, run = clamp(speed / 6, 0, 1.4), k = 1 - pl.swing, act = pl.swing > 0;
  pl.walk += speed * dt * 1.75; pl.run = lerp(pl.run || 0, run, Math.min(1, dt * 10));
  // gövde yürünen yöne döner, vururken nişana bakar
  let want = 0; if (speed > 0.8 && !act && !firing) { want = Math.atan2(pl.vx, pl.vz) - (pl.yaw + Math.PI); want = Math.atan2(Math.sin(want), Math.cos(want)); if (Math.abs(want) > 1.9) want -= Math.sign(want) * Math.PI; want = clamp(want, -1.1, 1.1) * (1 - 0.7 * (pl.lean || 0)); }
  pl.hyaw = lerp(pl.hyaw, want, Math.min(1, dt * 10));
  const sw = Math.sin(pl.walk) * 0.7 * pl.run, breath = Math.sin(time * 1.9) * 0.025, air = pl.onGround ? 0 : 1;
  let L = -sw * 0.8 + breath, R = sw * 0.55 - (kind === 'staff' ? 0.75 : 0.22) - breath, Lz = -0.15, Rz = 0.15, twist = 0, lean = pl.run * 0.09 + (pl.dash ? 0.35 : 0), Ry = 0;
  if (kind === 'bow') { L = -0.35 - sw * 0.4; if (act || firing) { L = -1.5; R = -1.05 + pl.swing * 0.25; Rz = 0.5; twist = -0.35; } }
  else if (act && kind === 'staff') { const q = Math.sin(k * Math.PI); R = -0.75 - q * 1.15; L = -q * 1.3; twist = q * 0.25; }
  else if (act) {
    const up = k < 0.28 ? ease(k / 0.28) : 1 - ease(clamp((k - 0.28) / 0.34, 0, 1)), back = ease(clamp((k - 0.72) / 0.28, 0, 1)), cut = k < 0.28 ? 0 : (1 - up) * (1 - back);
    if (pl.combo % 2) { R = lerp(R, -1.35, Math.max(up, cut)); Ry = (up * -1.5 + cut * 1.2); twist = up * -0.6 + cut * 0.55; } else { R = lerp(R, -2.75, up) + cut * -0.55; Rz = 0.1 - cut * 0.5; twist = up * -0.35 + cut * 0.4; }
    L = -0.6 * Math.max(up, cut); lean += cut * 0.16;
  }
  if (air) { L -= 0.5; Rz += 0.15; Lz -= 0.35; }
  const f = Math.min(1, dt * 26), set = (b, x, y, z) => { b.rotation.x = lerp(b.rotation.x, x, f); b.rotation.y = lerp(b.rotation.y, y, f); b.rotation.z = lerp(b.rotation.z, z, f); };
  set(u.armL, L, 0, Lz); set(u.armR, R, Ry, Rz); set(u.legL, air ? 0.5 : sw, 0, -0.055); set(u.legR, air ? -0.65 : -sw, 0, 0.055); set(u.head, clamp(-pl.pitch * 0.6, -0.6, 0.6), -pl.hyaw * 0.7 - twist * 0.7, 0); bend(u, pl.onGround ? speed : 0, dt, pl.walk);
  if (kind === 'bow' && (act || firing)) { u.foreL.rotation.x = -0.06; u.foreR.rotation.x = -1.75 + pl.swing * 0.7; } else if (act && kind !== 'staff') u.foreR.rotation.x = lerp(-0.9, -0.12, clamp(k * 2.2, 0, 1)); if (u.aura) u.aura.at = hero.position; weaponFx(dt, u.weapon, true, u.aura);
  hero.rotation.set(lean, pl.yaw + Math.PI + pl.hyaw + twist, 0); hero.position.set(pl.pos.x, pl.sy + Math.abs(Math.cos(pl.walk)) * 0.055 * pl.run, pl.pos.z);
  u.slash.visible = !!cls().melee && k > 0.3 && k < 0.8; if (u.slash.visible) { const q = (k - 0.3) / 0.5; slash.material.opacity = Math.sin(q * Math.PI) * 0.5; if (pl.combo % 2) u.slash.rotation.set(-1.5, 0, -0.9 + q * 1.7); else u.slash.rotation.set(-0.35, 1.45, 1.1 - q * 1.6, 'YXZ'); }
}

// ---- birinci şahıs eller ----
const hand = new THREE.Group(); camera.add(hand); hand.visible = false;
function refreshHand() {
  while (hand.children.length) hand.remove(hand.children[0]);
  const w = P.eq.weapon, kind = cls().weapon, g = weaponFor(w, kind), au = g.userData.au, N = NATIONS[P.nation].color, gt = Math.max(0, lookOf(P.eq.glove)), SK = gt ? shade(ARMC[gt], 0.85) : P.nation === 'karakurt' ? shade(KURT_SKIN, 0.95) : 0xb98662, KS = gt ? K.metal : K.skin, L = 0x5a3e2c;
  const arm = new THREE.Group(), l = [P_(ball(0.056, 9, 7), SK, KS, [0.026, -0.005, 0.03], [0, 0, 0], [0.8, 1, 0.95])];
  for (let i = 0; i < 4; i++) { const y = 0.042 - i * 0.028; l.push(P_(tube([[0.05, y, 0.02], [0.045, y, -0.034], [0.0, y, -0.047], [-0.036, y - 0.003, -0.02], [-0.03, y - 0.004, 0.016]], 0.0145, 10), SK, KS)); if (gt) l.push(P_(ball(0.019, 7, 5), ARMC[gt], K.metal, [0.045, y, -0.036])); }
  l.push(P_(tube([[0.03, 0.03, 0.05], [-0.015, 0.05, 0.04], [-0.04, 0.055, 0.005]], 0.016, 8), SK, KS));
  const fore = [P_(cyl(0.05, 0.062, 0.15, 10), SK, KS, [0, 0.03, 0]), P_(cyl(0.064, 0.085, 0.24, 11), L, K.leather, [0, -0.13, 0]), P_(cyl(0.07, 0.07, 0.025, 11), 0x35261f, K.leather, [0, -0.03, 0]), P_(cyl(0.083, 0.083, 0.025, 11), 0x35261f, K.leather, [0, -0.2, 0]), P_(cyl(0.09, 0.14, 0.42, 11), N, K.cloth, [0, -0.44, 0]), P_(torus(0.092, 0.012), 0xd8a440, K.metal, [0, -0.245, 0], [1.57, 0, 0])];
  if (gt) fore.push(P_(cyl(0.074, 0.096, 0.22, 12), ARMC[gt], K.metal, [0, -0.12, 0]), P_(torus(0.078, 0.009), GOLD, K.metal, [0, -0.01, 0], [1.57, 0, 0]), P_(box(0.03, 0.18, 0.03), GOLD, K.metal, [0, -0.12, 0.085], [-0.1, 0, 0]));
  if (kind === 'bow') fore.push(P_(cyl(0.14, 0.2, 1.1, 11), N, K.cloth, [0, -1.18, 0])); // uzanan kolun ucu görünmesin
  const q = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-1.27, 0, 0.12)).setPosition(0.035, -0.03, 0.1); fore.forEach(e => l.push({ ...e, m: q }));
  add(arm, cached('el' + P.nation + gt + (kind === 'bow'), () => l), multi(), 0, 0, 0, false);
  if (kind === 'bow') { // ikinci el kirişi çeker
    g.rotation.y = 1.36; g.position.set(-0.065, 0, 0.303); const h2 = new THREE.Group(), e = add(h2, cached('el' + P.nation + gt + 'true', () => l), multi(), 0, 0, 0, false); e.castShadow = e.receiveShadow = false; h2.scale.setScalar(0.85); arm.add(h2); hand.userData.pull = h2; const bh = arm.children[0]; bh.scale.x = -1; bh.rotation.set(0, -0.5, 0); // yayı sol el tutar
  }
  arm.add(g); arm.scale.setScalar(kind === 'bow' ? 0.74 : kind === 'sword' ? 0.74 : 0.8); hand.add(arm); hand.userData.kind = kind; hand.userData.weapon = g;
  arm.traverse(o => { o.castShadow = false; if (o.isMesh) o.receiveShadow = false; });
  slash.material.color.set(au ? au.c : 0xffe2b8); refreshHero();
}
// Yakın dövüşte havada kalan parlak iz
const slash = (() => {
  const g = new THREE.RingGeometry(0.5, 1.25, 28, 1, 0, 2.3), p = g.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)) / 2.3, r = (Math.hypot(p.getX(i), p.getY(i)) - 0.5) / 0.75, k = Math.pow(clamp(a, 0, 1), 1.5) * r; c.push(k, k, k); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }));
  m.position.set(0.05, -0.15, -1.25); m.visible = false; camera.add(m); return m;
})();
function bowHands() { // birinci şahısta çekiş: yay ortaya gelir, el kirişle geri gider, sonra sadağa iner
  const t = pl.bowT, d = pl.bowD, w = pl.bowW, g = hand.userData.weapon, p = bowPull(t, d), q = bowReach(t, d), h = hand.userData.pull, k = Math.max(0, p); hand.position.x -= 0.3 * w; hand.position.y += 0.09 * w - k * 0.01; hand.position.z -= 0.2 * w - k * 0.03 + (t > d && t < d + 0.12 ? 0.05 : 0); hand.rotation.z = lerp(hand.rotation.z, -0.32, w); hand.rotation.y = lerp(0.06, 0.13, w);
  setBow(g, p * 0.72, w < 0.3 || bowArrow(t, d)); cp.set(-0.03 - k * 0.3, 0, 0).applyEuler(g.rotation).add(g.position); h.position.set(cp.x - 0.02 + (1 - w) * 0.12, cp.y - 0.02 - ease(q) * 0.62 - (1 - w) * 0.5, cp.z + 0.05 + q * 0.2); h.rotation.set(0.25, 0.45, 0.15 + q * 0.5);
}
function animHand(dt, moving) {
  pl.bowT += dt;
  pl.swing = Math.max(0, pl.swing - dt * (pl.swingRate || 2.5));
  if (moving) pl.bob += dt * (keys.ShiftLeft ? 13 : 9.5);
  hand.visible = !third(); if (!hand.visible) { slash.visible = false; return; }
  const k = 1 - pl.swing, s = pl.swing > 0 ? Math.sin(k * Math.PI) : 0, bx = Math.sin(pl.bob) * 0.012, by = Math.abs(Math.cos(pl.bob)) * 0.014, kind = hand.userData.kind;
  if (kind === 'bow') { hand.position.set(0.44 + bx, -0.27 - by, -0.8 + s * 0.12); hand.rotation.set(0, 0.06, -0.2 - s * 0.08); bowHands(); }
  else if (kind === 'staff') { hand.position.set(0.38 + bx, -0.44 - by, -0.66 - s * 0.22); hand.rotation.set(-0.28 - s * 0.5, 0, 0.12 + s * 0.12); }
  else { const m = pl.combo % 2 ? -1 : 1; hand.position.set(0.42 + bx - s * 0.3, -0.38 - by + s * 0.1, -0.66 - s * 0.16); hand.rotation.set(-0.35 - s * 1.25, s * 0.5 * m, 0.12 + s * 0.85 * m); }
  weaponFx(dt, hand.userData.weapon, false); slash.visible = !!cls().melee && k > 0.18 && k < 0.8; if (slash.visible) { const q = (k - 0.18) / 0.62; slash.rotation.set(-1.05, 0.25, pl.combo % 2 ? 1.6 - q * 1.5 : 0.1 + q * 1.5); slash.material.opacity = Math.sin(q * Math.PI) * 0.75; }
}

// ---- kamera ----
const cp = new V3(), cpiv = new V3();
function placeCamera(dt) {
  pl.shake = Math.max(0, pl.shake - dt); const k = pl.shake * 0.12, d = look();
  pl.sy = pl.sy === undefined || Math.abs(pl.sy - pl.pos.y) > 2.5 ? pl.pos.y : lerp(pl.sy, pl.pos.y, Math.min(1, dt * (pl.onGround ? 16 : 45)));
  pl.camG = Math.abs(pl.camT - pl.camG) < 0.02 ? pl.camT : lerp(pl.camG, pl.camT, Math.min(1, dt * 9));
  if (pl.camG < 0.4) {
    pl.camD = 0; camera.position.set(pl.pos.x + rand(-k, k), pl.sy + 1.7 - Math.sin(Math.min(1, pl.rollT / 0.42) * Math.PI) * 0.75 + Math.abs(Math.sin(pl.bob)) * 0.05 + rand(-k, k), pl.pos.z);
  } else {
    const side = 0.85 * Math.min(1, pl.camG / 3); cpiv.set(pl.pos.x + Math.cos(pl.yaw) * side, pl.sy + 1.95, pl.pos.z - Math.sin(pl.yaw) * side);
    if (blocked(cpiv)) cpiv.set(pl.pos.x, pl.sy + 1.95, pl.pos.z);
    let ok = pl.camG; for (let t = 0.3; t < pl.camG + 0.3; t += 0.2) { cp.copy(cpiv).addScaledVector(d, -t); if (cp.y < groundY(cp.x, cp.z) + 0.25 || blocked(cp)) { ok = Math.max(0.3, t - 0.35); break; } }
    pl.camD = ok < pl.camD ? ok : lerp(pl.camD, ok, Math.min(1, dt * 7)); camera.position.copy(cpiv).addScaledVector(d, -pl.camD); camera.position.x += rand(-k, k); camera.position.y += rand(-k, k);
  }
  camera.rotation.set(pl.pitch, pl.yaw, 0);
  const fov = lerp(camera.fov, pl.glide ? 90 : 75, Math.min(1, dt * 4)); if (Math.abs(fov - camera.fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ---- nişan ve hedef ----
const eye = () => new V3(pl.pos.x, pl.pos.y + 1.7, pl.pos.z);
const look = (yo = 0) => new V3(-Math.sin(pl.yaw + yo) * Math.cos(pl.pitch), Math.sin(pl.pitch), -Math.cos(pl.yaw + yo) * Math.cos(pl.pitch));
const aimFrom = () => third() ? camera.position.clone().addScaledVector(look(), pl.camD) : eye();
let aimT = 0;
function aimedMob(max = 45) {
  const e = aimFrom(), d = look(), v = new V3(); let best = null; aimT = max;
  for (const m of mobs) { if (m.dead || m.dist > max) continue; v.set(m.pos.x, m.pos.y + m.h / 2, m.pos.z).sub(e); const t = v.dot(d); if (t < 0 || t > aimT) continue; if (v.addScaledVector(d, -t).length() < m.h * 0.55 + 0.25) { best = m; aimT = t; } }
  return best;
}
const alive = m => m && !m.dead;
function aimPoint(max = 38) { const p = aimFrom(), d = look(); if (pl.auto && alive(pl.target)) p.copy(pl.target.pos); else for (let i = 0; i < max * 2; i++) { p.addScaledVector(d, 0.5); if (blocked(p)) break; } p.y = groundY(p.x, p.z); return p; }
function shotDir(from) { // üçüncü şahısta mermi, artının gösterdiği noktaya gider
  if (pl.auto && alive(pl.target)) { const m = pl.target, d = Math.hypot(m.pos.x - from.x, m.pos.z - from.z); return new V3(m.pos.x, m.pos.y + m.h * 0.6 + (P.cls === 'okcu' ? 2.5 * (d / 52) * (d / 52) : 0), m.pos.z).sub(from).normalize(); } // ok düşüşünü hesaba katar
  if (!third()) return look();
  const p = aimFrom(), d = look(); if (aimedMob()) p.addScaledVector(d, aimT); else for (let i = 0; i < 120; i++) { p.addScaledVector(d, 0.5); if (blocked(p)) break; }
  return p.sub(from).normalize();
}
// Hedefle arada duvar, ağaç ya da tepe var mı
function clearShot(m) { const a = eye().setY(pl.pos.y + 1.45), b = new V3(m.pos.x, m.pos.y + m.h * 0.6, m.pos.z), n = Math.ceil(a.distanceTo(b) / 0.6), p = new V3(); for (let i = 1; i < n - 1; i++) if (blocked(p.copy(a).lerp(b, i / n))) return false; return true; }
function nextTarget() { // Z: en yakın düşman, tekrar basınca sıradaki
  const l = mobs.filter(m => !m.dead && m.dist < (m.d.evren ? 80 : 38)).sort((a, b) => a.dist - b.dist); if (!l.length) { pl.target = null; return log('Yakında düşman yok', 'bad'); }
  pl.target = l[(l.indexOf(pl.target) + 1) % Math.min(l.length, 6)];
}
function toggleAuto() { // R: seçili hedefe otomatik saldırı
  if (pl.auto) { pl.auto = false; return; } if (!alive(pl.target)) nextTarget(); pl.auto = alive(pl.target);
}
const targetMark = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, color: 0xd8301e, transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false })); targetMark.visible = false; scene.add(targetMark);
function markTarget(dt) {
  const m = pl.target; if (m && (m.dead || m.dist > (m.d.evren ? 130 : 60))) { pl.target = null; if (pl.auto) pl.auto = false; }
  targetMark.visible = !!pl.target; if (!pl.target) return;
  const p = pl.target.pos, e = 0.6, nx = groundY(p.x - e, p.z) - groundY(p.x + e, p.z), nz = groundY(p.x, p.z - e) - groundY(p.x, p.z + e);
  targetMark.position.set(p.x, groundY(p.x, p.z) + 0.14, p.z); targetMark.quaternion.setFromUnitVectors(cp.set(0, 1, 0), cpiv.set(nx, 2 * e, nz).normalize()); targetMark.scale.setScalar(pl.target.r * 1.9 + 0.25); targetMark.material.opacity = 0.75 + Math.sin(time * 6) * 0.2;
}

// ---- eşya resimleri ----
const iconCache = {}, iconMat = {};
function drawIcon(key, make, W, bow) {
  if (iconCache[key]) return iconCache[key]; const g = new THREE.Group(), i = make(), cv = document.createElement('canvas'); cv.width = cv.height = 128; g.add(i);
  const b = new THREE.Box3().setFromObject(W ? i.children[0] : i), c = b.getCenter(new V3()), s = b.getSize(new V3()); i.position.set(-c.x, -c.y, 0); const h = new THREE.Group(); h.add(g); g.rotation.z = W ? (bow ? -0.5 : -0.75) : 0;
  snapshot(h, 256, 256, 0, W ? s.y * (bow ? 0.47 : 0.375) : Math.max(s.x, s.y) * 0.56, cv, W ? 0 : 0.35); return iconCache[key] = cv.toDataURL();
}
const itemIcon = (kind, look = 0) => drawIcon('g' + kind + look, () => { const i = new THREE.Group(); add(i, cached('g' + kind + look, () => gearParts(kind, look)), iconMat.m || (iconMat.m = multi())); return i; });
function iconOf(it) {
  if (it.slot === 'mat') return itemIcon(it.kind === 'logos' ? 'scroll' : it.kind); if (it.slot !== 'weapon') return itemIcon(it.kind, lookOf(it)); const lv = it.plus < 7 ? 0 : it.reb ? 'r' + REB_AURA.find(q => it.reb >= q[0])[0] : Math.min(10, it.plus);
  return drawIcon(['w', it.kind, it.tier, elementOf(it), lv, it.rar > 1].join('-'), () => weaponFor(it, it.kind), true, it.kind === 'bow');
}
