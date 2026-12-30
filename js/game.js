// Oyuncu, dövüş, yetenekler, girdi, ana döngü.
const SAVE_KEY = 'demir-sancak-kayit-1';
let P = null;                 // kaydedilen karakter
let mode = 'menu';            // menu | play | pause | panel | dead
const pl = { pos: new V3(0, 0, 0), vy: 0, yaw: Math.PI, pitch: 0, hp: 1, mp: 1, cds: Array(7).fill(0), buffs: {}, townCd: 0, vx: 0, vz: 0, target: null, auto: false, potCd: 0, atkCd: 0, swing: 0, combat: 0, skm: 1, gcd: 0, queue: null, dash: null, dead: false, bob: 0, shake: 0, onGround: true };
const keys = {}; let firing = false, dragLook = false, time = 0, last = 0;
const timers = []; const after = (t, fn) => { const k = pl.skm, tap = NET.tap; timers.push({ t, fn() { const o = pl.skm, q = NET.tap; pl.skm = k; NET.tap = tap; fn(); pl.skm = o; NET.tap = q; } }); }; // gecikmeli vuruş, yeteneğin seviyesini hatırlar

// ---- ses ----
let AC = null, muted = false;
function sfx(k) {
  if (muted) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const T = AC.currentTime, S = { swing: ['n', 900, 300, .12, .1], hit: ['n', 500, 120, .13, .3], crit: ['n', 900, 100, .2, .4], bow: ['triangle', 420, 120, .12, .2], cast: ['sine', 300, 720, .2, .12], boom: ['n', 260, 40, .5, .5], hurt: ['sawtooth', 170, 70, .18, .16], gold: ['triangle', 900, 1500, .12, .12], heal: ['sine', 440, 880, .4, .14], lvl: ['triangle', 392, 1175, .8, .2], fail: ['sawtooth', 300, 50, .7, .2], win: ['triangle', 523, 1568, .5, .2], anvil: ['square', 1400, 1100, .12, .06] }[k];
    const [type, f0, f1, d, v] = S, g = AC.createGain(); g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(0.001, T + d); g.connect(AC.destination);
    let src;
    if (type === 'n') {
      const b = AC.createBuffer(1, AC.sampleRate * d, AC.sampleRate), a = b.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = rnd() * 2 - 1;
      src = AC.createBufferSource(); src.buffer = b; const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(f0 * 3, T); f.frequency.exponentialRampToValueAtTime(f1, T + d); src.connect(f); f.connect(g);
    } else { src = AC.createOscillator(); src.type = type; src.frequency.setValueAtTime(f0, T); src.frequency.exponentialRampToValueAtTime(f1, T + d); src.connect(g); }
    src.start(T); src.stop(T + d);
  } catch (e) { /* ses yoksa oyun sürer */ }
}

