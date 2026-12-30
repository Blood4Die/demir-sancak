// Arayüz: menü, gösterge, paneller.
function el(tag, props = {}, ...kids) { const e = document.createElement(tag); for (const k in props) k in e ? e[k] = props[k] : e.setAttribute(k, props[k]); e.append(...kids.filter(k => k != null)); return e; }
const btn = (text, onclick, props = {}) => el('button', { type: 'button', textContent: text, onclick, ...props });

function setMode(m) {
  mode = m; document.body.dataset.mode = m;
  if (m !== 'play') { firing = false; for (const k in keys) keys[k] = false; if (document.pointerLockElement) document.exitPointerLock(); }
}
function log(t, c = '') { const e = el('p', { textContent: t, className: c }); $('log').append(e); while ($('log').children.length > 7) $('log').firstChild.remove(); setTimeout(() => e.classList.add('old'), 7000); }
function banner(a, b) { const e = $('banner'); e.children[0].textContent = a; e.children[1].textContent = b; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }

const pv = new V3();
function project(x, y, z) { pv.set(x, y, z).project(camera); return pv.z > 1 || Math.abs(pv.x) > 1.1 || Math.abs(pv.y) > 1.1 ? null : [(pv.x + 1) / 2 * innerWidth, (1 - pv.y) / 2 * innerHeight]; }
const floats = [];
function floatText(t, x, y, z, c) { const e = el('div', { className: 'float ' + c, textContent: t }); $('plates').append(e); floats.push({ e, x: x + rand(-0.3, 0.3), y, z, t: 0 }); }

