// Kızıl Evren: gökten inen ejder, kızıl gece, yanında dövüşen askerler ve ödülü olan kanatlar.

// ---- model ----
const SCALE = 7, RED = 0x8c2020, REDD = 0x5a1418, BELLY = 0xc98a48, HORN = 0xe6d8b4, MEMB = 0xa8321e;
const wingMat = newMat(0xffffff, { vertexColors: true, side: THREE.DoubleSide, emissive: 0x3a0a04 }, 'cloth');
function fan(o, pts, sag = 0.25) { // tepe noktasından kenar noktalarına perde
  const pos = [], N = 5, at = (a, b, u, v) => { const q = [0, 1, 2].map(i => o[i] + (lerp(a[i], b[i], v) - o[i]) * u); q[1] -= Math.sin(u * 3.1416) * Math.sin(v * 3.1416) * sag; return q; };
  for (let i = 0; i < pts.length - 1; i++) for (let u = 0; u < N; u++) for (let v = 0; v < 2; v++) {
    const a = at(pts[i], pts[i + 1], u / N, v / 2), b = at(pts[i], pts[i + 1], (u + 1) / N, v / 2), c = at(pts[i], pts[i + 1], (u + 1) / N, (v + 1) / 2), d = at(pts[i], pts[i + 1], u / N, (v + 1) / 2); pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
}
const ELBOW = [3.4, 0.5, 0.6], FING = [[5.6, 0.3, -0.4], [4.8, 0, -2.7], [3, -0.2, -4], [0.1, -0.4, -4]];
const flip = (p, s) => [p[0] * s, p[1], p[2]];
function wing(s, bones, skin) { // s: 1 sağ, -1 sol. İki eklemli kanat
  const a = new THREE.Group(), b = new THREE.Group(), E = flip(ELBOW, s), F = FING.map(p => flip(p, s)), rim = [];
  F.forEach((p, i) => { rim.push(p); if (F[i + 1]) rim.push(p.map((v, k) => (v + F[i + 1][k]) * 0.41)); });
  add(a, cached('ejk1' + s, () => [P_(horn([[0, 0, 0], [E[0] * 0.5, 0.5, 0.15], E], 0.3, t => 1 - 0.45 * t, 10, 8), RED, SCALE), P_(ball(0.24, 8, 6), REDD, SCALE, E), P_(horn([E, [E[0] + s * 0.1, 0.8, 1], [E[0] + s * 0.3, 0.75, 1.5]], 0.11, tip(), 8), HORN, K.leather)]), bones);
  add(a, cached('ejz1' + s, () => [{ ...P_(fan(E, [[0, 0, 0], flip([0.1, -0.2, -2.6], s), flip([1.9, 0, -2.4], s), flip([3.5, 0.1, -3.4], s)]), MEMB, K.cloth), f: (x, y, z) => 1.05 + z * 0.16 }]), skin);
  add(b, cached('ejk2' + s, () => F.map((p, i) => P_(horn([[0, 0, 0], [p[0] * 0.5, p[1] * 0.5 + 0.16, p[2] * 0.5], p], i ? 0.11 : 0.18, t => 1 - 0.8 * t, 10, 6), i ? REDD : RED, i ? K.leather : SCALE))), bones);
  add(b, cached('ejz2' + s, () => [{ ...P_(fan([0, 0, 0], rim), MEMB, K.cloth), f: (x, y, z) => 1.15 - Math.hypot(x, z) * 0.1 }]), skin);
  b.position.set(...E); a.add(b); a.userData = { b, s }; return a;
}
// kalk: kanat açısı, kap: 0 açık, 1 toplanmış
function poseWing(w, lift, fold, tipLift = 0) {
  const { b, s } = w.userData; w.rotation.set(0, s * fold * 0.55, s * (lift + fold * 0.75)); b.rotation.set(0, s * fold * 1.75, s * (tipLift - fold * 0.35));
}
function dragonModel() {
  const g = new THREE.Group(), m = multi(), u = { mats: [m], meshes: [], neck: [], tail: [], legs: [] }, body = new THREE.Group(), part = (p, k, l) => { const e = add(p, cached('ej' + k, l), m); u.meshes.push(e); return e; };
  body.position.y = 2.6; g.add(body); u.body = body;
  const spine = (n, z0, z1, y, h) => Array.from({ length: n }, (_, i) => P_(cone(0.13, h * (0.75 + 0.5 * Math.sin((i + 0.5) / n * 3.14)), 4), REDD, K.leather, [0, y, lerp(z0, z1, (i + 0.5) / n)], [-0.55, 0, 0], [0.5, 1, 1.5]));
  part(body, 'govde', () => [
    P_(horn([[0, 0.15, -2.3], [0, 0, -1.2], [0, 0.05, 0.6], [0, 0.3, 2.2]], 1.2, t => 0.62 + 0.42 * Math.sin(t * 2.6 + 0.35), 16, 14), RED, SCALE), P_(horn([[0, -0.2, -2.1], [0, -0.42, -0.8], [0, -0.38, 0.8], [0, 0, 2.2]], 0.95, t => 0.55 + 0.4 * Math.sin(t * 2.8 + 0.2), 14, 12), BELLY, K.leather),
    P_(ball(0.8, 11, 8), RED, SCALE, [0.75, 0.45, 1], [0, 0, 0], [0.75, 0.9, 1.1]), P_(ball(0.8, 11, 8), RED, SCALE, [-0.75, 0.45, 1], [0, 0, 0], [0.75, 0.9, 1.1]), P_(ball(0.9, 11, 8), RED, SCALE, [0.65, -0.1, -1.5], [0, 0, 0], [0.7, 1, 1.15]), P_(ball(0.9, 11, 8), RED, SCALE, [-0.65, -0.1, -1.5], [0, 0, 0], [0.7, 1, 1.15]), ...spine(7, -2.2, 2, 1.28, 0.85)]);
  let p = body, z = 2, y = 0.35;
  for (let i = 0; i < 5; i++) {
    const n = new THREE.Group(), r0 = 0.8 - i * 0.085, r1 = r0 - 0.085; n.position.set(0, y, z); p.add(n); u.neck.push(n); p = n; z = 0.88; y = 0;
    part(n, 'boyun' + i, () => [P_(cyl(r1, r0, 1, 12), RED, SCALE, [0, 0, 0.45], [1.5708, 0, 0]), P_(ball(r0 * 1.02, 11, 8), RED, SCALE), P_(cyl(r1 * 0.8, r0 * 0.8, 0.98, 10), BELLY, K.leather, [0, -r0 * 0.32, 0.45], [1.5708, 0, 0]), ...spine(2, 0, 0.9, r0 * 0.98, 0.6 - i * 0.05)]);
  }
  const head = new THREE.Group(), jaw = new THREE.Group(); head.position.z = 0.9; p.add(head); jaw.position.set(0, -0.14, 0.1); head.add(jaw); u.head = head; u.jaw = jaw;
  part(head, 'kafa', () => {
    const l = [P_(ball(0.5, 12, 9), RED, SCALE, [0, 0.1, 0.15], [0, 0, 0], [0.95, 0.85, 1.1]), P_(horn([[0, 0.12, 0.3], [0, 0.1, 0.95], [0, 0.02, 1.65]], 0.4, t => 1 - 0.42 * t, 10, 10), RED, SCALE, [0, 0, 0], [0, 0, 0], [0.95, 0.8, 1]), P_(ball(0.24, 9, 7), RED, SCALE, [0, 0.03, 1.62], [0, 0, 0], [1.05, 0.75, 0.9]), P_(cone(0.09, 0.36, 5), HORN, K.leather, [0, 0.32, 1.5], [0.5, 0, 0])];
    for (const s of [-1, 1]) {
      l.push(P_(horn([[s * 0.28, 0.35, -0.05], [s * 0.5, 0.7, -0.6], [s * 0.42, 0.85, -1.35], [s * 0.3, 1.2, -1.9]], 0.16, tip(), 16, 8), HORN, K.leather), P_(horn([[s * 0.42, 0.1, -0.1], [s * 0.78, 0.15, -0.5], [s * 0.85, 0.35, -0.95]], 0.1, tip(), 10), HORN, K.leather), P_(horn([[s * 0.38, -0.1, 0], [s * 0.66, -0.2, -0.35], [s * 0.7, -0.15, -0.7]], 0.08, tip(), 8), HORN, K.leather));
      l.push(P_(ball(0.1, 9, 7), 0xffc83a, K.lit, [s * 0.36, 0.24, 0.52], [0, 0, 0], [0.7, 0.8, 1.2]), P_(box(0.05, 0.15, 0.05), 0x180806, K.cloth, [s * 0.425, 0.24, 0.55]), P_(horn([[s * 0.28, 0.42, 0.2], [s * 0.42, 0.4, 0.55], [s * 0.3, 0.3, 0.95]], 0.09, mid, 8), REDD, SCALE), P_(ball(0.05, 6, 5), 0x180806, K.cloth, [s * 0.12, 0.12, 1.8]));
      for (let i = 0; i < 6; i++) l.push(P_(cone(0.045 - (i % 2) * 0.01, i % 2 ? 0.16 : 0.27, 5), 0xf6ecd2, K.leather, [s * (0.3 - i * 0.03), -0.24, 0.65 + i * 0.2], [3.1416, 0, 0]));
    }
    return l;
  });
  part(jaw, 'cene', () => { const l = [P_(horn([[0, 0, 0], [0, -0.1, 0.7], [0, -0.04, 1.4]], 0.32, t => 1 - 0.5 * t, 9, 9), REDD, SCALE, [0, 0, 0], [0, 0, 0], [1, 0.6, 1]), P_(horn([[0, 0.05, 0.2], [0, 0.14, 0.8], [0, 0.12, 1.25]], 0.13, t => 1 - 0.6 * t, 8), 0xc0384a, K.skin, [0, 0, 0], [0, 0, 0], [1.2, 0.6, 1]), P_(horn([[0, -0.18, 0.9], [0, -0.42, 0.95], [0, -0.6, 0.75]], 0.09, tip(), 8), HORN, K.leather)]; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) l.push(P_(cone(0.04, 0.2, 5), 0xf6ecd2, K.leather, [s * (0.24 - i * 0.03), 0.12, 0.6 + i * 0.18])); return l; });
  u.fire = glow(0xff7a2a, 3.2, 0); u.fire.position.set(0, -0.05, 1.1); head.add(u.fire); u.chest = glow(0xff5a1a, 5.5, 0); u.chest.position.set(0, -0.6, 2); body.add(u.chest);
  p = body; z = -2.1; y = 0.15;
  for (let i = 0; i < 8; i++) {
    const n = new THREE.Group(), r0 = 0.74 - i * 0.085, r1 = r0 - 0.085; n.position.set(0, y, z); p.add(n); u.tail.push(n); p = n; z = -0.92; y = 0;
    part(n, 'kuyruk' + i, () => { const l = [P_(cyl(r0, Math.max(0.05, r1), 1, 11), RED, SCALE, [0, 0, -0.46], [1.5708, 0, 0]), P_(ball(r0 * 1.01, 10, 7), RED, SCALE), ...spine(2, 0, -0.9, r0 * 0.97, 0.55 - i * 0.035)]; if (i === 7) l.push(P_(blade([[-0.1, -0.05, 0.05, 0.03], [0.35, -0.5, 0.5, 0.07], [0.7, -0.28, 0.28, 0.06], [1.3, -0.01, 0.01, 0.01]]), REDD, K.leather, [0, 0, -0.7], [-1.5708, 0, 0])); return l; });
  }
  for (const [s, f] of [[-1, 1], [1, 1], [-1, 0], [1, 0]]) { // bacaklar: üst + alt parça
    const a = new THREE.Group(), b = new THREE.Group(), k = f ? 0.84 : 1; a.position.set(s * (f ? 0.95 : 0.9), f ? 0.1 : -0.1, f ? 1.15 : -1.45); body.add(a); b.position.set(s * 0.12, f ? -1.25 : -1.15, f ? -0.35 : 0.5); a.add(b);
    part(a, 'bacak' + s + f, () => [P_(horn([[0, 0.2, 0], [s * 0.15, -0.5, f ? -0.15 : 0.2], [s * 0.12, -1.25, f ? -0.35 : 0.5]], 0.52 * k, t => 1 - 0.45 * t, 9, 9), RED, SCALE), P_(horn([[s * 0.12, -1.1, f ? -0.4 : 0.5], [s * 0.15, -1, f ? -0.75 : 0.95]], 0.1, tip(), 6), HORN, K.leather)]);
    part(b, 'ayak' + s + f, () => { const e = f ? -1.42 : -1.32, l = [P_(horn([[0, 0.05, 0], [0, -0.6, f ? 0.1 : -0.3], [0, e + 0.15, f ? 0.2 : -0.2]], 0.3 * k, t => 1 - 0.3 * t, 8, 8), RED, SCALE), P_(ball(0.34 * k, 9, 6), RED, SCALE, [0, e + 0.2, f ? 0.35 : 0], [0, 0, 0], [1, 0.55, 1.35])]; for (const q of [-1, 0, 1]) l.push(P_(horn([[q * 0.2, e + 0.25, 0.35 + (f ? 0.3 : 0)], [q * 0.27, e + 0.28, 0.65 + (f ? 0.3 : 0)], [q * 0.3, e + 0.05, 0.9 + (f ? 0.3 : 0)]], 0.11, tip(), 7), 0x2a1a16, K.leather)); return l; });
    u.legs.push({ a, b, f, s });
  }
  u.wings = [-1, 1].map(s => { const w = wing(s, m, wingMat); w.position.set(s * 0.75, 0.95, 0.95); body.add(w); return w; });
  g.rotation.order = 'YXZ'; g.scale.setScalar(1.15); g.userData = u; return g;
}

