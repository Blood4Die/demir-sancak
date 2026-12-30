// Demirci Baran'ın örsü (basma, takı birleştirme, Reverse) ve Simyacı Zühre'nin Kaos Çarkı.
// Sonuç, vuruş görüntüsü bitince tek adımda işlenir: yarıda kalan basma hiçbir şey harcamaz.
let AN = {};
function anReset() { AN = { tab: AN.tab || 'bas', ktab: AN.ktab || 'cark', it: null, sc: null, tr: false, lo: false, js: null, gem: null, busy: false, fx: '', msg: '', cls: '', reel: null }; }
anReset();
const anHas = it => it && (eqKeyOf(it) || P.inv.includes(it)), anItems = f => [...Object.values(P.eq).filter(i => i && f(i)), ...P.inv.filter(f).sort(byWorth)], fmtG = v => v.toLocaleString('tr') + ' altın';
const upNeed = it => it.rar === 3 ? ['bus'] : it.rar === 2 ? ['hus', 'bus'] : [it.rar ? 'mus' : 'lus'];
const upRate = (it, sc, tr) => Math.min(100, Math.round(UP_CHANCE[it.plus] * (sc === 'bus' ? BUS_MUL : 1) * (tr ? TRINA_MUL : 1) * 10) / 10);
function anRemove(it) { // yanan eşya; son silahı yanan elsiz kalmaz
  const k = eqKeyOf(it); removeInv(it); if (k) P.eq[k] = null;
  if (k === 'weapon' && !P.inv.some(q => q.slot === 'weapon' && q.kind === cls().weapon && P.lvl >= TIER_LVL[q.tier])) { P.eq.weapon = makeItem('weapon', 0, 0, 0, cls().weapon); return ' Baran sana eski bir silah verdi.'; } return '';
}
function anRun(job, ms = 1300) { // çekiç üç kez iner, sonra iş yapılır
  if (AN.busy) return; Object.assign(AN, { busy: true, fx: 'beat', msg: '', cls: '' }); const who = P; for (const t of [150, 570, 990]) setTimeout(() => sfx('anvil'), t); renderPanel();
  setTimeout(() => { AN.busy = false; AN.fx = ''; if (P !== who) return; job(); afterGear(); if (['smith', 'kaos'].includes(panel)) renderPanel(); }, ms);
}
const anSay = (ok, msg) => { AN.fx = ok ? 'win' : 'lose'; AN.cls = ok ? 'good' : 'bad'; AN.msg = msg; sfx(ok ? 'win' : 'fail'); };
const shout = (t, me) => { log(P.name + ', ' + t, 'r3'); if (NET.on) netAll({ k: 'up', t }); };

function doUp() {
  const { it, sc, tr, lo } = AN, cost = upCost(it), rate = upRate(it, sc, tr); if (!sc || it.lock && !lo && rate < 100) return;
  anRun(() => {
    if (!anHas(it) || !matGet(sc) || (tr && !matGet('trina')) || (lo && !matGet('logos')) || !spend(cost)) return anSay(false, 'Basma yapılamadı.');
    matAdd(sc, -1); if (tr) matAdd('trina', -1); if (lo) matAdd('logos', -1);
    if (rnd() * 100 < rate) { it.plus++; P.ct.plus = Math.max(P.ct.plus || 0, it.plus); checkAch(); anSay(true, itemName(it) + ' oldu!'); if (it.plus >= 7) shout(itemName(it) + ' bastı!'); }
    else if (lo) { const down = it.plus > 0 && rnd() < 0.5; if (down) it.plus--; anSay(false, 'Tutmadı. Logos eşyayı korudu' + (down ? ', ama +' + it.plus + ' oldu.' : '.')); }
    else { const n = itemName(it); anSay(false, n + ' yandı.' + anRemove(it)); AN.it = null; }
    if (!matGet(sc)) AN.sc = null; if (!matGet('trina')) AN.tr = false; if (!matGet('logos')) AN.lo = false; if (AN.it && (it.plus >= 10)) AN.it = it;
  });
}

