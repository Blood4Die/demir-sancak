// Görev defteri, satıcılar, canavar defteri ve evcil hayvanlar.

// ---- görev işleyişi. P.q: süren görevler { ad: [sayaçlar] }, P.qd: biten görevler ----
const gNeed = g => g.t === 'plus' || g.t === 'wear' || g.t === 'kill' || g.t === 'elite' || g.t === 'war' ? g.n : 1;
function gVal(q, i) {
  const g = q.g[i], n = gNeed(g); let v = (P.q[q.id] || [])[i] || 0;
  if (g.t === 'wear') v = Object.values(P.eq).filter(Boolean).length; else if (g.t === 'plus') v = P.ct.plus || 0; else if (g.t === 'zone') v = P.disc[ZONES.find(z => z.id === g.zone).name] ? 1 : 0; return Math.min(n, v);
}
const npcName = id => npcs.find(n => n.id === id).name;
const gText = g => g.t === 'kill' ? MOBS[g.mob].name + ' kes' : g.t === 'talk' ? npcName(g.npc) + ' ile konuş' : g.t === 'zone' ? ZONES.find(z => z.id === g.zone).name + ' bölgesini bul' : g.t === 'plus' ? 'Bir eşyayı +' + g.n + ' yap' : g.t === 'wear' ? 'Parça kuşan' : g.t === 'elite' ? 'Elit yaratık kes' : 'Sancak Savaşı kazan';
const qReady = q => q.g.every((g, i) => gVal(q, i) >= gNeed(g)), qOpen = q => P.lvl >= q.lvl && (!q.after || P.qd[q.after]) && (q.repeat || !P.qd[q.id]);
const qState = q => P.q[q.id] ? (qReady(q) ? 'ready' : 'active') : P.qd[q.id] && !q.repeat ? 'done' : qOpen(q) ? 'new' : 'locked';
const activeQuests = () => Object.keys(P.q).map(id => questById[id]).filter(Boolean);
function questHit(f) { // sayaç ilerletir. f(hedef): bu olay hedefe uyuyor mu
  for (const q of activeQuests()) { const was = qReady(q); let hit = false; q.g.forEach((g, i) => { if (f(g) && gVal(q, i) < gNeed(g)) { P.q[q.id][i] = (P.q[q.id][i] || 0) + 1; hit = true; } }); if (hit && !was) questCheck(q); }
}
const toldQ = new Set();
function questCheck(q) { if (qReady(q) && !toldQ.has(q.id)) { toldQ.add(q.id); log('Görev tamam: ' + q.name + '. Ödülün için G’ye bas', 'good'); sfx('win'); } }
let qPoll = 0; function questTick(dt) { if ((qPoll -= dt) > 0) return; qPoll = 0.6; for (const q of activeQuests()) questCheck(q); }
function acceptQuest(q) { if (qState(q) !== 'new') return; P.q[q.id] = q.g.map(() => 0); toldQ.delete(q.id); P.track = q.id; sfx('win'); log('Görev alındı: ' + q.name, 'good'); save(); }
const rewardItem = q => q.item && makeItem(q.item[0] === 'w' ? 'weapon' : q.item[0], q.item[1], q.item[2], 0, cls().weapon);
function claimQuest(q) {
  if (qState(q) !== 'ready') return; if (q.item && P.inv.length >= BAG && P.store.length >= STORE) return log('Çantan ve depon dolu', 'bad'); delete P.q[q.id]; toldQ.delete(q.id); P.qd[q.id] = (P.qd[q.id] || 0) + 1; P.gold += q.gold; for (const k of ['hpPot', 'mpPot', 'scroll']) if (q[k]) P[k] += q[k]; if (q.item) giveItem(rewardItem(q));
  if (q.pet && !P.pets.includes(q.pet)) { P.pets.push(q.pet); P.pet = q.pet; log(PETS[q.pet].name + ' artık senin. Düşen eşyayı o toplar', 'r2'); } log('+' + q.gold.toLocaleString('tr') + ' altın, +' + q.xp.toLocaleString('tr') + ' tecrübe', 'gold'); sfx('lvl'); gainXp(q.xp);
  if (P.track === q.id) { const n = QUESTS.find(e => e.after === q.id && qState(e) === 'new') || activeQuests()[0]; P.track = n ? n.id : null; if (n && n.after === q.id && !P.q[n.id]) acceptQuest(n); } save();
}
function talkTo(id) { questHit(g => g.t === 'talk' && g.npc === id); }
const tracked = () => { let q = questById[P.track]; if (!q || !P.q[q.id]) q = activeQuests()[0]; return q; };
function questGoal() { // haritadaki işaret
  const q = tracked(); if (!q || qReady(q)) return null; const i = q.g.findIndex((g, k) => gVal(q, k) < gNeed(g)), g = q.g[i]; if (g.t === 'talk') { const n = npcs.find(e => e.id === g.npc); return { x: n.x, z: n.z }; } if (g.t === 'plus') return { x: npcs[1].x, z: npcs[1].z }; const z = g.t === 'zone' ? g.zone : g.t === 'kill' ? MOBS[g.mob].zone : null; return z ? ZONES.find(e => e.id === z) : null;
}
function questHud() {
  const q = tracked(), ready = activeQuests().filter(qReady).length, fresh = QUESTS.filter(e => !e.repeat && qState(e) === 'new').length, e = $('quest'); if (!q) { $('qtitle').textContent = 'Görev yok'; $('qtext').textContent = fresh ? fresh + ' yeni görev var. G’ye bas.' : 'Yeni görev için seviye atla.'; e.classList.remove('done'); return; }
  const done = qReady(q); $('qtitle').textContent = q.name; const t = done ? 'Tamam! Ödül için G’ye bas.' : q.g.map((g, i) => gText(g) + (gNeed(g) > 1 ? ' ' + gVal(q, i) + ' / ' + gNeed(g) : gVal(q, i) ? ' ✓' : '')).join('\n') + (ready ? '\n' + ready + ' ödül bekliyor (G)' : ''); if ($('qtext').textContent !== t) $('qtext').textContent = t; e.classList.toggle('done', done);
}