// ---- kızıl gece ----
const hemiL = scene.children.find(o => o.isHemisphereLight), dayC = [sun.color.clone(), hemiL.color.clone()], nightC = [new THREE.Color(0xff4a2c), new THREE.Color(0x7a5a9a)];
function setNight(n) { scene.fog.color.setRGB(n, 0, 0); sun.color.copy(dayC[0]).lerp(nightC[0], n); sun.intensity = lerp(1.18, 1.05, n); hemiL.color.copy(dayC[1]).lerp(nightC[1], n); hemiL.intensity = lerp(0.86, 0.78, n); }

// ---- ses ----
function deep(f0, f1, len, vol, type = 'sawtooth', wob = 0) {
  if (muted || !AC) return; try {
    const T = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + len);
    if (wob) { const l = AC.createOscillator(), q = AC.createGain(); l.frequency.value = wob; q.gain.value = f0 * 0.35; l.connect(q); q.connect(o.frequency); l.start(T); l.stop(T + len); }
    f.type = 'lowpass'; f.frequency.value = type === 'sawtooth' ? 900 : 1600; g.gain.setValueAtTime(0.001, T); g.gain.linearRampToValueAtTime(vol, T + len * 0.18); g.gain.exponentialRampToValueAtTime(0.001, T + len); o.connect(f); f.connect(g); g.connect(AC.destination); o.start(T); o.stop(T + len);
  } catch (e) { }
}
function roar(v = 1) { sfx('boom'); deep(150, 48, 2.1, 0.34 * v, 'sawtooth', 23); deep(90, 38, 2.4, 0.3 * v, 'square', 31); }
function warHorn() { sfx('swing'); deep(147, 145, 1.5, 0.26, 'sawtooth'); setTimeout(() => deep(220, 216, 2.2, 0.28, 'sawtooth'), 1300); }