// Skill bar: üç sayfa, sekizer yuva. F1-F3 sayfa değiştirir, yuvalar sürüklenerek düzenlenir.
const actionOf = k => ACTIONS[k] || SKILLS[P.cls].find(s => s.id === k);
const skillSvg = a => `<svg viewBox="0 0 24 24"><path d="${a.icon}"/></svg>`;
function buildBar() {
  $('tabs').replaceChildren(...Array.from({ length: BAR_P }, (_, i) => btn('F' + (i + 1), () => { setPage(i); }, { className: i === P.page ? 'on' : '', title: (i + 1) + '. sayfa' })));
  $('slots').replaceChildren(...Array.from({ length: BAR_N }, (_, i) => {
    const at = P.page * BAR_N + i, k = P.bar[at], a = k && actionOf(k), e = el('div', { className: 'slot' + (a ? '' : ' empty') }); e.dataset.drop = 'bar:' + at;
    e.innerHTML = (a ? skillSvg(a) : '') + `<i></i><kbd>${i + 1}</kbd><b></b><em></em>`; if (a) e.style.setProperty('--sk', a.c);
    e._tip = () => a && actionTip(k); if (a) dragFrom(e, { bar: at, act: k }, () => mode === 'play' && useSlot(i)); e.oncontextmenu = ev => { ev.preventDefault(); if (mode === 'panel') { P.bar[at] = null; hideTip(); buildBar(); } }; return e;
  }));
  hudT = 0; if (mode === 'panel') paintBar();
}
function cdOf(k) { if (k === 'hp' || k === 'mp') return [pl.potCd, 3]; if (k === 'town') return [pl.townCd, ACTIONS.town.cd]; if (k === 'roll') return [pl.rollCd, ROLL_CD]; const i = SKILLS[P.cls].findIndex(s => s.id === k); return pl.gcd > pl.cds[i] ? [pl.gcd, 0.4, 1] : [pl.cds[i], cdMax(i)]; }
function paintBar() {
  [...$('slots').children].forEach((e, i) => {
    const k = P.bar[P.page * BAR_N + i]; if (!k) return; const a = actionOf(k), [c, m, g] = cdOf(k), n = k === 'hp' ? P.hpPot : k === 'mp' ? P.mpPot : null;
    const h = Math.round(c / m * 120) * 3, s = c > 0.05 && !g ? (c < 1 ? c.toFixed(1) : Math.ceil(c)) + '' : ''; if (e._h !== h) { if (e._h > 0 && !h && !g && a.lvl) { e.classList.remove('ready'); void e.offsetWidth; e.classList.add('ready'); } e.children[1].style.background = h ? `conic-gradient(#0000 ${360 - h}deg,#070303c8 0)` : 'none'; e._h = h; } if (e._s !== s) e.lastChild.textContent = e._s = s;
    const b = n !== null ? n + '' : a.lvl > P.lvl ? 'Sv ' + a.lvl : ''; if (e._b !== b) e.children[3].textContent = e._b = b; e.classList.toggle('off', n === 0 || a.lvl > P.lvl || (a.lvl && pl.mp < a.mp)); const rg = SK_INFO[k] && SK_INFO[k][1]; e.classList.toggle('far', !!rg && alive(pl.target) && pl.target.dist - pl.target.r > rg); const qd = pl.queue && SKILLS[P.cls][pl.queue.i].id === k; e.classList.toggle('queued', !!qd);
  });
}
function buildHud() {
  buildBar(); $('pname').textContent = P.name; document.body.style.setProperty('--nation', NATIONS[P.nation].css);
  $('log').replaceChildren(); floats.splice(0).forEach(f => f.e.remove());
}
let mapImg = null, hudT = 0, mapT = false, showFps = false;
function makeMap() {
  const N = 380, S = 2; mapImg = el('canvas', { width: N, height: N }); const c = mapImg.getContext('2d'), d = c.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i - N / 2) * S, z = (j - N / 2) * S, q = groundColor(x, z), s = 0.75 + (groundY(x, z) - groundY(x + 2, z + 2)) * 0.12; d.data.set([q.r * 255 * s, q.g * 255 * s, q.b * 255 * s, 255], (j * N + i) * 4); }
  c.putImageData(d, 0, 0); c.strokeStyle = '#e8dcc6'; c.lineWidth = 1.5; if (!PK) c.strokeRect(N / 2 - TOWN / S, N / 2 - TOWN / S, TOWN * 2 / S, TOWN * 2 / S);
}
function drawMap() {
  const cv = $('map'), c = cv.getContext('2d'), W = 176, k = 1.15, at = (x, z) => [W / 2 + (x - pl.pos.x) * k, W / 2 + (z - pl.pos.z) * k];
  c.save(); c.clearRect(0, 0, W, W); c.beginPath(); c.arc(W / 2, W / 2, W / 2 - 2, 0, 7); c.clip(); c.fillStyle = '#5a4442'; c.fillRect(0, 0, W, W);
  const [ox, oy] = at(-380, -380); c.drawImage(mapImg, ox, oy, 760 * k, 760 * k);
  const dot = (x, z, r, col) => { const [a, b] = at(x, z); c.fillStyle = col; c.beginPath(); c.arc(a, b, r, 0, 7); c.fill(); };
  for (const m of mobs) if (!m.dead) dot(m.pos.x, m.pos.z, m.d.boss ? 5 : m.d.elite || m.d.pvp ? 4 : 2.4, m.d.pvp ? '#ff40ff' : m.d.elite ? '#ffb03a' : '#e23b2e');
  if (WAR.on) { for (const p of WAR.posts) { c.lineWidth = 3; c.strokeStyle = p.own === null ? '#f6ead8' : NATIONS[warNat(p.own)].css; const [a, b] = at(p.x, p.z); c.beginPath(); c.arc(a, b, 7, 0, 7); c.stroke(); } for (const u of WAR.units) if (!u.side && !u.dead) dot(u.pos.x, u.pos.z, 2.6, '#7fd8ff'); }
  if (NET.on) for (const r of NET.peers.values()) if (r.g && !r.m) dot(r.pos.x, r.pos.z, 3.4, NET.party.includes(r.uid) ? '#8dff7a' : '#7fd8ff');
  for (const l of loots) dot(l.g.position.x, l.g.position.z, 2.4, '#ffd46a'); for (const n of npcs) dot(n.x, n.z, 3.2, '#ffffff');
  const g = questGoal(); if (g) { let [a, b] = at(g.x, g.z); const dx = a - W / 2, dy = b - W / 2, d = Math.hypot(dx, dy), m = W / 2 - 12; if (d > m) { a = W / 2 + dx / d * m; b = W / 2 + dy / d * m; } c.fillStyle = '#ffd46a'; c.strokeStyle = '#2a1216'; c.lineWidth = 2; c.beginPath(); c.moveTo(a, b - 7); c.lineTo(a + 6, b); c.lineTo(a, b + 7); c.lineTo(a - 6, b); c.closePath(); c.fill(); c.stroke(); }
  if (P.wp) { let [a, b] = at(P.wp.x, P.wp.z); const dx = a - W / 2, dy = b - W / 2, d = Math.hypot(dx, dy), m = W / 2 - 10; if (d > m) { a = W / 2 + dx / d * m; b = W / 2 + dy / d * m; } c.strokeStyle = '#7fd8ff'; c.lineWidth = 3; c.beginPath(); c.arc(a, b, 5, 0, 7); c.stroke(); }
  c.translate(W / 2, W / 2); c.rotate(-pl.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#2a1216'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -9); c.lineTo(6, 7); c.lineTo(0, 3); c.lineTo(-6, 7); c.closePath(); c.fill(); c.stroke(); c.restore();
}
function updateHud(dt) {
  const aim = aimedMob(), tg = alive(pl.target) ? pl.target : aim || (alive(EV.m) && EV.m.dist < 90 ? EV.m : null);
  for (const m of mobs) {
    const show = !m.dead && m.dist < 26 && (m.dist < 14 || m === tg || m.hp < m.max), p = show && project(m.pos.x, m.pos.y + m.h + 0.35, m.pos.z);
    if (m.pv !== !!p) m.plate.style.display = (m.pv = !!p) ? '' : 'none'; if (p) { m.plate.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; if (m.ph !== m.hp) m.bar.style.transform = `scaleX(${(m.ph = m.hp) / m.max})`; }
  }
  for (const n of npcs) { const p = Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z) < 24 && project(n.x, n.g.position.y + 2.5, n.z); n.plate.style.display = p ? '' : 'none'; if (p) n.plate.style.transform = `translate(${p[0]}px,${p[1]}px) translate(-50%,-100%)`; }
  for (const l of loots) if (l.tag) { const q = l.g.position, p = Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z) < 30 && project(q.x, q.y + 1.15, q.z); l.tag.style.display = p ? '' : 'none'; if (p) l.tag.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-100%)`; }
  for (let i = floats.length; i--;) { const f = floats[i]; f.t += dt; const p = project(f.x, f.y + f.t * 1.3, f.z); f.e.style.display = p ? '' : 'none'; if (p) f.e.style.transform = `translate(${p[0]}px,${p[1]}px) translate(-50%,-50%)`; f.e.style.opacity = clamp(2 - f.t * 2.2, 0, 1); if (f.t > 0.95) { f.e.remove(); floats.splice(i, 1); } }
  if ((hudT -= dt) > 0) return; hudT = 0.07;
  const s = stats(); $('hpb').style.transform = `scaleX(${pl.hp / s.hp})`; $('mpb').style.transform = `scaleX(${pl.mp / s.mp})`;
  $('hpt').textContent = Math.ceil(pl.hp) + ' / ' + s.hp; $('mpt').textContent = Math.floor(pl.mp) + ' / ' + s.mp;
  $('plvl').textContent = P.lvl; $('prank').textContent = (P.title || rankOf(P.honor)) + ' · ' + cls().name; warHud(); $('gold').textContent = P.gold.toLocaleString('tr') + ' altın';
  const max = P.lvl >= MAX_LVL && P.reb >= REB_LVL, need = P.lvl >= MAX_LVL ? rebNeed() : xpNeed(P.lvl); $('xpb').style.transform = `scaleX(${max ? 1 : P.xp / need})`; $('xpt').textContent = max ? 'En yüksek seviye' : P.lvl >= MAX_LVL ? 'Rebirth ' + (P.reb || 0) + ', tecrübe %' + (P.xp / need * 100).toFixed(1).replace('.', ',') + (P.xp >= need ? ' · Yeniden doğabilirsin (C)' : '') + (P.pts ? ' · ' + P.pts + ' stat puanı (C)' : '') : 'Tecrübe ' + P.xp + ' / ' + xpNeed(P.lvl) + ' (%' + (P.xp / xpNeed(P.lvl) * 100).toFixed(1).replace('.', ',') + ')' + (P.pts ? ' · ' + P.pts + ' stat puanı (C)' : '') + (skFree() > 0 ? ' · ' + skFree() + ' yetenek puanı (K)' : '');
  paintBar();
  $('target').hidden = !tg; if (tg) { $('tname').textContent = tg.d.name; $('tlvl').textContent = tg.d.lvl; $('tlvl').className = tg.d.lvl > P.lvl + 3 ? 'bad' : tg.d.lvl < P.lvl - 3 ? 'dim' : ''; $('thp').style.transform = `scaleX(${Math.max(0, tg.hp / tg.max)})`; $('tht').textContent = Math.max(0, Math.ceil(tg.hp)) + ' / ' + tg.max; $('tauto').hidden = !pl.auto; }
  $('hpb').parentElement.classList.toggle('zehir', !!pl.poison); const bk = Object.keys(pl.buffs).join(); if (updateHud.bk !== bk) { updateHud.bk = bk; $('buffs').replaceChildren(...Object.keys(pl.buffs).map(k => { const a = Object.values(SKILLS).flat().find(s => s.id === k), e = el('div', { className: 'buff' }); e.style.setProperty('--sk', BUFFS[k][1]); e.innerHTML = skillSvg(a) + '<span></span>'; e.dataset.k = k; return e; })); }
  for (const e of $('buffs').children) e.lastChild.textContent = Math.ceil(pl.buffs[e.dataset.k].t);
  $('coord').textContent = P.wp ? 'İşarete ' + Math.round(Math.hypot(P.wp.x - pl.pos.x, P.wp.z - pl.pos.z)) + ' m' : Math.round(pl.pos.x) + ', ' + Math.round(pl.pos.z); if (showFps) $('fps').textContent = Math.round(dyn.fps) + ' FPS';
  questHud();
  const n = nearNpc(); const ts = !n && !nearHorn() && nearStall(); $('hint').textContent = ts ? 'E: ' + ts.n + ' tezgâhına bak' : nearHorn() ? 'E: Savaş borusunu çal, Kızıl Evren’i çağır' : n ? 'E: ' + n.name + ' ile konuş' : ''; $('hint').hidden = !n && !nearHorn() && !ts;
  $('cross').classList.toggle('foe', !!aim); $('ward').hidden = !pl.buffs.ward;
  if ((mapT = !mapT)) drawMap();
}

// ---- paneller ----
let panel = null, selected = null, dollYaw = 0.35;
function openPanel(id) { panel = id; selected = null; qChap = qSel = null; shopTier = -1; petShown = null; mkPick = null; if (!AN.busy) anReset(); setMode('panel'); $('panel').className = 'screen ' + (id === 'inv' || id === 'skill' ? 'dock' : '') + ' p-' + id; document.body.dataset.panel = id; renderPanel(); }
function closePanel() { panel = null; hideTip(); save(); lock(); }

// ---- ipucu kutusu ve sürükle bırak ----
const hideTip = () => { $('tip').hidden = true; };
function showTip(node, x, y) { const t = $('tip'); t.replaceChildren(node); t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.max(8, x + 18 + w > innerWidth ? x - w - 14 : x + 18) + 'px'; t.style.top = clamp(y - 20, 8, Math.max(8, innerHeight - h - 8)) + 'px'; }
let drag = null, dragged = false;
function dragFrom(e, load, click, use) {
  e.addEventListener('pointerdown', ev => { if (ev.button) return; dragged = false; if (mode === 'panel') { ev.preventDefault(); drag = { load, x: ev.clientX, y: ev.clientY, src: e, ghost: null }; } });
  e.addEventListener('click', () => { if (!dragged && click) click(); }); if (use) { e.addEventListener('dblclick', use); e.addEventListener('contextmenu', ev => { ev.preventDefault(); use(); }); }
}
addEventListener('pointermove', ev => {
  if (mode !== 'panel') return;
  if (drag) {
    if (!drag.ghost && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) > 6) { dragged = true; hideTip(); const g = drag.src.cloneNode(true); g.className += ' ghost'; g.removeAttribute('data-drop'); g.style.width = drag.src.offsetWidth + 'px'; g.style.height = drag.src.offsetHeight + 'px'; document.body.append(g); drag.ghost = g; }
    if (drag.ghost) { drag.ghost.style.transform = `translate(${ev.clientX}px,${ev.clientY}px) translate(-50%,-50%)`; const d = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-drop]'); if (drag.over !== d) { drag.over?.classList.remove('over'); d?.classList.add('over'); drag.over = d; } } return;
  }
  let q = ev.target; while (q && q !== document.body && !q._tip) q = q.parentElement; const n = q && q._tip && q._tip(); if (n) showTip(n, ev.clientX, ev.clientY); else hideTip();
});
addEventListener('pointerup', ev => {
  if (!drag) return; const d = drag; drag = null; if (!d.ghost) return; d.ghost.remove(); d.over?.classList.remove('over');
  const [kind, at] = (document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-drop]')?.dataset.drop || '').split(':'), l = d.load;
  if (kind === 'bar' && l.act) { const old = P.bar[at]; P.bar[at] = l.act; if (l.bar !== undefined) P.bar[l.bar] = l.bar === +at ? l.act : old; buildBar(); }
  else if (l.bar !== undefined) { P.bar[l.bar] = null; buildBar(); }
  else if (kind === 'eq' && l.it) equip(l.it, EQ[at] === l.it.slot ? at : null);
  else if (kind === 'bag' && l.it) { if (eqKeyOf(l.it)) unequip(l.it); else { const a = P.inv.indexOf(l.it), b = Math.min(+at, P.inv.length - 1); if (P.inv[b]) { P.inv[a] = P.inv[b]; P.inv[b] = l.it; } renderPanel(); } }
  save();
});
const card = (...k) => el('div', { className: 'tt' }, ...k), line = (t, c = '') => el('p', { textContent: t, className: c }), num = v => (Math.round(v * 10) / 10).toLocaleString('tr');
function skillFacts(id, r) { // yeteneğin r. seviyedeki değerleri
  const a = skDef(id), [m, rg] = SK_INFO[id], s = stats(), o = []; if (m) o.push(['Hasar', Math.round(s.atk * m * s.skill * skMul(r)).toLocaleString('tr')]); if (id === 'heal') o.push(['Şifa', Math.round(s.hp * 0.38 * s.skill * skMul(r)).toLocaleString('tr')]);
  const du = { roar: 12, focus: 10, ward: 10, bless: 12 }[id]; if (du) o.push(['Süre', num(du * skMul(r)) + ' sn']); o.push(['Bekleme', num(a.cd * (1 - SK_CD * (r - 1))) + ' sn'], ['Mana', a.mp]); if (rg) o.push(['Menzil', num(rg) + ' m']); return o;
}
function actionTip(k) {
  const a = actionOf(k), h = el('h3', { textContent: a.name }); h.style.color = 'var(--gold)'; if (!a.lvl) return card(h, line(a.desc || 'Mevcudun %45’i yenilenir.'), line(num(cdOf(k)[1]) + ' sn bekleme', 'dim'));
  const r = skRank(k), now = skillFacts(k, Math.max(1, r)), next = r && r < SK_MAX ? skillFacts(k, r + 1) : null;
  return card(h, line(r ? 'Seviye ' + r + ' / ' + SK_MAX : a.lvl + '. karakter seviyesinde açılır', r ? 'dim' : 'bad'), line(a.desc), ...now.map(([n, v], i) => el('p', { className: 'fact' }, el('span', { textContent: n }), el('strong', { textContent: v }), next && next[i][1] !== v ? el('em', { textContent: '→ ' + next[i][1] }) : null)), next ? line('Ok, sonraki seviyeyi gösterir', 'dim') : null);
}
const passiveText = (p, r) => Object.entries(p.b).map(([k, v]) => BONUS_TEXT[k] + ' +%' + num(v * r)).join(', ');
function passiveTip(p) { const r = P.pv[p.id] || 0, h = el('h3', { textContent: p.name }); h.style.color = 'var(--gold)'; return card(h, line('Pasif, seviye ' + r + ' / ' + SK_MAX, 'dim'), r ? line('Şimdi: ' + passiveText(p, r), 'good') : null, r < SK_MAX ? line('Sonraki: ' + passiveText(p, r + 1)) : null, P.lvl < p.lvl ? line(p.lvl + '. karakter seviyesinde açılır', 'bad') : null); }
const affixText = ([k, v]) => AFFIX[k][0] + ' +' + AFFIX[k][1] + v;
// Eşya kartı. rival: üstündeki eşya, güç farkı buna göre yazılır
function itemInfo(it, rival, worn) {
  if (it.slot === 'mat') { const h = el('h3', { textContent: itemName(it) }); h.style.color = RARITY[it.rar].css; return card(el('div', { className: 'th' }, el('img', { src: iconOf(it), alt: '' }), el('div', {}, h, line('Sende ' + matGet(it.kind) + ' tane', 'dim'))), line(MATS[it.kind].text), line('Satış: ' + itemValue(stackOf(it.kind)).toLocaleString('tr') + ' altın', 'dim')); }
  const G = RARITY[it.rar], h = el('h3', { textContent: itemName(it) }), low = !canWear(it), d = rival ? itemPower(it) - itemPower(rival) : 0, el_ = elementOf(it), sk = setOf(it), n = sk ? setCounts()[sk] || 0 : 0; h.style.color = nameCss(it);
  const tag = el('span', { className: 'grade', textContent: G.name }); tag.style.background = G.css; const c = card(el('div', { className: 'th' }, el('img', { src: iconOf(it), alt: '' }), el('div', {}, h, el('p', { className: 'dim' }, tag, ' ' + (it.reb ? 'Reverse ' : '') + SLOTS[it.slot] + (it.slot === 'weapon' ? ' (' + CLASSES[WKIND[it.kind]].name + ')' : '') + (worn ? ', kuşanılı' : '') + (it.lock ? ', kilitli' : ''))))
    , ...itemStats(it).map((s, i) => el('p', { className: 'stat' }, s, !i && d ? el('em', { className: d > 0 ? 'good' : 'bad', textContent: (d > 0 ? ' ▲ ' : ' ▼ ') + Math.abs(d) }) : null)), ...(it.af || []).map(a => line(affixText(a), 'af')));
  if (el_) { const p = line(ELEMENT[el_].name + ': ' + ELEMENT[el_].text); p.style.color = ELEMENT[el_].css; c.append(p); }
  if (sk) { c.append(line(SETS[sk] + ' (' + n + ' / 5)', n >= 3 ? 'gold' : 'dim')); for (const [q, , x] of SET_BONUS) c.append(line(q + ' parça: ' + x, n >= q ? 'good' : 'dim')); }
  if (it.du < 100) c.append(line('Sağlamlık: ' + Math.ceil(it.du) + ' / 100', it.du > 15 ? 'dim' : 'bad'));
  if (isJ(it) && it.plus < JMAX) c.append(line('Aynısından üç tane birleşince +' + (it.plus + 1) + ' olur', 'dim'));
  if (it.slot !== 'weapon' || it.kind === cls().weapon) c.append(el('p', { className: 'needs' }, 'Gereken: ', ...needOf(it).map(([s, v]) => el('span', { className: statOf(s) >= v ? 'good' : 'bad', textContent: STATS[s][0] + ' ' + v + (statOf(s) >= v ? '' : ' (sende ' + statOf(s) + ')') })))); else c.append(line('Gereken: ' + needText(it), 'dim')); if (worn && low) c.append(line('Statın yetmiyor, eşya güçsüz çalışıyor', 'bad'));
  c.append( line('Satış: ' + itemValue(it).toLocaleString('tr') + ' altın', 'dim')); return c;
}
// Eşyanın üstteki karşılığı: boş yer varsa yok, iki yer de doluysa zayıf olanı
const eqKeyOf = it => Object.keys(P.eq).find(k => P.eq[k] === it), eqKeys = s => Object.keys(EQ).filter(k => EQ[k] === s);
function rivalOf(it) { if (eqKeyOf(it)) return it; const l = eqKeys(it.slot).map(k => P.eq[k]); return l.some(q => !q) || !l.length ? null : l.sort((a, b) => itemPower(a) - itemPower(b))[0]; }
function itemTip(it) { const cur = rivalOf(it), cmp = cur && cur !== it; return el('div', { className: 'tts' }, itemInfo(it, cmp ? cur : null, cur === it), cmp ? itemInfo(cur, null, true) : null); }
function itemCard(it, onclick, use, ghost) {
  const e = el('button', { type: 'button', className: 'item' + (selected && it && selected.id === it.id ? ' sel' : '') + (it && it.slot !== 'mat' && !canWear(it) ? ' low' : '') });
  if (!it) { e.tabIndex = -1; if (ghost) e.innerHTML = `<small>${ghost}</small>`; return e; }
  e.classList.add('r' + it.rar); if (it.slot === 'mat') { e.innerHTML = `<img alt="" draggable="false" src="${iconOf(it)}">${it.n > 1 ? '<b>' + it.n + '</b>' : ''}`; e.setAttribute('aria-label', itemName(it)); e._tip = () => itemInfo(it); dragFrom(e, {}, onclick, use); return e; }
  if (it.reb) e.classList.add('reb'); else if (it.plus >= 7) e.classList.add(it.plus >= 9 ? 'hot' : 'glow'); if (it.du <= 15) e.classList.add('worn'); const cur = rivalOf(it), up = cur !== it && (it.slot !== 'weapon' || it.kind === cls().weapon) && canWear(it) && (!cur || itemPower(it) > itemPower(cur));
  e.innerHTML = `<img alt="" draggable="false" src="${iconOf(it)}">${it.reb || it.plus ? '<b>+' + (it.reb || it.plus) + '</b>' : ''}${it.lock ? '<u></u>' : up ? '<s>▲</s>' : ''}`; e.setAttribute('aria-label', itemName(it) + ', ' + RARITY[it.rar].name); e._tip = () => itemTip(it); dragFrom(e, { it }, onclick, use); return e;
}
function detail(it, ...actions) { return el('div', { className: 'detail' }, it ? itemInfo(it, null, !!eqKeyOf(it)) : el('p', { textContent: 'Bir eşya seç.' }), el('div', { className: 'row' }, ...actions)); }
const removeInv = it => { P.inv = P.inv.filter(q => q.id !== it.id); };
function equip(it, key) { // key: sürüklenen yer. Yoksa boş olan, o da yoksa zayıfın yeri
  if (it.slot === 'mat' || eqKeyOf(it)) return; if (it.slot === 'weapon' && it.kind !== cls().weapon) return log('Bu silah senin sınıfına uygun değil', 'bad'); if (!canWear(it)) return log('Statın yetmiyor. Gereken: ' + needText(it), 'bad');
  if (!key) { const l = eqKeys(it.slot), w = rivalOf(it); key = l.find(k => !P.eq[k]) || l.find(k => P.eq[k] === w); }
  const at = P.inv.indexOf(it), old = P.eq[key]; if (at < 0) return; if (old) P.inv[at] = old; else P.inv.splice(at, 1); P.eq[key] = it; sfx('anvil'); hideTip(); afterGear(); renderPanel();
}
function unequip(it) { const k = eqKeyOf(it); if (!k) return; if (P.inv.length >= BAG) return log('Çanta dolu', 'bad'); P.inv.push(it); P.eq[k] = null; hideTip(); afterGear(); renderPanel(); }
const byWorth = (a, b) => b.rar - a.rar || Object.keys(SLOTS).indexOf(a.slot) - Object.keys(SLOTS).indexOf(b.slot) || b.tier - a.tier || b.plus - a.plus;
function sellAll(rar) { const l = P.inv.filter(i => i.rar === rar && !i.lock && !i.plus && !i.reb), v = l.reduce((a, i) => a + itemValue(i), 0); if (!l.length) return; P.inv = P.inv.filter(i => !l.includes(i)); P.gold += v; selected = null; sfx('gold'); log(l.length + ' ' + RARITY[rar].name + ' eşya satıldı: ' + v.toLocaleString('tr') + ' altın', 'gold'); save(); renderPanel(); }
function sell(it) { if (it.lock) return log('Kilitli eşya satılmaz', 'bad'); P.gold += itemValue(it); removeInv(it); selected = null; hideTip(); sfx('gold'); save(); renderPanel(); }
function drawDoll(cv) { snapshot(hero, cv.width, cv.height, 1.02, 1.12, cv, dollYaw); }
function afterGear() { const s = stats(); pl.hp = Math.min(pl.hp, s.hp); pl.mp = Math.min(pl.mp, s.mp); refreshHand(); save(); }
let bagFilter = -1;
const chips = () => el('div', { className: 'chips' }, ...['Tümü', ...RARITY.map(r => r.name)].map((n, i) => { const b = btn(n + (i ? ' ' + P.inv.filter(q => q.rar === i - 1).length : ''), () => { bagFilter = i - 1; renderPanel(); }, { className: bagFilter === i - 1 ? 'on' : '' }); if (i) b.style.color = RARITY[i - 1].css; return b; }));
function spend(n) { if (P.gold < n) return false; P.gold -= n; return true; }
function buyRow(name, info, price, fn, off) { return el('div', { className: 'buy' }, el('div', {}, el('strong', { textContent: name }), el('span', { textContent: info })), btn(price.toLocaleString('tr') + ' altın', () => { if (spend(price)) { fn(); sfx('gold'); save(); renderPanel(); } }, { disabled: off || P.gold < price })); }

const PANELS = {
  inv() {
    if (selected && !eqKeyOf(selected) && !P.inv.includes(selected)) selected = null; const it = selected, worn = it && eqKeyOf(it), pick1 = q => () => { selected = selected === q ? null : q; renderPanel(); }, town = inTown(pl.pos), s = stats();
    const eq = k => { const q = P.eq[k], c = itemCard(q, pick1(q), () => unequip(q), SLOTS[EQ[k]]); c.dataset.drop = 'eq:' + k; return c; };
    const doll = el('canvas', { width: 280, height: 380, title: 'Çevirmek için sürükle' }); let dx = null;
    doll.onpointerdown = e => { dx = e.clientX; doll.setPointerCapture(e.pointerId); }; doll.onpointermove = e => { if (dx === null) return; dollYaw += (e.clientX - dx) * 0.012; dx = e.clientX; drawDoll(doll); }; doll.onpointerup = () => { dx = null; }; drawDoll(doll);
    const use = (k, name, n) => { const e = el('button', { type: 'button', className: 'item use' }); e.innerHTML = `<img alt="" draggable="false" src="${itemIcon(k)}"><b>${n}</b>`; e.setAttribute('aria-label', name + ', ' + n + ' tane'); e._tip = () => ACTIONS[k] ? actionTip(k) : card(el('h3', { textContent: name }), line(MATS.logos.text)); dragFrom(e, ACTIONS[k] ? { act: k } : {}, null, ACTIONS[k] ? () => { potion(k); renderPanel(); } : null); return e; };
    const acts = !it ? [el('span', { className: 'dim', textContent: 'Sağ tık kuşandırır, sürüklersen yer değiştirir. ▲ üstündekinden güçlü demek.' })] : [worn ? btn('Çıkar', () => unequip(it), { className: 'main' }) : btn('Kuşan', () => equip(it), { className: 'main', disabled: !canWear(it) }),  btn(it.lock ? 'Kilidi aç' : 'Kilitle', () => { it.lock = !it.lock; save(); renderPanel(); })];
    const fact = (a, b) => el('p', { className: 'fact' }, el('span', { textContent: a }), el('strong', { textContent: b }));
    return ['Envanter', el('div', { className: 'inv' }, el('div', { className: 'left' },
      el('div', { className: 'doll' }, el('div', {}, eq('helm'), eq('armor'), eq('pants'), eq('glove'), eq('boots'), eq('weapon')), doll, el('div', {}, eq('ear'), eq('ear2'), eq('neck'), eq('ring'), eq('ring2'), eq('belt'))),
      el('div', { className: 'facts' }, fact('Saldırı', s.atk), fact('Savunma', s.def), fact('Can', s.hp), fact('Mana', s.mp), fact('Kritik', '%' + num(s.crit)), fact('Yetenek gücü', '%' + Math.round(s.skill * 100)), s.leech ? fact('Can çalma', '%' + num(s.leech)) : null, s.red ? fact('Hasar azaltma', '%' + num(s.red)) : null, s.spd ? fact('Hız', '+%' + num(s.spd)) : null, s.gold ? fact('Altın bulma', '+%' + s.gold) : null)),
      el('div', { className: 'bag' }, chips(), el('div', { className: 'grid' }, ...Array.from({ length: BAG }, (_, i) => { const q = P.inv[i], c = itemCard(q, pick1(q), () => equip(q)); c.dataset.drop = 'bag:' + i; if (q && bagFilter >= 0 && q.rar !== bagFilter) c.classList.add('fade'); return c; })),
        el('div', { className: 'purse' }, use('hp', 'Can iksiri', P.hpPot), use('mp', 'Mana iksiri', P.mpPot), use('scroll', MATS.logos.name, P.scroll), el('strong', { className: 'gold', textContent: P.gold.toLocaleString('tr') + ' altın' }), el('span', { className: 'dim', textContent: P.inv.length + ' / ' + BAG })),
        Object.keys(P.mat).length ? el('div', { className: 'mats' }, ...Object.keys(MATS).filter(k => P.mat[k]).map(k => { const c = itemCard(stackOf(k, P.mat[k])); c.classList.add('mt'); return c; })) : null,
        el('div', { className: 'row' }, ...acts), el('div', { className: 'row tools' }, btn('Sırala', () => { P.inv.sort(byWorth); save(); renderPanel(); }), el('span', { className: 'dim', textContent: 'Satmak için satıcılara ya da pazara git.' }))))];
  },
  skill() {
    const free = skFree(), pips = r => el('span', { className: 'pips' }, ...Array.from({ length: SK_MAX }, (_, i) => el('i', { className: i < r ? 'on' : '' })));
    const row = (a, r, open, tipf, act, plus) => { const ic = el('div', { className: 'slot' + (open ? '' : ' off'), innerHTML: skillSvg(a) }); ic.style.setProperty('--sk', a.c); if (act) dragFrom(ic, { act }); const e = el('div', { className: 'skill' }, ic, el('div', {}, el('strong', { textContent: a.name }), open || act === undefined && P.lvl >= a.lvl ? pips(r) : el('small', { className: 'bad', textContent: a.lvl + '. seviyede açılır' })), plus ? btn('+', plus, { className: 'plus main', disabled: free < 1 || r >= SK_MAX || P.lvl < a.lvl }) : null); if (plus) e.lastChild.setAttribute('aria-label', a.name + ' seviyesini artır'); e._tip = tipf; return e; };
    const spent = skTotal() - free, cost = P.lvl * 60;
    return ['Yetenekler', el('div', {}, el('p', { className: free ? 'good' : 'dim', textContent: 'Yetenek puanı: ' + free + '. Her seviyede 1, 30’dan sonra 2 puan gelir.' }), el('div', { className: 'tree' }, el('div', {}, el('h4', { textContent: 'Aktif' }), ...SKILLS[P.cls].map(s => row(s, skRank(s.id), P.lvl >= s.lvl, () => actionTip(s.id), s.id, () => { P.sk[s.id] = (P.sk[s.id] || 0) + 1; sfx('win'); save(); buildBar(); renderPanel(); }))),
      el('div', {}, el('h4', { textContent: 'Pasif' }), ...PASSIVES[P.cls].map(p => row(p, P.pv[p.id] || 0, (P.pv[p.id] || 0) > 0, () => passiveTip(p), undefined, () => { P.pv[p.id] = (P.pv[p.id] || 0) + 1; sfx('win'); save(); renderPanel(); })), el('h4', { textContent: 'Eylemler' }), ...Object.keys(ACTIONS).map(k => { const a = ACTIONS[k], ic = el('div', { className: 'slot', innerHTML: skillSvg(a) }); ic.style.setProperty('--sk', a.c); dragFrom(ic, { act: k }); const e = el('div', { className: 'skill' }, ic, el('div', {}, el('strong', { textContent: a.name }))); e._tip = () => actionTip(k); return e; }))),
      el('div', { className: 'row' }, btn('Puanları sıfırla: ' + cost + ' altın', () => { if (spent && spend(cost)) { P.sk = {}; P.pv = {}; sfx('heal'); save(); buildBar(); renderPanel(); } }, { disabled: !spent || P.gold < cost }), el('span', { className: 'dim', textContent: 'Simgeyi skill bar’a sürükle, yuvaya sağ tık boşaltır.' })))];
  },
  store() {
    const move = (a, b, max, q) => () => { if (b.length >= max) return log('Yer yok', 'bad'); a.splice(a.indexOf(q), 1); b.push(q); hideTip(); sfx('anvil'); save(); renderPanel(); }, grid = (a, b, n, max) => el('div', { className: 'grid' }, ...Array.from({ length: n }, (_, i) => { const q = a[i], f = q && move(a, b, max, q); return itemCard(q, f, f); }));
    return ['Depocu Sungur', el('div', {}, el('p', { className: 'dim', textContent: 'Tıkladığın eşya karşı tarafa geçer. Depo bu karaktere ait.' }), el('div', { className: 'store' }, el('div', {}, el('h4', { textContent: 'Depo ' + P.store.length + ' / ' + STORE }), grid(P.store, P.inv, STORE, BAG)), el('div', {}, el('h4', { textContent: 'Çanta ' + P.inv.length + ' / ' + BAG }), grid(P.inv, P.store, BAG, STORE))), el('div', { className: 'row' }, btn('Depoyu sırala', () => { P.store.sort(byWorth); save(); renderPanel(); }), btn('Çantayı sırala', () => { P.inv.sort(byWorth); save(); renderPanel(); })))];
  },
  map: () => mapPanel(),
  ach: () => achPanel(),
  char() {
    const s = stats(), B = bonus(), mainW = NEED_W[cls().weapon], use = { guc: P.cls === 'buyucu' ? 'Az saldırı' : P.cls === 'okcu' ? 'Az saldırı' : 'Saldırı, silah ve zırh şartı', can: 'Can, zırh şartı', dex: P.cls === 'okcu' ? 'Saldırı, savunma, silah ve zırh şartı' : 'Savunma, az saldırı', zeka: P.cls === 'buyucu' ? 'Yetenek gücü, mana, asa ve zırh şartı' : P.cls === 'rahip' ? 'Yetenek ve şifa gücü, gürz şartı' : 'Az yetenek gücü ve mana', mana: P.cls === 'buyucu' ? 'Çok mana, yetenek gücü, asa şartı' : 'Çok mana' }, rows = Object.keys(STATS).map(k => [k, STATS[k][0] + ' (' + STATS[k][1] + ')', use[k]]);
    const add1 = (k, n) => { n = Math.min(n, P.pts); P.pts -= n; P.st[k] += n; afterGear(); renderPanel(); };
    const rb = P.lvl >= MAX_LVL && el('div', { className: 'buy' }, el('div', {}, el('strong', { textContent: 'Rebirth ' + (P.reb || 0) + ' / ' + REB_LVL }), el('span', { textContent: 'Son seviyede tecrübe çubuğunu doldur, yeniden doğ: her seferinde 5 stat puanı' })), btn('Yeniden doğ', rebirth, { className: 'main', disabled: P.xp < rebNeed() || P.reb >= REB_LVL }));
    return [P.name, el('div', { className: 'cols' }, el('div', {}, el('p', { textContent: NATIONS[P.nation].name + ', ' + P.lvl + '. seviye ' + cls().name }), el('p', { className: P.pts ? 'good' : 'dim', textContent: 'Dağıtılacak puan: ' + P.pts }), rb || null,
      ...rows.map(([k, n, d]) => el('div', { className: 'buy st' + (mainW[k] ? ' main' : '') }, el('div', {}, el('strong', {}, n + ' ' + statOf(k), B[k] ? el('em', { textContent: ' +' + B[k] }) : null), el('span', { textContent: d })), btn('+1', () => add1(k, 1), { disabled: !P.pts }), btn('+10', () => add1(k, 10), { disabled: P.pts < 10 }))),
      el('div', { className: 'row' }, btn('Önerilen dağıt', () => { statAuto(P); sfx('win'); afterGear(); renderPanel(); }, { className: P.pts ? 'main' : '', disabled: !P.pts }), btn(statCost() ? 'Statları sıfırla: ' + statCost().toLocaleString('tr') + ' altın' : 'Statları sıfırla: ilki bedava', statReset, { disabled: !statSpent() || P.gold < statCost() })), el('p', { className: 'dim', textContent: 'Eşya kuşanmak için seviye değil stat gerekir. Eşyanın verdiği stat (yeşil) şarta sayılmaz.' })),
      el('div', { className: 'detail' }, ...[['Saldırı', s.atk], ['Savunma', s.def], ['Can', s.hp], ['Mana', s.mp], ['Kritik', '%' + num(s.crit)], ['Yetenek gücü', '%' + Math.round(s.skill * 100)], ['Can çalma', '%' + num(s.leech)], ['Hasar azaltma', '%' + num(s.red)], ['Hareket hızı', '+%' + num(s.spd)], ['Altın bulma', '+%' + s.gold], ['Şeref', P.honor + ' (' + rankOf(P.honor) + ')'], ['Kesilen', P.kills]].map(([a, b]) => el('p', { className: 'line' }, el('span', { textContent: a }), el('strong', { textContent: b })))))];
  },
  potion() {
    return ['İksirci Ayla', el('div', {}, el('p', { className: 'gold', textContent: P.gold.toLocaleString('tr') + ' altının var' }), buyRow('Can iksiri', 'Canın %45’i. Sende ' + P.hpPot + ' tane', 18, () => P.hpPot++), buyRow('5 can iksiri', 'Toplu fiyat', 80, () => P.hpPot += 5), buyRow('Mana iksiri', 'Mananın %45’i. Sende ' + P.mpPot + ' tane', 15, () => P.mpPot++), buyRow('5 mana iksiri', 'Toplu fiyat', 65, () => P.mpPot += 5), el('p', { className: 'dim', textContent: 'Basma parşömenlerini Parşömenci Haluk satıyor, örsün yanında.' }))];
  },
};
function renderPanel() { if (!panel) return; const top = $('pbody').scrollTop, [t, body] = PANELS[panel](); $('ptitle').textContent = t; hideTip(); hudT = 0; updateHud(0); $('pbody').replaceChildren(body); $('pbody').scrollTop = top; }

// ---- menü ----
let selCls = 'savasci', selNation = 'akdogan';
function renderMenu() {
  const s = loadSave();
  $('nations').replaceChildren(...Object.entries(NATIONS).map(([k, n]) => { const b = el('button', { type: 'button', onclick: () => { selNation = k; setNation(k); renderMenu(); }, className: k === selNation ? 'on' : '' }, el('strong', { textContent: n.name }), el('small', { textContent: 'Yurdu ' + MAPS[HOME_OF[k]].name })); b.style.setProperty('--c', n.css); b.setAttribute('aria-pressed', k === selNation); return b; }));
  $('classes').replaceChildren(...Object.entries(CLASSES).map(([k, c]) => { const b = el('button', { type: 'button', className: k === selCls ? 'on' : '', onclick: () => { selCls = k; renderMenu(); } }, el('strong', { textContent: c.name }), el('span', { textContent: c.desc })); b.setAttribute('aria-pressed', k === selCls); return b; }));
  $('cont').hidden = !s; if (s) $('cont').textContent = 'Devam et: ' + s.name + ', ' + s.lvl + '. seviye ' + CLASSES[s.cls].name + ', ' + MAPS[s.map].name;
  $('go').textContent = s ? 'Yeni karakter (eskisini siler)' : 'Savaşa gir';
}
$('go').onclick = () => { newChar($('name').value.trim().slice(0, 16) || 'Adsız Er', selCls, selNation); enterGame(); };
$('cont').onclick = () => { P = loadSave(); if (P) enterGame(); };
function gfxLabel() { $('gfx').textContent = 'Grafik: ' + (quality.manual ? QNAMES[quality.level] : 'Otomatik'); }
$('gfx').onclick = () => {
  const n = quality.manual ? quality.level + 1 : 0;
  if (n > 3) { quality.manual = false; setQuality(1); } else { quality.manual = true; setQuality(n); }
  try { localStorage.setItem(QKEY, JSON.stringify(quality.manual ? n : null)); } catch (e) { } gfxLabel();
};
const soundLabel = () => { $('snd').textContent = 'Ses: ' + (muted ? 'Kapalı' : 'Açık'); }; soundLabel(); $('snd').onclick = () => { muted = !muted; soundLabel(); };
gfxLabel(); $('resume').onclick = lock; $('revive').onclick = revive; $('pclose').onclick = () => closePanel();
for (const [id, f] of [['bInv', () => openPanel('inv')], ['bSkill', () => openPanel('skill')], ['bChar', () => openPanel('char')], ['bMap', () => openPanel('map')], ['bAch', () => openPanel('ach')], ['bCam', toggleCam], ['bNet', () => openPanel('net')], ['bRank', () => openPanel('rank')], ['bBook', () => openPanel('book')], ['bMob', () => { mobSel = null; openPanel('mobs'); }]]) $(id).onclick = e => { e.currentTarget.blur(); if (mode === 'play') f(); };
$('fpsb').onclick = () => { showFps = !showFps; $('fps').hidden = !showFps; $('fpsb').textContent = 'FPS: ' + (showFps ? 'Açık' : 'Kapalı'); };
$('tomenu').onclick = () => { save(); netLeave(); warReset(); eventReset(); hand.visible = slash.visible = targetMark.visible = wpMark.visible = false; loots.forEach(l => l.tag && (l.tag.style.display = 'none')); if (hero) hero.visible = false; camera.rotation.set(0, 0, 0); mobs.forEach(m => { m.plate.style.display = 'none'; m.pv = false; }); npcs.forEach(n => n.plate.style.display = 'none'); setMode('menu'); renderMenu(); };
setNation(selNation); makeMap(); spawnMobs(); npcs.forEach(n => n.plate.style.display = 'none'); mobs.forEach(m => m.plate.style.display = 'none');
renderMenu(); setMode('menu'); tick(0.016); warmUp(); requestAnimationFrame(frame);