// ---- görev defteri: solda başlıklar, sağda ayrıntı ve ödül ----
let qChap = null, qSel = null;
const QMARK = { new: ['!', 'gold'], active: ['…', ''], ready: ['✓', 'good'], done: ['✓', 'dim'], locked: ['', 'dim'] };
function rewardRow(q) {
  const r = el('div', { className: 'rew' }), it = rewardItem(q), chip = (img, t) => el('span', { className: 'rchip' }, img, t); if (it) { const c = itemCard(it); c.tabIndex = -1; r.append(el('div', { className: 'rchip' }, c, el('strong', { textContent: itemName(it), className: 'r' + it.rar }))); }
  r.append(chip(null, q.gold.toLocaleString('tr') + ' altın'), chip(null, q.xp.toLocaleString('tr') + ' tecrübe')); for (const [k, n] of [['hpPot', 'can iksiri'], ['mpPot', 'mana iksiri'], ['scroll', 'kutsama parşömeni']]) if (q[k]) r.append(chip(null, q[k] + ' ' + n)); if (q.pet) r.append(chip(null, PETS[q.pet].kind + ' ' + PETS[q.pet].name)); return r;
}
function questPanel() {
  const by = c => QUESTS.filter(q => q.ch === c), pend = c => by(c).filter(q => ['ready', 'new', 'active'].includes(qState(q)));
  if (qChap === null) { const t = tracked(); qChap = t ? t.ch : (CHAPTERS.find(c => pend(c[0]).length) || CHAPTERS[0])[0]; } if (qSel && questById[qSel].ch !== qChap) qSel = null; if (!qSel && qChap !== 'savas') { const l = by(qChap); qSel = (l.find(q => qState(q) === 'ready') || l.find(q => q.id === P.track) || l.find(q => qState(q) !== 'done') || l[0]).id; }
  const left = el('div', { className: 'qlist' }, ...CHAPTERS.map(([id, name, sub]) => {
    const l = by(id), done = l.filter(q => P.qd[q.id]).length, rd = l.some(q => qState(q) === 'ready'), nw = l.some(q => qState(q) === 'new'), h = el('button', { type: 'button', className: 'qch' + (qChap === id ? ' on' : ''), onclick: () => { qChap = qChap === id ? '' : id; qSel = null; if (!qChap) qChap = id; renderPanel(); } }, el('span', {}, el('strong', { textContent: name }), el('small', { textContent: sub })), el('em', { className: rd ? 'good' : nw ? 'gold' : 'dim', textContent: rd ? 'Ödül var' : nw ? 'Yeni' : id === 'emir' ? '' : done + ' / ' + l.length })); h.setAttribute('aria-expanded', qChap === id);
    return el('div', {}, h, qChap === id ? el('div', { className: 'qs' }, ...l.map(q => { const s = qState(q), [m, c] = QMARK[s]; return el('button', { type: 'button', className: 'qi ' + s + (qSel === q.id ? ' on' : ''), onclick: () => { qSel = q.id; renderPanel(); } }, el('i', { className: c, textContent: m }), el('span', { textContent: q.name }), el('small', { textContent: 'Sv ' + q.lvl })); })) : null);
  }), el('button', { type: 'button', className: 'qch' + (qChap === 'savas' ? ' on' : ''), onclick: () => { qChap = 'savas'; qSel = null; renderPanel(); } }, el('span', {}, el('strong', { textContent: 'Sancak Savaşı' }), el('small', { textContent: 'Sınırda üç sancak için çarpış' })), el('em', { className: NET.on && NET.war ? 'good' : 'dim', textContent: NET.on && NET.war ? 'Sürüyor' : '' })));
  let right; if (qChap === 'savas') right = el('div', { className: 'qd' }, el('h3', { textContent: 'Sancak Savaşı' }), el('p', { textContent: 'Halkasında durduğun sancak sana geçer, tuttukça puan yazar. 150 puana ilk ulaşan kazanır.' }), el('p', { className: 'gold', textContent: 'Zafer ödülü: altın, 60 şeref, tecrübe ve en az Middle bir eşya' }), el('div', { className: 'row' }, ...(NET.on ? netWarButtons() : [btn(P.lvl < 3 ? '3. seviyede açılır' : evOn() ? 'Kızıl gecede olmaz' : 'Savaşa katıl', () => warStart(), { disabled: !warReady(), className: 'main' })])));
  else { const q = questById[qSel], s = qState(q); right = el('div', { className: 'qd' }, el('h3', { textContent: q.name }), el('p', { textContent: q.text }), el('h4', { textContent: 'Hedef' }), ...q.g.map((g, i) => { const v = s === 'done' ? gNeed(g) : P.q[q.id] || g.t === 'zone' ? gVal(q, i) : 0, n = gNeed(g); return el('p', { className: 'line' }, el('span', { textContent: gText(g) + (g.t === 'kill' ? ' (' + ZONES.find(z => z.id === MOBS[g.mob].zone).name + ')' : '') }), el('strong', { className: v >= n ? 'good' : '', textContent: v >= n ? '✓' : v + ' / ' + n })); }), el('h4', { textContent: 'Ödül' }), rewardRow(q),
      el('div', { className: 'row' }, s === 'new' ? btn('Görevi al', () => { acceptQuest(q); renderPanel(); }, { className: 'main' }) : s === 'ready' ? btn('Ödülü al', () => { claimQuest(q); if (P.track && P.q[P.track]) { qChap = questById[P.track].ch; qSel = P.track; } renderPanel(); }, { className: 'main' }) : s === 'active' ? btn(P.track === q.id ? 'İzleniyor' : 'İzle', () => { P.track = q.id; save(); renderPanel(); }, { disabled: P.track === q.id }) : null,
        s === 'active' && !['silah'].includes(q.id) ? btn('Bırak', () => { delete P.q[q.id]; save(); renderPanel(); }) : null, s === 'locked' ? el('span', { className: 'bad', textContent: P.lvl < q.lvl ? q.lvl + '. seviyede açılır' : 'Önce: ' + questById[q.after].name }) : s === 'done' ? el('span', { className: 'dim', textContent: 'Bu görevi bitirdin.' }) : null)); }
  return ['Görev defteri', el('div', { className: 'qbook' }, left, right)];
}
PANELS.quest = PANELS.book = questPanel;
// Satıcının üstünde, onunla ilgili biten görev varsa ödül satırı
function npcQuest(id) { const q = activeQuests().find(e => qReady(e) && e.g.some(g => g.t === 'talk' && g.npc === id)); return q ? el('div', { className: 'nq' }, el('div', {}, el('strong', { textContent: q.name }), rewardRow(q)), btn('Ödülü al', () => { claimQuest(q); renderPanel(); }, { className: 'main' })) : null; }

