// Birlikte oynama: görünen oyuncular, ortak yaratıklar ve ejder, parti, oyunculu Sancak Savaşı.
// Kanala en önce giren oyuncu "ev sahibi"dir: yaratıkları onun tarayıcısı yönetir. Ganimeti herkes kendi ekranında alır.
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, angTo = (a, b) => { const d = b - a; return Math.atan2(Math.sin(d), Math.cos(d)); }, v3 = a => new V3(num0(a[0]), num0(a[1]), num0(a[2]));
const NATS = ['akdogan', 'karakurt'], inParty = uid => NET.party.includes(uid), dpsOne = () => power() / cls().rate; // dpsOne: bir saniyelik düz vuruş; güçleri eşitlemek için ölçü
let sendT = 0, mobT = 0, mobN = 0, warT = 0, evT = 0, fxQ = [], preyU = null, preyT = 0, lastAct = 0, lastHit = null, wasDead = false, invite = null, warSeenT = 0; const dTo = { p: new V3(), r: [0, 0, 0], v: new V3(), on: false };

// ---- kanaldaki oyuncunun gövdesi ----
const SEEN = ['weapon', ...DEF_SLOTS]; // başkalarının gördüğü parçalar
function eqFrom(e, c) { const o = {}; for (const s of SEEN) { const q = e && e[s]; o[s] = Array.isArray(q) ? { slot: s, tier: clamp(num0(q[0]) | 0, 0, TIERS - 1), rar: clamp(num0(q[1]) | 0, 0, 3), plus: clamp(num0(q[2]) | 0, 0, 10), reb: clamp(num0(q[3]) | 0, 0, REB_MAX), kind: s === 'weapon' ? CLASSES[c].weapon : s, af: [] } : null; } return o; }
function dressPeer(r) {
  const old = r.g; if (old) freeModel(old); const g = r.g = heroModel(r.c, r.na, r.eq || eqFrom(null, r.c)); if (r.wings) addWings(g); g.visible = false; scene.add(g); if (r.m) { r.m.g = g; }
}
function freeModel(g) { scene.remove(g); g.userData.mats.forEach(m => m.dispose()); }
function peerJoin(r) {
  r.pos = new V3(0, -50, 0); r.to = new V3(); r.vel = new V3(); r.yaw = r.yawTo = 0; r.f = 1; r.hp = 100; r.act = null; r.sw = 0; r.walk = 0; r.sp = 0; r.lean = 0; r.w = 0; r.deadT = 0; r.rollT = 0; r.seen = 0; r.tgt = { net: r.uid, pos: r.pos, get dead() { return !!(r.f & 4) || r.pos.y - groundY(r.pos.x, r.pos.z) > 4; } };
  const e = document.createElement('div'); e.className = 'plate er'; e.innerHTML = '<small></small><span></span><i><b></b></i>'; e.style.display = 'none'; $('plates').append(e); r.plate = e; platePeer(r); if (mode !== 'menu') log(r.n + ' kanala girdi', 'good');
}
function platePeer(r) { r.plate.children[0].textContent = (r.title || '') + (r.seek ? (r.title ? ', ' : '') + 'parti arıyor' : ''); r.plate.children[1].textContent = r.n + ' · Sv ' + r.l; r.plate.style.setProperty('--n', NATIONS[r.na].css); }
function peerOpen(r) { netPost(r, spec()); if (NET.war === NET.uid) netPost(r, { k: 'wo', n: NATS.indexOf(WAR.nat) }); if (panel === 'net') renderPanel(); }
function peerGone(r, quiet) {
  if (!r.plate) return; foeOff(r); if (r.g) freeModel(r.g); r.g = null; dropPet(r.pet); r.pet = null; r.plate.remove(); if (inParty(r.uid)) partyDrop(r.uid); if (invite && invite.uid === r.uid) invite = null; if (quiet) return; log(r.n + ' kanaldan çıktı');
  if (NET.war === r.uid) { NET.war = null; if (WAR.on) { warReset(); for (const m of mobs) if (m.d.zone === 'sinir') m.dead = m.dead || 4; if (!pl.dead) goTown(); banner('Savaş dağıldı', 'Savaşı açan oyuncu çıktı'); } }
  if (NET.ev === r.uid) { eventReset(); NET.ev = null; dTo.on = false; log('Boruyu çalan oyuncu çıktı, Evren uzaklaştı', 'bad'); }
}
function spec() { const e = {}; for (const s of SEEN) if (P.eq[s]) e[s] = [P.eq[s].tier, P.eq[s].rar, P.eq[s].plus, P.eq[s].reb || 0]; return { k: 'spec', g: NET.party[0] || '', a: NET.seek ? 1 : 0, z: pl.stall || '', e, w: P.wings ? 1 : 0, t: P.title || '', l: P.lvl, p: P.pet || '' }; }
function posePeer(r, dt) {
  const g = r.g, u = g.userData, kind = CLASSES[r.c].weapon, k = 1 - Math.exp(-dt * 11), dead = r.f & 4, air = !(r.f & 1), glide = r.f & 2; r.to.addScaledVector(r.vel, dt); if (r.pos.distanceTo(r.to) > 14) { r.pos.copy(r.to); r.sp = 0; }
  const ox = r.pos.x, oz = r.pos.z; r.pos.lerp(r.to, k); if (!air) r.pos.y = lerp(r.pos.y, Math.max(groundY(r.pos.x, r.pos.z), r.to.y), 0.5); r.yaw += angTo(r.yaw, r.yawTo) * k; r.sp = lerp(r.sp, Math.min(11, Math.hypot(r.pos.x - ox, r.pos.z - oz) / Math.max(dt, 0.001)), Math.min(1, dt * 12));
  const d = r.dist = Math.hypot(r.pos.x - pl.pos.x, r.pos.z - pl.pos.z); g.visible = r.seen > 0 && d < 125; if (!g.visible) return;
  if (r.sh !== d < 28) { r.sh = d < 28; for (const e of u.meshes) e.castShadow = r.sh; }
  const run = clamp(r.sp / 6, 0, 1.4), sw = Math.sin(r.walk) * 0.7 * run; r.walk += r.sp * dt * 1.75; r.sw = Math.max(0, r.sw - dt * 2.4); const act = r.sw > 0, q = Math.sin((1 - r.sw) * Math.PI);
  let L = -sw * 0.8, R = sw * 0.55 - (kind === 'staff' ? 0.75 : 0.22), Rz = 0.15; if (act) { if (kind === 'bow') { L = -1.5; R = -1.05; Rz = 0.5; } else if (kind === 'staff') { R = -0.75 - q * 1.15; L = -q * 1.3; } else { R = -2.7 * q; L = -0.5 * q; } }
  const f = Math.min(1, dt * 22), set = (b, x, z) => { b.rotation.x = lerp(b.rotation.x, x, f); b.rotation.y = 0; b.rotation.z = lerp(b.rotation.z, z, f); }; set(u.armL, L, air ? -0.5 : -0.15); set(u.armR, R, Rz); set(u.legL, air ? 0.5 : sw, -0.055); set(u.legR, air ? -0.65 : -sw, 0.055); bend(u, air ? 0 : r.sp, dt, r.walk);
  const bw = kind === 'bow', aim = bw && (r.bowT = (r.bowT === undefined ? 9 : r.bowT) + dt) < 1 && !dead; r.bowW = lerp(r.bowW || 0, aim ? 1 : 0, Math.min(1, dt * (aim ? 24 : 7)));
  g.rotation.set(run * 0.09, r.yaw + Math.PI, 0); g.position.copy(r.pos); g.position.y += Math.abs(Math.cos(r.walk)) * 0.055 * run;
  r.lean = lerp(r.lean, glide ? 1 : 0, Math.min(1, dt * 6)); u.wind.value = r.lean; if (u.wings) for (const e of u.wings) poseWing(e, 0.18 + Math.sin(time * (air ? 7 : 2.2)) * (air && !glide ? 0.7 : 0.06), air ? 0 : 0.85, 0);
  if (r.lean > 0.01) { const s = r.lean, x = lerp(g.rotation.x, 1.18, s), fx = Math.sin(g.rotation.y), fz = Math.cos(g.rotation.y); g.rotation.x = x; g.position.x -= fx * Math.sin(x) * 1.05 * s; g.position.z -= fz * Math.sin(x) * 1.05 * s; g.position.y += (1 - Math.cos(x)) * 1.05; for (const n of ['L', 'R']) { u['leg' + n].rotation.x = lerp(u['leg' + n].rotation.x, 0.1, s); u['shin' + n].rotation.x = lerp(u['shin' + n].rotation.x, 0.15, s); } u.head.rotation.x = -0.72 * s; drape(u); } else u.head.rotation.x = 0;
  if (r.rollT > 0) { r.rollT -= dt; const t = 1 - Math.max(0, r.rollT) / 0.42, x = t * 6.2832, h = 0.62; g.rotation.set(x, r.rollY, 0); g.position.set(r.pos.x - Math.sin(r.rollY) * Math.sin(x) * h, r.pos.y + h - Math.cos(x) * h, r.pos.z - Math.cos(r.rollY) * Math.sin(x) * h); }
  r.deadT = dead ? r.deadT + dt : 0; if (dead) { g.rotation.x = -Math.min(1.5, r.deadT * 3.5); g.position.y = r.pos.y + 0.12; } if (bw && !(r.rollT > 0) && !dead && r.lean < 0.3) { const tw = -0.55 * r.bowW; g.rotation.y += tw; u.head.rotation.y = -tw * 0.9; archerPose(g, r.bowT, 0.2, r.bowW, tw, 0); } if (d < 40) weaponFx(dt * 0.5, u.weapon, true);
}
function updatePeers(dt) {
  for (const r of NET.peers.values()) {
    if (!r.pos) continue; if (r.seen && !r.g) dressPeer(r); if (r.g) posePeer(r, dt); foeSync(r, dt); if (r.pet) { r.pet.g.visible = r.seen > 0 && r.dist < 60; if (r.pet.g.visible) { const a = r.yaw + 0.9; movePet(r.pet, r.pos.x + Math.sin(a) * 1.9, r.pos.y, r.pos.z + Math.cos(a) * 1.9, dt, Math.max(PETS[r.pet.id].spd, r.sp * 1.25), 0.5); } }
    const p = r.g && r.g.visible && !r.m && r.dist < 60 && mode !== 'dead' && project(r.pos.x, r.pos.y + 2.25, r.pos.z), show = !!p; if (r.pv !== show) r.plate.style.display = (r.pv = show) ? '' : 'none';
    if (p) { r.plate.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; const b = inParty(r.uid) || WAR.on; if (r.pb !== b) { r.pb = b; r.plate.children[2].style.display = b ? '' : 'none'; r.plate.classList.toggle('dost', b); } if (b) r.plate.querySelector('b').style.transform = `scaleX(${r.hp / 100})`; }
  }
}

