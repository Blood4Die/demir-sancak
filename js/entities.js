// Yaratık yapay zekâsı, mermiler, ganimet, kasabalılar. Modeller models.js içinde.

// ---- yaratıklar ----
const mobs = [];
const foeNat = () => NATIONS[myNat()].enemy; // karşı ırk
function mobModel(kind) {
  const d = MOBS[kind], ork = d.foe && foeNat() === 'karakurt';
  return d.body === 'quad' ? quadruped(d) : d.body === 'crawl' ? crawler(d) : d.body === 'golem' ? golem(d) : humanoid({ ...d, ...(ork ? { skin: KURT_SKIN, kurt: true } : {}), cloth: d.foe ? NATIONS[foeNat()].color : d.cloth === 'enemy' ? nationNow.enemy : d.cloth, wtier: d.wtier ?? (d.lvl > 10 || kind === 'shaman' ? 1 : 0) });
}
function spawnMobs() {
  for (const m of mobs) { scene.remove(m.g); m.plate.remove(); }
  mobs.length = 0;
  for (const kind in MOBS) if (zAt(MOBS[kind].zone)) for (let i = 0; i < MOBS[kind].n; i++) {
    const d = MOBS[kind].foe ? { ...MOBS[kind], name: mobName(MOBS[kind]) } : MOBS[kind], g = mobModel(kind);
    g.scale.setScalar(d.scale || 1); scene.add(g);
    const plate = document.createElement('div'); plate.className = 'plate' + (d.honor ? ' foe' : '');
    plate.innerHTML = '<span></span><i><b></b></i>'; plate.firstChild.textContent = d.name + ' · Sv ' + d.lvl; $('plates').append(plate);
    const m = { kind, d, g, plate, bar: plate.querySelector('b'), pos: g.position };
    m.id = mobs.length; mobs.push(m); respawn(m);
  }
}
function respawn(m) {
  rollElite(m);
  const z = zAt(m.d.zone), a = rnd() * 6.28, r = m.d.boss ? 0 : (z.id === 'meydan' ? 0.42 + 0.58 * Math.sqrt(rnd()) : Math.sqrt(rnd())) * z.r;
  m.pos.set(z.x + Math.cos(a) * r, 0, z.z + Math.sin(a) * r); collide(m.pos, m.r); m.pos.y = groundY(m.pos.x, m.pos.z);
  m.home = m.pos.clone(); m.goal = m.home.clone();
  Object.assign(m, { hp: m.max, state: 'idle', wait: rand(0, 4), cd: 0, wind: 0, stun: 0, slow: 0, flash: 0, dot: null, curse: 0, dead: 0, walk: 0, slamCd: 6 });
  m.g.rotation.set(0, rnd() * 6.28, 0); m.g.visible = true;
}
const tmp = new V3();
function updateMobs(dt, active) {
  for (const m of mobs) {
    if (m.d.evren || m.d.war) continue; // akılları dragon.js ve war.js içinde
    if (NET.on && !NET.host) { netMob(m, dt, active); continue; }
    const u = m.g.userData, d = m.d, T = NET.on ? netPrey(m) : pl; // T: yaratığın gözündeki oyuncu
    if (m.dead) {
      m.dead += dt; m.g.rotation.x = -Math.min(1.5, m.dead * 4); if (m.dead > 1.6) m.pos.y -= dt * 0.9;
      if (m.dead > 3) m.g.visible = false;
      if (WAR.on && d.zone === 'sinir') { m.dead = 4; continue; }
      if (m.dead > (d.boss ? 60 : 16) && (m.dead > 60 || Math.hypot(m.home.x - T.pos.x, m.home.z - T.pos.z) > 13)) respawn(m); // burnunun dibinde belirmesin
      continue;
    }
    const dx = T.pos.x - m.pos.x, dz = T.pos.z - m.pos.z, dist = Math.hypot(dx, dz), near = T === pl ? dist : Math.hypot(pl.pos.x - m.pos.x, pl.pos.z - m.pos.z);
    m.dist = near; if (active && dist > 135 && m.state === 'idle') { m.g.visible = near < 82; continue; } m.g.visible = active ? near < (quality.level ? 82 : 105) : m.home.length() < 110;
    if (u.sh !== near < 28) { u.sh = near < 28; for (const e of u.meshes) e.castShadow = u.sh; }
    if (m.halo && m.g.visible) eliteTick(m, dt); m.flash = Math.max(0, m.flash - dt); m.cd -= dt; m.slow = Math.max(0, m.slow - dt); m.curse = Math.max(0, m.curse - dt);
    for (const q of u.mats) if (q.emissive) q.emissive.setHex(m.flash > 0 ? 0x992a1a : m.stun > 0 && m.frozen ? 0x2a5a88 : m.curse > 0 ? 0x3a1048 : m.dot ? 0x1c3a08 : 0);
    if (m.stun > 0) { m.stun -= dt; m.wind = 0; continue; }
    m.frozen = false;
    const safe = !active || inTown(T.pos, T === pl ? myNat() : T.na) || T.dead || (alive(EV.m) && Math.hypot(m.pos.x - LAIR.x, m.pos.z - LAIR.z) < 55), // ejder varken yaratıklar siner
       far = m.pos.distanceTo(m.home) > (d.boss ? 30 : 42);
    if (m.state === 'idle' && !safe && dist < d.aggro) m.state = 'chase';
    if (m.state === 'chase' && (safe || far)) { m.state = 'return'; m.goal.copy(m.home); m.wind = 0; }
    let move = 0, face = null;
    if (m.wind > 0) { // vuruş hazırlığı: kaçılabilir
      face = Math.atan2(dx, dz); m.wind -= dt;
      if (m.wind <= 0) {
        if (m.slam) { ring(m.pos, 9, 0xff7a3a); burst(m.pos, 0x8a7060, 22, 7, 2.5); sfx('boom'); if (NET.on) netAll({ k: 'slam', i: m.id }); slamHit(m); m.slam = false; }
        else if (d.shot) {
          tmp.set(m.pos.x, m.pos.y + m.h * 0.72, m.pos.z);
          const dir = new V3(T.pos.x, T.pos.y + 1.2, T.pos.z).sub(tmp).normalize();
          shoot({ from: 'm', pos: tmp.clone().addScaledVector(dir, 0.7), dir, speed: d.weapon === 'staff' ? 15 : 24, dmg: mobAtk(d), color: d.shot, arrow: d.weapon === 'bow', src: m });
        } else if (dist < d.range + 0.7 && T.pos.y - m.pos.y < m.h + 0.6) { if (T !== pl) netBite(T, m); else { hurt(mobAtk(d), m); eliteHit(m); if (d.venom) sting(); } }
      }
    } else if (m.state === 'chase') {
      face = Math.atan2(dx, dz);
      if (d.boss && (m.slamCd -= dt) < 0 && dist < 11) { m.slam = true; m.wind = m.windMax = 1.1; m.slamCd = 7; ring(m.pos, 9, 0xff4a2a, 1.1, false); }
      else if (dist > d.range * (d.shot ? 0.85 : 0.9)) move = d.spd;
      else if (m.cd <= 0) { m.wind = m.windMax = d.shot ? 0.7 : d.boss ? 0.65 : 0.42; m.cd = d.shot ? 2.3 : 1.5; }
      else if (d.shot && dist < 6) { move = -d.spd * 0.6; }
    } else {
      const gx = m.goal.x - m.pos.x, gz = m.goal.z - m.pos.z, gd = Math.hypot(gx, gz);
      if (gd > 0.8) { face = Math.atan2(gx, gz); move = m.state === 'return' ? d.spd * 1.3 : 1.4; if (m.state === 'return') m.hp = Math.min(m.max, m.hp + m.max * 0.3 * dt); if ((m.stuck = (m.stuck || 0) + dt) > 14) { m.goal.copy(m.pos); m.home.copy(m.pos); } }
      else if ((m.wait -= dt) < 0) { m.wait = rand(2, 6); m.stuck = 0; m.goal.set(m.home.x + rand(-8, 8), 0, m.home.z + rand(-8, 8)); m.state = 'idle'; }
      else m.state = 'idle';
    }
    if (face !== null) { let a = face - m.g.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); m.g.rotation.y += a * Math.min(1, dt * 9); }
    if (move) {
      const sp = move * (m.slow > 0 ? 0.45 : 1), ry = face;
      m.pos.x += Math.sin(ry) * sp * dt; m.pos.z += Math.cos(ry) * sp * dt;
      for (const o of mobs) if (o !== m && !o.dead && !o.fly) { const ex = m.pos.x - o.pos.x, ez = m.pos.z - o.pos.z, e = Math.hypot(ex, ez), R = m.r + o.r + 0.25; if (e < R && e > 0.01) { m.pos.x += ex / e * (R - e) * 0.5; m.pos.z += ez / e * (R - e) * 0.5; } }
      collide(m.pos, m.r);
      m.walk += Math.abs(sp) * dt * 2.6 / (d.scale || 1);
    }
    m.pos.y = groundY(m.pos.x, m.pos.z);
    mobPose(m, dt, move);
  }
}