// ---- satıcılar ----
const SHOPS = {
  arms: { title: 'Silahçı Kaya', kinds: ['sword', 'bow', 'staff', 'mace'], say: 'Çeliğin iyisi burada, daha iyisi canavarın elinde.' }, armor: { title: 'Zırhçı Elif', kinds: DEF_SLOTS, say: 'Sırtın sağlam olsun da gerisi kolay.' }, jewel: { title: 'Kuyumcu Nergis', kinds: ['neck', 'ring'], say: 'Küçük taş, büyük güç.' },
};
const SHOP_TIERS = 5; let shopTab = 'al', shopTier = -1, shopAll = false; const KNAME = { sword: 'Kılıç', bow: 'Yay', staff: 'Asa', mace: 'Gürz', ...SLOTS };
function sellTab() {
  const sum = r => P.inv.filter(i => i.rar === r && !i.lock && !i.plus), bulk = r => { const l = sum(r); return btn(RARITY[r].name + '’ları sat (' + l.length + ')', () => sellAll(r), { disabled: !l.length }); };
  return el('div', {}, el('p', { className: 'dim', textContent: P.inv.length ? 'Tıkladığın eşya satılır. Kilitliler ve üstündekiler güvende. İyi parçaları Pazarcı Yusuf’ta oyunculara daha pahalıya satabilirsin.' : 'Çantanda satılacak eşya yok.' }), el('div', { className: 'sellg' }, ...P.inv.map(q => { const c = itemCard(q, () => sell(q)); return el('div', { className: 'sellc' }, c, el('span', { textContent: q.lock ? 'Kilitli' : itemValue(q).toLocaleString('tr') })); })), el('div', { className: 'row' }, bulk(0), bulk(1)));
}
function shopPanel(id) {
  const S = SHOPS[id], best = TIER_LVL.filter(l => l <= P.lvl).length - 1; if (shopTier < 0) shopTier = Math.min(SHOP_TIERS - 1, best); const tab = (k, n) => btn(n, () => { shopTab = k; renderPanel(); }, { className: shopTab === k ? 'main' : '' }), kinds = id === 'arms' && !shopAll ? [cls().weapon] : S.kinds;
  const head = el('div', { className: 'row tabs' }, tab('al', 'Satın al'), tab('sat', 'Eşya sat'), el('span', { className: 'gold', textContent: P.gold.toLocaleString('tr') + ' altın' }), el('span', { className: 'dim', textContent: 'Çanta ' + P.inv.length + ' / ' + BAG }));
  const list = () => { const chips = el('div', { className: 'chips' }, ...Array.from({ length: SHOP_TIERS }, (_, t) => btn('Sv ' + TIER_LVL[t], () => { shopTier = t; renderPanel(); }, { className: shopTier === t ? 'on' : '' })), id === 'arms' ? btn(shopAll ? 'Yalnız benimki' : 'Bütün sınıflar', () => { shopAll = !shopAll; renderPanel(); }) : null);
    return el('div', {}, chips, el('div', { className: 'shop' }, ...kinds.map(k => { const it = dropItem([k, shopTier], 0), cur = P.eq[it.slot], up = it.slot !== 'weapon' || k === cls().weapon ? itemPower(it) - (cur ? itemPower(cur) : 0) : 0, pr = Math.round(TIER_PRICE[shopTier] * (WKIND[k] ? 1.2 : { armor: 1, helm: 0.7, neck: 0.8, ring: 0.8 }[k] || 0.45)), r = buyRow(itemName(it), KNAME[k] + (WKIND[k] ? ' (' + CLASSES[WKIND[k]].name + ')' : '') + ': ' + itemStats(it).join(', ') + (up > 0 ? ' ▲ ' + up : ''), pr, () => { giveItem(dropItem([k, shopTier], 0)); }, P.inv.length >= BAG), im = el('img', { className: 'thumb', alt: '', src: iconOf(it) }); im._tip = () => itemTip(it); r.prepend(im); return r; })), el('p', { className: 'dim', textContent: P.lvl < TIER_LVL[shopTier] ? TIER_LVL[shopTier] + '. seviyede kuşanabilirsin.' : shopTier === SHOP_TIERS - 1 ? 'Daha iyisi satılmaz, canavarlardan düşer. H tuşu hangisinden ne düştüğünü gösterir.' : S.say })); };
  return [S.title, el('div', {}, npcQuest(id), head, shopTab === 'al' ? list() : sellTab())];
}
for (const k in SHOPS) PANELS[k] = () => shopPanel(k);

