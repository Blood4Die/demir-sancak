// Hesap, bulut kaydı, sunucu kanalları ve oyuncular arası bağlantı. Oyun tarafı coop.js içinde.
// Aşağıdaki bilgiler gizli değildir; koruma firebase-rules.json içindeki kurallardan gelir.
const FB_CONF = { apiKey: 'AIzaSyDJmkE5tyYZW6hZuVe_g5MB5VdmPRvji4c', authDomain: 'demir-sancak-e0366.firebaseapp.com', databaseURL: 'https://demir-sancak-e0366-default-rtdb.europe-west1.firebasedatabase.app', projectId: 'demir-sancak-e0366', appId: '1:24958899134:web:ba7ba24471b0fbd6c9dfef' };
const FB_SDK = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-', ROOM_MAX = 8, SERVER = 'Sancak', CHANNELS = 2, RELAY_MS = 330;
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
const num0 = v => Number.isFinite(v) ? v : 0, str0 = (v, n) => String(v ?? '').slice(0, n);
Object.assign(NET, { ready: false, state: 'yok', room: null, roomName: '', join: 0, sid: Math.random().toString(36).slice(2, 12), dirty: false, offs: [], chat: [], muted: new Set(), db: null, auth: null });

// ---- veritabanı ----
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
function fbBackend(db) {
  const V = firebase.database.ServerValue;
  return {
    now: V.TIMESTAMP, get: async p => (await db.ref(p).once('value')).val(), set: (p, v) => db.ref(p).set(v), push: (p, v) => db.ref(p).push(v), del: p => db.ref(p).remove(), upd: (p, v) => db.ref(p).update(v),
    gone: p => db.ref(p).onDisconnect().remove(), keep: p => db.ref(p).onDisconnect().cancel(),
    on(p, cb) { const r = db.ref(p), f = s => cb(s.val()); r.on('value', f); return () => r.off('value', f); },
    // seen: silme reddedilirse Firebase mesajı geri getirir; aynı mesaj ikinci kez işlenmemeli
    added(p, cb, last) { let r = db.ref(p); if (last) r = r.orderByChild('t').limitToLast(last); const seen = new Set(), f = s => { if (seen.has(s.key)) return; seen.add(s.key); cb(s.val(), s.key); }; r.on('child_added', f); return () => r.off('child_added', f); },
    find: async (p, by, v) => { const l = []; (await db.ref(p).orderByChild(by).equalTo(v).once('value')).forEach(s => { l.push({ ...s.val(), uid: s.key }); }); return l; },
    top: async (p, by, n) => { const l = []; (await db.ref(p).orderByChild(by).limitToLast(n).once('value')).forEach(s => { l.push({ ...s.val(), uid: s.key }); }); return l.reverse(); },
  };
}
async function netInit() {
  try {
    for (const f of ['app', 'auth', 'database']) await loadScript(FB_SDK + f + '-compat.js');
    firebase.initializeApp(FB_CONF); NET.auth = firebase.auth(); NET.auth.languageCode = 'tr'; NET.db = fbBackend(firebase.database()); NET.ready = true;
    NET.auth.onAuthStateChanged(u => netUser(u)); authUi();
  } catch (e) { NET.ready = false; authUi(); autoEnter('yerel'); } // internet ya da izin yoksa oyun tek kişilik sürer
}
async function netUser(u) {
  if (NET.on || mode !== 'menu') { if (!u) netKick('Hesaptan çıkıldı.'); return; }
  NET.user = u ? { uid: u.uid, mail: u.email } : null; NET.uid = u ? u.uid : null; NET.loaded = !u; authUi(); if (!u) { renderMenu(); return autoEnter('yerel'); }
  try { // bulut ile bu cihazdaki kopyadan yenisi geçerli
    const c = await NET.db.get('saves/' + u.uid); if (c && c.d) { const here = loadSave(), there = JSON.parse(c.d); if (!here || (there.ts || 0) > (here.ts || 0)) { saveMem[saveKey()] = c.d; try { localStorage.setItem(saveKey(), c.d); } catch (e) { } } }
    NET.loaded = true;
  } catch (e) { NET.loaded = false; authMsg('Bulut kaydın okunamadı. Sayfayı yenileyip tekrar dene.'); }
  authUi(); renderMenu(); chanUi(); chanCount(); autoEnter(u.uid);
}
let flushT = 0;
function netFlush(force) { // karakteri buluta yazar: en çok 20 saniyede bir
  if (!NET.user || !NET.dirty || !P || !NET.loaded || (!force && performance.now() - flushT < 20000)) return; NET.dirty = false; flushT = performance.now(); const u = NET.user.uid;
  NET.db.set('saves/' + u, { d: JSON.stringify(P), t: NET.db.now }).catch(() => { NET.dirty = true; });
  NET.db.set('board/' + u, { n: P.name, c: P.cls, na: P.nation, l: P.lvl, s: P.lvl * 1e6 + Math.min(999999, P.xp), h: P.honor, t: NET.db.now }).catch(() => { });
}
setInterval(() => netFlush(), 5000);
addEventListener('visibilitychange', () => { if (document.hidden) { if (mode !== 'menu') save(); netFlush(true); } });
addEventListener('pagehide', () => netFlush(true));