// ---- gelen mesajlar ----
const isHost = r => r.uid === NET.hostId, worldMob = i => { const m = mobs[i | 0]; return m && m.id === (i | 0) ? m : null; };
const ON = {
  spec(r, m) { r.eq = eqFrom(m.e, r.c); r.wings = !!m.w; { const id = Object.hasOwn(PETS, m.p) ? m.p : null; if ((r.pet && r.pet.id) !== (id || undefined)) { dropPet(r.pet); r.pet = id ? newPet(id) : null; if (r.pet) r.pet.pos.copy(r.pos); } } r.title = str0(m.t, 24); r.pg = str0(m.g, 40); r.seek = !!m.a; r.stall = str0(m.z, 40); stallSign(r); r.l = clamp(num0(m.l) | 0, 1, MAX_LVL); platePeer(r); if (r.g) dressPeer(r); },
  s(r, m) {
    const p = v3(m.p), n = performance.now(), dt = clamp((n - (r.st || 0)) / 1000, 0.04, 0.6); if (!r.seen) { r.pos.copy(p); r.vel.set(0, 0, 0); r.yaw = num0(m.y); } else { r.vel.copy(p).sub(r.last).divideScalar(dt); if (r.vel.length() > 45) r.vel.set(0, 0, 0); else r.vel.multiplyScalar(r.via === 'p2p' ? 0.9 : 0.6); }
    r.last = p.clone(); r.to.copy(p); r.st = n; r.seen = 1; r.yawTo = num0(m.y); r.f = m.f | 0; r.hp = clamp(num0(m.h), 0, 100); r.w = m.w | 0; if (r.act !== null && r.act !== m.a) { r.sw = 1; r.bowT = 0; } r.act = m.a; if (r.f & 8 && !(r.rollT > 0) && !r.rolled) { r.rollT = 0.42; r.rollY = num0(m.ry); r.rolled = true; } if (!(r.f & 8)) r.rolled = false;
  },
  fx(r, m) { for (const e of m.l.slice(0, 40)) fxPlay(e); },
  // yaratıklar
  m(r, m) { if (isHost(r) && !NET.host) for (const a of m.l) mobNet(a); },
  dmg(r, m) {
    const q = NET.host && worldMob(m.i), d = clamp(num0(m.d), 0, 1e5); if (!q || q.dead) return; q.by = q.by || {}; q.by[r.uid] = (q.by[r.uid] || 0) + Math.min(d, Math.max(0, q.hp)); q.hp -= d; q.flash = 0.12; if (q.state !== 'chase') q.state = 'chase'; if (m.s && !q.d.boss) { q.stun = clamp(num0(m.s), 0, 4); q.frozen = !!m.z; q.wind = 0; } if (m.o) q.slow = clamp(num0(m.o), 0, 8); if (m.c) q.curse = clamp(num0(m.c), 0, 10); if (q.hp <= 0) netDie(q);
  },
  die(r, m) { const q = worldMob(m.i); if (!q || !isHost(r) || !Array.isArray(m.by) || performance.now() - (q.paid || -1e9) < 10000) return; q.paid = performance.now(); credit(q, m.by, m); }, // bir yaratık 16 saniyeden önce yeniden doğmaz
  h(r, m) { const q = isHost(r) && worldMob(m.i); if (!q || pl.dead) return; hurt(mobAtk(q.d), q); const e = q.d.elite; if (q.d.venom || e && e.venom) sting(); },
  slam(r, m) { const q = isHost(r) && worldMob(m.i); if (!q) return; ring(q.pos, 9, 0xff7a3a); burst(q.pos, 0x8a7060, 22, 7, 2.5); if (q.dist < 40) sfx('boom'); slamHit(q); },
  ms(r, m) { const q = isHost(r) && worldMob(m.i); if (q) shoot0({ from: 'm', pos: v3(m.p), dir: v3(m.d).normalize(), speed: clamp(num0(m.v), 5, 40), dmg: mobAtk(q.d), color: q.d.shot, arrow: q.d.weapon === 'bow', src: q }); },
  // ejder
  sum(r) { if (evOn()) return; NET.ev = r.uid; lastAct = EV.an || 0; dTo.on = false; summon(true); log(r.n + ' savaş borusunu çaldı!', 'bad'); },
  d(r, m) { dragonNet(r, m); },
  dd(r, m) { const q = EV.m; if (NET.ev !== NET.uid || !q || q.dead) return; q.hp -= clamp(num0(m.f), 0, 0.2) * q.max; q.flash = 0.12; if (q.hp <= 0) killMob(q); },
  spit(r, m) { if (NET.ev === r.uid && EV.m) spit(v3(m.p)); },
  slain(r) { const q = EV.m; if (NET.ev !== r.uid || !q || q.dead) return; if (q.dist < 140) slain(q); else { q.dead = 0.001; q.plate.style.display = 'none'; to('dying', true); log(r.n + ' ve arkadaşları Kızıl Evren’i devirdi', 'r2'); } },
  // parti
  pkk(r) { pkWin(r); },
  pi(r) { if (PK && r.na !== P.nation || NET.muted.has(r.uid) || NET.party.length > 1 && inParty(r.uid)) return; invite = { uid: r.uid, t: performance.now() + 30000 }; log(r.n + ' seni partiye çağırıyor. Kabul için Y', 'r2'); sfx('gold'); if (panel === 'net') renderPanel(); },
  pa(r) { if (r.asked && performance.now() - r.asked < 40000 && partyLead()) partySet([...new Set([NET.uid, ...NET.party, r.uid])], true); },
  pt(r, m) { if (!Array.isArray(m.l) || !m.l.includes(NET.uid) || !m.l.includes(r.uid) || !(inParty(r.uid) || r.joining > performance.now())) return; NET.loot = m.m === 'f' ? 'f' : 's'; partySet(m.l.filter(u => u === NET.uid || NET.peers.has(u))); },
  px(r) { if (inParty(r.uid)) partyDrop(r.uid); },
  pk(r) { if (r.uid !== NET.party[0]) return; NET.party = []; NET.specDirty = true; log(r.n + ' seni partiden çıkardı', 'bad'); netUi(); },
  pl(r, m) { if (inParty(r.uid)) log('Sıra ' + r.n + ' oyuncusunda: ' + str0(m.t, 60), 'r' + clamp(num0(m.r) | 0, 0, 3)); },
  up(r, m) { log(r.n + ', ' + str0(m.t, 60), 'r3'); },
  heal(r) { if (!inParty(r.uid) || pl.dead) return; const s = stats(), n = Math.round(s.hp * 0.22); pl.hp = Math.min(s.hp, pl.hp + n); ring(pl.pos, 3, 0x8ee07a); sfx('heal'); log(r.n + ' seni iyileştirdi: +' + n + ' can', 'good'); },
  // savaş
  wo(r, m) { if (NET.war && NET.war !== r.uid) return; const yeni = NET.war !== r.uid; NET.war = r.uid; NET.warNat = NATS[m.n] || 'akdogan'; if (yeni && mode !== 'menu') { banner('Sancak Savaşı', r.n + ' savaşı başlattı'); log(P.lvl >= 3 ? 'Katılmak için B’ye bas ya da Komutan Tuğrul’la konuş' : 'Savaşa 3. seviyede katılabilirsin', 'r2'); } if (panel === 'quest') renderPanel(); },
  w(r, m) { if (r.uid === NET.war && WAR.on) warNet(m); },
  wd(r, m) { const u = NET.war === NET.uid && WAR.on && WAR.units[m.i | 0]; if (!u || u.dead) return; u.hp -= clamp(num0(m.f), 0, 6) * dpsOne(); u.flash = 0.12; if (m.s && u.side) u.stun = Math.min(1, num0(m.s)); if (u.hp <= 0) warKill(u, r.uid); },
  wk(r, m) { if (!WAR.on) return; if (m.p || r.uid === NET.war) warPrize({ cap: m.c ? 1 : 0, pos: pl.pos }); if (m.p) log(r.n + ' oyuncusunu devirdin', 'good'); },
  wh(r, m) { if (r.uid === NET.war && WAR.on) hurtPct(clamp(num0(m.p), 0, 0.2), { d: { name: str0(m.n, 20) + ' askeri', war: 1 }, pos: pl.pos }); },
  wdie(r) { if (NET.war === NET.uid && WAR.on && r.w) WAR.score[NATS[r.w - 1] === WAR.nat ? 1 : 0] += 1; },
  pvp(r, m) { if (PK) return pkHurt(r, m); if (!WAR.on || !r.m || pl.dead) return; if (pl.iframe > 0) return dodged(); const s = stats(), pct = clamp(num0(m.f) * 0.11, 0, 0.45); lastHit = { uid: r.uid, t: time }; hurt(pct * s.hp / mit(s) / (1 - s.red / 100), r.m); },
  wend(r, m) { if (r.uid !== NET.war) return; NET.war = null; const a = num0(m.s[0]), b = num0(m.s[1]); if (WAR.on) { WAR.score = NATS[m.n] === WAR.nat ? [a, b] : [b, a]; warEnd(); } else log('Sancak Savaşı bitti: ' + NATIONS[NATS[m.n] || 'akdogan'].name + ' ' + Math.floor(a) + ', rakip ' + Math.floor(b)); },
};