// ---- canavar defteri (H) ----
let mobSel = null;
function mobPanel() {
  const near = ZONES.find(z => !z.boss && Math.hypot(z.x - pl.pos.x, z.z - pl.pos.z) < z.r + 8), sel = mobSel || (alive(pl.target) && MOBS[pl.target.kind] ? pl.target.kind : Object.keys(MOBS).find(k => near && MOBS[k].zone === near.id) || 'wolf'), d = MOBS[sel], zone = ZONES.find(z => z.id === d.zone), cv = el('canvas', { width: 260, height: 240, className: 'mobcv' }), m = mobs.find(q => q.kind === sel && !q.dead) || mobs.find(q => q.kind === sel);
  const keys = Object.keys(MOBS).sort((a, b) => MOBS[a].lvl - MOBS[b].lvl); if (m) { const h = (d.h || 2) * (d.scale || 1), s = m.g.visible, hv = m.halo && m.halo.visible; if (m.halo) m.halo.visible = false; const sc = m.g.scale.x, rx = m.g.rotation.x; m.g.scale.setScalar(d.scale || 1); m.g.rotation.x = 0; snapshot(m.g, 260, 240, h * 0.5, Math.max(h * 0.62, (d.body === 'crawl' ? 1.25 : d.body === 'quad' ? 1.05 : 0.7) * (d.scale || 1)), cv, 0.6); m.g.scale.setScalar(sc); m.g.rotation.x = rx; m.g.visible = s; if (m.halo) m.halo.visible = hv; }
  const drops = DROPS[sel].map(([k, t, p]) => { const it = dropItem([k, t], 0), c = itemCard(it); c._tip = () => itemTip(it); return el('div', { className: 'dr' }, c, el('div', {}, el('strong', { textContent: ITEM_NAMES[k][t] }), el('span', { className: 'dim', textContent: KNAME[k] + (WKIND[k] ? ' (' + CLASSES[WKIND[k]].name + ')' : '') + ', Sv ' + TIER_LVL[t] })), el('em', { textContent: '%' + p })); });
  return ['Canavar defteri', el('div', { className: 'qbook' }, el('div', { className: 'qlist' }, ...keys.map(k => el('button', { type: 'button', className: 'qi' + (k === sel ? ' on' : ''), onclick: () => { mobSel = k; renderPanel(); } }, el('i', { className: MOBS[k].boss ? 'bad' : 'dim', textContent: MOBS[k].boss ? '★' : '' }), el('span', { textContent: MOBS[k].name }), el('small', { textContent: 'Sv ' + MOBS[k].lvl })))),
    el('div', { className: 'qd' }, el('div', { className: 'mobh' }, cv, el('div', {}, el('h3', { textContent: d.name }), el('p', { className: d.boss ? 'bad' : (d.hpm || 1) <= 0.75 ? 'gold' : '', textContent: traitOf(d) + (d.venom ? '. Zehirler' : '') + (d.shot ? '. Uzaktan vurur' : '') }), ...[['Seviye', d.lvl], ['Can', mobHp(d).toLocaleString('tr')], ['Vuruş', Math.round(mobAtk(d))], ['Tecrübe', mobXp(d).toLocaleString('tr')], ['Yeri', zone.name]].map(([a, b]) => el('p', { className: 'line' }, el('span', { textContent: a }), el('strong', { textContent: b }))))),
      el('h4', { textContent: 'Yalnızca bundan düşenler' }), el('div', { className: 'drops' }, ...drops), el('p', { className: 'dim', textContent: d.boss ? 'En az iki parça bırakır, hepsi High ya da Unique olur.' : 'Elit hâli kesin eşya bırakır. Eşyanın sınıfı (Low, Middle, High, Unique) düşerken belli olur.' }), el('div', { className: 'row' }, btn('Haritada işaretle', () => { setWp(zone.x, zone.z); log(zone.name + ' işaretlendi', 'good'); }))))];
}
PANELS.mobs = mobPanel;