function mobPose(m, dt, move) {
  const u = m.g.userData, d = m.d;
  const sw = move ? Math.sin(m.walk) * 0.65 : 0, w = m.wind > 0 ? 1 - m.wind / m.windMax : 0;
  if (u.crawl) { const k = move ? 1 : 0; u.crawl.forEach((l, i) => { const p = m.walk * 1.5 + (i % 2 ? 3.14 : 0) + (i > 3 ? 1.57 : 0); l.rotation.y = Math.sin(p) * 0.34 * k; l.rotation.z = Math.max(0, Math.cos(p)) * 0.3 * k * (i < 4 ? -1 : 1) + (w && i % 4 === 0 ? (i < 4 ? -1 : 1) * w * 0.9 : 0); }); u.head.rotation.x = w ? -w * 0.4 : Math.sin(time * 3 + m.pos.x) * 0.05; u.head.position.z = 0.42 + (m.cd > 1.3 ? 0.18 : 0); }
  else if (u.legs) { u.legs.forEach((l, i) => l.rotation.x = (i === 0 || i === 3 ? sw : -sw)); u.head.rotation.x = w ? -w * 0.7 : 0; u.head.position.z = 0.72 + (m.cd > 1.3 ? 0.25 : 0); }
  else {
    u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.armL.rotation.x = m.slam ? -w * 2.8 : d.weapon === 'bow' && w ? -1.5 : -sw * 0.8;
    u.armR.rotation.x = w ? (d.weapon === 'bow' ? -1.5 : -w * 2.7) : m.cd > 1.2 && m.state === 'chase' ? -0.3 : d.weapon === 'staff' ? -0.5 : sw * 0.6; bend(u, Math.abs(move), dt, m.walk);
  }
}
const sting = () => { if (pl.iframe > 0) return; if (!pl.poison) log('Zehirlendin', 'bad'); pl.poison = { t: 5 }; };
function slamHit(m) { if (m.dist < 9 && pl.pos.y - groundY(pl.pos.x, pl.pos.z) < 0.7) hurt(mobAtk(m.d) * 1.3, m); }