// ---- görüntü paylaşımı: kendi yeteneğimizin halkası, patlaması, mermisi ----
const ring0 = ring, boom0 = boom, zap0 = zap, shoot0 = shoot, hx = c => new THREE.Color(c === undefined ? 0xffffff : c).getHex(), fx = e => { if (fxQ.length < 40) fxQ.push(e); };
ring = function (p, r, c, life, grow) { ring0(p, r, c, life, grow); if (NET.on && NET.tap) fx(['r', r1(p.x), r1(num0(p.y)), r1(p.z), r1(r), hx(c), life === undefined ? 0.45 : life, grow === false ? 0 : 1]); };
boom = function (p, r, c) { boom0(p, r, c); if (NET.on && NET.tap) fx(['b', r1(p.x), r1(p.y), r1(p.z), r1(r), hx(c)]); };
zap = function (a, b, c) { zap0(a, b, c); if (NET.on && NET.tap) fx(['z', r1(a.x), r1(a.y), r1(a.z), r1(b.x), r1(b.y), r1(b.z), hx(c)]); };
shoot = function (o) {
  shoot0(o); if (!NET.on || o.vis) return; const p = [r1(o.pos.x), r1(o.pos.y), r1(o.pos.z)], d = [o.dir.x, o.dir.y, o.dir.z].map(v => Math.round(v * 1000) / 1000);
  if (o.from === 'm') { if (o.src && o.src.id !== undefined && NET.host) netAll({ k: 'ms', i: o.src.id, p, d, v: o.speed }); } else if (o.from === 'p' || NET.tap) fx(['s', ...p, ...d, o.speed, o.arrow ? 1 : 0, o.color ? hx(o.color) : 0, o.size || 0, o.tint || 0]);
};
function fxPlay(e) {
  if (!Array.isArray(e)) return; const n = e.map((v, i) => i ? num0(v) : v), at = new V3(n[1], n[2], n[3]); if (at.distanceTo(pl.pos) > 110) return;
  if (n[0] === 'r') ring0(at, clamp(n[4], 0.5, 12), n[5], clamp(n[6], 0.1, 3), !!n[7]); else if (n[0] === 'b') boom0(at, clamp(n[4], 0.5, 9), n[5]); else if (n[0] === 'z') { const b = new V3(n[4], n[5], n[6]); if (at.distanceTo(b) < 45) zap0(at, b, n[7]); }
  else if (n[0] === 'v' && VFX_N[n[1]] && n.length <= 8) { const a = n.slice(2); if (VFX_N[n[1]] === 'frost') a[3] = clamp(a[3], 1, 9); if (VFX_N[n[1]] === 'nova') a[3] = clamp(a[3] | 0, 0, 3); if (a.length >= 4 || VFX_N[n[1]] === 'meteor') VFX[VFX_N[n[1]]](...a); }
  else if (n[0] === 's') shoot0({ from: 'x', vis: 1, pos: at, dir: new V3(n[4], n[5], n[6]).normalize(), speed: clamp(n[7], 5, 70), arrow: !!n[8], color: n[9] || 0xffa04a, size: clamp(n[10], 0, 1.3) || undefined, tint: n[11] || undefined, dmg: 0 });
}