// ---- olay ----
const LAIR = (() => { let b = [0, 84, 0]; for (let x = -26; x <= 26; x += 2) for (let z = 64; z <= 106; z += 2) { const d = Math.min(12, ...circles.map(c => Math.hypot(c.x - x, c.z - z) - c.r)) - Math.hypot(x, z - 80) * 0.05; if (d > b[2]) b = [x, z, d]; } return new V3(b[0], groundY(b[0], b[1]), b[1]); })();
const EV = { st: 'off', t: 0, night: 0, clock: 0, m: null, burns: [], beat: 0, sum: 0 }, dragon = dragonModel(), D = dragon.userData; scene.add(dragon);
const dv = new V3(), dgoal = new V3(), dvel = new V3(), mouth = new V3(), dq = new V3();
const pose = { fold: 0, neck: 0, jaw: 0, dead: 0, flap: 1, chest: 0, fire: 0, twist: 0, lunge: 0, walk: 0, rear: 0 }; let flapT = 0, flapS = 0;
const evOn = () => EV.st !== 'off';
const hurtPct = (p, src) => { const s = stats(); hurt(p * (cls().melee ? 0.62 : 1) * lerp(0.45, 1, clamp(P.lvl / 14, 0, 1)) * s.hp / mit(s), src); };

function eventReset() {
  const m = EV.m; if (m) { m.plate.remove(); const i = mobs.indexOf(m); if (i >= 0) mobs.splice(i, 1); if (pl.target === m) pl.target = null; } EV.m = null; EV.st = 'off'; EV.clock = 0; EV.burns.length = 0; EV.night = 0; setNight(0); pose.dead = 0;
  allies.splice(0).forEach(a => scene.remove(a.g)); if (dragon.parent !== scene) scene.add(dragon); dragon.visible = false; D.chest.material.opacity = D.fire.material.opacity = 0;
}
const evGuest = () => NET.on && !!NET.ev && NET.ev !== NET.uid; // ejderi başka oyuncunun bilgisayarı yönetiyor
function summon(net) {
  if (evOn() || (WAR.on && !net)) return; if (NET.on && !net) { if (NET.war) return log('Savaş bitmeden boru çalınmaz', 'bad'); NET.ev = NET.uid; netAll({ k: 'sum' }); } warHorn(); P.evren = (P.evren || 0) + 1; save(); EV.st = 'omen'; EV.t = EV.sum = 0; EV.fury = false; EV.seq = 0; pose.dead = 0;
  banner('Kızıl gece', 'Gökte bir şey uyandı'); log('Gök kızardı. Güney kapısının dışına bak!', 'bad');
}
function arrive() {
  const plate = document.createElement('div'); plate.className = 'plate foe'; plate.innerHTML = '<span></span><i><b></b></i>'; plate.firstChild.textContent = 'Kızıl Evren'; plate.style.display = 'none'; $('plates').append(plate);
  const max = Math.round(power() / cls().rate * 105 * lerp(0.75, 1, clamp(P.lvl / 10, 0, 1)) * (NET.on ? 1 + NET.peers.size * 0.5 : 1));
  EV.m = { kind: 'evren', d: { name: 'Kızıl Evren', lvl: P.lvl + 5, boss: 1, evren: 1 }, g: dragon, plate, bar: plate.querySelector('b'), pos: dragon.position, r: 2.7, h: 4.8, max, hp: max, fly: true, state: 'chase', home: LAIR.clone(), goal: LAIR.clone(), dist: 99, flash: 0, curse: 0, dot: null, dead: 0, stun: 0, slow: 0 };
  mobs.push(EV.m); if (dragon.parent !== scene) scene.add(dragon); dragon.position.set(pl.pos.x - 60, 34, pl.pos.z - 95); dvel.set(8, 0, 20); dragon.visible = true; to('pass', true); dgoal.set(pl.pos.x, 0, pl.pos.z);
  for (let i = 0; i < 6; i++) recruit(i); log('Askerler kapıya koşuyor. Evren’i birlikte indirin!', 'good');
}
function to(st, net) { if (evGuest() && !net) return; EV.st = st; EV.t = 0; EV.hit = false; if (EV.m) EV.m.fly = !['ground', 'dying'].includes(st); }