// ---- takı birleştirme ----
const jKey = it => [it.kind, it.tier, it.rar, it.plus].join('-'), jCost = it => Math.round(120 * (it.tier + 1) * (it.tier + 1) * Math.pow(3, it.plus)), afSum = it => (it.af || []).reduce((a, [, v]) => a + v, 0);
function jSets() { const o = {}; for (const it of P.inv) if (isJ(it) && !it.lock && it.plus < JMAX) (o[jKey(it)] = o[jKey(it)] || []).push(it); return Object.values(o).map(l => l.sort((a, b) => afSum(b) - afSum(a))).sort((a, b) => (b.length >= 3) - (a.length >= 3) || byWorth(a[0], b[0])); }
function doJoin() {
  const key = AN.js; anRun(() => {
    const l = jSets().find(q => jKey(q[0]) === key), cost = l && jCost(l[0]); if (!l || l.length < 3 || !matGet('comp') || !spend(cost)) return anSay(false, 'Birleştirme yapılamadı.');
    matAdd('comp', -1); const [best] = l, two = l.slice(-2); P.inv = P.inv.filter(i => !two.includes(i)); best.plus++; P.ct.comp = (P.ct.comp || 0) + 1; checkAch(); anSay(true, itemName(best) + ' oldu!'); AN.js = jSets().some(q => jKey(q[0]) === key && q.length > 2) ? key : null; AN.made = best; if (best.plus === JMAX) shout(itemName(best) + ' yaptı!');
  });
}

// ---- Reverse ----
const revCost = it => 5000 * (it.tier + 1) * (it.rar - 1);
function doRev(k) { // rev: çevir, rstr: güçlendir, rest: eski hâline döndür
  const it = AN.it, tr = k === 'rstr' && AN.tr, cost = k === 'rest' ? 0 : revCost(it), rate = k === 'rstr' ? Math.min(100, rebRate(it.reb) * (tr ? TRINA_MUL : 1)) : 100;
  anRun(() => {
    if (!anHas(it) || !matGet(k) || (tr && !matGet('trina')) || !spend(cost)) return anSay(false, 'Yapılamadı.'); matAdd(k, -1); if (tr) matAdd('trina', -1);
    if (k === 'rev') { it.reb = REB_OF[it.plus]; anSay(true, itemName(it) + ' oldu!'); shout(itemName(it) + ' çevirdi!'); }
    else if (k === 'rest') { it.plus = rebPlus(it.reb); delete it.reb; anSay(true, itemName(it) + ' hâline döndü.'); }
    else if (rnd() * 100 < rate) { it.reb++; it.plus = rebPlus(it.reb); anSay(true, itemName(it) + ' oldu!'); if ([5, 11, 21, 30].includes(it.reb)) shout(itemName(it) + ' yaptı!'); }
    else { const t = rnd() < 0.25; if (t) matAdd('toz', 1); anSay(false, 'Tutmadı. Eşya sağlam, parşömen gitti.' + (t ? ' Geriye bir büyü tozu kaldı.' : '')); }
    P.ct.rebTop = Math.max(P.ct.rebTop || 0, it.reb || 0); checkAch(); if (!matGet('trina')) AN.tr = false;
  });
}