// ---- evcil hayvan ----
const petBonus = () => P.pet && PETS[P.pet] ? PETS[P.pet].b : null;
function newPet(id) { const g = petModel(id); scene.add(g); return { id, g, pos: new V3(pl.pos.x + 1.5, pl.pos.y, pl.pos.z + 1.5), yaw: 0, walk: 0, y: 0, t: rand(0, 6), aim: null }; }
function dropPet(e) { if (!e) return; scene.remove(e.g); e.g.traverse(o => { if (o.material && ![ownBones, ownSkin].includes(o.material)) o.material.dispose(); }); }
function movePet(e, tx, ty, tz, dt, spd, stop) { // hedefe yürür ya da uçar, durunca bekler
  const D = PETS[e.id], dx = tx - e.pos.x, dz = tz - e.pos.z, d = Math.hypot(dx, dz); e.t += dt; let v = 0; if (d > 34) { e.pos.set(tx, ty, tz); } else if (d > stop) { v = Math.min(spd, (d - stop) * 6 + 1.2); e.pos.x += dx / d * v * dt; e.pos.z += dz / d * v * dt; const a = Math.atan2(dx, dz) - e.yaw; e.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 9); }
  const gy = groundY(e.pos.x, e.pos.z), want = D.fly ? (e.aim ? gy + 0.7 : Math.max(gy, ty) + 2 + Math.sin(e.t * 2) * 0.12) : gy; e.pos.y = D.fly ? lerp(e.pos.y, want, Math.min(1, dt * 5)) : gy; e.walk += v * dt * 3.4; e.g.position.copy(e.pos); e.g.rotation.y = e.yaw;
  const u = e.g.userData, sw = v > 0.3 ? Math.sin(e.walk) * 0.7 : 0; if (u.hawk) { const f = Math.sin(e.t * (v > 1 || e.aim ? 15 : 9)); u.hawk[0].rotation.z = -f * 0.6; u.hawk[1].rotation.z = f * 0.6; u.b.rotation.x = v > 4 ? 0.25 : 0; return d; }
  if (u.wings) { const f = Math.sin(e.t * 13); for (const w of u.wings) poseWing(w, 0.25 + f * 0.6, 0.1, f * 0.4); u.u.legs.forEach((l, i) => l.rotation.x = 0.7 + i * 0.05); } else { u.u.legs.forEach((l, i) => l.rotation.x = i === 0 || i === 3 ? sw : -sw); e.g.position.y += Math.abs(Math.sin(e.walk)) * 0.05 * (v > 0.3 ? 1 : 0); } u.u.head.rotation.x = v > 0.3 ? 0.1 : Math.sin(e.t * 1.4) * 0.12; u.u.head.rotation.y = v > 0.3 ? 0 : Math.sin(e.t * 0.7) * 0.4; return d;
}
let pet = null;
const petWants = l => !(l.item && P.inv.length >= BAG && !l.gold) && !(P.petNoLow && l.item && !l.item.rar && !l.gold) && !l.gone;
function updatePet(dt) {
  if ((pet && pet.id) !== (P.pet || undefined)) { dropPet(pet); pet = P.pet && PETS[P.pet] ? newPet(P.pet) : null; } if (!pet) return; const D = PETS[pet.id]; pet.g.visible = Math.hypot(pet.pos.x - pl.pos.x, pet.pos.z - pl.pos.z) < 60;
  if (pet.aim && (pet.aim.gone || !loots.includes(pet.aim) || !petWants(pet.aim))) pet.aim = null; if (!pet.aim && loots.length) { let bd = D.r; for (const l of loots) { const q = l.g.position, d = Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z); if (petWants(l) && d < bd) { bd = d; pet.aim = l; } } }
  if (pet.aim) { const q = pet.aim.g.position, d = movePet(pet, q.x, q.y, q.z, dt, D.spd, 0.3); if (d < 0.8) { takeLoot(pet.aim, PETS[pet.id].name); pet.aim = null; } } else { const a = pl.yaw + 0.9, x = pl.pos.x + Math.sin(a) * 1.9, z = pl.pos.z + Math.cos(a) * 1.9; movePet(pet, x, pl.pos.y, z, dt, Math.max(D.spd, pl.speed * 1.25 || 0), 0.5); }
}
let petShown = null;
PANELS.pet = () => {
  const have = id => P.pets.includes(id), sel = petShown || P.pet || 'dog', D = PETS[sel], cv = el('canvas', { width: 260, height: 220, className: 'mobcv' }), g = petModel(sel); if (g.userData.hawk) { g.userData.b.position.y = 0.3; } else if (g.userData.wings) g.userData.wings.forEach(w => poseWing(w, 0.35, 0.1)); snapshot(g, 260, 220, 0.38, 0.62, cv, 0.75); g.traverse(o => { if (o.material && ![ownBones, ownSkin].includes(o.material)) o.material.dispose(); });
  const quest = questById.dost, st = qState(quest);
  return ['Terbiyeci Umay', el('div', {}, npcQuest('pet'), el('div', { className: 'qbook' }, el('div', { className: 'qlist' }, ...Object.keys(PETS).map(id => el('button', { type: 'button', className: 'qi' + (id === sel ? ' on' : ''), onclick: () => { petShown = id; renderPanel(); } }, el('i', { className: 'good', textContent: P.pet === id ? '●' : have(id) ? '✓' : '' }), el('span', { textContent: PETS[id].name + ', ' + PETS[id].kind }), el('small', { textContent: 'Sv ' + PETS[id].lvl }))), el('label', {}, el('input', { type: 'checkbox', checked: !!P.petNoLow, onchange: e => { P.petNoLow = e.target.checked; save(); } }), ' Low eşyaları toplamasın')),
    el('div', { className: 'qd' }, el('div', { className: 'mobh' }, cv, el('div', {}, el('h3', { textContent: D.name }), el('p', { textContent: D.kind + '. ' + D.text }), el('p', { className: 'line' }, el('span', { textContent: 'Toplama uzaklığı' }), el('strong', { textContent: D.r + ' m' })), ...Object.entries(D.b).map(([k, v]) => el('p', { className: 'line' }, el('span', { textContent: k === 'gold' ? 'Altın bulma' : BONUS_TEXT[k] }), el('strong', { className: 'good', textContent: '+%' + v }))))),
      el('div', { className: 'row' }, have(sel) ? btn(P.pet === sel ? 'Dinlendir' : 'Yanına al', () => { P.pet = P.pet === sel ? null : sel; save(); renderPanel(); }, { className: 'main' }) : sel === 'dog' ? el('span', { className: 'dim', textContent: st === 'locked' ? '4. seviyede “Can dostu” görevi açılır.' : '“Can dostu” görevinin ödülü. G ile defterine bak.' }) : btn(D.price.toLocaleString('tr') + ' altın', () => { if (P.lvl >= D.lvl && spend(D.price)) { P.pets.push(sel); P.pet = sel; sfx('lvl'); log(D.name + ' artık senin', 'r2'); save(); renderPanel(); } }, { className: 'main', disabled: P.lvl < D.lvl || P.gold < D.price }), !have(sel) && P.lvl < D.lvl && sel !== 'dog' ? el('span', { className: 'bad', textContent: D.lvl + '. seviyede alabilirsin' }) : null))))];
};