// ---- ortak yaratıklar ----
function netPrey(m) { // yaratığa en yakın uygun oyuncu
  let best = pl, bd = pl.dead || inTown(pl.pos) ? 1e9 : Math.hypot(pl.pos.x - m.pos.x, pl.pos.z - m.pos.z); for (const r of NET.peers.values()) if (r.seen && !(r.f & 4) && !r.w && !inTown(r.pos, r.na)) { const d = Math.hypot(r.pos.x - m.pos.x, r.pos.z - m.pos.z); if (d < bd) { bd = d; best = r; } } return best;
}
function netBite(r, m) { netPost(r, { k: 'h', i: m.id }); const e = m.d.elite; if (e && e.leech) m.hp = Math.min(m.max, m.hp + m.max * 0.05); }
function netHit(m, dmg, o) { // true: canı başka bilgisayar tutuyor
  if (m.d.pvp) { const r = NET.peers.get(m.d.pvp); if (PK && r && inTown(r.pos, r.na)) { floatText('Kampında güvende', m.pos.x, m.pos.y + 2.4, m.pos.z, 'dodge'); m.hp = Math.max(1, m.hp); return true; } netSend(m.d.pvp, { k: 'pvp', f: r2(dmg / dpsOne()), d: Math.round(dmg) }); m.hp = Math.max(1, m.hp); return true; }
  if (m.d.war) { if (NET.war === NET.uid) return false; netSend(NET.war, { k: 'wd', i: WAR.flip ? m.i : 7 + m.i, f: r2(dmg / dpsOne()), s: o.stun || 0 }); m.hp = Math.max(1, m.hp); return true; }
  if (m.d.evren) { if (NET.ev === NET.uid) return false; netSend(NET.ev, { k: 'dd', f: dmg / m.max }); m.hp = Math.max(1, m.hp); return true; }
  if (NET.host) { m.by = m.by || {}; m.by[NET.uid] = (m.by[NET.uid] || 0) + Math.min(dmg, Math.max(0, m.hp + dmg)); return false; }
  netSend(NET.hostId, { k: 'dmg', i: m.id, d: dmg, s: o.stun || 0, z: o.frozen ? 1 : 0, o: o.slow || 0, c: o.curse || 0 }); m.hp = Math.max(1, m.hp); return true;
}
// Ölen yaratık: ev sahibi kimin ne kadar vurduğunu, kimin yakında olduğunu ve ortak bir zar atar; herkes aynı bilgiden aynı sonucu çıkarır
function netDie(m) {
  const by = Object.keys(m.by || {}), dm = by.map(u => Math.round(m.by[u])), nr = [], sd = Math.floor(Math.random() * 1e6); m.by = null; if (!pl.dead && Math.hypot(m.pos.x - pl.pos.x, m.pos.z - pl.pos.z) < 60) nr.push(NET.uid);
  for (const r of NET.peers.values()) if (r.seen && !(r.f & 4) && Math.hypot(r.pos.x - m.pos.x, r.pos.z - m.pos.z) < 60) nr.push(r.uid); const o = { k: 'die', i: m.id, by, dm, nr, sd }; netAll(o); credit(m, by, o);
}
const PXP = [1, 1, 0.6, 0.46, 0.4, 0.36, 0.33, 0.31, 0.3]; // partide kişi başı tecrübe: 2 kişi %60'ar, 8 kişi %30'ar
function credit(m, by, o) { // tecrübe vurulan paya göre bölünür, ganimet en çok vuran oyuncunun ya da partinindir
  const me = NET.uid, arr = v => Array.isArray(v) ? v : [], dm = arr(o && o.dm), nr = arr(o && o.nr), old = !o || !dm.length, mine = u => u === me || inParty(u), G = {}; let all = 0;
  by.forEach((u, i) => { const d = Math.max(0.01, num0(dm[i]) || (old ? 1 : 0.01)), q = NET.peers.get(u), g = mine(u) ? 'biz' : q && q.pg ? 'p' + q.pg : u; G[g] = (G[g] || 0) + d; all += d; });
  if (pl.dead || !G.biz || !(by.includes(me) || nr.includes(me))) { m.dead = m.dead || 0.001; m.dot = null; m.plate.style.display = 'none'; m.pv = false; return; }
  const share = G.biz / all, top = Object.keys(G).sort((a, b) => G[b] - G[a] || (a < b ? -1 : 1))[0] === 'biz', el = [...new Set([me, ...NET.party])].filter(u => by.includes(u) || nr.includes(u)).sort(), n = el.length || 1, turn = n > 1 && NET.loot !== 'f', own = !turn || el[Math.floor(num0(o && o.sd)) % n] === me;
  killMob.mine = true; try { killMob(m, { n, xp: (share > 0.95 ? 1 : share) * PXP[Math.min(8, n)], loot: top, own, gold: turn ? (1 + 0.1 * (n - 1)) / n : 1, luck: turn ? 1 + 0.12 * (n - 1) : 1 }); } finally { killMob.mine = false; }
}
function mobNet(a) {
  const m = worldMob(a[0]); if (!m || a.some(v => !Number.isFinite(v))) return; const st = a[5], el = a[6] < 0 ? -1 : a[6];
  if (st & 128) { if (!m.dead) { m.dead = 0.001; m.dot = null; m.plate.style.display = 'none'; m.pv = false; } m.net = null; return; }
  if (m.dead || m.el !== el || !m.net) { if (m.el !== el) rollElite(m, el); if (m.dead) Object.assign(m, { dead: 0, stun: 0, slow: 0, flash: 0, dot: null, curse: 0, walk: 0, cd: 0, wind: 0 }); m.pos.set(a[1], groundY(a[1], a[2]), a[2]); m.g.rotation.set(0, a[3], 0); m.home = m.home || m.pos.clone(); m.g.visible = true; }
  const n = m.net || (m.net = {}); n.x = a[1]; n.z = a[2]; n.y = a[3]; m.hp = Math.min(m.max, a[4]); m.state = st & 1 ? 'chase' : 'idle'; m.slam = !!(st & 4); m.stun = st & 8 ? 0.4 : 0; m.frozen = !!(st & 16); m.slow = st & 32 ? 0.4 : 0; if (!(st & 64)) m.curse = 0; else if (!(m.curse > 0)) m.curse = 1;
  if (st & 2 && !n.w) { m.wind = m.windMax = m.slam ? 1.1 : m.d.shot ? 0.7 : m.d.boss ? 0.65 : 0.42; if (m.slam) ring0(m.pos, 9, 0xff4a2a, 1.1, false); } if (!(st & 2) && n.w) { m.wind = 0; m.cd = 1.4; } n.w = !!(st & 2);
}
function netMob(m, dt) { // misafir tarafı: yalnızca gösterir
  const u = m.g.userData, d = m.d, hide = WAR.on && d.zone === 'sinir'; if (hide) { m.dead = 4; m.net = null; m.g.visible = false; if (m.pv) { m.plate.style.display = 'none'; m.pv = false; } return; }
  if (m.dead) { m.dead += dt; m.dist = 99; m.g.rotation.x = -Math.min(1.5, m.dead * 4); if (m.dead > 1.6) m.pos.y -= dt * 0.9; if (m.dead > 3) m.g.visible = false; return; }
  m.dist = Math.hypot(pl.pos.x - m.pos.x, pl.pos.z - m.pos.z); m.g.visible = !!m.net && m.dist < (quality.level ? 82 : 105); if (u.sh !== m.dist < 28) { u.sh = m.dist < 28; for (const e of u.meshes) e.castShadow = u.sh; }
  if (m.halo && m.g.visible) eliteTick(m, dt); m.flash = Math.max(0, m.flash - dt); m.cd -= dt; for (const q of u.mats) if (q.emissive) q.emissive.setHex(m.flash > 0 ? 0x992a1a : m.stun > 0 && m.frozen ? 0x2a5a88 : m.curse > 0 ? 0x3a1048 : m.dot ? 0x1c3a08 : 0);
  const n = m.net; if (!n || m.stun > 0) return; if (m.wind > 0) m.wind = Math.max(0.01, m.wind - dt); const k = 1 - Math.exp(-dt * 9), ox = m.pos.x, oz = m.pos.z, far = Math.hypot(n.x - ox, n.z - oz) > 10; m.pos.x = far ? n.x : lerp(ox, n.x, k); m.pos.z = far ? n.z : lerp(oz, n.z, k); m.g.rotation.y += angTo(m.g.rotation.y, n.y) * k;
  const sp = far ? 0 : Math.hypot(m.pos.x - ox, m.pos.z - oz) / Math.max(dt, 0.001), mv = m.mv = lerp(m.mv || 0, sp, Math.min(1, dt * 10)); m.walk += mv * dt * 2.6 / (d.scale || 1); m.pos.y = groundY(m.pos.x, m.pos.z); mobPose(m, dt, mv > 0.4 ? mv : 0);
}
function sendMobs() {
  const all = ++mobN % 10 === 0, enc = m => m.enc = [m.id, r1(m.pos.x), r1(m.pos.z), r2(m.g.rotation.y), Math.ceil(m.hp), m.dead ? 128 : (m.state === 'chase' ? 1 : 0) | (m.wind > 0 ? 2 : 0) | (m.slam ? 4 : 0) | (m.stun > 0 ? 8 : 0) | (m.frozen ? 16 : 0) | (m.slow > 0 ? 32 : 0) | (m.curse > 0 ? 64 : 0), m.el]; const l = mobs.filter(m => m.id !== undefined); l.forEach(enc);
  for (const r of NET.peers.values()) if (r.seen) { const p = (all ? l : l.filter(m => Math.hypot(m.pos.x - r.pos.x, m.pos.z - r.pos.z) < 95)).map(m => m.enc); if (p.length) netPost(r, { k: 'm', l: p }, true); }
}
function netHostChange() { if (NET.host) for (const m of mobs) if (m.id !== undefined) { m.home = m.home || m.pos.clone(); m.goal = m.home.clone(); m.net = null; m.wind = 0; m.slam = false; m.by = null; m.stuck = 0; m.wait = rand(0, 3); } }

