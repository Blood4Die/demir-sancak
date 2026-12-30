// Oyuncular arası takas ve pazar. Karşıdan gelen her eşya cleanItem'dan geçer.
const TRADE_MAX = 12, MK_MAX = 10, MK_TAX = 0.05, MK_TOP = 99999999;
function cleanItem(o) { // başka oyuncudan gelen eşyayı kurallara uydurur, uymuyorsa null
  if (!o || typeof o !== 'object' || !Object.hasOwn(SLOTS, o.slot)) return null; const w = o.slot === 'weapon', kind = w ? o.kind : o.slot; if (w && !Object.hasOwn(WKIND, kind)) return null; const n = (v, m) => clamp(num0(v) | 0, 0, m), tier = n(o.tier, TIERS - 1), rar = n(o.rar, 3), af = [], seen = {};
  for (const a of Array.isArray(o.af) ? o.af.slice(0, rar) : []) { if (!Array.isArray(a) || !Object.hasOwn(AFFIX, a[0]) || seen[a[0]]) continue; seen[a[0]] = 1; af.push([a[0], clamp(Math.round(num0(a[1])), 1, Math.max(1, Math.round(AFFIX[a[0]][3] * (1 + tier * 0.9))))]); }
  return { id: ++itemSeq, slot: o.slot, tier, rar, plus: n(o.plus, 10), kind, af };
}
const packItem = it => ({ slot: it.slot, tier: it.tier, rar: it.rar, plus: it.plus, kind: it.kind, af: it.af });
const roomFor = n => P.inv.length + n <= BAG;