// ---- mermiler ----
const shots = [], arrowMat = multi(), orbGeo = new THREE.IcosahedronGeometry(0.6, 1), orbMats = {}, beamGeo = cyl(0.16, 0.16, 5, 10, true), beamMats = {};
function shoot(o) {
  const g = new THREE.Group();
  if (o.arrow) add(g, cached('arrow', () => [P_(cyl(0.013, 0.013, 0.9, 5), 0x8a6238, K.wood, [0, 0, 0], [1.57, 0, 0]), P_(cone(0.035, 0.13, 4), 0xd8dde2, K.metal, [0, 0, 0.5], [1.57, 0, 0]), P_(box(0.1, 0.008, 0.16), 0xf3ead8, K.cloth, [0, 0, -0.38]), P_(box(0.008, 0.1, 0.16), 0xc8443a, K.cloth, [0, 0, -0.38])]), arrowMat, 0, 0, 0, false);
  else {
    const z = o.size || 0.17; add(g, orbGeo, orbMats[o.color] || (orbMats[o.color] = glowMat(new THREE.Color(o.color).lerp(new THREE.Color(0xffffff), 0.55))), 0, 0, 0, false).scale.setScalar(z);
    g.add(glow(o.color, z * 8, 0.95), glow(0xffffff, z * 3, 0.6));
  }
  g.position.copy(o.pos); scene.add(g);
  shots.push({ ...o, g, vel: o.dir.clone().multiplyScalar(o.speed), life: 3 });
}
function updateShots(dt) {
  for (let i = shots.length; i--;) {
    const s = shots[i], steps = Math.max(1, Math.ceil(s.vel.length() * dt / 0.35)), h = dt / steps; let done = (s.life -= dt) <= 0;
    for (let k = 0; k < steps && !done; k++) {
      if (s.arrow) s.vel.y -= 5 * h;
      s.g.position.addScaledVector(s.vel, h); const p = s.g.position;
      if (s.from === 'p') {
        for (const m of mobs) {
          if (m.dead || (s.pierce && s.pierce.has(m)) || Math.abs(m.pos.x - p.x) > m.r + 2 || Math.abs(m.pos.z - p.z) > m.r + 2) continue;
          const reach = m.r + (m.d.body && m.d.body !== 'golem' ? 0.35 : 0.1) + (s.size || 0.12);
          if (Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < reach && p.y > m.pos.y - 0.1 && p.y < m.pos.y + m.h + 0.15) {
            const head = p.y > m.pos.y + m.h * (m.d.body && m.d.body !== 'golem' ? 0.72 : 0.8);
            if (s.aoe) blast(p, s.aoe, s.dmg, s.opt, s.color); else hitMob(m, s.dmg * (head ? 1.6 : 1), { ...s.opt, head, air: 1 });
            if (s.pierce) { s.pierce.add(m); continue; }
            done = true; break;
          }
        }
      } else if (s.vis) { if (mobs.some(m => !m.dead && Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < m.r + 0.2 && p.y > m.pos.y && p.y < m.pos.y + m.h)) { s.arrow ? burst(p, 0x9a7a58, 5, 2, 0.7) : s.size > 0.3 ? VFX.fire(p.x, p.y, p.z, 4) : boom(p, 1, s.color); done = true; } // başka oyuncunun mermisi: yalnızca görüntü
      } else if (s.from === 'm' && Math.hypot(pl.pos.x - p.x, pl.pos.z - p.z) < 0.5 && p.y > pl.pos.y && p.y < pl.pos.y + 1.9) { s.pct ? hurtPct(s.pct, s.src) : hurt(s.dmg, s.src); done = true; }
      if (!done && blocked(p)) { if (s.aoe) blast(p, s.aoe, s.dmg, s.opt, s.color); else if (s.vis && s.size > 0.3) VFX.fire(p.x, p.y, p.z, 4); else burst(p, s.arrow ? 0x9a7a58 : s.color, 5, 2, 0.7); done = true; }
    }
    if (s.arrow) { s.g.lookAt(tmp.copy(s.g.position).add(s.vel)); if (s.tint) for (let k = 0; k < 4; k++) emit(s.g.position.x - s.vel.x * dt * k / 4, s.g.position.y - s.vel.y * dt * k / 4, s.g.position.z - s.vel.z * dt * k / 4, 0, 0, 0, s.tint, { life: 0.35, size: 0.22, a: 0.7 }); } else trail(s, dt);
    if (done) { if (s.land) s.land(s.g.position.clone()); scene.remove(s.g); shots.splice(i, 1); }
  }
}
function trail(s, dt) {
  const p = s.g.position, z = s.size || 0.17, n = Math.min(6, Math.ceil(s.speed * dt / (z * 1.2)));
  for (let i = 0; i < n; i++) { const k = i / n * dt; emit(p.x - s.vel.x * k, p.y - s.vel.y * k, p.z - s.vel.z * k, rand(-0.4, 0.4), rand(-0.1, 0.6), rand(-0.4, 0.4), s.color, { life: rand(0.2, 0.45), size: z * 3, end: 0.1, a: 0.5 }); }
  if (z > 0.3 && rnd() < 0.5) emit(p.x, p.y, p.z, 0, 0.5, 0, 0x4a3a3c, { life: 0.9, size: z * 1.6, end: 2.4, add: 0, a: 0.25 });
  if (s.from !== 'm') flash(p, s.color, z > 0.3 ? 1.6 : 0.8);
}
function blast(p, r, dmg, opt, color) {
  ring(p, r, color); boom(p, r, color); sfx('boom');
  for (const m of mobs) if (!m.dead && Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < r + m.r && (!m.fly || Math.abs(m.pos.y + 2.4 - p.y) < r + 2.5)) hitMob(m, dmg, { ...opt, air: 1 });
}