// ---- örs penceresi ----
function anSlot(k, on, fn, no) { const n = matGet(k), c = itemCard(stackOf(k, n || 1), fn && n && !AN.busy ? fn : null); return el('div', { className: 'anslot' + (on ? ' on' : '') + (n && !no ? '' : ' no') }, c, el('span', { textContent: n ? n + ' tane' : 'Yok' })); }
const anBox = (...kids) => el('div', { className: 'anvil ' + AN.fx }, ...kids), anMsg = () => el('p', { className: 'anmsg ' + AN.cls, textContent: AN.busy ? '' : AN.msg });
function anBig(it, t) { return el('div', { className: 'big' }, it ? itemCard(it, AN.busy ? null : () => { AN.it = null; renderPanel(); }) : el('div', { className: 'hole', textContent: t })); }
const anGrid = (l, empty) => l.length ? el('div', { className: 'grid' }, ...l.map(q => { const c = itemCard(q, () => { if (AN.busy) return; AN.it = q; AN.msg = AN.fx = ''; AN.sc = null; AN.tr = AN.lo = false; renderPanel(); }); if (AN.it === q) c.classList.add('sel'); return c; })) : el('p', { className: 'dim', textContent: empty });
function tabUp() {
  if (AN.it && (!anHas(AN.it) || isJ(AN.it) || AN.it.reb)) AN.it = null; const it = AN.it, full = it && it.plus >= 10; let side;
  if (!it || full) side = anBox(anBig(it, 'Eşya seç'), anMsg(), el('p', { className: 'dim', textContent: full ? 'Bu eşya son basamakta. Reverse sekmesinde çevirebilirsin.' : 'Silah ya da zırh seç. Parşömen eşyanın sınıfına uymalı, basamak yükseldikçe tutma şansı düşer.' }));
  else {
    const need = upNeed(it); if (!need.includes(AN.sc)) AN.sc = need.find(matGet) || null; const sc = AN.sc, rate = upRate(it, sc || need[0], AN.tr), cost = upCost(it), nx = { ...it, plus: it.plus + 1 }, safe = rate >= 100, lk = it.lock && !AN.lo && !safe;
    side = anBox(anBig(it), anMsg(), el('div', { className: 'anrow' }, ...need.map(k => anSlot(k, sc === k, () => { AN.sc = k; renderPanel(); })), anSlot('trina', AN.tr, () => { AN.tr = !AN.tr; if (AN.tr) AN.lo = false; renderPanel(); }), anSlot('logos', AN.lo, () => { AN.lo = !AN.lo; if (AN.lo) AN.tr = false; renderPanel(); })),
      el('p', { className: 'chance', textContent: '%' + num(rate) }), el('p', { textContent: '+' + nx.plus + ' olunca güç ' + itemPower(it) + ' yerine ' + itemPower(nx) + '.' }), el('p', { className: safe || AN.lo ? 'dim' : 'bad', textContent: safe ? 'Bu basma garanti.' : AN.lo ? 'Tutmazsa eşya kalır, bir basamak düşebilir.' : 'Tutmazsa eşya yanar!' }),
      btn(AN.busy ? 'Dövülüyor…' : 'Bas: ' + fmtG(cost), doUp, { className: 'main', disabled: AN.busy || !sc || P.gold < cost || lk }), !sc ? el('p', { className: 'bad', textContent: MATS[need[0]].name + ' gerekiyor. Haluk yan tarafta satıyor.' }) : lk ? el('p', { className: 'bad', textContent: 'Kilitli eşya yalnızca Logos ile basılır.' }) : null);
  }
  return el('div', { className: 'cols' }, anGrid(anItems(i => !isJ(i) && !i.reb), 'Basılacak eşyan yok.'), side);
}
function tabJoin() {
  const l = jSets(), s = l.find(q => jKey(q[0]) === AN.js), it = s && s[0], ok = s && s.length > 2, cost = it ? jCost(it) : 0, show = !it && AN.made && P.inv.includes(AN.made) ? AN.made : null;
  return el('div', { className: 'cols' }, el('div', {}, el('p', { className: 'dim', textContent: 'Türü, kademesi, sınıfı ve basamağı aynı üç takı birleşir. Kuşandıkların ve kilitliler sayılmaz.' }), ...(l.length ? l.map(q => { const c = itemCard(q[0]), b = el('button', { type: 'button', className: 'jset' + (AN.js === jKey(q[0]) ? ' on' : ''), onclick: () => { if (AN.busy) return; AN.js = jKey(q[0]); AN.msg = AN.fx = ''; AN.made = null; renderPanel(); } }, el('span', { className: 'r' + q[0].rar, textContent: itemName(q[0]) + ' (' + RARITY[q[0].rar].name + ')' }), el('em', { className: q.length > 2 ? 'good' : 'dim', textContent: Math.min(q.length, 99) + ' / 3' })); const im = el('img', { src: iconOf(q[0]), alt: '', className: 'thumb' }); b.prepend(im); b._tip = () => itemTip(q[0]); return b; }) : [el('p', { textContent: 'Çantanda takı yok. Canavarlardan düşer, Kuyumcu Nergis de satar.' })])),
    anBox(el('div', { className: 'anrow' }, ...[0, 1, 2].map(i => el('div', { className: 'big' }, s && s[i] ? itemCard(s[i]) : show && i === 1 ? itemCard(show) : el('div', { className: 'hole', textContent: i + 1 })))), anMsg(), anSlot('comp', !!it),
      it ? el('p', { textContent: 'Sonuç: ' + itemName({ ...it, plus: it.plus + 1 }) + ', güç ' + itemPower(it) + ' yerine ' + itemPower({ ...it, plus: it.plus + 1 }) + '. En iyi ek özellikli olan kalır.' }) : el('p', { className: 'dim', textContent: 'Soldan bir takı seç. Birleştirme hep tutar, en çok +3 olur.' }),
      it ? btn(AN.busy ? 'Birleşiyor…' : 'Birleştir: ' + fmtG(cost), doJoin, { className: 'main', disabled: AN.busy || !ok || !matGet('comp') || P.gold < cost }) : null, it && !matGet('comp') ? el('p', { className: 'bad', textContent: MATS.comp.name + ' gerekiyor.' }) : null));
}
function tabRev() {
  const can = i => !isJ(i) && i.rar > 1 && (i.reb || i.plus >= 7); if (AN.it && (!anHas(AN.it) || !can(AN.it))) AN.it = null; const it = AN.it; let side;
  if (!it) side = anBox(anBig(null, 'Eşya seç'), anMsg(), el('p', { className: 'dim', textContent: '+7 ve üstü High ya da Unique eşya Reverse’e çevrilir: +7 → Reverse +1, +8 → +5, +9 → +11, +10 → +21. Sonra +30’a kadar güçlenir ve üç temel özelliğini de artırır.' }));
  else { const r = it.reb, cost = revCost(it), pre = r ? { ...it, reb: r + 1 } : { ...it, reb: REB_OF[it.plus] }, k = r ? 'rstr' : 'rev', rate = r ? Math.min(100, rebRate(r) * (AN.tr ? TRINA_MUL : 1)) : 100, top = r >= REB_MAX;
    side = anBox(anBig(it), anMsg(), el('div', { className: 'anrow' }, anSlot(k, true), r && !top ? anSlot('trina', AN.tr, () => { AN.tr = !AN.tr; renderPanel(); }) : null, [1, 5, 11, 21].includes(r) ? anSlot('rest') : null),
      top ? el('p', { className: 'good', textContent: 'Reverse +30, bundan ötesi yok.' }) : el('p', { className: 'chance', textContent: '%' + num(rate) }), top ? null : el('p', { textContent: (r ? 'Reverse +' + pre.reb : 'Reverse +' + pre.reb + ' olur') + ': güç ' + itemPower(it) + ' → ' + itemPower(pre) + ', temel özellikler +' + rebStat(pre) }), top ? null : el('p', { className: 'dim', textContent: r ? 'Tutmazsa eşya yanmaz, parşömen gider.' : 'Çevirme hep tutar.' }),
      el('div', { className: 'anrow' }, top ? null : btn(AN.busy ? 'Dövülüyor…' : (r ? 'Güçlendir: ' : 'Çevir: ') + fmtG(cost), () => doRev(k), { className: 'main', disabled: AN.busy || !matGet(k) || P.gold < cost }), [1, 5, 11, 21].includes(r) ? btn('+' + rebPlus(r) + ' hâline döndür', () => doRev('rest'), { disabled: AN.busy || !matGet('rest') }) : null), !top && !matGet(k) ? el('p', { className: 'bad', textContent: MATS[k].name + ' gerekiyor.' }) : null); }
  return el('div', { className: 'cols' }, anGrid(anItems(can), 'Çevrilecek eşyan yok. High ya da Unique bir eşyayı +7 yap.'), side);
}
const anTabs = (key, l) => l.map(([k, n]) => btn(n, () => { if (AN.busy) return; AN[key] = k; AN.it = AN.js = AN.made = AN.gem = AN.reel = null; AN.msg = AN.fx = ''; renderPanel(); }, { className: AN[key] === k ? 'main' : '' }));
PANELS.smith = () => ['Demirci Baran', el('div', {}, el('div', { className: 'row tabs' }, ...anTabs('tab', [['bas', 'Basma'], ['taki', 'Takı birleştir'], ['rev', 'Reverse']]), el('span', { className: 'gold', textContent: fmtG(P.gold) }), btn('Parşömenci Haluk', () => { if (!AN.busy) { closePanel1st(); openPanel('scroll'); } })), { bas: tabUp, taki: tabJoin, rev: tabRev }[AN.tab]())];
const closePanel1st = () => { panel = null; hideTip(); };