// ---- karakter ----
const cls = () => CLASSES[P.cls];
// Eşya özellikleri, takım bonusu ve pasif yeteneklerin toplamı
function setCounts() { const n = {}; for (const s of DEF_SLOTS) { const k = setOf(P.eq[s]); if (k) n[k] = (n[k] || 0) + 1; } return n; }
function bonus() {
  const b = { guc: 0, can: 0, dex: 0, zeka: 0, mana: 0, crit: 0, leech: 0, red: 0, spd: 0, gold: 0, atk: 0, hp: 0, mp: 0, skill: 0 }, put = (o, k = 1) => { for (const q in o) b[q] += o[q] * k; };
  for (const s in P.eq) if (P.eq[s] && P.eq[s].af) { for (const [k, v] of P.eq[s].af) b[k] += v; const r = rebStat(P.eq[s]); for (const k in STATS) b[k] += r; }
  const n = setCounts(); for (const k in n) for (const [c, o] of SET_BONUS) if (n[k] >= c) put(o);
  for (const p of PASSIVES[P.cls]) if (P.pv[p.id]) put(p.b, P.pv[p.id]); const pb = petBonus(); if (pb) put(pb); return b;
}
function stats() {
  const B = bonus(), sum = {}; for (const k in P.eq) { const it = P.eq[k]; if (it) sum[it.slot] = (sum[it.slot] || 0) + itemPower(it) * (canWear(it) ? 1 : 0.3); } // statı yetmeyen eşya güçsüz kalır
  const pw = s => Math.round(sum[s] || 0), S = {}; for (const k in STATS) S[k] = P.st[k] + B[k];
  const main = ST_MAIN[P.cls], hit = P.cls === 'buyucu' ? S.guc * 0.4 : S[main] * 1.6 + S[main === 'dex' ? 'guc' : 'dex'] * 0.4, mind = { buyucu: 0.028, rahip: 0.018 }[P.cls] || 0.006; let def = Math.floor(P.lvl / 2) + Math.round(S.dex * 0.4) + pw('ear') + pw('belt'), hp = (85 + P.lvl * 14) * cls().hpMul + (P.st.can + B.can) * 9;
  for (const s of DEF_SLOTS) def += pw(s); for (const s in HP_MUL) hp += pw(s) * HP_MUL[s];
  return {
    atk: Math.round(((P.eq.weapon ? pw('weapon') : 4) + pw('ring') + P.lvl * 1.3 + hit) * (1 + B.atk / 100)), def, hp: Math.round(hp * (1 + B.hp / 100)),
    mp: Math.round((cls().mp + P.lvl * 6 + S.mana * 12 + S.zeka * 4 + pw('ring') * 3) * (1 + B.mp / 100)), leech: B.leech, red: Math.min(50, B.red), spd: B.spd, gold: B.gold,
    crit: Math.min(75, 6 + pw('ring') / 2 + B.crit) + (pl.buffs.focus ? 35 : 0), skill: (1 + S.zeka * mind + (P.cls === 'buyucu' ? S.mana * 0.01 : 0) + pw('neck') * 0.01) * (1 + B.skill / 100) * pl.skm,
  };
}
// Malzeme sayacı. Logos kutsaması eskiden beri P.scroll'da durur
const matGet = k => k === 'logos' ? P.scroll : P.mat[k] || 0;
function matAdd(k, n = 1) { const v = Math.max(0, matGet(k) + n); if (k === 'logos') P.scroll = v; else if (v) P.mat[k] = v; else delete P.mat[k]; }
// Yıpranma: silah vurdukça, zırh vuruldukça eskir. Sıfırda yarı güçle çalışır, satıcılar tamir eder
function wear(it, n) { if (!it) return; const a = it.du === undefined ? 100 : it.du, b = it.du = Math.max(0, a - n); if (a > 15 && b <= 15) log(itemName(it) + ' yıprandı. Silahçı Kaya ya da Zırhçı Elif tamir eder', 'bad'); if (a > 0 && !b) log(itemName(it) + ' kırıldı, yarı güçle çalışıyor', 'bad'); }
const mit = s => { const k = 60 + 9 * P.lvl; return k / (k + s.def * 1.4); }; // savunmanın geçirdiği hasar oranı
// Yetenek seviyesi: açılınca 1, puan verdikçe 10'a kadar
const skDef = id => SKILLS[P.cls].find(s => s.id === id), skRank = id => { const s = skDef(id); return !s || P.lvl < s.lvl ? 0 : 1 + (P.sk[id] || 0); };
const skTotal = () => P.lvl - 1 + Math.max(0, P.lvl - 30), skFree = () => skTotal() - Object.values(P.sk).reduce((a, b) => a + b, 0) - Object.values(P.pv).reduce((a, b) => a + b, 0);
const skMul = r => 1 + SK_DMG * Math.max(0, r - 1), cdMax = i => { const s = SKILLS[P.cls][i]; return s.cd * (1 - SK_CD * Math.max(0, skRank(s.id) - 1)); };
const BAR_N = 8, BAR_P = 3;
function newChar(name, c, nation) {
  P = normalize({ name, cls: c, nation, lvl: 1, xp: 0, gold: 40, pts: 0, st: { guc: 0, can: 0, dex: 0, zeka: 0, mana: 0 }, inv: [], eq: {}, hpPot: 5, mpPot: 5, scroll: 0, mat: {}, v: 7, q: { silah: [0] }, qd: {}, track: 'silah', honor: 0, kills: 0 });
}
// Bekleyen puanları sınıfın önerilen dağılımına göre harcar: her puan en geride kalan stata
function statAuto(p) { const m = ST_MIX[p.cls]; while (p.pts > 0) { const k = Object.keys(m).sort((a, b) => (p.st[a] + 0.5) / m[a] - (p.st[b] + 0.5) / m[b])[0]; p.st[k]++; p.pts--; } }
const statSpent = () => Object.values(P.st).reduce((a, b) => a + b, 0), statCost = () => P.stFree ? P.lvl * 200 : 0; // ilk sıfırlama bedava
function statReset() { const c = statCost(); if (!statSpent() || !spend(c)) return; P.stFree = 1; P.pts += statSpent(); for (const k in P.st) P.st[k] = 0; sfx('heal'); afterGear(); renderPanel(); }
// Eski kayıtlara yeni yuvaları ve skill bar'ı ekler
function normalize(p) {
  for (const s in EQ) p.eq[s] = p.eq[s] || null; p.mat = p.mat || {}; for (const k in p.mat) if (!Object.hasOwn(MATS, k) || !(p.mat[k] > 0)) delete p.mat[k];
  if (!(p.v >= 6)) { p.v = 6; for (const l of [p.inv, p.store || [], Object.values(p.eq)]) for (const it of l) if (it && isJ(it)) it.plus = jOld(it.plus); Object.assign(p.mat, { lus: 10, mus: p.lvl > 11 ? 8 : 2, comp: 3 }, p.lvl > 26 ? { hus: 6 } : {}, p.lvl > 44 ? { bus: 1, trina: 1 } : {}); } // eski kayıt: takı basamakları çevrilir, ilk parşömenler hediye
  p.st = p.st || {}; for (const k in STATS) p.st[k] = Math.max(0, p.st[k] | 0);
  if (p.v < 7) { // beş stata geçiş: puanlar sınıfa göre yeniden dağıtılır, okçunun STR'si DEX, büyücününki MP olur
    p.v = 7; p.pts = (p.pts | 0) + Object.values(p.st).reduce((a, b) => a + b, 0); for (const k in p.st) p.st[k] = 0; statAuto(p); p.stNew = 1; const to = { okcu: 'dex', buyucu: 'mana' }[p.cls]; if (to) for (const l of [p.inv, p.store || [], Object.values(p.eq)]) for (const it of l) if (it && it.af && !it.af.some(a => a[0] === to)) for (const a of it.af) if (a[0] === 'guc') a[0] = to;
  }
  const ok = k => !k || ACTIONS[k] || SKILLS[p.cls].some(s => s.id === k);
  if (!Array.isArray(p.bar) || p.bar.length !== BAR_N * BAR_P || !p.bar.every(ok)) { const k = SKILLS[p.cls].map(s => s.id), b = [...k.slice(0, 6), 'hp', 'mp', k[6], 'town', 'roll']; p.bar = [...b, ...Array(BAR_N * BAR_P - b.length).fill(null)]; }
  if (!p.q) { p.q = {}; p.qd = p.lvl > 1 || p.eq.weapon ? { silah: 1, zirh: 1, kusan: 1 } : {}; if (!p.eq.weapon) p.q.silah = [0]; } p.qd = p.qd || {}; for (const k in p.q) if (!questById[k]) delete p.q[k]; p.pets = p.pets || []; p.lvl = clamp(p.lvl | 0, 1, MAX_LVL); p.maps = p.maps || {}; if (!Object.hasOwn(MAPS, p.map || '') || !canEnter(MAPS[p.map], p.nation)) p.map = 'maradon';
  p.page = p.page || 0; p.sk = p.sk || {}; p.pv = p.pv || {}; p.store = p.store || []; p.disc = p.disc || {}; p.ct = p.ct || {}; p.ach = p.ach || {}; if (p.wings && !p.ct.evren) p.ct.evren = 1; for (const l of [p.inv, p.store, Object.values(p.eq)]) for (const it of l) if (it && !it.af) it.af = rollAffixes(it.slot, it.tier, it.rar); return p;
}
const saveKey = () => SAVE_KEY + (NET.user ? '-' + NET.user.uid : ''); let saveMem = {}; // hesaplı oyuncunun kaydı ayrı durur ve buluta gider
function save() { if (!P) return; P.ts = Date.now(); const s = saveMem[saveKey()] = JSON.stringify(P); if (NET.user) NET.dirty = true; try { localStorage.setItem(saveKey(), s); } catch (e) { } }
function loadSave(key = saveKey()) { let raw = saveMem[key]; if (!raw) try { raw = localStorage.getItem(key); } catch (e) { } try { const s = JSON.parse(raw); return s && CLASSES[s.cls] && NATIONS[s.nation] ? normalize(s) : null; } catch (e) { return null; } }