// ---- takas ----
// İki taraf da kilitler, sonra ikisi de onaylar. Teklif değişirse kilitler açılır; onay, görülen teklifin özetine bağlıdır.
let TR = null; // { r, mine: [eşya], gold, his: [], hgold, lock, hlock, ok, hok, sent }
const trSig = () => JSON.stringify([TR.mine.map(packItem), TR.gold]), trHis = () => JSON.stringify([TR.raw, TR.hgold]);
const trClose = why => { if (!TR) return; TR = null; if (why) log(why, 'bad'); if (panel === 'trade') closePanel(); };
function trAsk(r) { if (TR) return; if (!r.pos || r.pos.distanceTo(pl.pos) > 25) return log(r.n + ' uzakta. Takas için yan yana gelin', 'bad'); r.trAsk = performance.now(); netPost(r, { k: 'tq' }); log(r.n + ' oyuncusuna takas teklif ettin'); }
function trOpen(r) { TR = { r, mine: [], gold: 0, his: [], raw: [], hgold: 0, lock: false, hlock: false, ok: false, hok: null }; if (mode === 'panel') panel = null; openPanel('trade'); }
function trSend() { TR.lock = TR.ok = TR.hlock = false; TR.hok = null; netPost(TR.r, { k: 'to', i: TR.mine.map(packItem), g: TR.gold }); renderPanel(); }
function trTry() { // iki onay da geldiyse el değiştirir
  if (!TR || !TR.ok || TR.hok !== trSig()) return; const t = TR; if (P.gold < t.gold || t.mine.some(i => !P.inv.includes(i)) || P.inv.length - t.mine.length + t.his.length > BAG) return trClose('Takas olmadı'); TR = null; P.inv = P.inv.filter(i => !t.mine.includes(i)); P.gold += t.hgold - t.gold; P.inv.push(...t.his); sfx('gold'); save(); netFlush(true); log(t.r.n + ' ile takas tamam', 'good'); for (const i of t.his) log(itemName(i) + ' alındı', 'r' + i.rar); if (panel === 'trade') closePanel();
}
Object.assign(ON, {
  tq(r) { if (NET.muted.has(r.uid) || TR) return; r.trIn = performance.now(); log(r.n + ' takas istiyor. Kabul için T', 'r2'); sfx('gold'); if (panel === 'net') renderPanel(); },
  ta(r) { if (r.trAsk && performance.now() - r.trAsk < 40000 && !TR && !pl.dead) { r.trAsk = 0; trOpen(r); } },
  to(r, m) { if (!TR || TR.r !== r) return; const raw = Array.isArray(m.i) ? m.i.slice(0, TRADE_MAX) : [], his = raw.map(cleanItem); if (his.some(i => !i)) return; TR.raw = raw; TR.his = his; TR.hgold = clamp(Math.floor(num0(m.g)), 0, MK_TOP); TR.lock = TR.hlock = TR.ok = false; TR.hok = null; if (panel === 'trade') renderPanel(); },
  tl(r) { if (TR && TR.r === r) { TR.hlock = true; if (panel === 'trade') renderPanel(); } },
  tk(r, m) { if (TR && TR.r === r && TR.lock && TR.hlock && typeof m.s === 'string') { TR.hok = m.s; if (TR.hok !== trSig()) return trClose('Takas olmadı'); trTry(); if (panel === 'trade') renderPanel(); } },
  tx(r) { if (TR && TR.r === r) trClose(r.n + ' takastan vazgeçti'); },
  uq(r, m) { log(r.n + ', ' + str0(m.t, 40) + ' buldu!', 'r3'); },
});
function trAccept() { const r = [...NET.peers.values()].filter(q => q.trIn && performance.now() - q.trIn < 35000).sort((a, b) => b.trIn - a.trIn)[0]; if (!r) return log('Bekleyen takas isteği yok', 'bad'); r.trIn = 0; netPost(r, { k: 'ta' }); trOpen(r); }
PANELS.trade = () => {
  if (!TR) return ['Takas', el('p', { textContent: 'Takas kapandı.' })]; const t = TR, pend = t.ok, slot = (l, f) => el('div', { className: 'grid' }, ...Array.from({ length: TRADE_MAX }, (_, i) => itemCard(l[i], l[i] && f ? () => f(l[i]) : null)));
  const gold = el('input', { type: 'number', min: 0, max: P.gold, value: t.gold, className: 'gin', disabled: pend }); gold.setAttribute('aria-label', 'Verdiğin altın'); gold.onchange = () => { TR.gold = clamp(Math.floor(+gold.value || 0), 0, P.gold); trSend(); }; gold.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') gold.blur(); });
  const room = P.inv.length - t.mine.length + t.his.length <= BAG, side = (n, l, lk, body) => el('div', { className: 'tside' + (lk ? ' lk' : '') }, el('h4', { textContent: n + (lk ? ' (kilitledi)' : '') }), slot(l, body), n === 'Sen' ? el('label', {}, 'Altın ', gold) : el('p', { className: 'gold', textContent: t.hgold.toLocaleString('tr') + ' altın' }));
  return ['Takas: ' + t.r.n, el('div', {}, el('div', { className: 'store' }, side('Sen', t.mine, t.lock, pend ? null : i => { t.mine.splice(t.mine.indexOf(i), 1); trSend(); }), side(t.r.n, t.his, t.hlock)),
    el('p', { className: 'dim', textContent: !t.lock ? 'Çantandan eşya seç, altın yaz, sonra kilitle.' : !t.hlock ? t.r.n + ' henüz kilitlemedi.' : pend ? 'Karşı tarafın onayı bekleniyor…' : 'İki taraf da kilitledi. Son kez bak ve onayla.' }),
    el('div', { className: 'row' }, !t.lock ? btn('Teklifi kilitle', () => { TR.lock = true; netPost(t.r, { k: 'tl' }); renderPanel(); }, { className: 'main' }) : t.hlock ? btn('Takası onayla', () => { if (!TR || !TR.hlock) return; TR.ok = true; netPost(t.r, { k: 'tk', s: trHis() }); trTry(); if (TR) renderPanel(); }, { className: 'main', disabled: pend || !room }) : null, pend ? null : btn('Vazgeç', () => { netPost(t.r, { k: 'tx' }); trClose(); }), room ? null : el('span', { className: 'bad', textContent: 'Çantanda yer yok' })),
    el('h4', { textContent: 'Çantan' }), el('div', { className: 'grid wide' }, ...P.inv.map(i => { const c = itemCard(i, () => { if (pend || t.mine.includes(i) || t.mine.length >= TRADE_MAX) return; if (i.lock) return log('Kilitli eşya takas edilmez', 'bad'); t.mine.push(i); trSend(); }); if (t.mine.includes(i)) c.classList.add('fade'); return c; })))];
};
const closePanel1 = closePanel; closePanel = function () { if (panel === 'trade' && TR) { if (TR.ok) return log('Onay verildi, karşı taraf bekleniyor', 'bad'); netPost(TR.r, { k: 'tx' }); TR = null; } closePanel1(); };
const peerGone1 = peerGone; peerGone = function (r, q) { if (TR && TR.r === r) trClose('Takas dağıldı, ' + r.n + ' çıktı'); peerGone1(r, q); };

