// Oyuncular arası takas ve pazar. Karşıdan gelen her eşya cleanItem'dan geçer.
const TRADE_MAX = 12, MK_MAX = 12, MK_TAX = 0.05, MK_TOP = 99999999;
function cleanItem(o) { // başka oyuncudan gelen eşyayı kurallara uydurur, uymuyorsa null
  if (o && typeof o === 'object' && o.slot === 'mat') return typeof o.kind === 'string' && Object.hasOwn(MATS, o.kind) ? stackOf(o.kind, clamp(num0(o.n) | 0, 1, 9999)) : null;
  if (!o || typeof o !== 'object' || !Object.hasOwn(SLOTS, o.slot)) return null; const w = o.slot === 'weapon', kind = w ? o.kind : o.slot; if (w && !Object.hasOwn(WKIND, kind)) return null; const n = (v, m) => clamp(num0(v) | 0, 0, m), tier = n(o.tier, TIERS - 1), rar = n(o.rar, 3), af = [], seen = {};
  for (const a of Array.isArray(o.af) ? o.af.slice(0, rar) : []) { if (!Array.isArray(a) || !Object.hasOwn(AFFIX, a[0]) || seen[a[0]]) continue; seen[a[0]] = 1; af.push([a[0], clamp(Math.round(num0(a[1])), 1, Math.max(1, Math.round(AFFIX[a[0]][3] * (1 + tier * 0.9))))]); }
  const it = { id: ++itemSeq, slot: o.slot, tier, rar, plus: JEWEL.includes(o.slot) ? (n(o.plus, 10) > JMAX ? jOld(n(o.plus, 10)) : n(o.plus, 10)) : n(o.plus, 10), kind, af }, reb = n(o.reb, REB_MAX); if (reb && rar > 1 && !JEWEL.includes(o.slot)) { it.reb = reb; it.plus = rebPlus(reb); } if (o.du !== undefined) it.du = clamp(num0(o.du), 0, 100); return it;
}
const packItem = it => it.slot === 'mat' ? { slot: 'mat', kind: it.kind, n: it.n } : { slot: it.slot, tier: it.tier, rar: it.rar, plus: it.plus, kind: it.kind, af: it.af, ...(it.reb ? { reb: it.reb } : {}), ...(it.du < 100 ? { du: Math.round(it.du) } : {}) };
const roomFor = n => P.inv.length + n <= BAG, bagN = l => l.filter(i => i.slot !== 'mat').length;
// Eşya ya da malzeme destesi: sahip miyiz, çıkar, koy
const hasIt = it => it.slot === 'mat' ? matGet(it.kind) >= it.n : P.inv.includes(it), takeIt = it => { if (it.slot === 'mat') matAdd(it.kind, -it.n); else P.inv = P.inv.filter(q => q !== it); }, putIt = it => { if (it.slot === 'mat') matAdd(it.kind, it.n); else P.inv.push(it); };