// Uçuş: hedefe doğru yumuşak döner, dönüşe yatar
function flyTo(g, sp, dt, floor = 7) {
  dv.copy(g).sub(dragon.position); const d = dv.length(); dv.multiplyScalar(sp / (d || 1)); dvel.lerp(dv, 1 - Math.exp(-dt * 1.7)); dragon.position.addScaledVector(dvel, dt);
  const gy = groundY(dragon.position.x, dragon.position.z) + floor; if (dragon.position.y < gy) dragon.position.y = lerp(dragon.position.y, gy, Math.min(1, dt * 5));
  let a = Math.atan2(dvel.x, dvel.z) - dragon.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); dragon.rotation.y += a * Math.min(1, dt * 4); dragon.rotation.z = lerp(dragon.rotation.z, clamp(-a * 1.6, -0.8, 0.8), Math.min(1, dt * 3)); dragon.rotation.x = lerp(dragon.rotation.x, clamp(-dvel.y / 26, -0.5, 0.5), Math.min(1, dt * 3)); return d;
}
function animDragon(dt, w) { // w: hedeflenen duruş
  const k = Math.min(1, dt * 5); for (const q in w) pose[q] = lerp(pose[q], w[q], q === 'lunge' || q === 'twist' ? Math.min(1, dt * 11) : k);
  const f = pose.fold, dead = pose.dead; flapT += dt * (2.1 + pose.flap * 4.2); const s = Math.sin(flapT), amp = 0.12 + pose.flap * 0.62; if (flapS < 0 && s >= 0 && pose.flap > 0.5 && EV.m) { const d = EV.m.dist; if (d < 45) deep(120, 40, 0.4, 0.22 * (1 - d / 50), 'triangle'); } flapS = s;
  for (const q of D.wings) poseWing(q, (s * amp + 0.12) * (1 - f) * (1 - dead) - dead * 0.35 + pose.rear * 0.5, f * (1 - dead * 0.7), Math.sin(flapT - 0.9) * amp * 0.75 * (1 - f) * (1 - dead));
  D.body.position.y = lerp(2.6 - s * pose.flap * 0.22 * (1 - f), 1.05, dead); D.body.rotation.set(-pose.rear * 0.35, 0, dead * 0.35);
  const up = [-0.62, -0.42, -0.1, 0.32, 0.42], ay = clamp(pose.aim || 0, -1.1, 1.1) / 5;
  D.neck.forEach((n, i) => { n.rotation.x = lerp(up[i] * pose.neck + Math.sin(time * 1.6 - i * 0.6) * 0.035 + pose.lunge * [0.5, 0.35, 0.05, -0.32, -0.36][i], [0.24, 0.1, 0, -0.05, -0.08][i], dead); n.rotation.y = ay * (1 - dead) + Math.sin(time * 1.1 - i * 0.5) * 0.03 + dead * 0.16; });
  D.head.rotation.x = lerp(0.3 * pose.neck - pose.jaw * 0.18, 0, dead); D.jaw.rotation.x = 0.06 + pose.jaw * 0.62 + dead * 0.2;
  D.tail.forEach((n, i) => { n.rotation.x = lerp(i === 0 ? 0.12 + f * 0.12 : i < 4 ? 0.035 * f : -0.07 * f, 0.02, dead); n.rotation.y = (Math.sin(time * 1.7 - i * 0.55) * 0.11 * (1 - dead)) + pose.twist * 0.24 + dead * 0.13; });
  D.legs.forEach((l, i) => { const g = f, sw = Math.sin(pose.walk + (i === 0 || i === 3 ? 0 : 3.14)) * pose.step; l.a.rotation.x = lerp(l.f ? 0.75 : 1.05, sw * 0.42 - (l.f ? pose.rear * 0.7 : -pose.rear * 0.35), g) * (1 - dead) + dead * 0.6; l.b.rotation.x = lerp(l.f ? 0.5 : 0.35, Math.max(0, -sw) * 0.4, g); l.a.rotation.z = l.s * dead * 0.7; });
  D.chest.material.opacity = pose.chest * (0.65 + Math.sin(time * 17) * 0.12); D.fire.material.opacity = pose.fire * (0.8 + Math.sin(time * 29) * 0.15);
  const m = EV.m; D.mats[0].emissive.setHex(m && m.flash > 0 ? 0x7a2a14 : EV.fury && !dead ? 0x2a0602 : 0x0c0202); D.head.updateWorldMatrix(true, false); mouth.set(0, -0.1, 1.8).applyMatrix4(D.head.matrixWorld);
}
pose.step = 0; pose.aim = 0;

// ---- ateş ----
function breathe(dt, dir, pow = 21) {
  for (let i = Math.ceil(dt * 230); i--;) emit(mouth.x, mouth.y, mouth.z, dir.x * pow + rand(-2.6, 2.6), dir.y * pow + rand(-2, 2), dir.z * pow + rand(-2.6, 2.6), pick([0xff5a14, 0xff8a2a, 0xffc060, 0xff3a10]), { life: rand(0.45, 0.85), size: 0.75, end: 3.4, drag: 0.9, a: 0.34 });
  if (rnd() < dt * 22) emit(mouth.x + dir.x * 6, mouth.y + dir.y * 6, mouth.z + dir.z * 6, dir.x * 6, 2, dir.z * 6, 0x3a2a2c, { life: 1.6, size: 2, end: 2.4, add: 0, a: 0.25 }); flash(dv.copy(mouth).addScaledVector(dir, 4), 0xff6a2a, 4.5);
}
function burnAt(x, z, r = 2.4, t = 5) { if (EV.burns.some(b => Math.hypot(b.x - x, b.z - z) < r * 0.8) || inTown({ x, z })) return; if (EV.burns.length > 15) EV.burns.shift(); EV.burns.push({ x, z, y: groundY(x, z), r, t, max: t }); scorch(x, z, r); }
function scorch(x, z, r) { if (!NET.on || NET.host) for (const m of mobs) if (!m.dead && !m.d.evren && !m.d.boss && !m.d.war && Math.hypot(m.pos.x - x, m.pos.z - z) < r) { m.dead = 0.001; m.dot = null; m.plate.style.display = 'none'; m.pv = false; } for (const a of allies) if (!a.dead && Math.hypot(a.g.position.x - x, a.g.position.z - z) < r) fallAlly(a, x, z); }
let burnT = 0;
function updateBurns(dt) {
  let on = false; for (let i = EV.burns.length; i--;) {
    const b = EV.burns[i]; b.t -= dt; if (b.t <= 0) { EV.burns.splice(i, 1); continue; } const k = Math.min(1, b.t);
    if (rnd() < dt * 26) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * b.r; emit(b.x + Math.cos(a) * r, b.y + 0.15, b.z + Math.sin(a) * r, 0, rand(1, 2.4), 0, rnd() < 0.5 ? 0xff5a14 : 0xffa030, { life: rand(0.4, 0.8), size: 1.15 * k, end: 0.25, a: 0.55 }); }
    if (Math.hypot(pl.pos.x - b.x, pl.pos.z - b.z) < b.r && pl.pos.y - b.y < 1.1) on = true;
  }
  burnT -= dt; if (on && burnT <= 0 && !inTown(pl.pos)) { burnT = 0.5; hurtPct(0.035, EV.m || undefined); }
}
function spit(at) { const d = at.clone().sub(mouth).normalize(); shoot({ from: 'm', pos: mouth.clone(), dir: d, speed: 27, size: 0.62, color: 0xff6a20, dmg: 0, src: EV.m, land(p) { boom(p, 4, 0xff6a20); ring(p, 4, 0xff6a20); sfx('boom'); scorch(p.x, p.z, 3.5); burnAt(p.x, p.z, 2.6, 4); if (pl.pos.distanceTo(p) < 4 && !inTown(pl.pos)) { pl.shake = 0.4; hurtPct(0.12, EV.m || undefined); } } }); deep(200, 60, 0.6, 0.25); }