// ---- pazar: ilanlar veritabanında durur, satıcı çevrimdışıyken de satılır ----
// market/<ad>: { u satıcı, n adı, i eşya, p fiyat, t zaman, b alıcı, c alıcı teslim aldı, g satıcı parasını aldı }
let MK = { l: null, t: -1e9, busy: false, err: '' }, mkTab = 'al', mkSlot = '', mkMine = true, mkSort = 'yeni', mkPick = null, mkPrice = '';
async function mkLoad(force) {
  if (!NET.user || !NET.db || (!force && performance.now() - MK.t < 15000)) return; MK.t = performance.now(); try { const l = await NET.db.top('market', 't', 250); MK.l = l.map(q => { let it = null; try { it = cleanItem(JSON.parse(q.i)); } catch (e) { } return it && { key: q.uid, u: str0(q.u, 40), n: str0(q.n, 16), it, p: clamp(Math.floor(num0(q.p)), 1, MK_TOP), t: num0(q.t), b: q.b }; }).filter(Boolean); MK.err = ''; } catch (e) { MK.err = 'Pazara ulaşılamadı.'; } if (panel === 'market' && document.activeElement.tagName !== 'INPUT') renderPanel();
}
async function mkSettle() { // satılanların parası, alınıp teslim edilmemiş eşyalar
  if (!NET.user || !NET.db || !P || MK.set) return; MK.set = true; const me = NET.uid, db = NET.db, who = P;
  try {
    for (const q of await db.find('market', 'u', me)) if (q.b && !q.g) { await db.set('market/' + q.uid + '/g', true); if (P !== who) return; const net = Math.floor(num0(q.p) * (1 - MK_TAX)); P.gold += net; save(); let n = 'Eşya'; try { n = itemName(cleanItem(JSON.parse(q.i))); } catch (e) { } log('Pazarda satıldı: ' + n + ', +' + net.toLocaleString('tr') + ' altın', 'gold'); sfx('gold'); if (q.c) db.del('market/' + q.uid).catch(() => { }); }
    for (const q of await db.find('market', 'b', me)) if (!q.c) { if (!(P.mk || []).includes(q.uid)) { if (!roomFor(1) && P.store.length >= STORE) { log('Pazardan aldığın eşya için yer aç', 'bad'); continue; } const it = cleanItem(JSON.parse(q.i)); if (!it) continue; P.gold = Math.max(0, P.gold - num0(q.p)); P.mk = [...(P.mk || []).slice(-60), q.uid]; giveItem(it, true); save(); } await db.set('market/' + q.uid + '/c', true); if (q.g) db.del('market/' + q.uid).catch(() => { }); }
    netFlush(true);
  } catch (e) { } finally { MK.set = false; }
}
setInterval(() => { if (NET.on && mode !== 'menu') mkSettle(); }, 45000);
async function mkBuy(q) {
  if (MK.busy) return; if (P.gold < q.p) return log('Altının yetmiyor', 'bad'); if (!roomFor(1)) return log('Çantanda yer yok', 'bad'); MK.busy = true;
  try { await NET.db.set('market/' + q.key + '/b', NET.uid); P.gold -= q.p; P.mk = [...(P.mk || []).slice(-60), q.key]; giveItem(q.it, true); save(); netFlush(true); sfx('win'); await NET.db.set('market/' + q.key + '/c', true).catch(() => { }); } catch (e) { log('Bu ilan az önce kapandı', 'bad'); } MK.busy = false; mkLoad(true);
}
async function mkSell(it, price) {
  if (MK.busy || !P.inv.includes(it) || it.lock) return; price = clamp(Math.floor(price), 1, MK_TOP); if ((MK.l || []).filter(q => q.u === NET.uid && !q.b).length >= MK_MAX) return log('En çok ' + MK_MAX + ' ilanın olabilir', 'bad'); MK.busy = true; removeInv(it); mkPick = null; save();
  try { await NET.db.push('market', { u: NET.uid, n: P.name, i: JSON.stringify(packItem(it)), p: price, t: NET.db.now }); netFlush(true); log(itemName(it) + ' pazara kondu', 'good'); sfx('gold'); } catch (e) { P.inv.push(it); save(); log('İlan verilemedi, eşyan geri geldi', 'bad'); } MK.busy = false; mkPrice = ''; mkLoad(true);
}
async function mkTake(q) { if (MK.busy) return; if (!roomFor(1)) return log('Çantanda yer yok', 'bad'); MK.busy = true; try { await NET.db.del('market/' + q.key); P.inv.push(q.it); save(); netFlush(true); log(itemName(q.it) + ' geri alındı'); } catch (e) { log('Bu eşya satılmış. Paran birazdan gelir', 'good'); mkSettle(); } MK.busy = false; mkLoad(true); }
PANELS.market = () => {
  if (!NET.user) return ['Pazarcı Yusuf', el('p', { textContent: 'Pazar gerçek oyuncularla kurulur. Menüden hesabınla girersen alıp satabilirsin.' })]; mkLoad(); const tab = (k, n) => btn(n, () => { mkTab = k; mkPick = null; renderPanel(); }, { className: mkTab === k ? 'main' : '' }), mine = (MK.l || []).filter(q => q.u === NET.uid && !q.b), fmt = v => v.toLocaleString('tr') + ' altın';
  const head = el('div', { className: 'row tabs' }, tab('al', 'Satın al'), tab('sat', 'Eşya koy'), tab('ben', 'İlanlarım (' + mine.length + ')'), el('span', { className: 'gold', textContent: fmt(P.gold) }), btn('Yenile', () => { mkLoad(true); }));
  const row = (q, b) => { const c = itemCard(q.it); return el('div', { className: 'mkr' }, c, el('div', {}, el('strong', { className: 'r' + q.it.rar, textContent: itemName(q.it) }), el('span', { textContent: KNAME[q.it.kind] + ', Sv ' + TIER_LVL[q.it.tier] + ', ' + itemStats(q.it)[0] }), el('small', { className: 'dim', textContent: 'Satan: ' + q.n })), el('strong', { className: 'gold', textContent: fmt(q.p) }), b); }; let body;
  if (!MK.l) body = el('p', { textContent: MK.err || 'Yükleniyor…' });
  else if (mkTab === 'al') { let l = MK.l.filter(q => !q.b && q.u !== NET.uid && (!mkSlot || q.it.slot === mkSlot) && (!mkMine || q.it.slot !== 'weapon' || q.it.kind === cls().weapon)); if (mkSort === 'ucuz') l.sort((a, b) => a.p - b.p); if (mkSort === 'guc') l.sort((a, b) => b.it.tier - a.it.tier || b.it.rar - a.it.rar);
    body = el('div', {}, el('div', { className: 'chips' }, ...[['', 'Hepsi'], ...Object.entries(SLOTS)].map(([k, n]) => btn(n, () => { mkSlot = k; renderPanel(); }, { className: mkSlot === k ? 'on' : '' }))), el('div', { className: 'chips' }, ...[['yeni', 'En yeni'], ['ucuz', 'En ucuz'], ['guc', 'En güçlü']].map(([k, n]) => btn(n, () => { mkSort = k; renderPanel(); }, { className: mkSort === k ? 'on' : '' })), btn(mkMine ? 'Sınıfıma uygun' : 'Bütün sınıflar', () => { mkMine = !mkMine; renderPanel(); }, { className: mkMine ? 'on' : '' })), ...(l.length ? l.slice(0, 60).map(q => row(q, btn('Al', () => mkBuy(q), { className: 'main', disabled: MK.busy || P.gold < q.p }))) : [el('p', { className: 'dim', textContent: 'Bu süzgeçle ilan yok. İlk satıcı sen ol.' })])); }
  else if (mkTab === 'sat') { const it = mkPick && P.inv.includes(mkPick) ? mkPick : null, inp = el('input', { type: 'number', min: 1, max: MK_TOP, value: mkPrice, placeholder: 'Fiyat', className: 'gin' }), net = el('p', { className: 'dim' }), show = () => { const v = Math.floor(+inp.value || 0); mkPrice = inp.value; net.textContent = v > 0 ? 'Satılınca eline ' + fmt(Math.floor(v * (1 - MK_TAX))) + ' geçer (%5 pazar payı).' : it ? 'NPC buna ' + fmt(itemValue(it)) + ' veriyor.' : ''; }; inp.oninput = show; inp.setAttribute('aria-label', 'Fiyat'); inp.addEventListener('keydown', e => e.stopPropagation()); show();
    body = el('div', { className: 'cols' }, el('div', { className: 'grid' }, ...P.inv.map(q => { const c = itemCard(q, () => { if (q.lock) return log('Kilitli eşya satılmaz', 'bad'); mkPick = q; mkPrice = itemValue(q) * 3; renderPanel(); }); if (q === it) c.classList.add('sel'); return c; })), el('div', {}, it ? itemInfo(it) : el('p', { textContent: P.inv.length ? 'Satacağın eşyayı seç.' : 'Çantan boş.' }), it ? el('div', {}, el('label', {}, 'Fiyat ', inp), net, btn('Pazara koy', () => mkSell(it, +inp.value), { className: 'main', disabled: MK.busy })) : null)); }
  else body = el('div', {}, el('p', { className: 'dim', textContent: 'Oyunda olmasan da satılır, paran bir sonraki girişinde gelir.' }), ...mine.map(q => row(q, btn('Geri al', () => mkTake(q), { disabled: MK.busy }))));
  return ['Pazarcı Yusuf', el('div', {}, head, body)];
};
const netEnter1 = netEnter; netEnter = function () { netEnter1(); setTimeout(mkSettle, 2500); };