// ---- takas ----
// İki taraf da kilitler, sonra ikisi de onaylar. Teklif değişirse kilitler açılır; onay, görülen teklifin özetine bağlıdır.
let TR = null; // { r, mine: [eşya], gold, his: [], hgold, lock, hlock, ok, hok, sent }
const trSig = () => JSON.stringify([TR.mine.map(packItem), TR.gold]), trHis = () => JSON.stringify([TR.raw, TR.hgold]);
const trClose = why => { if (!TR) return; TR = null; if (why) log(why, 'bad'); if (panel === 'trade') closePanel(); };
function trAsk(r) { if (TR) return; if (!r.pos || r.pos.distanceTo(pl.pos) > 25) return log(r.n + ' uzakta. Takas için yan yana gelin', 'bad'); r.trAsk = performance.now(); netPost(r, { k: 'tq' }); log(r.n + ' oyuncusuna takas teklif ettin'); }
function trOpen(r) { TR = { r, mine: [], gold: 0, his: [], raw: [], hgold: 0, lock: false, hlock: false, ok: false, hok: null }; if (mode === 'panel') panel = null; openPanel('trade'); }
function trSend() { TR.lock = TR.ok = TR.hlock = false; TR.hok = null; netPost(TR.r, { k: 'to', i: TR.mine.map(packItem), g: TR.gold }); renderPanel(); }
function trTry() { // iki onay da geldiyse el değiştirir
  if (!TR || !TR.ok || TR.hok !== trSig()) return; const t = TR; if (P.gold < t.gold || t.mine.some(i => !hasIt(i)) || P.inv.length - bagN(t.mine) + bagN(t.his) > BAG) return trClose('Takas olmadı'); TR = null; t.mine.forEach(takeIt); P.gold += t.hgold - t.gold; t.his.forEach(putIt); sfx('gold'); save(); netFlush(true); log(t.r.n + ' ile takas tamam', 'good'); for (const i of t.his) log(itemName(i) + ' alındı', 'r' + i.rar); if (panel === 'trade') closePanel();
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
  const room = P.inv.length - bagN(t.mine) + bagN(t.his) <= BAG, side = (n, l, lk, body) => el('div', { className: 'tside' + (lk ? ' lk' : '') }, el('h4', { textContent: n + (lk ? ' (kilitledi)' : '') }), slot(l, body), n === 'Sen' ? el('label', {}, 'Altın ', gold) : el('p', { className: 'gold', textContent: t.hgold.toLocaleString('tr') + ' altın' }));
  return ['Takas: ' + t.r.n, el('div', {}, el('div', { className: 'store' }, side('Sen', t.mine, t.lock, pend ? null : i => { t.mine.splice(t.mine.indexOf(i), 1); trSend(); }), side(t.r.n, t.his, t.hlock)),
    el('p', { className: 'dim', textContent: !t.lock ? 'Çantandan eşya seç, altın yaz, sonra kilitle.' : !t.hlock ? t.r.n + ' henüz kilitlemedi.' : pend ? 'Karşı tarafın onayı bekleniyor…' : 'İki taraf da kilitledi. Son kez bak ve onayla.' }),
    el('div', { className: 'row' }, !t.lock ? btn('Teklifi kilitle', () => { TR.lock = true; netPost(t.r, { k: 'tl' }); renderPanel(); }, { className: 'main' }) : t.hlock ? btn('Takası onayla', () => { if (!TR || !TR.hlock) return; TR.ok = true; netPost(t.r, { k: 'tk', s: trHis() }); trTry(); if (TR) renderPanel(); }, { className: 'main', disabled: pend || !room }) : null, pend ? null : btn('Vazgeç', () => { netPost(t.r, { k: 'tx' }); trClose(); }), room ? null : el('span', { className: 'bad', textContent: 'Çantanda yer yok' })),
    el('h4', { textContent: 'Çantan' }), el('div', { className: 'grid wide' }, ...P.inv.map(i => { const c = itemCard(i, () => { if (pend || t.mine.includes(i) || t.mine.length >= TRADE_MAX) return; if (i.lock) return log('Kilitli eşya takas edilmez', 'bad'); t.mine.push(i); trSend(); }); if (t.mine.includes(i)) c.classList.add('fade'); return c; }), ...Object.keys(MATS).map(k => { const s = t.mine.find(i => i.kind === k && i.slot === 'mat'), left = matGet(k) - (s ? s.n : 0); return left > 0 ? itemCard(stackOf(k, left), () => { if (pend || !s && t.mine.length >= TRADE_MAX) return; const n = Math.min(shopQty, left); if (s) s.n += n; else t.mine.push(stackOf(k, n)); trSend(); }) : null; }).filter(Boolean)), qtyChips([1, 10, 100]))];
};
const closePanel1 = closePanel; closePanel = function () { if (panel === 'trade' && TR) { if (TR.ok) return log('Onay verildi, karşı taraf bekleniyor', 'bad'); netPost(TR.r, { k: 'tx' }); TR = null; } closePanel1(); };
const peerGone1 = peerGone; peerGone = function (r, q) { if (TR && TR.r === r) trClose('Takas dağıldı, ' + r.n + ' çıktı'); peerGone1(r, q); };

