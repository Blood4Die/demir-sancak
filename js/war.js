// Savuşturma, elit yaratıklar, Sancak Savaşı ve başarımlar.

// ---- savuşturma (Q): kısa süre hasar almadan yuvarlanır ----
const ROLL_CD = 1.2; pl.rollCd = 0; pl.rollT = 0; pl.iframe = 0; pl.poison = null;
function roll() {
  if (pl.rollCd > 0 || pl.dead || !pl.onGround || pl.dash) return; const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), s = Math.sin(pl.yaw), c = Math.cos(pl.yaw), d = f || r ? new V3(-s * f + c * r, 0, -c * f - s * r).normalize() : new V3(s, 0, c);
  pl.dash = { t: 0.34, dir: d, speed: 14, hit: null, roll: 1 }; pl.rollCd = ROLL_CD; pl.rollT = 0.42; pl.iframe = 0.4; pl.rollYaw = Math.atan2(d.x, d.z); sfx('swing');
  for (let i = 0; i < 8; i++) emit(pl.pos.x, pl.pos.y + 0.15, pl.pos.z, -d.x * 2 + rand(-1, 1), rand(0.4, 1.2), -d.z * 2 + rand(-1, 1), 0xa08a68, { life: 0.6, size: 0.4, end: 2, drag: 2, add: 0, a: 0.3 });
}
function dodged() { if (dodged.t > time - 0.5 && dodged.t <= time) return; dodged.t = time; floatText('Savuşturdun', pl.pos.x, pl.pos.y + 2.2, pl.pos.z, 'dodge'); bump('dodge'); }
function statusTick(dt) {
  pl.rollCd = Math.max(0, pl.rollCd - dt); pl.rollT = Math.max(0, pl.rollT - dt); pl.iframe = Math.max(0, pl.iframe - dt);
  if (pl.poison) { const q = pl.poison; q.t -= dt; pl.hp = Math.max(1, pl.hp - stats().hp * 0.012 * dt); if (rnd() < dt * 10) emit(pl.pos.x + rand(-0.4, 0.4), pl.pos.y + rand(0.3, 1.7), pl.pos.z + rand(-0.4, 0.4), 0, 0.7, 0, 0x86ee3c, { life: 0.6, size: 0.16 }); if (q.t <= 0 || inTown(pl.pos)) pl.poison = null; }
}
function rollPose() { // gövde kendi ortasından döner
  if (pl.rollT <= 0 || !hero || !hero.visible) return; const k = 1 - pl.rollT / 0.42, x = k * 6.2832, u = hero.userData, h = 0.62; hero.rotation.set(x, pl.rollYaw, 0); hero.position.set(pl.pos.x - Math.sin(pl.rollYaw) * Math.sin(x) * h, pl.sy + h - Math.cos(x) * h, pl.pos.z - Math.cos(pl.rollYaw) * Math.sin(x) * h);
  const t = Math.sin(k * Math.PI); for (const s of ['L', 'R']) { u['leg' + s].rotation.x = -1.9 * t; u['shin' + s].rotation.x = 1.9 * t; u['arm' + s].rotation.x = -1.2 * t; } u.head.rotation.x = 0.7 * t; if (u.cape) u.cape.rotation.x = 0.08; drape(u);
}