// ---- ejderin aklı ----
const inFight = () => !pl.dead && !inTown(pl.pos) && Math.hypot(pl.pos.x - LAIR.x, pl.pos.z - LAIR.z) < 62;
function prey() { if (NET.on) { const q = netDragonPrey(); if (q) return q; } else if (inFight()) return pl.pos; const a = allies.filter(q => !q.dead)[0]; return a ? a.g.position : null; }
function dragonMind(dt) {
  const m = EV.m, p = dragon.position, W = { fold: 0, neck: 0.12, jaw: 0, dead: 0, flap: 0.8, chest: 0, fire: 0, twist: 0, lunge: 0, rear: 0, step: 0, aim: 0 }; EV.t += dt; m.flash = Math.max(0, m.flash - dt); m.curse = Math.max(0, m.curse - dt); m.dist = Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z);
  const T = EV.t, st = EV.st; if (!m.dead && !EV.fury && m.hp < m.max * 0.5) { EV.fury = true; roar(1.2); pl.shake = 0.7; banner('Evren öfkelendi', 'Gökten ateş yağacak'); to('rise'); EV.seq = 1; return W; }
  if (!m.dead && EV.sum > 360 && st !== 'leave' && !evGuest()) { to('leave'); log('Evren doydu, dağların ardına çekiliyor', 'bad'); }
  if (st === 'pass') { // ilk gösteri: başının üstünden alçaktan geçer
    dq.set(dgoal.x + 25, groundY(dgoal.x, dgoal.z) + 13, dgoal.z + 60); if (inTown(dgoal)) dq.y = 19; W.flap = p.z < dgoal.z - 25 ? 0.2 : 0.9; flyTo(dq, 30, dt, 12); if (!EV.hit && m.dist < 26) { EV.hit = true; roar(1.2); pl.shake = 0.8; banner('Kızıl Evren', 'Güney kapısının önüne iniyor'); } W.jaw = EV.hit && T < 6 ? 1 : 0; if (T > 7) to('circle');
  } else if (st === 'circle') {
    const a = Math.atan2(p.z - LAIR.z, p.x - LAIR.x) + 0.6; dq.set(LAIR.x + Math.cos(a) * 26, LAIR.y + 15, LAIR.z + Math.sin(a) * 26); flyTo(dq, 17, dt); W.flap = 0.55 + 0.45 * Math.sin(T * 0.9);
    if (EV.fury && T > 1.5 && !evGuest() && (EV.spit = (EV.spit || 0) - dt) < 0) { const q = prey(); if (q) { EV.spit = 1.3; dv.copy(q); dv.x += rand(-2.5, 2.5); dv.z += rand(-2.5, 2.5); spit(dv.clone()); if (NET.on) netAll({ k: 'spit', p: [dv.x, dv.y, dv.z] }); } } if (EV.fury) { W.jaw = 0.5; W.fire = 0.7; }
    if (T > (EV.fury ? 7.5 : 5) && !evGuest()) { EV.seq++; if (EV.seq % 2) { const q = prey(); dgoal.copy(q || LAIR); EV.dir = dgoal.clone().sub(p).setY(0).normalize(); to('strafe'); deep(80, 160, 1.2, 0.2); } else to('land'); }
  } else if (st === 'strafe') { // alçalıp düz bir hat boyunca yakar
    dq.copy(dgoal).addScaledVector(EV.dir, 34); dq.y = groundY(dgoal.x, dgoal.z) + 9; flyTo(dq, 23, dt, 7.5); W.flap = 0.25; W.chest = 1; const along = dv.copy(dgoal).sub(p).setY(0).dot(EV.dir);
    if (along < 20 && along > -14) { W.jaw = 1; W.fire = 1; const f = dv.set(Math.sin(dragon.rotation.y), -0.95, Math.cos(dragon.rotation.y)).normalize().clone(); breathe(dt, f, 24); const h = mouth.y - groundY(mouth.x, mouth.z); burnAt(mouth.x + f.x / -f.y * h, mouth.z + f.z / -f.y * h, 2.3, 4.5); if (!EV.hit) { EV.hit = true; deep(260, 90, 2.4, 0.22, 'sawtooth', 40); } } else W.neck = 0.3;
    if (along < -30 || T > 9) to('circle');
  } else if (st === 'land') {
    const h = p.y - LAIR.y, d = Math.hypot(p.x - LAIR.x, p.z - LAIR.z); dq.copy(LAIR); dq.y += d > 7 ? 9 : -2; flyTo(dq, d > 7 ? 15 : 8.5, dt, 0); if (d < 9) { p.x = lerp(p.x, LAIR.x, dt * 1.5); p.z = lerp(p.z, LAIR.z, dt * 1.5); dragon.rotation.x = lerp(dragon.rotation.x, -0.35, dt * 3); } W.flap = 1; W.fold = h < 3 ? 0.4 : 0; W.neck = 0.6;
    if (h < 0.6 && d < 12 && !evGuest()) { to('ground'); landed(); }
  } else if (st === 'ground') groundMind(dt, W);
  else if (st === 'rise') { p.y += dt * (3 + T * 5); dragon.rotation.x = lerp(dragon.rotation.x, -0.3, dt * 3); W.flap = 1.3; if (T < 0.1) for (let i = 0; i < 20; i++) { const a = rnd() * 6.28; emit(p.x, p.y + 0.3, p.z, Math.cos(a) * 11, 1.5, Math.sin(a) * 11, 0xa08868, { life: 1.2, size: 1.3, end: 2.4, drag: 1.8, add: 0, a: 0.3 }); } if (T > 2.2) { dvel.set(Math.sin(dragon.rotation.y) * 8, 5, Math.cos(dragon.rotation.y) * 8); to('circle'); } }
  else if (st === 'leave') { dq.set(-40, 90, -260); flyTo(dq, 30, dt); if (T > 9) eventEnd(); }
  else if (st === 'dying') {
    const gy = groundY(p.x, p.z); if (p.y > gy + 0.05) { dvel.y -= 16 * dt; p.addScaledVector(dvel, dt); W.flap = 0; W.fold = 0.35; dragon.rotation.z += dt * 0.9; if (p.y <= gy) { p.y = gy; stomp(10, 0); } } else { p.y = T > 12 ? p.y : gy; dragon.rotation.x *= 1 - Math.min(1, dt * 4); dragon.rotation.z *= 1 - Math.min(1, dt * 4); W.dead = 1; W.fold = 0.55; W.flap = 0; W.jaw = T < 2 ? 1 : 0.3; }
    if (T < 7 && rnd() < dt * 20) emit(p.x + rand(-3, 3), p.y + rand(0.5, 2), p.z + rand(-3, 3), 0, rand(1, 3), 0, 0xff7a30, { life: 2, size: 0.18, end: 0.3 }); if (T > 13) p.y -= dt * 1.2 * (T - 13); if (T > 17) eventEnd();
  }
  return W;
}
function landed() { const p = dragon.position; p.y = groundY(p.x, p.z); dvel.set(0, 0, 0); EV.act = null; EV.cd = 1.1; stomp(8.5, 0.14); roar(); }
function startAct(k, t = 0) { EV.act = { k, t, hit: false, n: 0 }; EV.an = (EV.an || 0) + 1; if (k === 'stomp') ring(dragon.position, 8.8, 0xff4a2a, 1.15, false); if (k === 'breath') deep(60, 190, 1, 0.3); if (k === 'tail') sfx('swing'); }
function stomp(r, dmg) { const p = dragon.position; pl.shake = 0.8; boom(p, r * 0.7, 0xff7a3a); ring(p, r, 0xffa060); sfx('boom'); deep(70, 28, 1, 0.5, 'triangle'); scorch(p.x, p.z, r * 0.8); if (dmg && EV.m && EV.m.dist < r && pl.pos.y - groundY(pl.pos.x, pl.pos.z) < 0.8 && !inTown(pl.pos)) { hurtPct(dmg, EV.m); pl.vy = 7; pl.onGround = false; const a = Math.atan2(pl.pos.x - p.x, pl.pos.z - p.z); pl.vx = Math.sin(a) * 14; pl.vz = Math.cos(a) * 14; } }
function groundMind(dt, W) {
  const m = EV.m, p = dragon.position, q = prey(); W.fold = 1; W.flap = 0; W.neck = 1; dragon.rotation.x *= 1 - Math.min(1, dt * 5); dragon.rotation.z *= 1 - Math.min(1, dt * 5); p.y = groundY(p.x, p.z);
  if (EV.t > (EV.fury ? 19 : 24) && !EV.act && !evGuest()) { roar(0.7); return to('rise'); } if (!q) return; const dx = q.x - p.x, dz = q.z - p.z, dist = Math.hypot(dx, dz), mine = q === pl.pos; let a = Math.atan2(dx, dz) - dragon.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); W.aim = a; pose.aim = lerp(pose.aim, clamp(a, -1.1, 1.1), Math.min(1, dt * 4));
  const act = EV.act, turn = act ? (act.k === 'breath' ? 0.75 : 0.35) : 1.5; if (act?.k !== 'tail') dragon.rotation.y += clamp(a, -turn * dt, turn * dt); if (Math.abs(a) > 0.2 && !act) { W.step = 0.5; pose.walk += dt * 5; }
  if (!act) {
    if ((EV.cd -= dt) > 0 || evGuest()) return; const near = dist < 8.6, k = Math.abs(a) > 1.8 && dist < 10 ? 'tail' : near && Math.abs(a) < 0.8 && rnd() < 0.5 ? 'bite' : near && rnd() < 0.45 ? 'stomp' : dist < 20 && Math.abs(a) < 0.7 ? 'breath' : null;
    if (k) startAct(k); else if (Math.abs(a) < 1.2 && dist > 8) { W.step = 1; pose.walk += dt * 6; p.x += Math.sin(dragon.rotation.y) * 4.6 * dt; p.z += Math.cos(dragon.rotation.y) * 4.6 * dt; } return;
  }
  act.t += dt; const t = act.t, end = c => { EV.act = null; EV.cd = c * (EV.fury ? 0.6 : 1); };
  if (act.k === 'bite') { W.lunge = t < 0.5 ? -0.7 : t < 0.8 ? 1.5 : 0; W.jaw = t < 0.72 ? 1 : 0; if (t > 0.66 && !act.hit) { act.hit = true; deep(170, 70, 0.4, 0.3); if (mine && dist < 9 && Math.abs(a) < 0.6) { hurtPct(0.17, m); pl.shake = 0.5; } else if (!mine && dist < 9) scorch(q.x, q.z, 1.4); } if (t > 1.2) end(1); }
  else if (act.k === 'stomp') { W.rear = t < 1.1 ? 1 : 0; W.fold = t < 1.1 ? 0.35 : 1; if (t > 1.15 && !act.hit) { act.hit = true; stomp(8.8, 0.2); } if (t > 1.7) end(1.4); }
  else if (act.k === 'tail') { W.twist = t < 0.65 ? -Math.sign(a) * 1.1 : t < 1.1 ? Math.sign(a) * 1.7 : 0; if (t > 0.75 && !act.hit) { act.hit = true; sfx('swing'); if (mine && dist < 10.5 && Math.abs(a) > 1) { hurtPct(0.15, m); pl.vy = 6; pl.onGround = false; pl.vx = dx / dist * 13; pl.vz = dz / dist * 13; } } if (t > 1.4) end(0.9); }
  else { // alev: önce göğsü parlar, sonra yavaşça süpürür
    W.chest = t < 3 ? 1 : 0; if (t < 1.05) { W.jaw = t * 0.5; W.neck = 1.35; } else if (t < 3) {
      W.jaw = 1; W.fire = 1; W.neck = 0.7; if (!act.hit) { act.hit = true; deep(260, 90, 2, 0.24, 'sawtooth', 40); } const ry = dragon.rotation.y + clamp(a, -0.35, 0.35), gy = groundY(p.x + Math.sin(ry) * 14, p.z + Math.cos(ry) * 14), f = new V3(p.x + Math.sin(ry) * 15, gy + 0.4, p.z + Math.cos(ry) * 15).sub(mouth).normalize(); breathe(dt, f, 23);
      act.n += dt; if (act.n > 0.25) { act.n = 0; const d = rand(9, 17), A = ry + rand(-0.2, 0.2); burnAt(p.x + Math.sin(A) * d, p.z + Math.cos(A) * d, 2, 3.5); if (inFight()) { let b = Math.atan2(pl.pos.x - p.x, pl.pos.z - p.z) - ry; b = Math.atan2(Math.sin(b), Math.cos(b)); if (m.dist < 19 && Math.abs(b) < 0.3 && pl.pos.y - p.y < 5) hurtPct(0.06, m); } for (const l of allies) if (!l.dead && l.g.position.distanceTo(p) < 17) { let b = Math.atan2(l.g.position.x - p.x, l.g.position.z - p.z) - ry; if (Math.abs(Math.atan2(Math.sin(b), Math.cos(b))) < 0.22 && rnd() < 0.5) fallAlly(l, p.x, p.z); } }
    } if (t > 3.3) end(1.5);
  }
}
function slain(m) { // killMob buraya yönlendirir
  if (NET.on && NET.ev === NET.uid) netAll({ k: 'slain' });
  m.dead = 0.001; m.plate.style.display = 'none'; m.pv = false; P.kills++; to('dying', true); roar(1.3); pl.shake = 1; pl.auto = false; pl.target = null; dvel.multiplyScalar(0.4); const first = !P.wings, xp = Math.round(xpNeed(Math.min(P.lvl, MAX_LVL - 1)) * (first ? 1 : 0.45)); P.wings = true; P.honor += 100; bump('evren');
  log('Kızıl Evren öldü: +' + xp + ' tecrübe, +100 şeref', 'good'); const t = TIER_LVL.filter(l => l <= P.lvl).length - 1, at = m.pos;
  ['weapon', pick(DEF_SLOTS), pick(JEWEL)].forEach((s, i) => after(2.6 + i * 0.3, () => { const a = i * 2.1 + 0.5; dropLoot({ pos: { x: at.x + Math.cos(a) * 5.5, z: at.z + Math.sin(a) * 5.5 } }, { gold: 100 + P.lvl * 45, item: makeItem(s, t, i ? 2 : 3, 2, cls().weapon), scroll: i === 0 ? 1 : 0, mats: i === 0 ? { bus: 1, trina: 1 } : i === 1 ? { rstr: 3 } : { comp: 2 }, hpPot: 1 }); sfx('gold'); }));
  after(2, () => { gainXp(xp); save(); }); after(first ? 4.5 : 3, () => { sfx('lvl'); ring(pl.pos, 6, 0xff8a3a, 1); refreshHand(); banner(first ? 'Ejder kanatları senin!' : 'Kızıl Evren düştü', first ? 'Havada Boşluk: kanat çırp. Basılı tut: süzül' : 'Kasaba bu gece şarkını söyleyecek'); if (first) { log('Zıpla, havada yine Boşluk’a bas: kanat çırparsın', 'r2'); log('Boşluk’u basılı tut: süzülürsün. V ile kendine bak!', 'r2'); } });
}
function eventEnd() { NET.ev = null; const c = P.wings ? 0 : 420; eventReset2(); EV.clock = c ? -c : 0; }
function eventReset2() { const n = EV.night, a = allies.splice(0); eventReset(); EV.night = n; setNight(n); a.forEach(q => { q.home = true; q.dead = 0; allies.push(q); scene.add(q.g); q.g.rotation.x = 0; }); }