// ---- ortak ejder ----
function netDragonPrey() {
  if (evGuest()) { if (preyU === NET.uid) return pl.pos; const r = NET.peers.get(preyU); return r && r.seen ? r.pos : null; }
  const ok = p => !inTown(p) && Math.hypot(p.x - LAIR.x, p.z - LAIR.z) < 62, l = []; if (inFight()) l.push([NET.uid, pl.pos]); for (const r of NET.peers.values()) if (r.seen && !(r.f & 4) && !r.w && ok(r.pos)) l.push([r.uid, r.pos]);
  let c = l.find(q => q[0] === preyU); if (!c || time > preyT) { c = l.length ? pick(l) : null; preyT = time + 7; } preyU = c ? c[0] : null; return c ? c[1] : null;
}
function sendDragon() { const a = EV.act, p = dragon.position, q = dragon.rotation; netAll({ k: 'd', st: EV.st, t: r2(EV.t), sm: r1(EV.sum), p: [r2(p.x), r2(p.y), r2(p.z)], r: [r2(q.x), r2(q.y), r2(q.z)], v: [r1(dvel.x), r1(dvel.y), r1(dvel.z)], h: EV.m ? Math.round(EV.m.hp / EV.m.max * 1e4) / 1e4 : 1, a: a ? [EV.an, a.k, r2(a.t)] : 0, q: preyU, g: [r1(dgoal.x), r1(dgoal.y), r1(dgoal.z)], e: EV.dir ? [r2(EV.dir.x), 0, r2(EV.dir.z)] : 0 }, true); }
const EV_ST = ['omen', 'pass', 'circle', 'strafe', 'land', 'ground', 'rise', 'leave', 'dying'];
function dragonNet(r, m) {
  if (!EV_ST.includes(m.st) || (NET.ev && NET.ev !== r.uid)) return; if (!evOn()) { if (['dying', 'leave'].includes(m.st)) return; NET.ev = r.uid; dTo.on = false; summon(true); EV.sum = num0(m.sm); if (m.st !== 'omen') arrive(); lastAct = EV.an || 0; }
  if (m.st === 'omen' || EV.st === 'dying') return; if (!EV.m) arrive(); const q = EV.m; if (EV.st !== m.st) { to(m.st, true); if (m.st === 'ground') landed(); } if (Math.abs(EV.t - num0(m.t)) > 0.5) EV.t = num0(m.t);
  if (!q.dead) q.hp = Math.max(1, clamp(num0(m.h), 0, 1) * q.max); preyU = str0(m.q, 40) || null; dgoal.copy(v3(m.g)); if (m.e) EV.dir = v3(m.e); dvel.copy(v3(m.v)); dTo.p.copy(v3(m.p)); dTo.v.copy(dvel); dTo.r = m.r.map(num0); if (!dTo.on) { dragon.position.copy(dTo.p); dTo.on = true; }
  if (m.a && m.a[0] !== dTo.an && ['bite', 'stomp', 'tail', 'breath'].includes(m.a[1])) { dTo.an = m.a[0]; startAct(m.a[1], num0(m.a[2])); }
}
function dragonFollow(dt) { // misafirde ejder, yöneten bilgisayardaki yerine çekilir
  if (!evGuest() || !dTo.on || !EV.m || EV.st === 'dying') return; if (!['ground', 'land'].includes(EV.st)) dTo.p.addScaledVector(dTo.v, dt); const k = 1 - Math.exp(-dt * 7); if (dragon.position.distanceTo(dTo.p) > 30) dragon.position.copy(dTo.p); else dragon.position.lerp(dTo.p, k); dragon.rotation.x = lerp(dragon.rotation.x, dTo.r[0], k); dragon.rotation.y += angTo(dragon.rotation.y, dTo.r[1]) * k; dragon.rotation.z += angTo(dragon.rotation.z, dTo.r[2]) * k;
}