const REB_LVL = 10, rebNeed = () => Math.round(xpNeed(MAX_LVL) * (1.5 + (P.reb || 0) * 0.75)); // son seviyeden sonra: rebirth
function rebirth() { if (P.lvl < MAX_LVL || P.xp < rebNeed() || (P.reb || 0) >= REB_LVL) return; P.xp = 0; P.reb = (P.reb || 0) + 1; P.pts += 5; sfx('lvl'); ring(pl.pos, 7, 0x5cf0c0, 1.2); banner('Rebirth ' + P.reb, '5 stat puanı kazandın (C)'); if (NET.on) netAll({ k: 'up', t: 'Rebirth ' + P.reb + ' oldu' }); save(); renderPanel(); }
function gainXp(n) {
  if (P.lvl >= MAX_LVL) { if (P.reb >= REB_LVL) return; const was = P.xp; P.xp = Math.min(rebNeed(), P.xp + n); if (was < P.xp && P.xp >= rebNeed()) { banner('Rebirth hazır', 'Karakter penceresinden (C) yeniden doğ'); sfx('lvl'); } return; }
  P.xp += n;
  while (P.lvl < MAX_LVL && P.xp >= xpNeed(P.lvl)) {
    P.xp -= xpNeed(P.lvl); P.lvl++; P.pts += 3; const s = stats(); pl.hp = s.hp; pl.mp = s.mp;
    sfx('lvl'); ring(pl.pos, 5, 0xffd46a, 0.9); banner('Seviye ' + P.lvl, (P.lvl > 30 ? '2 yetenek' : '1 yetenek') + ' ve 3 stat puanı kazandın (K, C)');
    const sk = SKILLS[P.cls].find(q => q.lvl === P.lvl); if (sk) { log('Yeni yetenek açıldı: ' + sk.name + ' (K)', 'good'); const e = P.bar.indexOf(null); if (!P.bar.includes(sk.id) && e >= 0) { P.bar[e] = sk.id; buildBar(); } } const nq = QUESTS.filter(q => q.lvl === P.lvl && !q.repeat && qState(q) === 'new').length; if (nq) log(nq + ' yeni görev açıldı (G)', 'good');
  }
  if (P.lvl >= MAX_LVL) P.xp = 0;
}
function giveItem(it, bought) { // bought: pazardan alındı, bulunmadı
  if (P.inv.length >= BAG && P.store.length < STORE) { P.store.push(it); log('Çanta dolu, ' + itemName(it) + ' depoya gitti', 'r' + it.rar); return; }
  if (P.inv.length >= BAG) { P.gold += itemValue(it); log('Çanta dolu, ' + itemName(it) + ' satıldı: ' + itemValue(it) + ' altın', 'bad'); return; }
  P.inv.push(it); log(itemName(it) + (it.rar ? ' (' + RARITY[it.rar].name + ')' : '') + (bought ? ' alındı' : ' bulundu'), 'r' + it.rar); if (it.rar === 3 && !bought) { banner(itemName(it), 'Unique eşya buldun!'); sfx('lvl'); bump('uniq'); if (NET.on) netAll({ k: 'uq', t: itemName(it) }); }
}

// ---- dövüş ----
function hitMob(m, dmg, o = {}) {
  if (m.dead || (m.fly && !o.air)) return; // havadakine yakın dövüş ulaşmaz
  const s = stats(), crit = !o.noCrit && rnd() * 100 < s.crit;
  dmg = Math.max(1, Math.round(dmg * rand(0.88, 1.12) * (crit ? 1.8 : 1) * (m.curse > 0 ? 1.3 : 1))); if (!alive(pl.target)) pl.target = m;
  if (o.dot) m.dot = { dmg: o.dot, t: 6, n: 0 }; if (o.curse) m.curse = o.curse;
  m.hp -= dmg; if (s.leech && !o.proc) pl.hp = Math.min(s.hp, pl.hp + Math.min(dmg * s.leech / 100, s.hp * 0.04)); m.flash = 0.12; if (m.state !== 'chase') m.state = 'chase'; pl.combat = 5;
  if (o.stun && !m.d.boss) { m.stun = o.stun; m.frozen = o.frozen; m.wind = 0; }
  if (o.slow) m.slow = o.slow;
  const p = tmp.set(m.pos.x, m.pos.y + m.h * 0.7, m.pos.z);
  burst(p, m.d.thin ? 0xe8dfc8 : m.d.boss ? 0x9a8f80 : 0xa82a22, crit ? 12 : 6, 3, 0.8); sfx(crit ? 'crit' : 'hit');
  floatText((o.head ? 'Kafa! ' : '') + dmg, m.pos.x, m.pos.y + m.h + 0.3, m.pos.z, crit || o.head ? 'crit' : '');
  $('cross').classList.add('hit'); clearTimeout(hitMob.t); hitMob.t = setTimeout(() => $('cross').classList.remove('hit'), 90);
  if (NET.on && netHit(m, dmg, o)) { if (!o.proc) elementHit(m, s, dmg); return; }
  if (m.hp <= 0) killMob(m); else if (!o.proc) elementHit(m, s, dmg);
}
// Unique silahın elementi
function elementHit(m, s, dmg) {
  const el = elementOf(P.eq.weapon), r = rnd(); if (!el) return; const c = ELEMENT[el].c, at = new V3(m.pos.x, m.pos.y + m.h * 0.6, m.pos.z);
  if (el === 'fire' && r < 0.3) { m.dot = { dmg: s.atk * 0.28, t: 4, n: 0, c }; burst(at, c, 14, 4, 1.2); }
  else if (el === 'venom' && r < 0.4) { m.dot = { dmg: s.atk * 0.2, t: 6, n: 0, c }; burst(at, c, 8, 2.5); }
  else if (el === 'ice' && r < 0.3) { m.slow = 2.5; burst(at, c, 14, 3, 1.1); if (m.fly === undefined) ring(m.pos, 1.6, c); }
  else if (el === 'holy' && r < 0.35) { pl.hp = Math.min(s.hp, pl.hp + s.hp * 0.02); burst(at, c, 10, 3); }
  else if (el === 'storm' && r < 0.22) { const q = mobs.filter(q => q !== m && !q.dead && !q.fly && Math.hypot(q.pos.x - m.pos.x, q.pos.z - m.pos.z) < 9).sort((a, b) => a.pos.distanceTo(m.pos) - b.pos.distanceTo(m.pos))[0] || m, to = new V3(q.pos.x, q.pos.y + q.h * 0.6, q.pos.z); zap(q === m ? at.clone().setY(at.y + 5) : at, to, c); hitMob(q, dmg * 0.45, { proc: 1, noCrit: 1, air: 1 }); }
}
// o: partide pay. xp ve gold çarpan, own: eşya sırası bizde mi, luck: parti şansı, loot: false ise ganimet başkasının
function killMob(m, o = {}) {
  if (m.d.evren) return slain(m); if (m.d.war) return warKill(m, 'pl'); if (NET.on && !killMob.mine) return netDie(m);
  const d = m.d; m.dead = 0.001; m.plate.style.display = 'none'; P.kills++;
  const f = clamp(1 - (P.lvl - d.lvl - 4) * 0.15, 0.15, 1), xp = Math.round(mobXp(d) * f * (o.xp ?? 1));
  log(d.name + ' öldü: +' + xp + ' tecrübe' + (o.n > 1 ? ' (' + o.n + ' kişilik parti)' : '')); gainXp(xp);
  if (d.honor) { const r = rankOf(P.honor); P.honor += d.honor; log('+' + d.honor + ' şeref puanı', 'good'); if (rankOf(P.honor) !== r) banner(rankOf(P.honor), 'Yeni rütbe'); }
  questHit(g => g.t === 'kill' && g.mob === m.kind); if (d.elite) bump('elite'); else checkAch();
  if (o.loot === false) { log('Ganimet en çok vuranların', 'dim'); return save(); }
  const c = { gold: Math.round(d.lvl * rand(4, 8) * (d.boss ? 25 : d.elite ? 5 : 1) * (1 + stats().gold / 100) * (o.gold ?? 1)), mats: {} }, grade = DROP_GRADE[d.boss ? 'boss' : d.elite ? 'elite' : 'mob'], T = DROPS[m.kind], got = [], luck = (o.luck ?? 1) * (d.elite ? 3 : 1) * (MAP.luck || 1); let items = [];
  if (o.own !== false) {
    for (const e of T) if (rnd() * 100 < e[2] * luck) got.push(e); while (got.length < (d.boss ? 2 : d.elite ? 1 : 0)) got.push(pick(T)); items = got.map(e => dropItem(e, rollGrade(grade), !JEWEL.includes(e[0]) && rnd() < 0.2 ? 1 + Math.floor(rnd() * 3) : 0)); c.item = items.shift();
    for (const [k, p, n] of matDrops(d)) if (rnd() * 100 < p * (d.boss ? 1 : luck)) c.mats[k] = n || 1;
  }
  if (rnd() < 0.18) c.hpPot = 1; if (rnd() < 0.12) c.mpPot = 1;
  dropLoot(m, c); items.forEach((item, i) => { const a = i * 2.2 + 1; dropLoot({ pos: { x: m.pos.x + Math.cos(a) * 1.5 * (d.scale || 1), z: m.pos.z + Math.sin(a) * 1.5 * (d.scale || 1) } }, { gold: 0, item }); }); if (d.boss) banner(d.name + ' devrildi', 'Ganimet senin'); save();
}
function hurt(dmg, src) {
  if (pl.dead || mode === 'menu' || (mode !== 'play' && !NET.on)) return; if (pl.iframe > 0) return dodged();
  const s = stats(); dmg = Math.max(1, Math.round(dmg * rand(0.88, 1.12) * mit(s) * (1 - s.red / 100) * (pl.buffs.ward ? 0.45 : 1) * (pl.buffs.bless ? 0.75 : 1)));
  pl.hp -= dmg; pl.combat = 6; pl.shake = 0.25; sfx('hurt'); if (!(src && src.d.war)) wear(P.eq[pick(DEF_SLOTS)], 0.35);
  const v = $('hurt'); v.style.transition = 'none'; v.style.opacity = 0.75; requestAnimationFrame(() => { v.style.transition = 'opacity .5s'; v.style.opacity = 0; });
  if (src) { const a = Math.atan2(src.pos.x - pl.pos.x, src.pos.z - pl.pos.z) - pl.yaw; const e = $('hurtdir'); e.style.transform = 'rotate(' + (Math.PI - a) + 'rad)'; e.style.opacity = 1; clearTimeout(hurt.t); hurt.t = setTimeout(() => e.style.opacity = 0, 500); }
  if (pl.hp <= 0) {
    pl.hp = 0; pl.dead = true; pl.deaths = (pl.deaths || 0) + 1; pl.deadT = 0; pl.auto = false; pl.target = null; pl.buffs = {}; firing = false; const lost = src && (src.d.evren || src.d.war) ? 0 : Math.round(P.xp * 0.1); P.xp -= lost; save();
    hudT = 0; updateHud(0); setMode('dead'); $('deadinfo').textContent = (src ? src.d.name + ' seni öldürdü. ' : '') + (lost ? lost + ' tecrübe kaybettin.' : WAR.on ? 'Savaşa cepheden geri döneceksin.' : 'Kasabada yeniden doğacaksın.'); $('revive').textContent = WAR.on ? 'Cepheye dön' : 'Kasabada doğ';
  }
}
function revive() { const s = stats(); pl.dead = false; pl.hp = s.hp; pl.mp = s.mp; pl.poison = null; if (WAR.on) warPlace(); else goTown(); if (!NET.on) for (const m of mobs) if (m.state === 'chase') { m.state = 'return'; m.goal.copy(m.home); } lock(); }
function goTown() { if (PK) { const c = MAP.camps[P.nation], s = Math.sign(c.z); pl.pos.set(c.x + 2, 0, c.z - 6 * s); pl.pos.y = groundY(pl.pos.x, pl.pos.z); pl.yaw = s > 0 ? 0 : Math.PI; } else { pl.pos.set(3, 0, 14); pl.pos.y = groundY(3, 14); pl.yaw = Math.atan2(3, 7); } pl.pitch = 0; pl.vy = 0; pl.dash = null; }