// ---- elit yaratıklar ----
const ELITES = [
  { name: 'Kudurmuş', c: 0xff3a22, spd: 1.35, atk: 1.35, hp: 3.2 }, { name: 'Taş derili', c: 0x9ab4d0, spd: 0.9, atk: 1.15, hp: 5.5 },
  { name: 'Zehirli', c: 0x86ee3c, spd: 1.05, atk: 1.05, hp: 3.6, venom: 1 }, { name: 'Kan emici', c: 0xc83aff, spd: 1.1, atk: 1.2, hp: 3.6, leech: 1 },
];
function rollElite(m, el) { // el: ev sahibinden gelen elit numarası
  m.base = m.base || m.d; const b = m.base, e = el !== undefined ? ELITES[el] || null : !b.boss && !b.war && rnd() < 0.07 ? pick(ELITES) : null; m.el = e ? ELITES.indexOf(e) : -1; m.d = e ? { ...b, name: e.name + ' ' + b.name, spd: b.spd * e.spd, atkMul: e.atk, scale: (b.scale || 1) * 1.32, elite: e } : b;
  const d = m.d, k = d.scale || 1; m.r = 0.45 * k; m.h = (d.h || 2) * k; m.max = Math.round(mobHp(d) * (e ? e.hp : 1)); m.g.scale.setScalar(k); m.plate.firstChild.textContent = d.name + ' · Sv ' + d.lvl; m.plate.classList.toggle('elite', !!e); m.ph = null;
  if (m.halo) { m.g.remove(m.halo); m.halo.material.dispose(); m.halo = null; } if (e) { m.halo = glow(e.c, 3.4, 0.34); m.halo.position.y = 1; m.g.add(m.halo); }
}
function eliteTick(m, dt) { const e = m.d.elite; m.halo.material.opacity = 0.3 + Math.sin(time * 4 + m.home.x) * 0.08; if (m.dist < 40 && rnd() < dt * 9) emit(m.pos.x + rand(-0.6, 0.6) * m.r * 2, m.pos.y + rand(0.1, m.h), m.pos.z + rand(-0.6, 0.6) * m.r * 2, 0, rand(0.4, 1.1), 0, e.c, { life: 0.7, size: 0.16, end: 0.2, a: 0.8 }); }
function eliteHit(m) { const e = m.d.elite; if (!e || pl.iframe > 0) return; if (e.venom) { if (!pl.poison) log('Zehirlendin', 'bad'); pl.poison = { t: 5 }; } if (e.leech) { m.hp = Math.min(m.max, m.hp + m.max * 0.05); burst(new V3(m.pos.x, m.pos.y + m.h * 0.6, m.pos.z), e.c, 8, 2); } }

