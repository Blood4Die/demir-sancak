// Dünya haritası (M), işaret koyma ve keşfedilen bölgelere yolculuk.
const MAP_R = RIM + 20, MAP_N = 800; let mapBig = null, mapSel = null;
const mapAt = (x, z) => [(x + MAP_R) / (MAP_R * 2) * MAP_N, (z + MAP_R) / (MAP_R * 2) * MAP_N];
function paintWorld() { // bir kez çizilir: arazi, yollar, ağaçlar, yapılar
  const n = 400, small = el('canvas', { width: n, height: n }), s = small.getContext('2d'), d = s.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = (i + 0.5) / n * MAP_R * 2 - MAP_R, z = (j + 0.5) / n * MAP_R * 2 - MAP_R, q = groundColor(x, z), h = groundY(x, z), l = clamp(0.92 + (h - groundY(x + 1.6, z + 1.6)) * 0.22, 0.45, 1.5), k = (j * n + i) * 4;
    d.data[k] = (q.r * 200 + 52) * l; d.data[k + 1] = (q.g * 185 + 42) * l; d.data[k + 2] = (q.b * 160 + 34) * l; d.data[k + 3] = 255;
  }
  s.putImageData(d, 0, 0); mapBig = el('canvas', { width: MAP_N, height: MAP_N }); const c = mapBig.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, MAP_N, MAP_N);
  for (const o of circles) if (o.top - groundY(o.x, o.z) > 4.5 && Math.max(Math.abs(o.x), Math.abs(o.z)) > TOWN + 4 && o.r < 0.8) { const [a, b] = mapAt(o.x, o.z), w = ZF && Math.hypot(o.x - ZF.x, o.z - ZF.z) < 60; c.fillStyle = w ? '#23401f' : '#4c5a26'; c.beginPath(); c.moveTo(a, b - 6); c.lineTo(a + 3, b + 1); c.lineTo(a - 3, b + 1); c.fill(); }
  for (const id in MAP.camps || {}) { const q = MAP.camps[id], [a, b] = mapAt(q.x, q.z); c.fillStyle = NATIONS[id].css + '55'; c.strokeStyle = NATIONS[id].css; c.lineWidth = 3; c.beginPath(); c.arc(a, b, q.r / (MAP_R * 2) * MAP_N, 0, 7); c.fill(); c.stroke(); }
  // kasaba
  if (!PK) { const [x0, y0] = mapAt(-TOWN, -TOWN), [x1, y1] = mapAt(TOWN, TOWN), [ox, oy] = mapAt(0, 0); c.fillStyle = '#b89a6c55'; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.lineWidth = 5; c.strokeStyle = '#3a2a22'; c.strokeRect(x0, y0, x1 - x0, y1 - y0); c.lineWidth = 2.5; c.strokeStyle = '#d8c6a4'; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
  c.fillStyle = '#d2ad76'; for (const [a, b, w, h] of [[ox - 5, y0 - 3, 10, 6], [ox - 5, y1 - 3, 10, 6], [x0 - 3, oy - 5, 6, 10], [x1 - 3, oy - 5, 6, 10]]) c.fillRect(a, b, w, h); c.fillStyle = '#3a2a22'; for (const a of [x0, x1]) for (const b of [y0, y1]) { c.beginPath(); c.arc(a, b, 6, 0, 7); c.fill(); } c.fillStyle = '#7a4a34'; for (const b of boxes) if (Math.abs(b.x0) < TOWN - 1 && Math.abs(b.z0) < TOWN - 1 && b.x1 - b.x0 < 15 && b.x1 - b.x0 > 3 && b.z1 - b.z0 > 3) { const [p, q] = mapAt(b.x0, b.z0), [r, t] = mapAt(b.x1, b.z1); c.fillRect(p, q, r - p, t - q); } }
  const v = c.createRadialGradient(MAP_N / 2, MAP_N / 2, MAP_N * 0.36, MAP_N / 2, MAP_N / 2, MAP_N * 0.7); v.addColorStop(0, '#2a161200'); v.addColorStop(1, '#1a0c0aee'); c.fillStyle = v; c.fillRect(0, 0, MAP_N, MAP_N);
}
const lvlTone = z => { const [a, b = a] = z.lvl.split('-').map(Number); return P.lvl < a - 1 ? '#ff8a76' : P.lvl > b + 3 ? '#c9ac9c' : '#a6dd7c'; };
function drawWorld(cv) {
  if (!mapBig) paintWorld(); const c = cv.getContext('2d'); c.drawImage(mapBig, 0, 0); c.textAlign = 'center'; c.lineJoin = 'round';
  const text = (t, x, y, f, col) => { c.font = f; c.lineWidth = 5; c.strokeStyle = '#1c0b0ed0'; c.strokeText(t, x, y); c.fillStyle = col; c.fillText(t, x, y); };
  for (const z of ZONES) { const [x, y] = mapAt(z.x, z.z), r = z.r / (MAP_R * 2) * MAP_N; c.setLineDash([7, 6]); c.lineWidth = 2; c.strokeStyle = mapSel === z.name ? '#f0b23c' : '#f6ead866'; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.setLineDash([]); if (!P.disc[z.name]) { c.fillStyle = '#1c0b0e80'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } }
  for (const m of mobs) if (!m.dead && P.disc[zAt(m.d.zone)?.name]) { const [x, y] = mapAt(m.pos.x, m.pos.z); c.fillStyle = '#ff5a44'; c.strokeStyle = '#1c0b0e'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, m.d.boss ? 5 : 2.2, 0, 7); c.fill(); c.stroke(); }
  for (const z of ZONES) { const [x, y] = mapAt(z.x, z.z), on = P.disc[z.name]; text(on ? z.name : 'Keşfedilmedi', x, y + (z.r < 20 ? (z.z < 0 ? -30 : 28) : -4), '800 ' + (z.r < 20 ? 16 : 21) + 'px "Grenze Gotisch",serif', on ? '#f6ead8' : '#c9ac9c'); text('Seviye ' + z.lvl, x, y + (z.r < 20 ? (z.z < 0 ? -14 : 44) : 14), '700 15px "Alegreya Sans",sans-serif', lvlTone(z)); }
  if (PK) for (const id in MAP.camps) { const q = MAP.camps[id], [x, y] = mapAt(q.x, q.z + (q.z > 0 ? q.r + 9 : -q.r - 4)); text(NATIONS[id].name + ' kampı', x, y, '800 20px "Grenze Gotisch",serif', NATIONS[id].css); } else { const [x, y] = mapAt(0, -TOWN - 6); text(MAP.name, x, y, '800 22px "Grenze Gotisch",serif', '#f0b23c'); }
  for (const n of npcs) { const [x, y] = mapAt(n.x, n.z); c.fillStyle = '#ffe9b8'; c.strokeStyle = '#2a1216'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); c.stroke(); }
  const dia = (x, y, col, s = 9) => { c.fillStyle = col; c.strokeStyle = '#2a1216'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y - s); c.lineTo(x + s * 0.8, y); c.lineTo(x, y + s); c.lineTo(x - s * 0.8, y); c.closePath(); c.fill(); c.stroke(); };
  const g = questGoal(); if (g) { const [x, y] = mapAt(g.x, g.z); dia(x, y - 34 * (g.r > 20), '#ffd46a'); }
  if (alive(EV.m)) { const [x, y] = mapAt(EV.m.pos.x, EV.m.pos.z); dia(x, y, '#ff3a22', 13); text('Kızıl Evren', x, y - 18, '800 17px "Grenze Gotisch",serif', '#ff8a76'); }
  if (P.wp) { const [x, y] = mapAt(P.wp.x, P.wp.z); c.strokeStyle = '#7fd8ff'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 9, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 2.5, 0, 7); c.stroke(); }
  if (NET.on) for (const r of NET.peers.values()) if (r.g && !r.m) { const [x, y] = mapAt(r.pos.x, r.pos.z), f = NET.party.includes(r.uid); c.fillStyle = f ? '#8dff7a' : '#7fd8ff'; c.strokeStyle = '#1c0b0e'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.stroke(); text(r.n, x, y - 10, '700 14px "Alegreya Sans",sans-serif', f ? '#c8ffb8' : '#d8f2ff'); }
  { const [x, y] = mapAt(pl.pos.x, pl.pos.z); c.save(); c.translate(x, y); c.rotate(-pl.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#2a1216'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -13); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.stroke(); c.fill(); c.restore(); }
}
const tripCost = z => 30 + (+z.lvl.split('-')[0]) * 12;
function setWp(x, z) { P.wp = { x, z }; save(); if (panel === 'map') renderPanel(); }
function travel(z) {
  const cost = tripCost(z); if (!inTown(pl.pos) || evOn() || WAR.on || !spend(cost)) return; const o = PK ? MAP.camps[P.nation] : { x: 0, z: 0 }, d = Math.hypot(z.x - o.x, z.z - o.z), k = (d - z.r * 0.95 - (z.r < 20 ? 14 : 0)) / d, p = { x: lerp(o.x, z.x, k), z: lerp(o.z, z.z, k) }; closePanel(); ring(pl.pos, 3, 0x9fd0ff, 0.8); sfx('cast');
  after(0.45, () => { pl.pos.set(p.x, 0, p.z); collide(pl.pos, 0.6); pl.pos.y = groundY(pl.pos.x, pl.pos.z); pl.yaw = Math.atan2(-(z.x - p.x), -(z.z - p.z)); pl.vx = pl.vz = pl.vy = 0; ring(pl.pos, 3, 0x9fd0ff, 0.8); burst(eye(), 0x9fd0ff, 20, 4, 1.2); save(); });
}
function mapPanel() {
  const cv = el('canvas', { width: MAP_N, height: MAP_N, className: 'world' }), town = inTown(pl.pos), all = ZONES.filter(z => P.disc[z.name]).length; drawWorld(cv);
  cv.onclick = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * MAP_R * 2 - MAP_R, z = (e.clientY - r.top) / r.height * MAP_R * 2 - MAP_R; if (Math.hypot(x, z) < RIM + 6) setWp(x, z); };
  const row = z => { const on = P.disc[z.name], e = el('div', { className: 'zone' }, el('div', {}, el('strong', { textContent: on ? z.name : 'Keşfedilmedi' }), el('span', { textContent: 'Seviye ' + z.lvl + ', ' + Math.round(Math.hypot(z.x - pl.pos.x, z.z - pl.pos.z)) + ' m' })), el('div', { className: 'zb' }, btn('İşaretle', () => { mapSel = z.name; setWp(z.x, z.z); }), on ? btn(tripCost(z) + ' altın', () => travel(z), { className: 'main', disabled: !town || evOn() || P.gold < tripCost(z), title: 'Buraya yolculuk et' }) : null)); e.querySelector('span').style.color = lvlTone(z); return e; };
  return [MAP.name + ' haritası', el('div', { className: 'mapwin' }, cv, el('div', {}, el('p', { className: 'dim', textContent: all + ' / ' + ZONES.length + ' bölge keşfedildi. Haritaya tıklarsan işaret koyarsın.' }), el('div', { className: 'zlist' }, ...[...ZONES].sort((a, b) => parseInt(a.lvl) - parseInt(b.lvl)).map(row)), el('p', { className: town ? 'dim' : 'bad', textContent: evOn() ? 'Kızıl gecede yolculuk yapılamaz.' : town ? 'Altın düğme keşfettiğin bölgeye götürür.' : 'Yolculuk yalnızca kasabadan başlar.' }), P.wp ? btn('İşareti kaldır', () => { P.wp = null; save(); renderPanel(); }) : null, el('p', { className: 'dim', textContent: 'Öteki haritalara Geçit Bekçisi Toygar geçirir.' }), el('div', { className: 'legend' }, ...[['#fff', 'Sen'], ['#ffd46a', 'Görev'], ['#7fd8ff', 'İşaretin'], ['#ff5a44', 'Düşman'], ['#ffe9b8', 'Kasabalı']].map(([c, t]) => { const i = el('i'); i.style.background = c; return el('span', {}, i, t); }))))];
}
// Dünyadaki işaret: mavi ışık sütunu
const wpMark = new THREE.Group(); {
  const b = add(wpMark, cyl(0.3, 0.3, 22, 14, true), new THREE.MeshBasicMaterial({ color: 0x3a90c0, opacity: 0.5, map: beamTex, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 0, 11, 0, false); b.receiveShadow = false;
  const r = add(wpMark, ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, color: 0x5ac8ff, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 0, 0.25, 0, false); r.receiveShadow = false; r.scale.setScalar(2.2); wpMark.userData.r = r; wpMark.visible = false; scene.add(wpMark);
}
function updateWaypoint(dt) {
  wpMark.visible = !!P.wp; if (!P.wp) return; wpMark.position.set(P.wp.x, groundY(P.wp.x, P.wp.z), P.wp.z); wpMark.userData.r.rotation.y += dt;
  if (Math.hypot(P.wp.x - pl.pos.x, P.wp.z - pl.pos.z) < 4.5) { P.wp = null; mapSel = null; log('İşaretlediğin yere vardın', 'good'); sfx('gold'); }
}