// ---- giriş kutusu ----
const authMsg = (t, c = 'bad') => { const e = $('amsg'); e.textContent = t; e.className = c; };
const AUTH_ERR = { 'auth/invalid-email': 'E-posta adresi geçersiz.', 'auth/email-already-in-use': 'Bu e-postayla bir hesap var. Giriş yapmayı dene.', 'auth/weak-password': 'Şifre en az 6 karakter olmalı.', 'auth/invalid-credential': 'E-posta ya da şifre yanlış.', 'auth/wrong-password': 'E-posta ya da şifre yanlış.', 'auth/user-not-found': 'E-posta ya da şifre yanlış.', 'auth/too-many-requests': 'Çok fazla deneme oldu. Biraz sonra tekrar dene.', 'auth/network-request-failed': 'Bağlantı kurulamadı. İnternetini kontrol et.' };
async function authTry(f) { authMsg('Bekle…', 'dim'); for (const b of $('alog').querySelectorAll('button')) b.disabled = true; try { await f(); authMsg(''); } catch (e) { authMsg(AUTH_ERR[e.code] || 'Olmadı, tekrar dene. (' + str0(e.code || e.message, 60) + ')'); } for (const b of $('alog').querySelectorAll('button')) b.disabled = false; }
function authUi() {
  $('online').hidden = !NET.ready; $('alog').hidden = !!NET.user; $('ain').hidden = !NET.user; $('offnote').hidden = NET.ready; if (NET.user) $('amail').textContent = NET.user.mail;
}
$('blogin').onclick = () => authTry(() => NET.auth.signInWithEmailAndPassword($('mail').value.trim(), $('pass').value));
$('bsign').onclick = () => authTry(() => NET.auth.createUserWithEmailAndPassword($('mail').value.trim(), $('pass').value));
$('bforgot').onclick = () => { const m = $('mail').value.trim(); if (!m) return authMsg('Önce e-posta adresini yaz.'); authTry(() => NET.auth.sendPasswordResetEmail(m)).then(() => { if (!$('amsg').textContent) authMsg('Sıfırlama bağlantısı e-postana gönderildi.', 'good'); }); };
$('bout').onclick = () => { netFlush(true); NET.auth.signOut(); };
$('pass').addEventListener('keydown', e => { if (e.key === 'Enter') $('blogin').click(); });
$('bmove').onclick = () => { const g = loadSave(SAVE_KEY); if (!g || !NET.user || loadSave()) return; P = g; save(); netFlush(true); renderMenu(); };