// ---- askerler ----
const allies = [];
function recruit(i) {
  const ork = MAP.own === 'karakurt' || !MAP.own && i % 2, g = humanoid({ skin: ork ? KURT_SKIN : 0xc99a74, kurt: !!ork, cloth: nationNow.own, weapon: i % 3 === 2 ? 'mace' : 'sword', helm: 1, wtier: 1 }), a = { g, i, walk: rand(0, 6), cd: rand(0.5, 2), dead: 0, sw: 0 }; g.position.set(rand(-2.5, 2.5), 0, TOWN - 3 + i * 1.3); g.position.y = groundY(g.position.x, g.position.z); scene.add(g); allies.push(a);
}
function fallAlly(a, x, z) { if (a.dead) return; a.dead = 0.001; const p = a.g.position, d = Math.hypot(p.x - x, p.z - z) || 1; a.vx = (p.x - x) / d * 7; a.vz = (p.z - z) / d * 7; a.vy = 6; burst(dq.set(p.x, p.y + 1, p.z), 0xff7a2a, 8, 4); }
function updateAllies(dt) {
  const m = EV.m, cheer = !m || m.dead;
  for (let i = allies.length; i--;) {
    const a = allies[i], p = a.g.position, u = a.g.userData; a.cd -= dt;
    if (a.dead) { a.dead += dt; a.vy -= 18 * dt; p.x += a.vx * dt; p.z += a.vz * dt; p.y += a.vy * dt; const gy = groundY(p.x, p.z); if (p.y <= gy) { p.y = gy; a.vx = a.vz = 0; a.vy = 0; } a.g.rotation.x = -Math.min(1.5, a.dead * 4); if (a.dead > 9 && !cheer) { a.dead = 0; a.g.rotation.x = 0; p.set(rand(-2.5, 2.5), 0, TOWN - 1); } continue; }
    let gx, gz, run = 5.4; const A = a.i / 6 * 6.28 + 0.4;
    if (a.home) { gx = 0; gz = TOWN - 10; if (p.z < TOWN - 6) { scene.remove(a.g); allies.splice(i, 1); continue; } if (EV.night > 0.5) { gx = p.x; gz = p.z; } }
    else if (cheer) { gx = LAIR.x + Math.cos(A) * 9; gz = LAIR.z + Math.sin(A) * 9; } else if (m.fly) { gx = LAIR.x + Math.cos(A) * 9; gz = LAIR.z + Math.sin(A) * 9; } else { gx = m.pos.x + Math.cos(A) * 4.3; gz = m.pos.z + Math.sin(A) * 4.3; }
    if (!a.home && p.z < TOWN + 4) { gx = 0; gz = TOWN + 6; } const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz), go = d > 0.9; let face = go ? Math.atan2(dx, dz) : m ? Math.atan2(m.pos.x - p.x, m.pos.z - p.z) : a.g.rotation.y;
    if (go) { p.x += dx / d * run * dt; p.z += dz / d * run * dt; collide(p, 0.35); a.walk += run * dt * 2.4; } p.y = groundY(p.x, p.z); face -= a.g.rotation.y; a.g.rotation.y += Math.atan2(Math.sin(face), Math.cos(face)) * Math.min(1, dt * 8);
    const sw = go ? Math.sin(a.walk) * 0.7 : 0; a.sw = Math.max(0, a.sw - dt * 2.4); u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.armL.rotation.x = -sw * 0.8; u.armR.rotation.x = cheer && !go ? -2.6 + Math.sin(time * 9 + a.i) * 0.35 : a.sw ? -2.7 * Math.sin(a.sw * 3.14) : sw * 0.6; bend(u, go ? run : 0, dt, a.walk);
    if (cheer && !go) p.y += Math.abs(Math.sin(time * 5 + a.i * 1.7)) * 0.22;
    if (!go && !cheer && !m.fly && a.cd < 0) { a.cd = rand(1.1, 1.7); a.sw = 1; if (m.hp > m.max * 0.06) m.hp -= m.max * 0.0022; burst(dq.set(p.x + Math.sin(a.g.rotation.y), p.y + 1.4, p.z + Math.cos(a.g.rotation.y)), 0xffc070, 3, 3, 0.7); }
  }
}

