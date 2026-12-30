// Haritalar arası geçit ve Kızıl Cephe'de oyuncu dövüşü.

// ---- geçit: karakteri kaydeder, sayfayı yeni haritayla açar ----
function gateDone() { $('gecis').hidden = true; }
function openMap(id) { // P kaydedilmiş olmalı
  try { localStorage.setItem(MAPKEY, id); } catch (e) { } const g = $('gecis'); g.firstChild.textContent = MAPS[id].name; g.hidden = false;
  openMap.go(location.pathname + '?harita=' + id + '&gir=' + encodeURIComponent(NET.user ? NET.user.uid : 'yerel'));
}
openMap.go = url => location.replace(url);
async function gotoMap(id) {
  const m = MAPS[id]; if (gotoMap.busy || id === MAP.id || !canEnter(m, P.nation)) return; if (P.lvl < m.min) return log(m.name + ' ' + m.min + '. seviyede açılır', 'bad'); if (pl.dead || pl.combat > 0) return log('Dövüşteyken geçit açılmaz', 'bad'); if (WAR.on || evOn()) return log('Savaş ya da kızıl gece sürerken geçit kapalı', 'bad'); if (typeof TR !== 'undefined' && TR) return log('Önce takası bitir', 'bad'); if (AN.busy || MK.busy) return log('Önce işini bitir', 'bad');
  if (!inTown(pl.pos)) return log('Geçit bekçisinin yanında değilsin', 'bad'); if (!spend(m.cost)) return log('Altının yetmiyor', 'bad'); gotoMap.busy = true; sfx('cast'); P.map = id; save(); $('gecis').firstChild.textContent = m.name; $('gecis').hidden = false;
  if (NET.user) try { await Promise.race([NET.db.set('saves/' + NET.user.uid, { d: JSON.stringify(P), t: NET.db.now }), new Promise(r => setTimeout(r, 4000))]); NET.dirty = false; } catch (e) { }
  if (NET.on) { netLeave(); await new Promise(r => setTimeout(r, 250)); } mode = 'menu'; openMap(id); // mode menu: ayrılırken kayıt üzerine yazılmasın
}
// Menüden giriş: karakter başka haritadaysa önce o harita açılır
function enterGame() { if (P.map !== MAP.id) { save(); netFlush(true); return openMap(P.map); } netStart(); }
let autoDone = false;
function autoEnter(who) {
  if (!AUTO || autoDone) return; if (who !== AUTO.who) { if (who === 'yerel' && NET.ready && performance.now() - AUTO.t < 9000) return; return gateDone(); } if (who !== 'yerel' && !NET.loaded) return gateDone(); autoDone = true; P = loadSave(); if (!P || P.map !== MAP.id) return gateDone(); netStart();
}
if (AUTO) setTimeout(() => { if (mode === 'menu' && !autoDone) gateDone(); }, 14000);
const startGame1 = startGame; startGame = function () { startGame1(); gateDone(); try { localStorage.setItem(MAPKEY, MAP.id); } catch (e) { } if (AUTO) banner(MAP.name, MAP.pk ? 'Kampının dışında herkes düşman olabilir' : MAP.own ? NATIONS[MAP.own].name + ' yurdu' : 'İki ırkın ortak şehri'); };

PANELS.gate = () => {
  const home = HOME_OF[P.nation], l = ['maradon', home, 'cephe', home === 'elmorya' ? 'luferan' : 'elmorya'];
  return ['Geçit Bekçisi Toygar', el('div', {}, npcQuest('gate'), el('p', { className: 'gold', textContent: P.gold.toLocaleString('tr') + ' altının var' }), el('div', { className: 'maps' }, ...l.map(id => {
    const m = MAPS[id], here = id === MAP.id, ok = canEnter(m, P.nation), low = P.lvl < m.min, e = el('div', { className: 'mapc' + (here ? ' on' : '') }, el('h3', { textContent: m.name }), el('strong', { className: m.pk ? 'bad' : 'dim', textContent: (m.pk ? 'Oyuncu savaşı, canavarlar ' : 'Canavarlar ') + m.lvl + '. seviye' }), el('p', { textContent: m.text }),
      here ? el('span', { className: 'good', textContent: 'Buradasın' }) : !ok ? el('span', { className: 'bad', textContent: 'Senin ırkına kapalı' }) : btn(low ? m.min + '. seviyede açılır' : m.cost ? 'Geç: ' + m.cost.toLocaleString('tr') + ' altın' : 'Geç', () => gotoMap(id), { className: 'main', disabled: low || P.gold < m.cost }));
    e.style.setProperty('--c', m.own ? NATIONS[m.own].css : m.pk ? '#ff4a3a' : '#e0b83c'); return e; })), el('p', { className: 'dim', textContent: 'Her haritanın kanalları ayrıdır, partin geçitte dağılır.' }))];
};