// ---- sunucu ve kanallar ----
const CHKEY = 'demir-sancak-kanal'; NET.chan = 1; NET.tk = 0; NET.count = {};
try { NET.chan = clamp(+localStorage.getItem(CHKEY) || 1, 1, CHANNELS); } catch (e) { }
const others = o => Object.keys(o || {}).filter(k => k !== NET.uid).length, chanFull = i => (NET.count[i] || 0) >= ROOM_MAX;
const roomK = (i, m) => (m || (mode === 'menu' ? MAPS[(loadSave() || { map: 'maradon' }).map] : MAP)).k + i; // her haritanın kanalları ayrı
async function chanCount() { // kanallardaki oyuncu sayısı
  if (!NET.user || !NET.db) return; try { for (let i = 1; i <= CHANNELS; i++) NET.count[i] = others(await NET.db.get('rooms/' + roomK(i) + '/players')); } catch (e) { return; } chanUi(); if (panel === 'net' && document.activeElement.tagName !== 'INPUT') renderPanel();
}
function setChan(i) { NET.chan = i; try { localStorage.setItem(CHKEY, i); } catch (e) { } chanUi(); }
function chanUi() { $('chans').replaceChildren(...Array.from({ length: CHANNELS }, (_, k) => { const i = k + 1, n = NET.count[i], b = el('button', { type: 'button', className: NET.chan === i ? 'on' : '', onclick: () => setChan(i) }, el('strong', { textContent: 'Kanal ' + i }), el('span', { textContent: n === undefined ? '…' : chanFull(i) ? 'Dolu' : n + ' / ' + ROOM_MAX + ' oyuncu' })); b.setAttribute('aria-pressed', NET.chan === i); return b; })); }
setInterval(() => { if (mode === 'menu' && !document.hidden) chanCount(); }, 12000);
async function switchChan(i) { // oyun içinden kanal değiştirme
  if (NET.busy || (NET.on && i === NET.chan)) return; if (WAR.on || evOn()) return log('Savaş ya da kızıl gece sürerken kanal değiştirilmez', 'bad'); if (pl.combat > 0 || pl.dead) return log('Dövüşteyken kanal değiştirilmez', 'bad');
  await chanCount(); if (chanFull(i)) return log('Kanal ' + i + ' dolu', 'bad'); if (panel) { panel = null; hideTip(); } save(); netLeave(); setChan(i); setMode('pause'); await netStart(); if (!NET.on) log('Kanala bağlanılamadı. O tuşu yerine menüden yeniden dene.', 'bad');
}
const roomPath = (...p) => ['rooms', NET.room, ...p].join('/');
async function netStart() { // menüden oyuna giriş
  if (!NET.user) return startGame(); if (NET.busy) return; if (!NET.loaded) return authMsg('Bulut kaydın okunmadan girilemez. Sayfayı yenile.');
  NET.busy = true; authMsg('Bağlanılıyor: Kanal ' + NET.chan, 'dim'); let ok = false;
  try { await Promise.race([joinRoom(NET.chan), new Promise((_, no) => setTimeout(() => no(new Error('zaman')), 12000))]); ok = true; authMsg(''); } catch (e) { NET.tk++; netLeave(); authMsg(e.message === 'dolu' ? 'Kanal ' + NET.chan + ' dolu, diğer kanalı seç.' : ''); if (e.message === 'dolu' && mode === 'menu') { gateDone(); NET.busy = false; chanCount(); return; } }
  NET.busy = false; startGame(); if (ok) netEnter(); else log('Sunucuya bağlanılamadı, tek başına oynuyorsun. Kaydın bu cihazda.', 'bad');
}
async function joinRoom(ch) {
  const db = NET.db, me = NET.uid, tk = ++NET.tk, room = roomK(ch, MAP); if (others(await db.get('rooms/' + room + '/players')) >= ROOM_MAX) throw new Error('dolu'); if (tk !== NET.tk) return; NET.roomName = MAP.name + ', Kanal ' + ch;
  NET.room = room; NET.join = 0; const mine = roomPath('players', me), sess = 'sess/' + me; NET.boxes = ['sig/' + room + '/' + me, 'relay/' + room + '/' + me];
  await db.set(sess, NET.sid); for (const b of NET.boxes) await db.del(b);
  const put = async () => { for (const p of [mine, ...NET.boxes]) await db.gone(p); await db.set(mine, { n: P.name, c: P.cls, na: P.nation, l: P.lvl, s: NET.sid, j: NET.join || db.now }); }; await put(); if (tk !== NET.tk) { db.del(mine).catch(() => { }); return; } // zaman aşımından sonra geç gelen bağlantı
  NET.on = true; NET.host = false; let first = true, down = false;
  NET.offs.push(db.on(sess, v => { if (v && v !== NET.sid) netKick('Hesabın başka bir yerde açıldı.'); }));
  NET.offs.push(db.on('.info/connected', v => { if (!v) { down = true; return; } if (down && NET.on) { down = false; put().catch(() => { }); } }));
  for (const t of ['sig', 'relay']) NET.offs.push(db.added(t + '/' + room + '/' + me, () => { })); // kutuyu sıcak tutar
  await new Promise((ok, no) => { NET.offs.push(db.on(roomPath('players'), v => { roster(v || {}); if (first && v && v[me]) { first = false; ok(); } })); setTimeout(no, 9000); });
}
function roster(l) { // kanaldaki oyuncuların listesi değişti
  if (!NET.on) return; const me = l[NET.uid]; if (me && me.j) NET.join = me.j; if (!me) return;
  for (const [uid, r] of NET.peers) if (!l[uid] || l[uid].s !== r.sid) dropPeer(r);
  for (const uid in l) if (uid !== NET.uid && !NET.peers.has(uid) && NET.peers.size < ROOM_MAX + 2) addPeer(uid, l[uid]);
  const all = Object.keys(l).sort((a, b) => num0(l[a].j) - num0(l[b].j) || (a < b ? -1 : 1)), was = NET.host; NET.hostId = all[0]; NET.host = all[0] === NET.uid; if (NET.host !== was) netHostChange();
}
function netLeave() {
  if (NET.war || NET.ev) { NET.war = NET.ev = null; } const had = NET.room; for (const f of NET.offs.splice(0)) try { f(); } catch (e) { } for (const r of [...NET.peers.values()]) dropPeer(r, true);
  if (had && NET.db) for (const p of [roomPath('players', NET.uid), ...NET.boxes]) NET.db.del(p).catch(() => { });
  NET.on = false; NET.host = true; NET.room = null; NET.party = []; NET.seek = false; pl.stall = ''; NET.hostId = null; netUi(); netFlush(true);
}
function netKick(why) { if (mode !== 'menu') { save(); NET.dirty = false; $('tomenu').click(); } else netLeave(); authMsg(why); }