// ---- Sancak Savaşı ----
const WAR_LEN = 240, WAR_GOAL = 150, WAR = { on: false, t: 0, score: [0, 0], units: [], posts: [], flagT: 0 };
const warSpot = (x, z) => { const p = new V3(x, 0, z); for (let i = 0; i < 4; i++) collide(p, 1.6); return p; };
for (const [x, z, n] of [[-23, -96, 'Batı'], [0, -103, 'Orta'], [23, -96, 'Doğu']]) {
  const p = warSpot(x, z), g = new THREE.Group(), mt = newMat(0xb8b0a4, DS, 'cloth', 'FLAG'), y = groundY(p.x, p.z); add(g, cyl(1.1, 1.35, 0.4, 10), 0x776a63, p.x, y + 0.15, p.z); flag(g, p.x, y + 0.3, p.z, mt, 1.5);
  const r = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); r.position.set(p.x, y + 0.3, p.z); const e = 2, nx = groundY(p.x - e, p.z) - groundY(p.x + e, p.z), nz = groundY(p.x, p.z - e) - groundY(p.x, p.z + e); r.quaternion.setFromUnitVectors(new V3(0, 1, 0), new V3(nx, 2 * e, nz).normalize()); r.scale.setScalar(6.5); g.add(r);
  g.visible = false; scene.add(g); WAR.posts.push({ x: p.x, z: p.z, n, g, mt, r, own: null, k: 0 });
}
const warReady = () => MAP.id === 'maradon' && P.lvl >= 3 && !evOn() && !WAR.on, warNat = s => { const n = WAR.nat || P.nation; return s ? NATIONS[n].enemy : n; }, sideColor = s => NATIONS[warNat(s)].color, sideName = s => NATIONS[warNat(s)].name.split(' ')[0];
function warBase(s = 0) { return warSpot(rand(-5, 5), !s === !WAR.flip ? -78 : -127); }
function warReset() {
  for (const u of WAR.units) { scene.remove(u.g); if (u.plate) { u.plate.remove(); const i = mobs.indexOf(u); if (i >= 0) mobs.splice(i, 1); } if (pl.target === u) pl.target = null; } WAR.units.length = 0; WAR.on = false; WAR.nat = null; if (NET.on) netWarOff(); for (const p of WAR.posts) p.g.visible = false; $('war').hidden = true;
}
function warUnit(s, i) {
  const bow = i % 3 === 2, cap = i === 0, k = cap ? 1.22 : 1, ork = warNat(s) === 'karakurt', g = humanoid({ skin: ork ? KURT_SKIN : pick([0xc99a74, 0xb98a64, 0xd8ab86]), kurt: ork, cloth: sideColor(s), weapon: bow ? 'bow' : i % 3 ? 'mace' : 'sword', helm: 1, wtier: cap ? 3 : 1 }); g.scale.setScalar(k); scene.add(g);
  const u = { side: s, i, bow, cap, g, pos: g.position, walk: rand(0, 6), cd: rand(0, 1), sw: 0, dead: 0, hitT: 0, foe: null, post: null, think: 0 };
  if (s) { // düşman aynı zamanda vurulabilen bir yaratık
    const plate = document.createElement('div'); plate.className = 'plate foe'; plate.innerHTML = '<span></span><i><b></b></i>'; plate.style.display = 'none'; $('plates').append(plate); const d = { name: sideName(1) + (cap ? ' Sancaktarı' : bow ? ' Okçusu' : ' Akıncısı'), lvl: P.lvl + (cap ? 2 : 0), war: 1, h: 2, zone: 'sinir', shot: bow, range: bow ? 15 : 2.4 }; plate.firstChild.textContent = d.name + ' · Sv ' + d.lvl;
    Object.assign(u, { kind: 'savas', d, plate, bar: plate.querySelector('b'), r: 0.45 * k, h: 2 * k, state: 'chase', home: new V3(), goal: new V3(), dist: 99, flash: 0, curse: 0, dot: null, stun: 0, slow: 0 }); mobs.push(u);
  }
  warSpawn(u); WAR.units.push(u);
}
function warSpawn(u) { const p = warBase(u.side); u.pos.set(p.x, groundY(p.x, p.z), p.z); u.max = Math.round(power() / cls().rate * (u.cap ? 18 : cls().melee ? 9 : 7)); u.hp = u.max; u.dead = 0; u.foe = null; u.post = null; u.think = 0; u.hitT = 0; u.dot = null; u.stun = 0; u.frozen = false; u.ph = null; u.g.rotation.set(0, u.side ? 0 : Math.PI, 0); u.g.visible = true; }
function warStart(nat) {
  if (!warReady()) return; if (panel) closePanel(); warReset(); WAR.on = true; if (NET.on) { WAR.nat = NATIONS[nat] ? nat : P.nation; netWarOn(); } WAR.t = WAR_LEN; WAR.score = [0, 0]; for (const p of WAR.posts) { p.own = null; p.k = 0; p.g.visible = true; paintPost(p); }
  for (const m of mobs) if (m.d.zone === 'sinir') { m.dead = 4; m.dot = null; m.g.visible = false; m.plate.style.display = 'none'; m.pv = false; } for (let i = 0; i < (NET.on ? 7 : 6); i++) warUnit(0, i); for (let i = 0; i < (NET.on ? 7 : 8); i++) warUnit(1, i);
  ring(pl.pos, 3, 0x9fd0ff, 0.8); warHorn(); after(0.5, () => { warPlace(); banner('Sancak Savaşı', 'Üç sancağı tut, ' + WAR_GOAL + ' puana ilk sen ulaş'); log('Sancağın halkasında dur: senin rengine döner', 'good'); }); $('war').hidden = false;
}
function warPlace() { const p = warBase(0); pl.pos.copy(p); pl.pos.y = groundY(p.x, p.z); pl.yaw = WAR.flip ? Math.PI : 0; pl.pitch = -0.05; pl.vx = pl.vz = pl.vy = 0; pl.dash = null; pl.target = null; pl.auto = false; }
function paintPost(p) { const c = p.own === null ? 0xb8b0a4 : sideColor(p.own); p.mt.color.set(c); p.r.material.color.set(p.own === null ? 0xffffff : p.own ? 0xff5a44 : 0x7fd8ff); }
function warKill(u, by) { // by: 'pl' ya da taraf numarası
  if (u.dead) return; u.dead = 0.001; u.dot = null; if (u.plate) { u.plate.style.display = 'none'; u.pv = false; } if (pl.target === u) { pl.target = null; }
  WAR.score[u.side ? 0 : 1] += u.cap ? 4 : 1; if (typeof by === 'string' && by !== 'pl') netSend(by, { k: 'wk', c: u.cap ? 1 : 0 }); if (by !== 'pl') return; warPrize(u);
}
function warPrize(u) {
  P.kills++; P.honor += u.cap ? 12 : 4; const g = Math.round(P.lvl * rand(3, 6)); P.gold += g; gainXp(Math.round(xpNeed(Math.min(P.lvl, MAX_LVL - 1)) * 0.012)); floatText('+' + g + ' altın', u.pos.x, u.pos.y + 1.6, u.pos.z, 'gold'); bump('war');
}
function warStrike(u) {
  const f = u.foe, hit = (k, w) => f.me ? hurtPct(k, u) : f.net ? netSend(f.net, { k: 'wh', p: k, n: u.g ? sideName(u.side) : '' }) : warHurt(f, w, u); if (!f || f.dead || (f.me && (pl.dead || !WAR.on))) return; const p = f.pos, d = Math.hypot(p.x - u.pos.x, p.z - u.pos.z);
  if (u.bow) { const from = new V3(u.pos.x, u.pos.y + 1.45, u.pos.z), dir = new V3(p.x, p.y + 1.3 + d * d * 0.0043, p.z).sub(from).normalize(); shoot({ from: f.me ? 'm' : 'x', pos: from.addScaledVector(dir, 0.6), dir, speed: 24, arrow: true, dmg: 1, pct: 0.06, src: u }); if (!f.me) after(d / 24, () => hit(0.06, u.side ? 0.125 : 0.1)); return; }
  if (d < 3.4 && Math.abs(p.y - u.pos.y) < 2.4) hit(u.cap ? 0.13 : 0.095, (u.cap ? 0.2 : 0.12) * (u.side ? 1.25 : 1));
}
function warHurt(f, k, by) { if (!WAR.on || f.dead) return; f.hp -= f.max * k * rand(0.8, 1.2) * (f.cap ? 0.45 : 1); if (Math.hypot(f.pos.x - pl.pos.x, f.pos.z - pl.pos.z) < 30) burst(new V3(f.pos.x, f.pos.y + 1.3, f.pos.z), 0xffc070, 3, 2.5, 0.7); if (f.hp <= 0) warKill(f, by.side); }
const me = { me: true, pos: pl.pos, get dead() { return pl.dead || pl.pos.y - groundY(pl.pos.x, pl.pos.z) > 4 || Math.hypot(pl.pos.x, pl.pos.z + 100) > 50; } };
function warThink(u, dt) {
  const p = u.pos, b = u.g.userData;
  if (u.dead) { u.dead += dt; u.g.rotation.x = -Math.min(1.5, u.dead * 4); if (u.dead > 1.8) p.y -= dt * 0.9; if (u.dead > 3) u.g.visible = false; if (u.dead > 9 && !(NET.on && netBench(u))) warSpawn(u); return; }
  u.cd -= dt; u.sw = Math.max(0, u.sw - dt * 2.2); if (u.side) { u.dist = Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z); u.flash = Math.max(0, u.flash - dt); u.slow = Math.max(0, u.slow - dt); u.curse = Math.max(0, u.curse - dt); b.mats[0].emissive.setHex(u.flash > 0 ? 0x992a1a : u.stun > 0 && u.frozen ? 0x2a5a88 : 0); if (u.stun > 0) { u.stun -= dt; u.hitT = 0; return; } u.frozen = false; }
  if (u.hitT > 0 && (u.hitT -= dt) <= 0) warStrike(u);
  if ((u.think -= dt) < 0) { // hedef ve sancak seçimi
    u.think = rand(0.3, 0.6); let best = null, bd = u.bow ? 17 : 11; const cand = WAR.units.filter(q => q.side !== u.side && !q.dead); if (u.side && !me.dead) cand.push(me); if (NET.on) cand.push(...netFoes(u.side)); for (const q of cand) { const d = Math.hypot(q.pos.x - p.x, q.pos.z - p.z) + (q === u.foe ? -2 : 0); if (d < bd) { bd = d; best = q; } } u.foe = best;
    if (!u.post || (u.post.own === u.side && u.post.k >= 1 && rnd() < 0.12)) { const l = WAR.posts.filter(q => q.own !== u.side); u.post = pick(l.length && rnd() < 0.8 ? l : WAR.posts); u.ox = rand(-3.5, 3.5); u.oz = rand(-3.5, 3.5); }
  }
  let gx = u.post.x + (u.ox || 0), gz = u.post.z + (u.oz || 0), stop = 1, face = null; const f = u.foe && !u.foe.dead ? u.foe : null; if (f) { const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z); face = Math.atan2(f.pos.x - p.x, f.pos.z - p.z); stop = u.bow ? 14 : 1.9; gx = f.pos.x; gz = f.pos.z; if (d < stop + 0.5 && u.cd <= 0) { u.cd = u.bow ? rand(1.9, 2.5) : rand(1.2, 1.7); u.sw = 1; u.hitT = u.bow ? 0.45 : 0.28; } }
  const dx = gx - p.x, dz = gz - p.z, d = Math.hypot(dx, dz), go = d > stop; let mv = 0;
  if (go) { const sp = 5.1 * (u.slow > 0 ? 0.45 : 1), ox = p.x, oz = p.z, a = Math.atan2(dx, dz) + (u.side_ || 0); p.x += Math.sin(a) * sp * dt; p.z += Math.cos(a) * sp * dt; collide(p, 0.4); mv = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 0.001); if (mv < 1.2) { u.side_ = rnd() < 0.5 ? 1.3 : -1.3; u.sideT = 0.8; } else if ((u.sideT = (u.sideT || 0) - dt) < 0) u.side_ = 0; if (face === null) face = a; u.walk += sp * dt * 2.3; }
  for (const o of WAR.units) if (o !== u && !o.dead) { const ex = p.x - o.pos.x, ez = p.z - o.pos.z, e = Math.hypot(ex, ez); if (e < 0.95 && e > 0.01) { p.x += ex / e * (0.95 - e) * 0.5; p.z += ez / e * (0.95 - e) * 0.5; } } p.y = groundY(p.x, p.z);
  if (face !== null) { let a = face - u.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); u.g.rotation.y += a * Math.min(1, dt * 9); }
  warPose(u, go, dt);
}
function warPose(u, go, dt) {
  const b = u.g.userData;
  const sw = go ? Math.sin(u.walk) * 0.65 : 0, q = Math.sin(u.sw * Math.PI); b.legL.rotation.x = sw; b.legR.rotation.x = -sw; b.armL.rotation.x = u.bow && u.sw ? -1.5 : -sw * 0.8; b.armR.rotation.x = u.sw ? (u.bow ? -1.4 : -2.6 * q) : sw * 0.6; bend(b, go ? 5 : 0, dt, u.walk);
}
function updateWar(dt) {
  if (!WAR.on) return; WAR.t -= dt; if (NET.on && netWarTick(dt)) return; for (const u of WAR.units) warThink(u, dt);
  for (const p of WAR.posts) {
    let n = [0, 0]; for (const u of WAR.units) if (!u.dead && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 6.5) n[u.side]++; if (!me.dead && Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) < 6.5) n[0]++; if (NET.on) for (const s of [0, 1]) n[s] += netFoes(1 - s).filter(q => !q.dead && Math.hypot(q.pos.x - p.x, q.pos.z - p.z) < 6.5).length;
    const s = n[0] > n[1] ? 0 : n[1] > n[0] ? 1 : null, sp = Math.min(3, Math.abs(n[0] - n[1])) * 0.11 * dt; // k: sahibin tuttuğu oran
    if (s !== null) { if (p.own === s) p.k = Math.min(1, p.k + sp); else if (p.own === null) { p.by = p.by === undefined || p.k <= 0 ? s : p.by; if (p.by === s) p.k += sp; else p.k = Math.max(0, p.k - sp); if (p.k >= 1) { p.own = s; p.k = 1; paintPost(p); sfx(s ? 'fail' : 'win'); ring({ x: p.x, z: p.z }, 7, s ? 0xff5a44 : 0x7fd8ff, 0.9); log(p.n + ' sancağı ' + (s ? 'düşmana geçti' : 'bizim!'), s ? 'bad' : 'good'); } } else { p.k -= sp; if (p.k <= 0) { p.own = null; p.by = s; p.k = 0; paintPost(p); } } }
    p.r.rotateY(dt * 0.4); p.r.material.opacity = 0.35 + 0.4 * p.k; if (p.own !== null) WAR.score[p.own] += dt * 0.42;
  }
  if (WAR.t <= 0 || Math.max(...WAR.score) >= WAR_GOAL) warEnd();
}
function warEnd() {
  if (NET.on && NET.war === NET.uid) netWarEnd();
  const win = WAR.score[0] >= WAR.score[1], a = Math.floor(WAR.score[0]), b = Math.floor(WAR.score[1]); warReset(); for (const m of mobs) if (m.d.zone === 'sinir' && m.dead) m.dead = rand(6, 14); if (win) bump('warwin'); roarless(win);
  const g = Math.round((win ? 90 : 30) * (1 + P.lvl * 0.7)); P.gold += g; P.honor += win ? 60 : 15; gainXp(Math.round(xpNeed(Math.min(P.lvl, MAX_LVL - 1)) * (win ? 0.4 : 0.12))); log('Savaş ' + a + ' - ' + b + ': +' + g + ' altın, +' + (win ? 60 : 15) + ' şeref', win ? 'good' : 'bad');
  if (win) { const t = TIER_LVL.filter(l => l <= P.lvl).length - 1; giveItem(makeItem(pick(['weapon', ...DEF_SLOTS, ...JEWEL]), t, rollGrade([0, 50, 41, 9]), 0, cls().weapon)); const k = P.lvl < 20 ? 'lus' : P.lvl < 36 ? 'mus' : 'hus'; matAdd(k, 3); matAdd('comp', 1); log('3 ' + MATS[k].name + ', 1 ' + MATS.comp.name, 'r1'); } banner(win ? 'Zafer!' : 'Bu sefer olmadı', win ? 'Sınır bizim. Ödülün çantanda' : 'Komutanla konuşup yeniden dene'); save();
}
function roarless(win) { sfx(win ? 'lvl' : 'fail'); if (win) for (let i = 0; i < 40; i++) emit(pl.pos.x + rand(-4, 4), pl.pos.y + rand(3, 7), pl.pos.z + rand(-4, 4), rand(-1, 1), rand(-1.5, -0.4), rand(-1, 1), pick([sideColor(0), 0xffd46a, 0xffffff]), { life: rand(1.5, 3), size: 0.16, end: 0.8, add: 0 }); }
function warHud() {
  if (!WAR.on) return; const t = Math.max(0, Math.ceil(WAR.t)), e = $('war'); e.children[0].textContent = sideName(0) + ' ' + Math.floor(WAR.score[0]); e.children[2].textContent = Math.floor(WAR.score[1]) + ' ' + sideName(1); e.children[1].firstChild.textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  WAR.posts.forEach((p, i) => { const b = e.children[1].lastChild.children[i]; b.style.background = p.own === null ? '#6a5f55' : NATIONS[warNat(p.own)].css; b.style.opacity = 0.45 + p.k * 0.55; b.title = p.n; }); e.children[0].style.color = NATIONS[warNat(0)].css; e.children[2].style.color = NATIONS[warNat(1)].css;
}