// ---- Kaos Çarkı ----
const KAOS_T = { 1: [1, 2], 2: [3, 4], 3: [5, 6], 4: [6, 7] };
// [ağırlık, ad, üreten]. n: taşın kademesi
const kaosPool = n => { const t = () => pick(KAOS_T[n]), any = () => pick(['weapon', ...DEF_SLOTS]), W = () => rnd() < 0.7 ? cls().weapon : pick(Object.keys(WKIND)), g = (s, r, p = 0) => makeItem(s, t(), r, p, W()), sc = ['lus', 'mus', 'hus', 'hus'][n - 1]; return [
  [26, 'Middle eşya', () => g(any(), 1, rnd() < 0.3 ? 1 : 0)], [18, 'High eşya', () => g(any(), 2)], [16, 'Takı', () => g(pick(JEWEL), rnd() < 0.7 ? 1 : 2)], [18, MATS[sc].name, () => stackOf(sc, 3)], [7, MATS.comp.name, () => stackOf('comp', 2)],
  [3 + n, 'Unique eşya', () => g(any(), 3)], [2 + n * 0.5, 'Unique takı', () => g(pick(JEWEL), 3)], [2 + n, MATS.bus.name, () => stackOf('bus')], [3 + n * 0.5, MATS.trina.name, () => stackOf('trina')], ...(n > 2 ? [[4, MATS.rstr.name, () => stackOf('rstr', 2)], [1.5, MATS.rev.name, () => stackOf('rev')]] : [])]; };