// ---- ganimet ----
const loots = [], beamTex = canvasTex(64, (c, n) => { const g = c.createLinearGradient(0, 0, 0, n); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(255,255,255,1)'); c.fillStyle = g; c.fillRect(0, 0, n, n); });
function dropLoot(m, content) {
  if (content.mats && !Object.keys(content.mats).length) content.mats = null; const mk = content.mats && Object.keys(content.mats).sort((a, b) => MATS[b].rar - MATS[a].rar)[0];
  const g = new THREE.Group(), best = content.item ? RARITY[content.item.rar].css : mk ? RARITY[MATS[mk].rar].css : '#c9973a';
  add(g, cached('sack', () => [P_(ball(0.26, 11, 8), 0x9a6c3e, K.cloth, [0, 0.2, 0], [0, 0, 0], [1, 0.85, 1]), P_(cyl(0.13, 0.07, 0.16, 9, true), 0x9a6c3e, K.cloth, [0, 0.48, 0]), P_(torus(0.085, 0.022), 0xd8a440, K.metal, [0, 0.4, 0], [1.57, 0, 0]), P_(cyl(0.07, 0.07, 0.02, 9), 0xf0c040, K.metal, [0.3, 0.03, 0.1]), P_(cyl(0.07, 0.07, 0.02, 9), 0xf0c040, K.metal, [0.24, 0.03, -0.2], [0.3, 0, 0])]), arrowMat);
  const gl = glow(best, content.item ? 2 : 1.1, 0.5); gl.position.y = 0.35; g.add(gl);
  if (content.item) { const b = add(g, beamGeo, beamMats[best] || (beamMats[best] = new THREE.MeshBasicMaterial({ color: best, map: beamTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), 0, 2.6, 0, false); b.receiveShadow = false; }
  g.position.set(m.pos.x, groundY(m.pos.x, m.pos.z), m.pos.z); scene.add(g); const l = { g, ...content, life: content.item && content.item.rar === 3 ? 300 : 90 };
  if (content.item) { const it = content.item, e = document.createElement('div'); e.className = 'plate loot r' + it.rar; e.textContent = itemName(it); e.style.display = 'none'; $('plates').append(e); l.tag = e; if (it.rar === 3) { sfx('win'); ring(g.position, 4, 0xc77dff, 1.2); boom(g.position, 2, 0xc77dff); } }
  else if (mk && MATS[mk].rar > 1) { const e = document.createElement('div'); e.className = 'plate loot r' + MATS[mk].rar; e.textContent = MATS[mk].name; e.style.display = 'none'; $('plates').append(e); l.tag = e; }
  loots.push(l);
}
const dropGone = l => { scene.remove(l.g); if (l.tag) l.tag.remove(); };

// ---- kasabalılar ----
const ALLNPC = [
  { id: 'gate', name: 'Geçit Bekçisi Toygar', role: 'Haritalar arası geçit', x: 5.6, z: -30.5, look: { skin: 0xb98a64, cloth: 0x2f6a6a, hair: 0x3a3430, beard: 0x3a3430, robe: 1 } },
  { id: 'quest', name: 'Komutan Tuğrul', role: 'Görevler', x: 0, z: 7, look: { skin: 0xc99a74, cloth: 'own', helm: 1, beard: 0x6b5a4c, weapon: 'sword', wtier: 1 } },
  { id: 'scroll', name: 'Parşömenci Haluk', role: 'Basma parşömenleri', x: -7.6, z: -8.8, look: { skin: 0xb98a64, cloth: 0x3a4a7a, hair: 0xb8b0a4, beard: 0xb8b0a4, robe: 1 } },
  { id: 'kaos', name: 'Simyacı Zühre', role: 'Kaos Çarkı ve çevirme', x: 8.6, z: 3.6, look: { skin: 0xd8ab86, cloth: 0x4a2a6a, hair: 0x1c1420, robe: 1 } },
  { id: 'smith', name: 'Demirci Baran', role: 'Örs: basma, takı, reverse', x: -11, z: -5.6, look: { skin: 0xa8714c, cloth: 0x4a3a32, hair: 0x2a1c18, beard: 0x2a1c18, weapon: 'mace', wtier: 1 } },
  { id: 'store', name: 'Depocu Sungur', role: 'Eşya deposu', x: -8.4, z: 3.4, look: { skin: 0xb98a64, cloth: 0x6a5a3a, hair: 0x9a948c, beard: 0x9a948c } },
  { id: 'potion', name: 'İksirci Ayla', role: 'İksir ve parşömen', x: 12.6, z: -8.6, look: { skin: 0xd8ab86, cloth: 0x4c6b46, hair: 0x7a3a22 } },
  { id: 'arms', name: 'Silahçı Kaya', role: 'Silah alım satım', x: -10.4, z: 21, look: { skin: 0xb98a64, cloth: 0x7a2a20, hair: 0x1f1814, beard: 0x1f1814, weapon: 'sword', wtier: 3 } },
  { id: 'armor', name: 'Zırhçı Elif', role: 'Zırh alım satım', x: 10.4, z: 21, look: { skin: 0xd8ab86, cloth: 0x2f5a78, hair: 0x4a2a1a } },
  { id: 'jewel', name: 'Kuyumcu Nergis', role: 'Küpe, kolye, yüzük, kemer', x: 10.4, z: 31, look: { skin: 0xc99a74, cloth: 0x6a3a8a, hair: 0x2a1c18 } },
  { id: 'pet', name: 'Terbiyeci Umay', role: 'Evcil hayvanlar', x: -8.6, z: 30, look: { skin: 0xc99a74, cloth: 0x5a7a3a, hair: 0x8a5a2a } },
  { id: 'market', name: 'Pazarcı Yusuf', role: 'Oyuncu pazarı', x: 30, z: -8, look: { skin: 0xa8714c, cloth: 0xb87a2a, hair: 0x6a6058, beard: 0x6a6058 } },
];
const ORK_NPC = MAP.own === 'karakurt' ? ALLNPC.map(n => n.id) : MAP.own ? [] : ['scroll', 'arms', 'pet', 'gate']; // Maradon'da iki ırk yan yana
const CAMP_NPC = { gate: [0, 13], potion: [-9, 6], arms: [9, 6], scroll: [-12, -3], armor: [12, -3] }, npcs = ALLNPC.filter(n => !PK || CAMP_NPC[n.id]), npcAt = id => npcs.find(n => n.id === id) || npcs.find(n => n.id === 'gate');
function placeCamp() { if (!PK) return; const nat = myNat(), c = MAP.camps[nat], s = Math.sign(c.z); for (const n of npcs) { const [x, z] = CAMP_NPC[n.id]; n.x = c.x + x; n.z = c.z + z * s; } }
function dressNpc(n) {
  const a = n.g ? n.g.rotation.y : 0; if (n.g) scene.remove(n.g);
  const ork = PK ? myNat() === 'karakurt' : ORK_NPC.includes(n.id); n.g = humanoid({ ...n.look, ...(ork ? { skin: KURT_SKIN, kurt: true } : {}), cloth: n.look.cloth === 'own' ? nationNow.own : n.look.cloth }); n.g.position.set(n.x, groundY(n.x, n.z), n.z); n.g.rotation.y = a; scene.add(n.g);
}
setNation.after = () => { placeCamp(); if (PK) npcs.forEach(dressNpc); else dressNpc(npcs.find(n => n.id === 'quest')); }; placeCamp();
for (const n of npcs) {
  dressNpc(n); if (!PK) solidCircle(n.x, n.z, 0.45, 2);
  const e = document.createElement('div'); e.className = 'plate npc'; e.innerHTML = '<span></span><small></small>'; e.children[0].textContent = n.name; e.children[1].textContent = n.role; $('plates').append(e); n.plate = e;
}