// ---- oyuncular arası bağlantı ----
// Önce doğrudan (WebRTC); 8 saniyede kurulamazsa mesajlar veritabanı üzerinden, seyreltilerek gider.
function addPeer(uid, o) {
  const r = { uid, sid: str0(o.s, 20), n: str0(o.n, 16) || 'Adsız', c: CLASSES[o.c] ? o.c : 'savasci', na: NATIONS[o.na] ? o.na : 'akdogan', l: clamp(num0(o.l), 1, MAX_LVL), via: 'bekliyor', pc: null, r: null, u: null, sent: {}, offs: [], t0: performance.now() };
  NET.peers.set(uid, r); const db = NET.db, inbox = t => [t, NET.room, NET.uid, uid].join('/'); r.out = t => [t, NET.room, uid, NET.uid].join('/');
  r.offs.push(db.added(inbox('sig'), (v, k) => { db.del(inbox('sig') + '/' + k); signal(r, v); }));
  r.offs.push(db.added(inbox('relay') + '/e', (v, k) => { db.del(inbox('relay') + '/e/' + k); got(r, v); }));
  for (const k of ['s', 'm', 'w', 'd']) r.offs.push(db.on(inbox('relay') + '/u/' + k, v => { if (v) got(r, v); }));
  if (NET.uid < uid) offer(r).catch(() => { }); // olmazsa zamanlayıcı sunucu yoluna geçirir
 r.timer = setTimeout(() => { if (r.via !== 'p2p') { r.via = 'sunucu'; peerOpen(r); } }, 8000);
  if (typeof peerJoin === 'function') peerJoin(r); netUi();
}
function dropPeer(r, quiet) { NET.peers.delete(r.uid); clearTimeout(r.timer); r.offs.forEach(f => f()); try { r.pc && r.pc.close(); } catch (e) { } r.gone = true; peerGone(r, quiet); netUi(); }
function newPc(r) {
  const pc = r.pc = new RTCPeerConnection(ICE); pc.onconnectionstatechange = () => { if (r.pc === pc && ['failed', 'closed'].includes(pc.connectionState) && !r.gone) { r.via = 'sunucu'; peerOpen(r); } }; pc.ondatachannel = e => wire(r, e.channel); return pc;
}
function wire(r, ch) {
  const k = ch.label === 'u' ? 'u' : 'r'; r[k] = ch; ch.onmessage = e => got(r, e.data); ch.onclose = () => { if (r[k] === ch && !r.gone && r.via === 'p2p') { r.via = 'sunucu'; } };
  ch.onopen = () => { if (r.r && r.u && r.r.readyState === 'open' && r.u.readyState === 'open') { r.via = 'p2p'; clearTimeout(r.timer); peerOpen(r); } };
}
const gathered = pc => new Promise(ok => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 1800); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
const sendSig = (r, t, pc) => NET.db.push(r.out('sig'), JSON.stringify({ t, s: NET.sid, d: pc.localDescription.sdp }));
async function offer(r) { const pc = newPc(r); wire(r, pc.createDataChannel('r')); wire(r, pc.createDataChannel('u', { ordered: false, maxRetransmits: 0 })); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (!r.gone) sendSig(r, 'o', pc); }
async function signal(r, raw) {
  try { const m = JSON.parse(raw); if (m.s !== r.sid || r.gone) return; // eski oturumdan kalan mesaj
    if (m.t === 'o') { const pc = newPc(r); await pc.setRemoteDescription({ type: 'offer', sdp: m.d }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); if (!r.gone) sendSig(r, 'a', pc); }
    else if (m.t === 'a' && r.pc && r.pc.signalingState === 'have-local-offer') await r.pc.setRemoteDescription({ type: 'answer', sdp: m.d });
  } catch (e) { }
}
function netPost(r, m, fast) { // fast: kaybolabilir, yalnızca sonuncusu önemli. Türü m.k'nin ilk harfi
  if (!r || r.gone) return; const s = JSON.stringify(m), ch = fast ? r.u : r.r;
  if (r.via === 'p2p' && ch && ch.readyState === 'open') { if (fast && ch.bufferedAmount > 60000) return; try { ch.send(s); } catch (e) { } return; }
  if (r.via !== 'sunucu' || m.k === 'fx') return; if (!fast) { NET.db.push(r.out('relay') + '/e', s).catch(() => { }); return; }
  const t = performance.now(); if (t - (r.sent[m.k] || 0) < RELAY_MS) return; r.sent[m.k] = t; NET.db.set(r.out('relay') + '/u/' + m.k, s).catch(() => { });
}
const netSend = (uid, m) => netPost(NET.peers.get(uid), m), netAll = (m, fast) => { for (const r of NET.peers.values()) netPost(r, m, fast); };
function got(r, raw) { if (!NET.on || r.gone || typeof raw !== 'string' || raw.length > 40000) return; let m; try { m = JSON.parse(raw); } catch (e) { return; } if (m && typeof m.k === 'string' && Object.hasOwn(ON, m.k)) try { ON[m.k](r, m); } catch (e) { console.warn('ağ mesajı', m.k, e); } }