function meleeHit(range, arc, mul, opt, max = 3) {
  const f = look(), list = mobs.filter(m => {
    if (m.dead || m.fly || Math.abs(m.pos.y - pl.pos.y) > 2.2 + m.h) return false; const dx = m.pos.x - pl.pos.x, dz = m.pos.z - pl.pos.z, d = Math.hypot(dx, dz);
    return d < range + m.r && (arc >= Math.PI || d < 0.9 || Math.acos(clamp((dx * f.x + dz * f.z) / (d * Math.hypot(f.x, f.z) || 1), -1, 1)) < arc);
  }).sort((a, b) => a.dist - b.dist).slice(0, max);
  list.forEach((m, i) => hitMob(m, power() * mul * (i ? 0.6 : 1), opt)); return list.length;
}
const power = () => stats().atk * (pl.buffs.ward ? 1.25 : 1) * (pl.buffs.roar ? 1.3 : 1);
function fireShot(o) {
  const right = new V3(Math.cos(pl.yaw), 0, -Math.sin(pl.yaw)), pos = eye().addScaledVector(right, third() ? 0.28 : 0.06); if (third()) pos.y -= 0.25;
  const d = shotDir(pos); if (o.yo) d.applyAxisAngle(cp.set(0, 1, 0), o.yo); shoot({ from: 'p', pos: pos.addScaledVector(d, 0.5), dir: d, dmg: power(), ...o });
}
const buff = (k, s) => { s *= pl.skm; pl.buffs[k] = { t: s, max: s }; };
function zap(a, b, color) { // kırık çizgili yıldırım
  const n = Math.ceil(a.distanceTo(b) * 5), o = new V3(); for (let i = 0; i <= n; i++) { const k = i / n, w = Math.sin(k * Math.PI) * 0.35; o.set(rand(-w, w), rand(-w, w), rand(-w, w)); emit(lerp(a.x, b.x, k) + o.x, lerp(a.y, b.y, k) + o.y, lerp(a.z, b.z, k) + o.z, 0, 0, 0, rnd() < 0.4 ? 0xffffff : color, { life: rand(0.12, 0.3), size: rand(0.16, 0.34) }); }
  flash(b, color, 3);
}