function kaosRoll(n) { const l = kaosPool(n); return l[rollGrade(l.map(e => e[0]))][2](); }
function doSpin() {
  const k = AN.gem, n = MATS[k].gem; if (AN.busy || !matGet(k)) return; if (P.inv.length >= BAG) return log('Çantanda yer aç', 'bad'); const win = kaosRoll(n), strip = Array.from({ length: 34 }, () => kaosRoll(n)); strip[29] = win; Object.assign(AN, { busy: true, msg: '', fx: '', reel: { strip, x0: 0, t: performance.now() } }); const who = P; renderPanel();
  for (let i = 0; i < 12; i++) setTimeout(() => sfx('hit'), 60 + i * i * 17);
  setTimeout(() => { AN.busy = false; if (P !== who) return; if (!matGet(k) || (win.slot !== 'mat' && P.inv.length >= BAG)) { AN.reel = null; return anSay(false, 'Çark boşa döndü, taşın duruyor.'); } matAdd(k, -1); putIt(win); P.ct.kaos = (P.ct.kaos || 0) + 1; checkAch(); anSay(true, itemName(win) + (win.slot === 'mat' ? '' : ' (' + RARITY[win.rar].name + ')')); if (win.rar === 3 && win.slot !== 'mat') { bump('uniq'); shout('Kaos Çarkı’ndan ' + itemName(win) + ' çıkardı!'); } if (!matGet(k)) AN.gem = null; save(); if (panel === 'kaos') renderPanel(); }, 2700);
}
function tabSpin() {
  const gs = Object.keys(MATS).filter(k => MATS[k].gem); if (AN.gem && !matGet(AN.gem)) AN.gem = null; if (!AN.gem && !AN.reel) AN.gem = [...gs].reverse().find(matGet) || null; const k = AN.gem, reel = el('div', { className: 'reel' });
  if (AN.reel) { const s = el('div', {}, ...AN.reel.strip.map(i => itemCard(i))), W = 70, end = -(29 * W + 32), t0 = AN.reel.t, go = () => { const t = Math.min(1, (performance.now() - t0) / 2500); s.style.transform = `translateX(${(-32 + (end + 32) * (1 - Math.pow(1 - t, 3.2))).toFixed(1)}px)`; if (t < 1 && s.isConnected || !go.on) { go.on = 1; requestAnimationFrame(go); } }; reel.append(s); s.style.transform = `translateX(${AN.busy ? -32 : end}px)`; if (AN.busy) go(); }
  const pool = k && kaosPool(MATS[k].gem), sum = pool && pool.reduce((a, e) => a + e[0], 0);
  return el('div', { className: 'cols' }, anBox(el('div', { className: 'anrow' }, ...gs.map(g => anSlot(g, k === g, () => { AN.gem = g; AN.reel = null; AN.msg = AN.fx = ''; renderPanel(); }))), reel, anMsg(), btn(AN.busy ? 'Dönüyor…' : 'Taşı kır', doSpin, { className: 'main', disabled: AN.busy || !k })),
    el('div', {}, el('h4', { textContent: k ? MATS[k].name + ' içinden çıkabilenler' : 'Kaos Taşı' }), ...(pool ? pool.map(e => el('p', { className: 'line' }, el('span', { textContent: e[1] }), el('strong', { textContent: '%' + num(e[0] / sum * 100) }))) : [el('p', { className: 'dim', textContent: 'Taşın yok. Bütün canavarlardan az ihtimalle, boss’lardan kesin düşer. Pazarda da bulabilirsin.' })])));
}
const tozOf = it => (isJ(it) ? 1 + it.plus * 2 : it.rar) * (it.tier > 4 ? 2 : 1);
function tabBreak() {
  const can = i => i.rar > 0 && !i.lock && !eqKeyOf(i); if (AN.it && (!P.inv.includes(AN.it) || !can(AN.it))) AN.it = null; const it = AN.it;
  return el('div', { className: 'cols' }, anGrid(P.inv.filter(can).sort(byWorth), 'Parçalanacak eşyan yok. Middle ve üstü olmalı.'), anBox(anBig(it, 'Eşya seç'), anMsg(), el('p', { textContent: it ? tozOf(it) + ' büyü tozu verir.' : 'Parçalanan eşya geri gelmez.' }),
    it ? btn('Parçala', () => { const n = tozOf(it); anRun(() => { if (!P.inv.includes(it)) return; removeInv(it); matAdd('toz', n); AN.it = null; let x = ''; if (rnd() < 0.12) { const k = upNeed(it)[0]; matAdd(k, 1); x = ' ve bir ' + MATS[k].name; } anSay(true, n + ' büyü tozu' + x + ' çıktı.'); }, 900); }, { className: 'main', disabled: AN.busy }) : null, anSlot('toz')));
}
const turnCost = it => [isJ(it) ? 3 : 2 + it.rar * 2, Math.round(TIER_PRICE[it.tier] * (it.rar + 1) * 0.5)];
function tabTurn() {
  const can = i => (i.slot === 'weapon' || isJ(i)) && i.rar > 0 && !i.lock && !eqKeyOf(i); if (AN.it && (!P.inv.includes(AN.it) || !can(AN.it))) AN.it = null; const it = AN.it, [toz, cost] = it ? turnCost(it) : [0, 0], kinds = it ? (it.slot === 'weapon' ? Object.keys(WKIND) : JEWEL).filter(k => k !== it.kind) : [];
  const go = k => anRun(() => { if (!P.inv.includes(it) || matGet('toz') < toz || !spend(cost)) return; matAdd('toz', -toz); it.kind = k; if (it.slot !== 'weapon') it.slot = k; anSay(true, itemName(it) + ' oldu!'); }, 900);
  return el('div', { className: 'cols' }, anGrid(P.inv.filter(can).sort(byWorth), 'Çevrilecek silahın ya da takın yok. Middle ve üstü olmalı.'), anBox(anBig(it, 'Eşya seç'), anMsg(), el('p', { textContent: it ? toz + ' büyü tozu ve ' + fmtG(cost) + ' ister. Basamağı, sınıfı ve ek özellikleri aynı kalır.' : 'Başka sınıfın silahını kendi silahına, bir takıyı başka takıya çevirir.' }), it ? el('div', { className: 'anrow' }, ...kinds.map(k => { const q = { ...it, kind: k, slot: it.slot === 'weapon' ? 'weapon' : k }, b = btn(KNAME[k], () => go(k), { className: k === cls().weapon ? 'main' : '', disabled: AN.busy || matGet('toz') < toz || P.gold < cost }); b._tip = () => itemInfo(q); return b; })) : null, anSlot('toz')));
}
const TOZ = [['mus', 1, 1], ['hus', 1, 3], ['trina', 1, 12], ['bus', 1, 16], ['rstr', 1, 5]];
const tabSwap = () => el('div', { className: 'shop' }, ...TOZ.map(([k, n, c]) => el('div', { className: 'buy' }, itemCard2(k), el('div', {}, el('strong', { textContent: MATS[k].name }), el('span', { textContent: 'Sende ' + matGet(k) + ' tane' })), btn(c + ' toz', () => { if (matGet('toz') < c) return; matAdd('toz', -c); matAdd(k, n); sfx('gold'); save(); renderPanel(); }, { disabled: matGet('toz') < c }))));
const itemCard2 = k => { const c = itemCard(stackOf(k)); c.style.width = '46px'; return c; };
PANELS.kaos = () => ['Simyacı Zühre', el('div', {}, el('div', { className: 'row tabs' }, ...anTabs('ktab', [['cark', 'Kaos Çarkı'], ['parca', 'Parçala'], ['cevir', 'Çevir'], ['toz', 'Toz takası']]), el('span', { className: 'gold', textContent: fmtG(P.gold) }), el('span', { className: 'dim', textContent: matGet('toz') + ' büyü tozu' })), { cark: tabSpin, parca: tabBreak, cevir: tabTurn, toz: tabSwap }[AN.ktab]())];