// ---- başarımlar ----
const ACHV = [
  { id: 'kill1', name: 'İlk kan', title: 'Avcı', text: '25 düşman kes', n: 25, v: () => P.kills, gold: 150 }, { id: 'kill2', name: 'Sınırın kılıcı', title: 'Kasırga', text: '500 düşman kes', n: 500, v: () => P.kills, gold: 3000 },
  { id: 'lvl10', name: 'Yolun yarısı', title: 'Yiğit', text: '10. seviyeye ulaş', n: 10, v: () => P.lvl, gold: 800 }, { id: 'lvl20', name: 'Tecrübeli', title: 'Kıdemli', text: '20. seviyeye ulaş', n: 20, v: () => P.lvl, gold: 5000 }, { id: 'lvl40', name: 'Yarı yol', title: 'Usta', text: '40. seviyeye ulaş', n: 40, v: () => P.lvl, gold: 25000 }, { id: 'lvl63', name: 'Zirve', title: 'Efsane', text: '63. seviyeye ulaş', n: 63, v: () => P.lvl, gold: 100000 }, { id: 'kill3', name: 'Bin bir baş', title: 'Kıran', text: '2.500 düşman kes', n: 2500, v: () => P.kills, gold: 20000 },
  { id: 'elite', name: 'Elit avı', title: 'Elit avcısı', text: '10 elit yaratık kes', n: 10, v: () => P.ct.elite || 0, gold: 1200 }, { id: 'evren', name: 'Ejder düşüren', title: 'Ejderkıran', text: 'Kızıl Evren’i devir', n: 1, v: () => P.ct.evren || 0, gold: 1500 },
  { id: 'warwin', name: 'Sancaktar', title: 'Sancak Beyi', text: '3 Sancak Savaşı kazan', n: 3, v: () => P.ct.warwin || 0, gold: 2500 }, { id: 'war', name: 'Ön saf', title: 'Akıncı', text: 'Sancak Savaşı’nda 40 düşman indir', n: 40, v: () => P.ct.war || 0, gold: 1500 },
  { id: 'dodge', name: 'Rüzgâr gibi', title: 'Rüzgâr', text: '30 vuruşu savuştur', n: 30, v: () => P.ct.dodge || 0, gold: 700 }, { id: 'uniq', name: 'Nadir göz', title: 'Hazineci', text: '3 Unique eşya bul', n: 3, v: () => P.ct.uniq || 0, gold: 2000 },
  { id: 'plus', name: 'Usta eli', title: 'Demirci dostu', text: 'Bir eşyayı +7 yap', n: 7, v: () => P.ct.plus || 0, gold: 1500 }, { id: 'plus9', name: 'Örsün efendisi', title: 'Örs Beyi', text: 'Bir eşyayı +9 yap', n: 9, v: () => P.ct.plus || 0, gold: 30000 }, { id: 'reb', name: 'Ters akıntı', title: 'Reverse ustası', text: 'Bir eşyayı Reverse +11 yap', n: 11, v: () => P.ct.rebTop || 0, gold: 60000 }, { id: 'comp', name: 'Kuyumcu eli', title: 'Taşların dostu', text: '10 takı birleştir', n: 10, v: () => P.ct.comp || 0, gold: 8000 }, { id: 'kaos', name: 'Kumarbaz', title: 'Kaos yolcusu', text: 'Kaos Çarkı’nı 25 kez çevir', n: 25, v: () => P.ct.kaos || 0, gold: 10000 }, { id: 'quest', name: 'Sözünün eri', title: 'Güvenilir', text: '20 görev bitir', n: 20, v: () => Object.keys(P.qd).length, gold: 8000 }, { id: 'pet', name: 'Sürü sahibi', title: 'Umay’ın dostu', text: '3 evcil hayvan edin', n: 3, v: () => P.pets.length, gold: 10000 }, { id: 'map', name: 'Kâşif', title: 'Kâşif', text: 'Bütün bölgeleri keşfet', n: 20, v: () => new Set(myMaps().flatMap(m => m.zones.map(z => z.name)).filter(n => P.disc[n])).size, gold: 15000 }, { id: 'pk1', name: 'Kan bedeli', title: 'Cengâver', text: 'Kızıl Cephe’de 5 oyuncu devir', n: 5, v: () => P.ct.pk || 0, gold: 10000 }, { id: 'pk2', name: 'Cephenin korkusu', title: 'Kan Beyi', text: 'Kızıl Cephe’de 50 oyuncu devir', n: 50, v: () => P.ct.pk || 0, gold: 80000 },
];
function bump(k, n = 1) { P.ct[k] = (P.ct[k] || 0) + n; if (k === 'elite' || k === 'warwin') questHit(g => g.t === (k === 'elite' ? 'elite' : 'war')); checkAch(); }
function checkAch() { for (const a of ACHV) if (!P.ach[a.id] && a.v() >= a.n) { P.ach[a.id] = 1; P.gold += a.gold; if (!P.title) P.title = a.title; sfx('lvl'); log('Başarım: ' + a.name + ', +' + a.gold.toLocaleString('tr') + ' altın, “' + a.title + '” unvanı', 'r2'); toast(a); save(); } }
function toast(a) { const e = $('toast'); e.replaceChildren(el('small', { textContent: 'Başarım açıldı' }), el('strong', { textContent: a.name }), el('span', { textContent: a.text })); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function achPanel() {
  const done = ACHV.filter(a => P.ach[a.id]).length; return ['Başarımlar', el('div', {}, el('p', { className: 'dim', textContent: done + ' / ' + ACHV.length + ' tamam. Açtığın unvanı adının yanında taşıyabilirsin.' }), el('div', { className: 'achs' }, ...ACHV.map(a => {
    const v = Math.min(a.n, a.v()), ok = P.ach[a.id], b = el('div', { className: 'bar x' }, el('i'), el('span', { textContent: v + ' / ' + a.n })); b.firstChild.style.transform = 'scaleX(' + v / a.n + ')';
    return el('div', { className: 'ach' + (ok ? ' ok' : '') }, el('strong', { textContent: a.name }), el('span', { textContent: a.text }), ok ? btn(P.title === a.title ? 'Takılı: ' + a.title : 'Tak: ' + a.title, () => { P.title = P.title === a.title ? '' : a.title; save(); renderPanel(); }, { className: P.title === a.title ? 'main' : '' }) : b);
  })))];
}