// ---- geçit kapısı ve cephe kampları ----
const gates = [];
{
  const S = MAP.stone, portal = (x, z, ry, c) => {
    const g = new THREE.Group(), y = groundY(x, z); g.position.set(x, y, z); g.rotation.y = ry; add(g, cached('gecit' + S, () => [P_(cyl(2.5, 2.8, 0.35, 12), S, K.rock, [0, 0.1, 0]), ...Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 3.7 - 0.28; return P_(box(0.62, 0.72, 0.8), i % 2 ? S : shade(S, 0.78), K.rock, [Math.cos(a) * 1.9, 2.15 + Math.sin(a) * 1.9, 0], [0, 0, a]); }), ...[-1, 1].flatMap(s => [P_(box(0.9, 1.7, 1.05), S, K.rock, [s * 1.95, 0.9, 0]), P_(box(0.12, 0.8, 1.1), 0xb07aff, K.lit, [s * 1.95, 1, 0])]), gem(0xd0a0ff, 0.3, [0, 4.25, 0.1], [1, 1.3, 0.8])]), multi());
    const m = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uN: U.uN, uC: { value: new THREE.Color(c) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false, vertexShader: 'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float uT; uniform vec3 uC; varying vec2 p;${NOISE}\nvoid main(){ float r=length(p)/1.62,a=atan(p.y,p.x)+uT*.9+r*4.; float f=fb(vec3(cos(a)*r*3.,sin(a)*r*3.,uT*.5)); float k=smoothstep(1.,.75,r)*(.12+f*f*1.5); gl_FragColor=vec4(mix(uC*.75,vec3(1.),f*f*f)*k,k); }` });
    const d = add(g, new THREE.CircleGeometry(1.62, 36), m, 0, 2.15, 0, false); d.receiveShadow = false; const gl = glow(c, 5, 0.18); gl.position.y = 2.2; g.add(gl); scene.add(g); gates.push({ x, y, z }); solidCircle(x - Math.cos(ry) * 1.95, z + Math.sin(ry) * 1.95, 0.6, 4); solidCircle(x + Math.cos(ry) * 1.95, z - Math.sin(ry) * 1.95, 0.6, 4);
  };
  if (!PK) portal(9, -32, -0.5, 0xa06aff);
  else for (const id in MAP.camps) { // kazıklı kamp: ön tarafı cepheye açık
    const c = MAP.camps[id], s = Math.sign(c.z), col = NATIONS[id].color, t = new THREE.Group(), fm = newMat(col, DS, 'cloth', 'FLAG'), cm = newMat(col, {}, 'cloth'), hide = newMat(0xc8b48c, {}, 'cloth'); portal(c.x, c.z + 17 * s, s > 0 ? Math.PI : 0, col);
    for (let i = 0; i < 74; i++) { const a = i / 74 * 6.2832, x = c.x + Math.cos(a) * c.r, z = c.z + Math.sin(a) * c.r, front = Math.abs(Math.atan2(Math.sin(a + 1.5708 * s), Math.cos(a + 1.5708 * s))); if (front < 0.32) continue; const h = 3.1 + hash(i, 4) * 0.7, y = groundY(x, z), q = add(t, cyl(0.2, 0.24, h, 7), 0x5a3c28, x, y + h / 2 - 0.2, z); q.rotation.set((hash(i, 1) - 0.5) * 0.1, i, (hash(i, 2) - 0.5) * 0.1); add(t, cone(0.2, 0.55, 7), 0x5a3c28, x, y + h, z); solidCircle(x, z, 0.75, 3); }
    for (const o of [-1, 1]) { const x = c.x + o * 7.4, z = c.z - 20.6 * s, y = groundY(x, z); add(t, cyl(0.45, 0.6, 6, 8), 0x5a3c28, x, y + 3, z); add(t, box(2.2, 0.3, 2.2), 0x4a3324, x, y + 5.4, z); add(t, cone(1.7, 1.6, 4), cm, x, y + 7.3, z); solidCircle(x, z, 0.7, 6); flag(t, x + o * 1.6, y, z, fm, 1.4); }
    for (const [x, z, r] of [[-9, 9, 2.6], [9, 9, 2.6], [-14, 1, 2.2], [14, 1, 2.2]]) { const X = c.x + x, Z = c.z + (z + 2) * s, y = groundY(X, Z); add(t, cyl(r, r * 1.05, 1.9, 10), hide, X, y + 0.9, Z); add(t, cone(r * 1.25, 1.9, 10), cm, X, y + 2.75, Z); add(t, box(1, 1.6, 0.2), 0x2a2228, X, y + 0.8, Z - r * s); solidCircle(X, Z, r, 4); }
    for (const [x, z] of [[-5, -8], [5, -8]]) { fire(c.x + x, c.z + z * s, 1); solidCircle(c.x + x, c.z + z * s, 0.7, 1); }
    bakeStatic(t); scene.add(t);
  }
}
const updateWorldG = updateWorld; updateWorld = function (t, p, dt) { updateWorldG(t, p, dt); for (const g of gates) if (rnd() < dt * 14 && Math.hypot(g.x - p.x, g.z - p.z) < 45) { const a = rnd() * 6.28; emit(g.x + Math.cos(a) * 1.7, g.y + 2.1 + Math.sin(a) * 1.7, g.z + rand(-0.2, 0.2), -Math.cos(a) * 0.9, -Math.sin(a) * 0.9, rand(-0.2, 0.2), rnd() < 0.3 ? 0xffffff : 0xb48aff, { life: rand(0.8, 1.6), size: rand(0.06, 0.14), end: 0.2, a: 0.9 }); } };