// ---- parti ----
// party[0] liderdir. NET.loot: 's' eşya sırayla (varsayılan), 'f' herkes kendi ganimetini alır
NET.loot = 's'; const partyLead = () => !NET.party.length || NET.party[0] === NET.uid;
function partySet(l, tell) { l = l.filter(u => typeof u === 'string').slice(0, ROOM_MAX); const before = NET.party; NET.party = l.length > 1 ? l : []; for (const u of NET.party) if (u !== NET.uid && !before.includes(u)) log((NET.peers.get(u) || {}).n + ' partide', 'good'); if (NET.party.length) NET.seek = false; NET.specDirty = true; if (tell) partyTell(); netUi(); }
function partyTell() { for (const u of NET.party) if (u !== NET.uid) netSend(u, { k: 'pt', l: NET.party, m: NET.loot }); }
function partyDrop(uid) { const r = NET.peers.get(uid), was = NET.party[0]; if (r) log(r.n + ' partiden ayrıldı'); NET.party = NET.party.filter(u => u !== uid); if (NET.party.length < 2) NET.party = []; if (NET.party[0] === NET.uid && was !== NET.uid) log('Parti lideri sensin', 'good'); NET.specDirty = true; netUi(); }
function partyLeave() { for (const u of NET.party) if (u !== NET.uid) netSend(u, { k: 'px' }); NET.party = []; NET.specDirty = true; netUi(); }
function partyKick(r) { if (!partyLead()) return; netPost(r, { k: 'pk' }); NET.party = NET.party.filter(u => u !== r.uid); if (NET.party.length < 2) NET.party = []; for (const u of NET.party) if (u !== NET.uid) netSend(u, { k: 'pt', l: NET.party, m: NET.loot }); log(r.n + ' partiden çıkarıldı'); NET.specDirty = true; netUi(); }
function partyGive(r) { if (partyLead()) partySet([r.uid, ...NET.party.filter(u => u !== r.uid)], true); }
function partyAccept() { const r = invite && invite.t > performance.now() && NET.peers.get(invite.uid); invite = null; if (!r) return log('Bekleyen parti çağrısı yok', 'bad'); if (NET.party.length) partyLeave(); r.joining = performance.now() + 15000; netPost(r, { k: 'pa' }); }
function netHeal() { for (const u of NET.party) { const r = NET.peers.get(u); if (r && r.pos && r.pos.distanceTo(pl.pos) < 14) netPost(r, { k: 'heal' }); } }

// ---- oyunculu Sancak Savaşı: boş yerleri askerler doldurur, vuruşlar seviyeye göre eşitlenir ----
const peerSide = r => !r.w ? null : NATS[r.w - 1] === WAR.nat ? 0 : 1;
function netFoes(s) { const l = []; for (const r of NET.peers.values()) { const q = peerSide(r); if (q !== null && q !== s && r.seen) l.push(r.tgt); } return l; }
function netBench(u) { const n = netFoes(1 - u.side).length + (u.side ? 0 : 1); return u.i >= Math.max(1, 7 - n); }
function netWarOn() { if (!NET.war) { NET.war = NET.uid; NET.warNat = WAR.nat; netAll({ k: 'wo', n: NATS.indexOf(WAR.nat) }); } WAR.flip = NET.warNat !== WAR.nat; warSeenT = time; lastHit = null; }
function netWarOff() { WAR.flip = false; if (NET.war === NET.uid) NET.war = null; for (const r of NET.peers.values()) foeOff(r); }
function netWarEnd() { netAll({ k: 'wend', n: NATS.indexOf(WAR.nat), s: WAR.score.map(r1) }); }
function netWarTick(dt) { // true: savaşı başka bilgisayar yönetiyor
  if (NET.war === NET.uid) {
    for (const u of WAR.units) if (!u.dead && netBench(u)) { u.dead = 4; u.g.visible = false; if (u.plate) { u.plate.style.display = 'none'; u.pv = false; } if (pl.target === u) pl.target = null; }
    if ((warT -= dt) < 0) { warT = 0.11; const m = { k: 'w', n: NATS.indexOf(WAR.nat), t: r1(WAR.t), s: WAR.score.map(r1), p: WAR.posts.map(p => [p.own === null ? -1 : p.own, r2(p.k)]), u: WAR.units.map(u => [r1(u.pos.x), r1(u.pos.z), r2(u.g.rotation.y), Math.ceil(u.hp / u.max * 100), u.dead ? 1 : 0, u.sw > 0 ? 1 : 0]) }; for (const r of NET.peers.values()) if (r.w) netPost(r, m, true); } return false;
  }
  if (time - warSeenT > 12) { NET.war = null; warReset(); if (!pl.dead) goTown(); log('Savaşla bağlantı koptu', 'bad'); return true; }
  const k = 1 - Math.exp(-dt * 10); for (const u of WAR.units) {
    if (u.dead) { u.dead += dt; u.g.rotation.x = -Math.min(1.5, u.dead * 4); if (u.dead > 1.8) u.pos.y -= dt * 0.9; if (u.dead > 3) u.g.visible = false; continue; } const n = u.net; if (!n) continue; const ox = u.pos.x, oz = u.pos.z; u.pos.x = lerp(ox, n[0], k); u.pos.z = lerp(oz, n[1], k); u.pos.y = groundY(u.pos.x, u.pos.z); u.g.rotation.y += angTo(u.g.rotation.y, n[2]) * k; const sp = Math.hypot(u.pos.x - ox, u.pos.z - oz) / Math.max(dt, 0.001);
    if (u.side) { u.dist = Math.hypot(pl.pos.x - u.pos.x, pl.pos.z - u.pos.z); u.flash = Math.max(0, u.flash - dt); u.curse = Math.max(0, u.curse - dt); u.g.userData.mats[0].emissive.setHex(u.flash > 0 ? 0x992a1a : 0); } u.sw = Math.max(0, u.sw - dt * 2.2); u.walk += Math.min(7, sp) * dt * 2.3; warPose(u, sp > 0.8, dt);
  }
  for (const p of WAR.posts) { p.r.rotateY(dt * 0.4); p.r.material.opacity = 0.35 + 0.4 * p.k; } return true;
}
function warNet(m) {
  const same = NATS[m.n] === WAR.nat, sd = s => same ? s : 1 - s; warSeenT = time; WAR.flip = !same; WAR.t = num0(m.t); WAR.score = same ? m.s.map(num0) : [num0(m.s[1]), num0(m.s[0])];
  m.p.slice(0, 3).forEach(([o, k], i) => { const p = WAR.posts[i], own = o < 0 ? null : sd(o); p.k = clamp(num0(k), 0, 1); if (p.own !== own) { p.own = own; paintPost(p); if (own !== null) { sfx(own ? 'fail' : 'win'); ring0({ x: p.x, z: p.z }, 7, own ? 0xff5a44 : 0x7fd8ff, 0.9); log(p.n + ' sancağı ' + (own ? 'düşmana geçti' : 'bizim!'), own ? 'bad' : 'good'); } } });
  m.u.slice(0, 14).forEach((a, j) => { const u = WAR.units[sd(j > 6 ? 1 : 0) * 7 + j % 7], n = a.map(num0); if (!u) return; if (n[4]) { if (!u.dead) { u.dead = 0.001; u.dot = null; if (u.plate) { u.plate.style.display = 'none'; u.pv = false; } if (pl.target === u) pl.target = null; } return; } if (u.dead || !u.net) { warSpawn(u); u.pos.x = n[0]; u.pos.z = n[1]; } u.net = n; u.hp = Math.max(1, n[3] / 100 * u.max);
    if (n[5] && !u.pw) { u.sw = 1; if (u.bow) { const y = u.pos.y + 1.45; shoot0({ from: 'x', vis: 1, pos: new V3(u.pos.x + Math.sin(n[2]) * 0.6, y, u.pos.z + Math.cos(n[2]) * 0.6), dir: new V3(Math.sin(n[2]), 0.04, Math.cos(n[2])).normalize(), speed: 24, arrow: true, dmg: 0 }); } } u.pw = n[5]; });
}
function foeSync(r, dt) { // karşı saftaki oyuncu, yaratık gibi hedef alınabilir
  const want = (WAR.on && peerSide(r) === 1 || PK && r.na !== P.nation) && r.g; if (!want) return foeOff(r); let m = r.m;
  if (!m) { const plate = document.createElement('div'); plate.className = 'plate foe oyuncu'; plate.innerHTML = '<span></span><i><b></b></i>'; plate.firstChild.textContent = r.n + ' · Sv ' + r.l; plate.style.display = 'none'; $('plates').append(plate); m = r.m = { kind: 'oyuncu', d: { name: r.n, lvl: r.l, war: 1, pvp: r.uid, h: 2, zone: 'sinir' }, g: r.g, pos: r.pos, plate, bar: plate.querySelector('b'), r: 0.45, h: 2, max: 100, hp: 100, dead: 0, state: 'chase', home: r.pos, goal: new V3(), dist: 99, flash: 0, curse: 0, dot: null, stun: 0, slow: 0 }; mobs.push(m); }
  m.dead = r.f & 4 ? 1 : 0; if (m.dead) { m.dot = null; if (m.pv) { m.plate.style.display = 'none'; m.pv = false; } } m.dist = Math.hypot(r.pos.x - pl.pos.x, r.pos.z - pl.pos.z); m.hp = m.dead ? 0 : Math.max(1, r.hp); m.curse = Math.max(0, m.curse - dt); m.flash = Math.max(0, m.flash - dt); r.g.userData.mats[0].emissive.setHex(m.flash > 0 ? 0x992a1a : 0);
}
function foeOff(r) { const m = r.m; if (!m) return; r.m = null; m.plate.remove(); const i = mobs.indexOf(m); if (i >= 0) mobs.splice(i, 1); if (pl.target === m) { pl.target = null; pl.auto = false; } if (r.g) r.g.userData.mats[0].emissive.setHex(0); }
function netWarButtons() {
  if (MAP.id !== 'maradon') return [btn('Maradon’da yapılır', () => { }, { disabled: true })]; if (P.lvl < 3) return [btn('3. seviyede açılır', () => { }, { disabled: true })]; if (WAR.on) return []; if (evOn()) return [btn('Kızıl gecede olmaz', () => { }, { disabled: true })]; const say = n => [...NET.peers.values()].filter(r => r.w && NATS[r.w - 1] === n).length;
  return [el('p', { className: 'dim', textContent: NET.war ? 'Savaş sürüyor. Hangi safta savaşacaksın?' : 'Saf seç ve savaşı başlat. Kanaldakiler sana ya da karşı safa katılabilir, boş yerleri askerler doldurur.' }), ...NATS.map(n => btn(NATIONS[n].name + ' safı' + (NET.war ? ' (' + say(n) + ' oyuncu)' : ''), () => warStart(n), { className: n === P.nation ? 'main' : '' }))];
}