// ---- savaş borusu ----
const HORN_AT = PK ? { x: 0, z: 999 } : { x: 5.4, z: 3.6 };
{
  const g = new THREE.Group(); g.position.set(HORN_AT.x, groundY(HORN_AT.x, HORN_AT.z), HORN_AT.z); g.rotation.y = 2.2;
  add(g, cached('boru', () => [P_(cyl(0.5, 0.6, 0.24, 8), 0x776a63, K.rock, [0, 0.12, 0]), ...[-0.55, 0.55].map(x => P_(cyl(0.06, 0.08, 1.5, 7), 0x5a3a24, K.wood, [x * 0.6, 0.85, 0], [0, 0, x * 0.25])), P_(horn([[-1, 1.75, 0], [-0.4, 1.45, 0], [0.4, 1.5, 0], [1.1, 2.15, 0]], 0.27, t => 0.22 + t * t, 18, 10), HORN, K.leather), P_(torus(0.27, 0.035), GOLD, K.metal, [1.08, 2.13, 0], [0, 1.57, 0.85]), P_(torus(0.13, 0.03), GOLD, K.metal, [0.1, 1.45, 0], [0, 1.57, 0]), P_(torus(0.09, 0.025), GOLD, K.metal, [-0.62, 1.55, 0], [0, 1.57, 0])]), multi()); scene.add(g); solidCircle(HORN_AT.x, HORN_AT.z, 0.55, 2);
}
const nearHorn = () => !PK && !evOn() && Math.hypot(HORN_AT.x - pl.pos.x, HORN_AT.z - pl.pos.z) < 2.6;