// ---- Kızıl Cephe: karşı ırktan oyuncular birbirine saldırabilir ----
const PK_CAP = 0.3, PK_K = 0.4, pkSeen = new Map(); // tek vuruş canın en çok %30'u; aynı oyuncudan üç dakikada bir ödül
function foeCamp(p) { // düşman kampına girilmez
  const c = MAP.camps[NATIONS[P.nation].enemy], dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = c.r + 5; if (d < R) { p.x = c.x + dx / (d || 1) * R; p.z = c.z + dz / (d || 1) * R; if (!(foeCamp.t > time - 4 && foeCamp.t <= time)) { foeCamp.t = time; log('Burası düşman kampı, içeri giremezsin', 'bad'); } }
}
function pkHurt(r, m) {
  if (r.na === P.nation || !r.m || pl.dead || inTown(pl.pos)) return; if (pl.iframe > 0) return dodged(); const s = stats(), raw = clamp(num0(m.d), 0, 1e6) * PK_K, cap = PK_CAP * s.hp / mit(s) / (1 - s.red / 100); lastHit = { uid: r.uid, t: time }; hurt(Math.min(raw, cap), r.m);
}
function pkLost() { // öldük: son vuran karşı ırktan oyuncuysa şeref onundur
  const r = lastHit && time - lastHit.t < 8 && NET.peers.get(lastHit.uid); lastHit = null; if (!r || r.na === P.nation) return; const n = Math.min(P.honor, 15); P.honor -= n; netSend(r.uid, { k: 'pkk' }); log(r.n + ' seni devirdi' + (n ? ', ' + n + ' şeref kaybettin' : ''), 'bad'); save();
}
function pkWin(r) {
  if (!PK || r.na === P.nation || !r.pos || r.pos.distanceTo(pl.pos) > 90) return; const n = performance.now(), old = pkSeen.get(r.uid) || -1e9; if (n - old < 180000) return log(r.n + ' yine düştü. Aynı oyuncudan üç dakikada bir şeref gelir', 'dim'); pkSeen.set(r.uid, n);
  const h = clamp(40 + (r.l - P.lvl) * 2, 10, 80), g = r.l * 40, k = rankOf(P.honor); P.honor += h; P.gold += g; P.kills++; P.ct.pk = (P.ct.pk || 0) + 1; questHit(q => q.t === 'pk'); checkAch(); sfx('win'); banner(r.n + ' devrildi', '+' + h + ' şeref, +' + g.toLocaleString('tr') + ' altın'); if (rankOf(P.honor) !== k) log('Yeni rütben: ' + rankOf(P.honor), 'r3'); netAll({ k: 'up', t: r.n + ' oyuncusunu devirdi!' }); save();
}