// ---- her kare ----
function netTick(dt) {
  if (mode === 'menu') return; dragonFollow(dt); updatePeers(dt); if (pl.dead && !wasDead && WAR.on) { const k = lastHit && time - lastHit.t < 6 ? lastHit.uid : null; if (NET.war === NET.uid) WAR.score[1] += 1; else netSend(NET.war, { k: 'wdie' }); if (k) netSend(k, { k: 'wk', c: 0, p: 1 }); } if (PK && pl.dead && !wasDead) pkLost(); wasDead = pl.dead;
  if (NET.specDirty) { NET.specDirty = false; netAll(spec()); } if (NET.lv !== P.lvl || NET.lp !== P.pet) { NET.lv = P.lvl; NET.lp = P.pet; netAll(spec()); }
  if ((sendT -= dt) < 0) { sendT = 0.075; const s = stats(), roll = pl.rollT > 0; netAll({ k: 's', p: [r2(pl.pos.x), r2(pl.pos.y), r2(pl.pos.z)], y: r2(pl.yaw), f: (pl.onGround ? 1 : 0) | (pl.glide ? 2 : 0) | (pl.dead ? 4 : 0) | (roll ? 8 : 0), h: Math.ceil(pl.hp / s.hp * 100), a: pl.combo % 1000, w: WAR.on ? NATS.indexOf(WAR.nat) + 1 : 0, ry: roll ? r2(pl.rollYaw) : 0 }, true); }
  if (NET.host && NET.peers.size && (mobT -= dt) < 0) { mobT = 0.12; sendMobs(); } if (NET.ev === NET.uid && evOn() && (evT -= dt) < 0) { evT = 0.1; sendDragon(); }
  if (fxQ.length) { const l = fxQ.splice(0); for (const r of NET.peers.values()) if (r.pos && r.pos.distanceTo(pl.pos) < 110) netPost(r, { k: 'fx', l }); } if ((netTick.h = (netTick.h || 0) - dt) < 0) { netTick.h = 0.25; partyHud(); }
}
const tick0 = tick;
tick = function (dt) { // çevrimiçiyken pencere açık ya da duraklatılmış olsa da dünya akar
  if (!NET.on || mode === 'menu') return tick0(dt);
  if (mode === 'dead') { tick0(dt); time += dt; updateMobs(dt, true); updateWar(dt); updateEvent(dt); updateShots(dt); if (!third() && hero) hero.visible = false; }
  else { const m = mode; mode = 'play'; tick0(dt); if (mode === 'play') mode = m; else if (m === 'panel') { panel = null; hideTip(); } } if (NET.on) netTick(dt);
};
function netEnter() { chatOpen(); NET.lv = P.lvl; wasDead = false; netUi(); log(SERVER + ' sunucusu, ' + NET.roomName + ', ' + (NET.peers.size + 1) + ' oyuncu. O: oyuncular, Enter: sohbet', 'good'); for (const r of NET.peers.values()) if (r.via !== 'bekliyor') peerOpen(r); }
function netKey(e) {
  const c = e.code; if (c === 'Enter' || c === 'NumpadEnter') { e.preventDefault(); chatBox(true); } else if (c === 'KeyO') openPanel('net'); else if (c === 'KeyL') openPanel('rank'); else if (c === 'KeyY') partyAccept(); else if (c === 'KeyT') trAccept();
  else if (c === 'KeyB' && !PK && NET.war && !WAR.on) { if (warReady()) warStart(P.nation); else log(P.lvl < 3 ? 'Savaş 3. seviyede açılır' : 'Şu an katılamazsın', 'bad'); } else return false; return true;
}