// ---- kasabadaki çark ve örs ışığı ----
const kaosWheel = (() => {
  const n = npcs.find(e => e.id === 'kaos'); if (!n) return null; const g = new THREE.Group(), x = n.x + 2.3, z = n.z + 0.4; g.position.set(x, groundY(x, z), z); const base = add(g, cached('kaosdip', () => [P_(cyl(0.9, 1.1, 0.35, 8), 0x5a5560, K.rock, [0, 0.17, 0]), P_(cyl(0.45, 0.7, 0.6, 8), 0x3a3048, K.rock, [0, 0.6, 0]), P_(torus(0.95, 0.05, 6.2832, 24), GOLD, K.metal, [0, 0.36, 0], [1.57, 0, 0]), ...[0, 1, 2, 3].map(i => { const a = i * 1.571 + 0.78; return P_(horn([[Math.cos(a) * 0.6, 0.3, Math.sin(a) * 0.6], [Math.cos(a) * 0.95, 1.1, Math.sin(a) * 0.95], [Math.cos(a) * 0.75, 2.1, Math.sin(a) * 0.75]], 0.09, tip(0.1), 14), 0x2e2638, K.metal); })]), multi());
  const w = new THREE.Group(); w.position.y = 1.75; g.add(w); const R = [0.62, 0.78].map((r, i) => add(w, cached('kaoshalka' + i, () => [P_(torus(r, 0.035, 6.2832, 34), GOLD, K.metal), ...[0, 1, 2, 3].map(k => gem([0x4ae05a, 0x3a8cff, 0xff3a3a, 0xb04aff][k], 0.09, [Math.cos(k * 1.571) * r, Math.sin(k * 1.571) * r, 0]))]), multi(), 0, 0, 0, false)), c = add(w, new THREE.IcosahedronGeometry(0.27, 0), glowMat(0xd8a0ff), 0, 0, 0, false), gl = glow(0xb04aff, 2.4, 0.55); w.add(gl); scene.add(g); solidCircle(x, z, 0.95, 2); return { w, R, c, x, z };
})();
const updateWorldAn = updateWorld; updateWorld = function (t, p, dt) { updateWorldAn(t, p, dt); const s = AN.busy && AN.reel ? 7 : 1; if (!kaosWheel || Math.hypot(p.x - kaosWheel.x, p.z - kaosWheel.z) > 70) return; kaosWheel.R[0].rotation.x += dt * 0.9 * s; kaosWheel.R[0].rotation.y += dt * 0.5 * s; kaosWheel.R[1].rotation.y -= dt * 0.8 * s; kaosWheel.R[1].rotation.z += dt * 0.6 * s; kaosWheel.c.rotation.y += dt * 2 * s; };