const glowC = () => { const a = auraOf(P.eq.weapon); return a ? a.c : 0; };
function attack() {
  if (pl.atkCd > 0) return;
  const c = cls(); pl.atkCd = c.rate; wear(P.eq.weapon, 0.05); pl.swing = 1; pl.combo++; pl.swingRate = 1 / Math.min(0.42, c.rate); { const m = !pl.auto && aimedMob(); if (m) pl.target = m; }
  if (c.melee) { sfx('swing'); after(0.13, () => meleeHit(c.melee, 0.75, 1)); }
  else if (P.cls === 'okcu') draw(0.2, () => { sfx('bow'); fireShot({ arrow: true, speed: 52, tint: glowC() }); });
  else { sfx('cast'); fireShot({ color: glowC() || 0xffa04a, speed: 34, size: 0.16 }); }
}
const SKILL_FX = {
  cleave() { sfx('swing'); after(0.15, () => { meleeHit(4, 1, 2.3 * stats().skill, {}, 5); burst(eye().addScaledVector(look(), 2.4), 0xffd9a0, 12, 5); }); },
  charge() { pl.dash = { k: pl.skm, t: 0.32, dir: look().setY(0).normalize(), speed: 27, hit: new Set() }; sfx('swing'); },
  whirl() { ring(pl.pos, 5.2, 0xffd9a0); sfx('boom'); meleeHit(5.2, 9, 2.4 * stats().skill, { stun: 0.6 }, 12); },
  triple() { sfx('bow'); for (const yo of [-0.07, 0, 0.07]) fireShot({ arrow: true, speed: 52, yo, dmg: power() * 0.95 * stats().skill }); },
  leap() { pl.dash = { t: 0.3, dir: look().setY(0).normalize().negate(), speed: 24, hit: null }; pl.vy = 5; ring(pl.pos, 4.5, 0xbfd8e8); meleeHit(4.5, 9, 0.6, { slow: 3 }, 8); sfx('swing'); },
  rain() { const p = aimPoint(); ring(p, 5.5, 0xffc04a, 2.2, false); for (let i = 0; i < 5; i++) after(0.35 + i * 0.4, () => { for (let k = 0; k < 7; k++) { const q = new V3(p.x + rand(-4, 4), p.y + 13, p.z + rand(-4, 4)); shoot({ from: 'x', pos: q, dir: new V3(0, -1, 0), speed: 45, arrow: true, dmg: 0 }); } after(0.25, () => { sfx('hit'); for (const m of mobs) if (!m.dead && Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < 5.5) hitMob(m, power() * 0.75 * stats().skill); }); }); },
  fireball() { sfx('cast'); fireShot({ color: 0xff6a2a, speed: 26, size: 0.36, aoe: 4, dmg: power() * 1.9 * stats().skill }); },
  frost() { ring(pl.pos, 7.5, 0x9fe0ff, 0.6); burst(eye().setY(pl.pos.y + 0.5), 0xbfeaff, 26, 7, 1.4); sfx('cast'); meleeHit(7.5, 9, 0.9 * stats().skill, { stun: 2.6, frozen: true, slow: 5 }, 15); },
  meteor() { const p = aimPoint(); ring(p, 6.5, 0xff5a2a, 1.1, false); sfx('cast'); after(0.45, () => shoot({ from: 'x', pos: new V3(p.x + 6, p.y + 26, p.z), dir: new V3(-6, -26, 0).normalize(), speed: 41, color: 0xff7a2a, size: 1.1, dmg: 0 })); after(1.1, () => { pl.shake = 0.5; blast(p, 6.5, power() * 3.4 * stats().skill, { stun: 0.8 }, 0xff6a2a); }); },
  heal() { const s = stats(), n = Math.round(s.hp * 0.38 * s.skill); pl.hp = Math.min(s.hp, pl.hp + n); ring(pl.pos, 3, 0x8ee07a); sfx('heal'); if (NET.on) netHeal(); log('+' + n + ' can', 'good'); },
  smite() { sfx('cast'); after(0.15, () => { if (meleeHit(4.2, 0.9, 2.4 * stats().skill, { stun: 1.4 }, 3)) burst(eye().addScaledVector(look(), 2.5), 0xfff0a0, 20, 6, 1.3); }); },
  ward() { buff('ward', 10); ring(pl.pos, 3.5, 0xffe08a, 0.8); sfx('heal'); },
  roar() { buff('roar', 12); ring(pl.pos, 5, 0xff5a3a, 0.8); burst(eye(), 0xff7a3a, 18, 5, 1.3); sfx('boom'); },
  slam() { pl.vy = 7.5; pl.onGround = false; pl.dash = { t: 0.35, dir: look().setY(0).normalize(), speed: 11, hit: null }; sfx('swing'); after(0.72, () => { pl.shake = 0.45; blast(pl.pos, 5.5, power() * 2.6 * stats().skill, { stun: 1.5 }, 0xffa85a); }); },
  blood() { sfx('swing'); after(0.15, () => { if (meleeHit(3.9, 0.9, 3.4 * stats().skill, {}, 1)) { const s = stats(); pl.hp = Math.min(s.hp, pl.hp + s.hp * 0.2); burst(eye().addScaledVector(look(), 2), 0xff2a3a, 22, 5, 1.2); sfx('heal'); } }); },
  poison() { sfx('bow'); fireShot({ arrow: true, speed: 52, tint: 0x8af04a, dmg: power() * 1.2, opt: { dot: power() * 0.5 * stats().skill } }); },
  pierce() { sfx('bow'); fireShot({ arrow: true, speed: 60, tint: 0xb08aff, pierce: new Set(), dmg: power() * 2.3 * stats().skill }); },
  focus() { buff('focus', 10); ring(pl.pos, 3, 0x7adcff, 0.7); sfx('heal'); },
  bolt() {
    let m = pl.auto && alive(pl.target) ? pl.target : aimedMob(32) || (alive(pl.target) && pl.target.dist < 32 ? pl.target : null); sfx('cast');
    if (!m) { const p = aimPoint(22); return zap(eye().setY(pl.pos.y + 1.3), p, 0x8a9aff); }
    let from = eye().setY(pl.pos.y + 1.3); const done = new Set(), dmg = power() * 1.7 * stats().skill; sfx('boom');
    for (let i = 0; i < 4 && m; i++) { const to = new V3(m.pos.x, m.pos.y + m.h * 0.6, m.pos.z); zap(from, to, 0x8a9aff); done.add(m); hitMob(m, dmg * Math.pow(0.8, i), { stun: 0.3, air: 1 }); from = to; const c = m; m = mobs.filter(q => !q.dead && !done.has(q) && Math.hypot(q.pos.x - c.pos.x, q.pos.z - c.pos.z) < 10).sort((a, b) => a.pos.distanceTo(c.pos) - b.pos.distanceTo(c.pos))[0]; }
  },
  blink() {
    const d = look().setY(0).normalize(), p = pl.pos.clone(); burst(eye(), 0xc08aff, 24, 4, 1.4); ring(pl.pos, 2, 0xb07aff);
    for (let i = 0; i < 20; i++) { cp.copy(p).addScaledVector(d, 0.5); cp.y = Math.max(groundY(cp.x, cp.z), pl.pos.y) + 1; if (blocked(cp)) break; p.addScaledVector(d, 0.5); }
    pl.pos.x = p.x; pl.pos.z = p.z; pl.pos.y = Math.max(pl.pos.y, groundY(p.x, p.z)); collide(pl.pos, 0.4); burst(eye(), 0xc08aff, 24, 4, 1.4); ring(pl.pos, 2, 0xb07aff); sfx('cast');
  },
  nova() { for (let i = 0; i < 4; i++) after(0.1 + i * 0.5, () => { if (pl.dead) return; blast(pl.pos, 6.5, power() * 1.05 * stats().skill, {}, 0xff7a2a); }); },
  bless() { buff('bless', 12); ring(pl.pos, 3.5, 0xffd86a, 0.9); burst(eye(), 0xffe08a, 16, 3, 1.3); sfx('heal'); },
  judge() { const p = aimPoint(); ring(p, 5, 0xffe08a, 0.7, false); sfx('cast'); after(0.7, () => { for (let i = 0; i < 70; i++) emit(p.x + rand(-1, 1), p.y + i * 0.22, p.z + rand(-1, 1), 0, rand(-6, -2), 0, rnd() < 0.5 ? 0xffffff : 0xffe08a, { life: rand(0.3, 0.7), size: rand(0.5, 1.1), a: 0.7 }); blast(p, 5, power() * 2.8 * stats().skill, { stun: 1 }, 0xffe08a); }); },
  curse() { const p = aimPoint(); ring(p, 7, 0xb04ad8, 1.2, false); boom(p, 3.5, 0xa04ad0); sfx('fail'); for (const m of mobs) if (!m.dead && Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < 7 + m.r) hitMob(m, power() * 0.6 * stats().skill, { curse: 8, slow: 5 }); },
};
function useSkill(i) {
  const s = SKILLS[P.cls][i], r = skRank(s.id); if (!r) return log(s.name + ' ' + s.lvl + '. seviyede açılır', 'bad');
  const wait = Math.max(pl.cds[i], pl.gcd); if (wait > 0) { if (wait < 0.5) pl.queue = { i, t: 0.55 }; return; } // az kaldıysa sıraya al
  if (pl.mp < s.mp) return log('Mana yetmiyor', 'bad');
  pl.queue = null; pl.mp -= s.mp; pl.cds[i] = cdMax(i); pl.gcd = 0.4; pl.swing = 1; pl.combo++; pl.swingRate = 2.4; pl.atkCd = Math.max(pl.atkCd, 0.35); pl.skm = skMul(r); NET.tap = NET.on; SKILL_FX[s.id](); NET.tap = false; pl.skm = 1;
}
function potion(k) {
  const n = k === 'hp' ? 'hpPot' : 'mpPot', s = stats();
  if (pl.potCd > 0) return; if (!P[n]) return log('İksir kalmadı. İksirci Ayla satıyor.', 'bad');
  if (pl[k] >= s[k]) return;
  P[n]--; pl.potCd = 3; pl[k] = Math.min(s[k], pl[k] + s[k] * 0.45); sfx('heal');
}