// ---- arayüz ----
function chatBox(on) { const e = $('say'); e.hidden = !on; for (const k in keys) keys[k] = false; firing = false; if (on) { e.value = ''; e.focus(); } else e.blur(); }
$('say').addEventListener('keydown', e => { e.stopPropagation(); if (e.code === 'Enter' || e.code === 'NumpadEnter') { chatSend($('say').value); chatBox(false); } else if (e.code === 'Escape') chatBox(false); });
$('say').addEventListener('blur', () => { $('say').hidden = true; });
function netUi() { // kanala girince ve çıkınca değişen yazılar
  const on = NET.on; for (const id of ['bNet', 'bRank', 'roomtag', 'party']) $(id).hidden = !on; for (const e of document.querySelectorAll('.onk')) e.hidden = !on; if (on) $('roomtag').textContent = SERVER + ' · ' + NET.roomName + ' · ' + (NET.peers.size + 1) + ' kişi'; $('pausetitle').textContent = on ? 'Menü' : 'Duraklatıldı'; $('pausenote').hidden = !on; partyHud(); if (panel === 'net' && document.activeElement.tagName !== 'INPUT') renderPanel();
}
function partyHud() {
  const l = NET.party.filter(u => u !== NET.uid).map(u => NET.peers.get(u)).filter(Boolean), box = $('party'), key = l.map(r => r.uid + r.l).join() + NET.party[0] + NET.loot; if (partyHud.k !== key) { partyHud.k = key; box.replaceChildren(...l.map(r => { const b = el('div', { className: 'bar' }, el('i')); return el('div', { className: 'pm' }, el('strong', { textContent: (NET.party[0] === r.uid ? '♛ ' : '') + r.n + ' · ' + r.l }), el('small', { textContent: CLASSES[r.c].name }), b); })); if (l.length) box.append(el('small', { className: 'dim', textContent: (NET.party[0] === NET.uid ? '♛ Lider sensin. ' : '') + 'Eşya: ' + (NET.loot === 'f' ? 'herkes kendi' : 'sırayla') })); } l.forEach((r, i) => { box.children[i].lastChild.firstChild.style.transform = `scaleX(${r.f & 4 ? 0 : r.hp / 100})`; });
}
PANELS.net = () => {
  const via = r => r.via === 'p2p' ? 'doğrudan bağlı' : r.via === 'sunucu' ? 'sunucu üzerinden bağlı' : 'bağlanıyor', row = r => { const mu = NET.muted.has(r.uid); return el('div', { className: 'buy' }, el('div', {}, el('strong', { textContent: r.n + (inParty(r.uid) ? NET.party[0] === r.uid ? ' (parti lideri)' : ' (parti)' : r.seek ? ' (parti arıyor)' : '') }), el('span', { textContent: r.l + '. seviye ' + CLASSES[r.c].name + ', ' + NATIONS[r.na].name + ', ' + via(r) })), btn(mu ? 'Sesini aç' : 'Sustur', () => { mu ? NET.muted.delete(r.uid) : NET.muted.add(r.uid); renderPanel(); }), r.trIn && performance.now() - r.trIn < 35000 ? btn('Takası kabul et', trAccept, { className: 'main' }) : btn('Takas', () => trAsk(r), { disabled: r.via === 'bekliyor' }), r.stall ? btn('Tezgâhı', () => stallOpen(r)) : null, inParty(r.uid) ? (NET.party[0] === NET.uid ? btn('Lider yap', () => { partyGive(r); renderPanel(); }) : null) : null, inParty(r.uid) ? (NET.party[0] === NET.uid ? btn('Çıkar', () => { partyKick(r); renderPanel(); }) : null) : btn(r.asked && performance.now() - r.asked < 30000 ? 'Çağrıldı' : 'Partiye çağır', () => { r.asked = performance.now(); netPost(r, { k: 'pi' }); renderPanel(); }, { className: 'main', disabled: r.via === 'bekliyor' || !partyLead() || PK && r.na !== P.nation })); };
  const inp = el('input', { maxLength: 160, placeholder: 'Herkese yaz, Enter gönderir', className: 'sayin' }); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && inp.value.trim()) { chatSend(inp.value); inp.value = ''; inp.blur(); } }); const lines = NET.chat.slice(-14).map(m => el('p', {}, el('strong', { className: 'gold', textContent: m.n + ': ' }), m.m)), inv = invite && invite.t > performance.now() && NET.peers.get(invite.uid);
  const swap = el('div', { className: 'row' }, ...Array.from({ length: CHANNELS }, (_, k) => { const i = k + 1, me = NET.on && i === NET.chan, n = me ? NET.peers.size + 1 : NET.count[i]; return btn('Kanal ' + i + (n === undefined ? '' : ' (' + n + ' / ' + ROOM_MAX + ')'), () => switchChan(i), { className: me ? 'main' : '', disabled: !me && chanFull(i) }); })); if (performance.now() - (PANELS.net.t || -1e9) > 8000) { PANELS.net.t = performance.now(); chanCount(); }
  return [SERVER + ' sunucusu, ' + (NET.roomName || 'oyuncular'), el('div', { className: 'cols' }, el('div', {}, swap, inv ? el('div', { className: 'row' }, el('span', { className: 'good', textContent: inv.n + ' seni partiye çağırıyor' }), btn('Kabul et', () => { partyAccept(); renderPanel(); }, { className: 'main' })) : null, NET.peers.size ? null : el('p', { textContent: 'Bu kanalda şimdilik yalnızsın. Arkadaşınla buluşmak için ikiniz de aynı kanalı seçin.' }), ...[...NET.peers.values()].map(row), el('h4', { textContent: 'Parti' }), el('p', { className: 'dim', textContent: 'Yakındaki üyeler görevi paylaşır, toplam tecrübe artar: 2 kişi %60’ar, 4 kişi %40’ar alır. Ganimet en çok vuran partinindir, altın bölüşülür.' }),
    NET.party.length ? el('div', {}, el('div', { className: 'chips' }, el('span', { className: 'dim', textContent: 'Eşya paylaşımı' }), ...[['s', 'Sırayla'], ['f', 'Herkes kendi']].map(([k, n]) => btn(n, () => { NET.loot = k; partyTell(); netUi(); renderPanel(); }, { className: NET.loot === k ? 'on' : '', disabled: !partyLead() && NET.loot !== k }))), el('div', { className: 'row' }, btn('Partiden ayrıl', () => { partyLeave(); renderPanel(); }))) : el('div', { className: 'row' }, btn(NET.seek ? 'Aramayı bırak' : 'Parti arıyorum', () => { NET.seek = !NET.seek; NET.specDirty = true; if (NET.seek) chatSend('Parti arıyorum: ' + P.lvl + '. seviye ' + cls().name); renderPanel(); }, { className: NET.seek ? 'main' : '' }))), el('div', {}, el('h4', { textContent: 'Sohbet' }), el('div', { className: 'chatlog' }, ...(lines.length ? lines : [el('p', { className: 'dim', textContent: 'Henüz mesaj yok.' })])), inp))];
};
let rankTab = 's', rankData = {};
PANELS.rank = () => {
  const c = rankData[rankTab], box = el('div', {}); if (!c || performance.now() - c.t > 30000) { const k = rankTab; rankData[k] = { t: performance.now(), l: c && c.l }; netFlush(true); NET.db.top('board', k, 25).then(l => { rankData[k].l = l; if (panel === 'rank') renderPanel(); }).catch(() => { rankData[k].l = []; if (panel === 'rank') renderPanel(); }); }
  const l = rankData[rankTab].l; if (!l) box.append(el('p', { textContent: 'Yükleniyor…' })); else if (!l.length) box.append(el('p', { textContent: 'Sıralama alınamadı ya da henüz boş.' })); else l.forEach((q, i) => box.append(el('p', { className: 'line' + (q.uid === NET.uid ? ' gold' : '') }, el('span', { textContent: (i + 1) + '. ' + str0(q.n, 16) + ', ' + (CLASSES[q.c] ? CLASSES[q.c].name : '') }), el('strong', { textContent: rankTab === 's' ? num0(q.l) + '. seviye' : num0(q.h).toLocaleString('tr') + ' şeref' }))));
  return ['Sıralama', el('div', {}, el('div', { className: 'chips' }, ...[['s', 'Seviye'], ['h', 'Şeref']].map(([k, n]) => btn(n, () => { rankTab = k; renderPanel(); }, { className: rankTab === k ? 'on' : '' }))), box)];
};
const renderMenu0 = renderMenu; renderMenu = function () { renderMenu0(); $('bmove').hidden = !(NET.user && NET.loaded && !loadSave() && loadSave(SAVE_KEY)); }; renderMenu();
netUi(); netInit();