// Çizim durunca da (sekme arkada, pencere örtülü) oyun akar: yoksa ev sahibi sekmeyi değiştirince yaratıklar donardı
let bgW = null, bgLast = 0;
try { bgW = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'], { type: 'text/javascript' }))); bgW.onmessage = () => { const n = performance.now(), dt = Math.min(0.1, (n - bgLast) / 1000); bgLast = n; if (n - last > 250 && NET.on && mode !== 'menu') tick(dt); }; } catch (e) { }

// ---- dünya sohbeti ----
let chatT = 0, chatOff = null;
function chatOpen() { if (chatOff) return; const t0 = Date.now(); chatOff = NET.db.added('chat', v => { if (!v || typeof v.m !== 'string' || NET.muted.has(v.u)) return; const m = { u: str0(v.u, 40), n: str0(v.n, 16), m: str0(v.m, 160) }; NET.chat.push(m); if (NET.chat.length > 40) NET.chat.shift(); if (num0(v.t) > t0 - 5000 || m.u === NET.uid) log(m.n + ': ' + m.m, 'say'); if (panel === 'net' && document.activeElement.tagName !== 'INPUT') renderPanel(); }, 30); NET.offs.push(() => { chatOff && chatOff(); chatOff = null; NET.chat = []; }); }
function chatSend(t) { t = t.trim().slice(0, 160); if (!t || !NET.on) return; if (performance.now() - chatT < 1500) return log('Biraz yavaş yaz', 'bad'); chatT = performance.now(); NET.db.push('chat', { u: NET.uid, n: P.name, m: t, t: NET.db.now }).catch(() => log('Mesaj gitmedi', 'bad')); }