// ---- her kare ----
function updateEvent(dt) {
  if (EV.st === 'off') {
    if (EV.night > 0) { EV.night = Math.max(0, EV.night - dt / 6); setNight(EV.night); } if (!WAR.on) EV.clock += dt; dragon.visible = false;
    if (!NET.on && EV.clock > (P.evren ? 900 : P.kills < 3 && P.lvl < 2 ? 150 : 40) && pl.combat <= 0) summon();
  } else {
    EV.sum += dt; const fade = EV.st === 'dying' && EV.t > 5; EV.night = clamp(EV.night + dt / (fade ? -7 : 5), 0, 1); setNight(EV.night);
    if (EV.st === 'omen') { EV.t += dt; if (EV.t > 3 && !EV.far) { EV.far = true; roar(0.45); pl.shake = 0.35; } if (EV.t > 6.5) { EV.far = false; arrive(); } }
    else { const W = dragonMind(dt); if (EV.m) animDragon(dt, W); }
    if (EV.st !== 'dying' && (EV.beat -= dt) < 0) { EV.beat = EV.fury ? 0.42 : 0.6; EV.bn = (EV.bn || 0) + 1; if (EV.bn % 4 !== 3) deep(EV.bn % 4 ? 82 : 98, 40, 0.3, EV.bn % 4 ? 0.13 : 0.24, 'triangle'); }
    if (rnd() < dt * 22) { const a = rnd() * 6.28, r = rand(3, 24); emit(pl.pos.x + Math.cos(a) * r, pl.pos.y + rand(0, 7), pl.pos.z + Math.sin(a) * r, rand(0.4, 1.4), rand(0.2, 1), rand(-0.3, 0.6), 0xff6a2a, { life: 4, size: 0.09, end: 0.4 }); }
  }
  updateBurns(dt); updateAllies(dt);
}
function menuDragon(dt) { // açılış ekranında kalenin çevresinde uçar
  if (evOn()) return; const a = time * 0.27; dragon.visible = true; dq.set(Math.cos(a + 0.35) * 60, 30 + Math.sin(time * 0.4) * 5, Math.sin(a + 0.35) * 60); if (dragon.position.distanceTo(dq) > 70) { dragon.position.copy(dq); dvel.set(0, 0, 0); } flyTo(dq, 13, dt); animDragon(dt, { fold: 0, neck: 0.1, jaw: 0, dead: 0, flap: 0.5 + 0.5 * Math.sin(time * 0.8), chest: 0, fire: 0, twist: 0, lunge: 0, rear: 0, step: 0, aim: 0 });
}

// ---- oyuncunun kanatları ----
const FLAPS = 5; pl.flaps = FLAPS; pl.glide = false; pl.wingF = 1; pl.wingT = 0;
const ownBones = multi(), ownSkin = newMat(0xffffff, { vertexColors: true, side: THREE.DoubleSide, emissive: 0x4a1206 }, 'cloth');
function heroWings() { if (P.wings) addWings(hero); }
function addWings(h) { const g = new THREE.Group(); g.position.set(0, 1.42, -0.2); g.scale.setScalar(0.235); const w = [-1, 1].map(s => { const e = wing(s, ownBones, ownSkin); e.position.x = s * 0.35; g.add(e); return e; }); h.add(g); h.userData.wings = w; w.forEach(e => poseWing(e, 0.1, 0.8)); }
function flapWings() { // havadayken Boşluk
  if (!P.wings || pl.onGround || pl.flaps <= 0) return; pl.flaps--; pl.vy = 9.5; pl.wingT = 1; deep(170, 50, 0.35, 0.3, 'triangle'); sfx('swing'); for (let i = 0; i < 10; i++) emit(pl.pos.x + rand(-1, 1), pl.pos.y + 0.8, pl.pos.z + rand(-1, 1), rand(-2, 2), rand(-4, -1), rand(-2, 2), i % 3 ? 0xffa050 : 0xff5a20, { life: rand(0.4, 0.8), size: 0.2, end: 0.3, drag: 1 });
}
function animWings(dt) {
  if (pl.onGround) pl.flaps = FLAPS; pl.wingT = Math.max(0, pl.wingT - dt * 2.6); pl.wingF = lerp(pl.wingF, pl.onGround ? 0.85 : pl.glide || pl.wingT ? 0 : 0.35, Math.min(1, dt * 9)); const w = hero && hero.userData.wings; if (!w || !hero.visible) return;
  const f = Math.sin(pl.wingT * 6.28) * 0.95, idle = Math.sin(time * 2.2) * 0.05; for (const e of w) poseWing(e, 0.18 + f + idle + (pl.glide ? Math.sin(time * 5) * 0.04 : 0), pl.wingF, f * 0.6);
  // Uçuş duruşu: göğüsten öne uzanır, yana yatmaz; geçişler yumuşak
  pl.lean = lerp(pl.lean || 0, pl.onGround ? 0 : pl.glide ? 1 : P.wings && keys.Space ? 0.55 : 0, Math.min(1, dt * (pl.onGround ? 8 : 5))); const q = pl.lean; hero.userData.wind.value = q;
  if (q > 0.01) {
    const u = hero.userData, x = lerp(hero.rotation.x, 1.18 - clamp(pl.pitch, -0.7, 0.5) * 0.45, q), fx = Math.sin(hero.rotation.y), fz = Math.cos(hero.rotation.y), kick = Math.sin(time * 2.6) * 0.05, mix = (b, k, v) => { b.rotation[k] = lerp(b.rotation[k], v, q); };
    hero.rotation.x = x; hero.rotation.z = 0; hero.position.x -= fx * Math.sin(x) * 1.05 * q; hero.position.z -= fz * Math.sin(x) * 1.05 * q; hero.position.y += (1 - Math.cos(x)) * 1.05 + 0.1 * q;
    mix(u.legL, 'x', 0.1 + kick); mix(u.legR, 'x', 0.1 - kick); mix(u.legL, 'z', -0.03); mix(u.legR, 'z', 0.03); mix(u.shinL, 'x', 0.12); mix(u.shinR, 'x', 0.2); mix(u.head, 'x', -0.72); mix(u.head, 'y', 0); if (u.cape) mix(u.cape, 'x', 0.16);
    if (!pl.swing && !firing) { mix(u.armL, 'x', 0.35); mix(u.armR, 'x', 0.35); mix(u.armL, 'z', -0.5); mix(u.armR, 'z', 0.5); mix(u.foreL, 'x', -0.15); mix(u.foreR, 'x', -0.15); } drape(u);
  }
  if (pl.glide && rnd() < dt * 30) for (const s of [-1, 1]) emit(pl.pos.x + Math.cos(pl.yaw) * s * 1.9, pl.pos.y + 1.6, pl.pos.z - Math.sin(pl.yaw) * s * 1.9, 0, 0, 0, 0xff8a3a, { life: 0.7, size: 0.13, end: 0.2 });
}
eventReset();