function goHome() {
  if (WAR.on) return log('Savaş bitmeden dönemezsin', 'bad');
  if (pl.townCd > 0) return; if (pl.combat > 0) return log('Dövüşteyken dönemezsin', 'bad'); if (inTown(pl.pos)) return log('Zaten kasabadasın', 'bad');
  pl.townCd = ACTIONS.town.cd; ring(pl.pos, 3, 0x9fd0ff, 0.8); sfx('cast'); pl.auto = false; after(0.5, () => { goTown(); ring(pl.pos, 3, 0x9fd0ff, 0.8); });
}
// Skill bar yuvası: yetenek ya da eylem
function useSlot(i) {
  const k = P.bar[P.page * BAR_N + i]; if (!k) return;
  if (k === 'hp' || k === 'mp') potion(k); else if (k === 'roll') roll(); else if (k === 'town') goHome(); else useSkill(SKILLS[P.cls].findIndex(s => s.id === k));
}
function setPage(n) { P.page = (n + BAR_P) % BAR_P; buildBar(); }

// ---- girdi ----
const canvas = $('view');
function lock() {
  setMode('play');
  if (dragLook) return;
  try { const r = canvas.requestPointerLock(); if (r && r.catch) r.catch(lockFailed); } catch (e) { lockFailed(); }
}
let everLocked = false;
function lockFailed() { if (document.pointerLockElement) return; if (!everLocked) { if (!dragLook) { dragLook = true; if (AUTO && !lockFailed.n) { lockFailed.n = 1; pl.softLock = true; log('Fareyle bakmak için ekrana tıkla', 'good'); } else log('Bakmak için fareyi basılı tutup sürükle'); } } else if (mode === 'play') setMode('pause'); }
document.addEventListener('pointerlockerror', lockFailed);
document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === canvas) { everLocked = true; dragLook = false; } else { firing = false; if (mode === 'play') setMode('pause'); } });
addEventListener('mousemove', e => {
  if (mode !== 'play') return;
  const locked = document.pointerLockElement === canvas; if (!locked && !(dragLook && e.buttons)) return;
  const k = 0.0022 * (locked ? 1 : 2); pl.yaw -= clamp(e.movementX, -200, 200) * k; pl.pitch = clamp(pl.pitch - clamp(e.movementY, -200, 200) * k, -1.45, 1.45);
});
canvas.addEventListener('mousedown', e => { if (mode === 'play' && pl.softLock) { pl.softLock = false; dragLook = false; lock(); return; } if (mode === 'play' && e.button === 0) firing = true; if (mode === 'play' && e.button === 2) useSkill(0); });
addEventListener('mouseup', e => { if (e.button === 0) firing = false; });
addEventListener('contextmenu', e => { if (mode !== 'menu') e.preventDefault(); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; firing = false; if (mode === 'play') setMode('pause'); });
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('wheel', e => { if (mode !== 'play' || e.ctrlKey) return; const u = e.deltaY > 0 ? 1 : -1; setCam(pl.camT ? pl.camT + u * 0.8 : u > 0 ? 2.6 : 0); }, { passive: true });
addEventListener('keydown', e => {
  if (mode === 'menu' || e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey) return;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'F1', 'F2', 'F3', 'F9'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (mode === 'panel') { if (['Escape', 'KeyE', 'KeyI', 'KeyC', 'KeyK', 'KeyM', 'KeyJ', 'KeyO', 'KeyL', 'KeyG', 'KeyH', 'Tab'] /* aynı tuş kapatır */.includes(e.code)) { e.preventDefault(); closePanel(); } return; }
  if (e.code === 'Escape' && mode === 'play') return setMode('pause');
  if (mode !== 'play') return;
  keys[e.code] = true;
  const d = /^Digit([1-8])$/.exec(e.code), f = /^F([1-3])$/.exec(e.code);
  if (d) useSlot(d[1] - 1); else if (f) setPage(f[1] - 1);
  else if (e.code === 'KeyZ') nextTarget(); else if (e.code === 'KeyR') toggleAuto();
  else if (e.code === 'KeyV' || e.code === 'F9') toggleCam();
  else if (e.code === 'KeyI' || e.code === 'Tab') openPanel('inv'); else if (e.code === 'KeyC') openPanel('char'); else if (e.code === 'KeyK') openPanel('skill');
  else if (e.code === 'KeyE') { const n = nearNpc(); if (n && !(nearHorn() && Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z) > 2.6)) { talkTo(n.id); openPanel(n.id); } else if (nearHorn()) summon(); else { const r = nearStall(); if (r) stallOpen(r); } }
  else if (e.code === 'Space') flapWings(); else if (e.code === 'KeyQ') roll(); else if (e.code === 'KeyJ') openPanel('ach');
  else if (e.code === 'KeyM') openPanel('map'); else if (e.code === 'KeyG') openPanel('book'); else if (e.code === 'KeyH') { mobSel = null; openPanel('mobs'); }
  else if (NET.on && netKey(e)) return;
  else if (e.code === 'KeyN') { muted = !muted; soundLabel(); log(muted ? 'Ses kapalı' : 'Ses açık'); }
});
const nearNpc = () => npcs.filter(n => pl.pos.y < 3 && Math.hypot(n.x - pl.pos.x, n.z - pl.pos.z) < 3.6).sort((a, b) => Math.hypot(a.x - pl.pos.x, a.z - pl.pos.z) - Math.hypot(b.x - pl.pos.x, b.z - pl.pos.z))[0];

// ---- döngü ----
function takeLoot(l) { // oyuncu ya da evcil hayvanı alır
  const full = l.item && P.inv.length >= BAG; if (full && !l.gold && !l.mats) { if (!l.told) { l.told = 1; log('Çanta dolu, ' + itemName(l.item) + ' yerde kaldı', 'bad'); } return; }
  if (l.gold) { P.gold += l.gold; log('+' + l.gold.toLocaleString('tr') + ' altın', 'gold'); } if (l.item && !full) giveItem(l.item);
  if (l.hpPot) { P.hpPot++; log('Can iksiri bulundu'); } if (l.mpPot) { P.mpPot++; log('Mana iksiri bulundu'); } if (l.scroll) { P.scroll += l.scroll; log(MATS.logos.name + ' bulundu', 'r2'); } for (const k in l.mats || {}) { matAdd(k, l.mats[k]); log(MATS[k].name + (l.mats[k] > 1 ? ' (' + l.mats[k] + ')' : '') + ' bulundu', 'r' + MATS[k].rar); }
  sfx('gold'); save(); if (full) l.gold = l.hpPot = l.mpPot = l.scroll = 0, l.mats = null; else l.gone = 1;
}
function updatePlayer(dt) {
  const s = stats(); let f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0); let r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  pl.yaw += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * dt * 2.2; pl.pitch = clamp(pl.pitch + ((keys.ArrowUp ? 1 : 0) - (keys.ArrowDown ? 1 : 0)) * dt * 1.4, -1.45, 1.45);
  let autoFire = false; const manual = f || r;
  if (pl.auto && alive(pl.target)) { // hedefe dön, menzile gir, vur
    const m = pl.target, dx = m.pos.x - pl.pos.x, dz = m.pos.z - pl.pos.z, d = Math.hypot(dx, dz), reach = cls().melee ? cls().melee * 0.8 + m.r : 24; let a = Math.atan2(-dx, -dz) - pl.yaw; a = Math.atan2(Math.sin(a), Math.cos(a));
    pl.yaw += a * Math.min(1, dt * 9); const ty = Math.atan2(m.pos.y + m.h * 0.6 - pl.pos.y - 1.7, d) - (third() ? 0.12 : 0); pl.pitch += (ty - pl.pitch) * Math.min(1, dt * 7);
    const wait = m.fly && cls().melee; if ((pl.losT = (pl.losT || 0) - dt) < 0) { pl.losT = 0.25; pl.los = cls().melee || m.fly || clearShot(m); } if (!pl.los && !f && !r) f = 1; if (d > reach && !f && !r && !wait) f = 1; autoFire = !wait && pl.los && d < reach + 0.6 && Math.abs(a) < 0.5;
    // engele takıldıysa yana dolan; işe yaramazsa öbür yanı daha uzun dene
    if (!manual && f) { if (pl.around > 0) { pl.around -= dt; f = 0.35; r = pl.side; } else if (pl.speed < 2) { if ((pl.stuck = (pl.stuck || 0) + dt) > 0.45) { pl.stuck = 0; pl.side = -(pl.side || 1); pl.tries = Math.min(5, (pl.tries || 0) + 1); pl.around = 0.7 + pl.tries * 0.75; } } else { pl.stuck = 0; if (d < reach + 1) pl.tries = 0; } }
  }
  pl.glide = !!P.wings && !pl.onGround && !!keys.Space && pl.vy < 1 && !pl.dash; if (pl.glide) { f = f < 0 ? 0.45 : 1; r *= 0.4; } const dive = pl.glide ? clamp((-pl.pitch - 0.3) * 1.3, 0, 1) : 0; // aşağı bakınca dalışa geçer
  const len = pl.glide ? Math.max(1, Math.hypot(f, r)) : Math.hypot(f, r) || 1, sp = 6.2 * (1 + s.spd / 100) * (pl.glide ? 2.3 + dive : 1) * (keys.ShiftLeft && f > 0 ? 1.45 : 1), sy = Math.sin(pl.yaw), cy = Math.cos(pl.yaw), old = pl.pos.clone();
  if (pl.dash) {
    const h = pl.dash; h.t -= dt; pl.pos.addScaledVector(h.dir, h.speed * dt);
    if (h.hit) for (const m of mobs) if (!m.dead && !h.hit.has(m) && Math.abs(m.pos.y - pl.pos.y) < 3 && Math.hypot(m.pos.x - pl.pos.x, m.pos.z - pl.pos.z) < 2.2 + m.r) { h.hit.add(m); hitMob(m, power() * 1.4 * s.skill * (h.k || 1), { stun: 1.3 }); }
    if (h.t <= 0) pl.dash = null;
  pl.vx = h.dir.x * 6; pl.vz = h.dir.z * 6;
  } else { // hız yumuşak artar ve azalır
    const k = 1 - Math.exp(-dt * (pl.onGround ? 15 : 5)); pl.vx += ((-sy * f + cy * r) / len * sp - pl.vx) * k; pl.vz += ((-cy * f - sy * r) / len * sp - pl.vz) * k; pl.pos.x += pl.vx * dt; pl.pos.z += pl.vz * dt;
  }
  for (const m of mobs) if (!m.dead && !m.fly && pl.pos.y < m.pos.y + m.h && !(pl.dash && pl.dash.roll)) { const dx = pl.pos.x - m.pos.x, dz = pl.pos.z - m.pos.z, d = Math.hypot(dx, dz), R = 0.35 + m.r; if (d < R && d > 0.01) { pl.pos.x += dx / d * (R - d); pl.pos.z += dz / d * (R - d); } }
  collide(pl.pos, 0.4, pl.pos.y);
  const R = Math.hypot(pl.pos.x, pl.pos.z), RM = RIM + 8; if (R > RM) { pl.pos.x *= RM / R; pl.pos.z *= RM / R; } if (PK) foeCamp(pl.pos);
  const gy = floorY(pl.pos);
  if (pl.onGround && keys.Space) { pl.vy = 7; pl.onGround = false; }
  pl.vy -= 19 * dt; if (pl.glide) pl.vy = Math.max(pl.vy, -1.9 - dive * 9); pl.pos.y += pl.vy * dt; if (pl.pos.y > 46) { pl.pos.y = 46; pl.vy = Math.min(0, pl.vy); }
  if (pl.pos.y <= gy || (pl.onGround && pl.vy <= 0 && pl.pos.y - gy < 0.4)) { pl.pos.y = gy; pl.vy = 0; pl.onGround = true; } else pl.onGround = false;
  const moving = pl.onGround && old.distanceTo(pl.pos) > 0.01 && (f || r);

  statusTick(dt); pl.gcd = Math.max(0, pl.gcd - dt); if (pl.queue) { const q = pl.queue; if ((q.t -= dt) <= 0) pl.queue = null; else if (pl.cds[q.i] <= 0 && pl.gcd <= 0) { pl.queue = null; useSkill(q.i); } }
  pl.atkCd -= dt; pl.potCd = Math.max(0, pl.potCd - dt); pl.townCd = Math.max(0, pl.townCd - dt); pl.combat -= dt; for (let i = 0; i < pl.cds.length; i++) pl.cds[i] = Math.max(0, pl.cds[i] - dt);
  for (const k in pl.buffs) if ((pl.buffs[k].t -= dt) <= 0) delete pl.buffs[k];
  for (const m of mobs) if (m.dot && !m.dead) { m.dot.t -= dt; if ((m.dot.n += dt) > 1) { m.dot.n -= 1; hitMob(m, m.dot.dmg, { noCrit: 1, air: 1, proc: 1 }); } if (m.dot) { if (rnd() < dt * 14) emit(m.pos.x + rand(-0.4, 0.4), m.pos.y + rand(0.3, m.h), m.pos.z + rand(-0.4, 0.4), 0, 0.8, 0, (m.dot && m.dot.c) || 0x8af04a, { life: 0.6, size: 0.2 }); if (m.dot.t <= 0) m.dot = null; } }
  if (firing || autoFire) attack();
  const town = inTown(pl.pos);
  pl.hp = Math.min(s.hp, pl.hp + s.hp * dt * ((town ? 0.09 : pl.combat > 0 ? 0.002 : 0.015) + (pl.buffs.bless ? 0.035 : 0))); pl.mp = Math.min(s.mp, pl.mp + s.mp * dt * (town ? 0.1 : 0.022));
  animHand(dt, moving);
  const speed = Math.hypot(pl.pos.x - old.x, pl.pos.z - old.z) / Math.max(dt, 0.001); pl.speed = pl.dash ? 7 : Math.min(speed, 10); animHero(dt, pl.speed); animWings(dt); rollPose(); markTarget(dt);

  for (let i = loots.length; i--;) {
    const l = loots[i]; l.g.rotation.y += dt * 1.5; l.life -= dt; const d = Math.hypot(l.g.position.x - pl.pos.x, l.g.position.z - pl.pos.z);
    if (d < 1.9 && Math.abs(l.g.position.y - pl.pos.y) < 2.5 && !l.gone) takeLoot(l);
    if (l.gone || l.life <= 0) { l.gone = 1; dropGone(l); loots.splice(i, 1); }
  }
  updatePet(dt); questTick(dt);
  for (const n of npcs) { const a = Math.atan2(pl.pos.x - n.x, pl.pos.z - n.z), d = Math.hypot(pl.pos.x - n.x, pl.pos.z - n.z); if (d < 12) n.g.rotation.y = a; n.g.userData.head.rotation.x = Math.sin(time * 1.3 + n.x) * 0.05; }
  const z = town ? { name: PK ? NATIONS[P.nation].name + ' kampı' : MAP.name, lvl: 'güvenli bölge' } : ZONES.find(q => Math.hypot(q.x - pl.pos.x, q.z - pl.pos.z) < q.r + 6);
  if (z && z.name !== pl.zone) { pl.zone = z.name; if (!P.disc[z.name]) { P.disc[z.name] = 1; if (!town) log('Harita: ' + z.name + ' keşfedildi', 'good'); } banner(z.name, town ? 'Güvenli bölge' : 'Seviye ' + z.lvl); }
}
function tick(dt) {
  if (mode === 'menu') {
    time += dt; const a = time * 0.035 + 0.55; camera.position.set(Math.sin(a) * 82, 24, Math.cos(a) * 82); camera.lookAt(0, 6, 0);
    updateMobs(dt, false); menuDragon(dt); updateFx(dt); updateWorld(time, new V3(), dt);
  } else if (mode === 'play') {
    time += dt;
    for (let i = timers.length; i--;) if ((timers[i].t -= dt) <= 0) timers.splice(i, 1)[0].fn();
    updatePlayer(dt); if (mode === 'play') { updateMobs(dt, true); updateWar(dt); updateEvent(dt); updateShots(dt); }
    updateFx(dt); placeCamera(dt); updateWaypoint(dt); updateWorld(time, pl.pos, dt); updateHud(dt);
  } else if (mode === 'dead') { updateFx(dt); pl.deadT += dt; if (third()) { hero.rotation.x = -Math.min(1.5, pl.deadT * 3.5); hero.position.y = pl.pos.y + 0.12; return; } camera.position.y = Math.max(pl.pos.y + 0.4, camera.position.y - dt * 2); camera.rotation.z = Math.min(0.9, camera.rotation.z + dt * 1.4); }
}
let frameNo = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000 || 0.016, dt = Math.min(0.05, raw); last = now;
  tick(dt); frameNo++;
  if (!NET.on && (mode === 'pause' || mode === 'panel') && frameNo % 6) return; // duran sahneyi boşuna çizme
  renderer.shadowMap.needsUpdate = frameNo % quality.shadowEvery === 0;
  gpuClock.begin(); renderFrame(); gpuClock.end();
  if (mode === 'play') adaptQuality(raw);
}
function startGame() {
  P.map = MAP.id; if (!P.maps[MAP.id]) { P.maps[MAP.id] = 1; } P.wp = P.wpm === MAP.id ? P.wp : null; P.wpm = MAP.id; setNation(P.nation); pl.dead = false; pl.cds = Array(7).fill(0); pl.buffs = {}; pl.target = null; pl.auto = false; pl.townCd = 0; pl.gcd = 0; pl.queue = null; pl.skm = 1; pl.lean = 0; pl.zone = null; const s = stats(); pl.hp = s.hp; pl.mp = s.mp;
  loots.splice(0).forEach(dropGone); shots.splice(0).forEach(q => scene.remove(q.g)); timers.length = 0;
  warReset(); spawnMobs(); eventReset(); pl.poison = null; pl.rollT = pl.rollCd = pl.iframe = 0; checkAch(); if (P.stNew) { delete P.stNew; setTimeout(() => log('Statlar yenilendi: STR, HP, DEX, INT, MP. Puanların dağıtıldı, C ile bir kez bedava sıfırlayabilirsin', 'r2'), 1500); } goTown(); refreshHand(); buildHud(); placeCamera(1); warmUp(); dyn.wait = 1.5; dyn.gpu = 0; save(); lock();
  log('WASD yürü, sol tık vur, 1-8 skill bar, V kamera'); log('Z hedef seç, R otomatik saldır, I envanter, K yetenek, M harita'); log('G görev defteri, H canavar defteri', 'good'); if (P.q.silah && !P.eq.weapon) log('Silahçı Kaya seni bekliyor: güney yolunun solundaki tezgâh', 'good');
}
setInterval(() => { if (mode === 'play') save(); }, 10000);
