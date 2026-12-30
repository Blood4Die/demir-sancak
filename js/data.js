// Oyunun bütün dengesi burada: sınıflar, yaratıklar, eşyalar, görevler.
const $ = id => document.getElementById(id);
// Çevrimiçi durum. on: odada mıyız, host: yaratıkları biz mi yönetiyoruz (net.js, coop.js)
const NET = { on: false, host: true, tap: false, uid: null, user: null, ev: null, war: null, peers: new Map(), party: [] };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const NATIONS = {
  akdogan: { name: 'Akdoğan Hanlığı', color: 0xb3262e, css: '#e2575a', enemy: 'karakurt' },
  karakurt: { name: 'Karakurt Boyu', color: 0x1f7a8c, css: '#45b3c7', enemy: 'akdogan' },
};

const CLASSES = {
  savasci: { name: 'Savaşçı', desc: 'Kılıçla yakın dövüş. Canı en yüksek sınıf.', hpMul: 1.3, mp: 40, rate: 0.62, melee: 3.3, weapon: 'sword' },
  okcu: { name: 'Okçu', desc: 'Uzaktan vurur. Kafaya gelen ok çok daha fazla acıtır.', hpMul: 1, mp: 50, rate: 0.7, weapon: 'bow' },
  buyucu: { name: 'Büyücü', desc: 'Alan hasarı ve buz. Canı az, vuruşu ağır.', hpMul: 0.85, mp: 90, rate: 0.75, weapon: 'staff' },
  rahip: { name: 'Rahip', desc: 'Gürzle vurur, kendini iyileştirir, kalkan açar.', hpMul: 1.15, mp: 75, rate: 0.7, melee: 3.1, weapon: 'mace' },
};

// icon: 24x24 çizgi yolu. c: simge rengi. Etkileri game.js içindeki SKILL_FX'te.
const SKILLS = {
  savasci: [
    { id: 'cleave', name: 'Yarma', lvl: 1, mp: 8, cd: 4, c: '#c8553a', desc: 'Önündeki beş düşmana ağır darbe.', icon: 'M5 19 17 7M14 4l6 6M4 16l4 4' },
    { id: 'charge', name: 'Hücum', lvl: 3, mp: 12, cd: 8, c: '#c98a2e', desc: 'İleri atılır, çarptığını sersemletir.', icon: 'M3 12h14M12 6l6 6-6 6M3 7h5M3 17h5' },
    { id: 'whirl', name: 'Kasırga', lvl: 6, mp: 20, cd: 11, c: '#7d8fa8', desc: 'Çevrendeki herkese vurur.', icon: 'M12 12a3 3 0 1 1 3 3 6 6 0 1 1-6-6 9 9 0 1 1 9 11' },
    { id: 'roar', name: 'Savaş narası', lvl: 9, mp: 18, cd: 25, c: '#b3262e', desc: '12 saniye boyunca %30 fazla hasar.', icon: 'M4 9v6h4l6 4V5L8 9zM17 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12' },
    { id: 'slam', name: 'Yer sarsan', lvl: 12, mp: 26, cd: 14, c: '#8a6a48', desc: 'Sıçrayıp yere çakılır, çevreyi sersemletir.', icon: 'M12 3v11M8 10l4 4 4-4M3 20l4-3 3 3 3-3 3 3 5-3' },
    { id: 'blood', name: 'Kan darbesi', lvl: 15, mp: 24, cd: 10, c: '#9a1c34', desc: 'Tek düşmana çok ağır vurur, canının %20’sini geri verir.', icon: 'M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12M9 15a3 3 0 0 0 3 3' },
  ],
  okcu: [
    { id: 'triple', name: 'Üçlü ok', lvl: 1, mp: 9, cd: 4, c: '#c98a2e', desc: 'Yan yana üç ok atar.', icon: 'M4 20 12 4M12 20V4M20 20 12 4' },
    { id: 'leap', name: 'Geri sıçra', lvl: 3, mp: 10, cd: 7, c: '#5f8fb0', desc: 'Geri sıçrar, yakındakileri yavaşlatır.', icon: 'M20 18c0-8-8-12-15-7M5 5v6h6' },
    { id: 'rain', name: 'Ok yağmuru', lvl: 6, mp: 24, cd: 12, c: '#b06a2a', desc: 'Nişan aldığın yere iki saniye ok yağar.', icon: 'M6 3v12M12 6v13M18 3v12M4 13l2 3 2-3M10 17l2 3 2-3M16 13l2 3 2-3' },
    { id: 'poison', name: 'Zehirli ok', lvl: 9, mp: 14, cd: 8, c: '#5f9a3a', desc: 'Vurduğu düşman 6 saniye zehirlenir.', icon: 'M4 20 14 10M14 10l1-5 4-1-1 4zM6 14l4 4M17 14c2 3 3 4 3 5a2 2 0 0 1-5 0c0-1 1-2 2-5' },
    { id: 'pierce', name: 'Delici ok', lvl: 12, mp: 20, cd: 9, c: '#7a5fb0', desc: 'Yolundaki herkesi delip geçer.', icon: 'M2 12h19M16 7l5 5-5 5M8 6v12M12 8v8' },
    { id: 'focus', name: 'Kartal gözü', lvl: 15, mp: 22, cd: 26, c: '#3f7f8c', desc: '10 saniye boyunca kritik şansı %35 artar.', icon: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
  ],
  buyucu: [
    { id: 'fireball', name: 'Alev topu', lvl: 1, mp: 14, cd: 3.5, c: '#d8622a', desc: 'Çarptığı yerde patlar.', icon: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 4 4' },
    { id: 'frost', name: 'Buz halkası', lvl: 3, mp: 20, cd: 10, c: '#4a9ac8', desc: 'Çevrendekileri dondurur.', icon: 'M12 3v18M4 7.5l16 9M20 7.5l-16 9' },
    { id: 'meteor', name: 'Göktaşı', lvl: 6, mp: 36, cd: 13, c: '#a83a1c', desc: 'Nişan aldığın yere göktaşı düşer.', icon: 'M9 15m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M13 10l7-7M15 14l6-5M10 9l4-6' },
    { id: 'bolt', name: 'Zincir yıldırım', lvl: 9, mp: 22, cd: 6, c: '#6a6ad8', desc: 'Dört düşman arasında seken yıldırım.', icon: 'M13 2 5 14h6l-1 8 8-12h-6z' },
    { id: 'blink', name: 'Işınlan', lvl: 12, mp: 18, cd: 9, c: '#8a4ab0', desc: 'On metre ileri ışınlanır.', icon: 'M4 12h3M9 12h3M14 6l6 6-6 6M4 7h1M4 17h1' },
    { id: 'nova', name: 'Kor fırtınası', lvl: 15, mp: 48, cd: 18, c: '#e08a2a', desc: 'Çevrende dört kez patlayan ateş çemberi.', icon: 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2' },
  ],
  rahip: [
    { id: 'heal', name: 'Şifa', lvl: 1, mp: 16, cd: 6, c: '#4f9a4a', desc: 'Canının yaklaşık %40’ını geri verir.', icon: 'M12 4v16M4 12h16' },
    { id: 'smite', name: 'Kutsal darbe', lvl: 3, mp: 14, cd: 6, c: '#c9a02e', desc: 'Önündekilere vurur ve sersemletir.', icon: 'M7 21 14 10M12 4l7 5-3 5-7-5z' },
    { id: 'ward', name: 'Gök kalkanı', lvl: 6, mp: 26, cd: 20, c: '#5a7fb8', desc: '10 saniye az hasar alır, sert vurursun.', icon: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z' },
    { id: 'bless', name: 'Kutsama', lvl: 9, mp: 24, cd: 24, c: '#d8b04a', desc: '12 saniye boyunca can yenilenir, hasar azalır.', icon: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z' },
    { id: 'judge', name: 'Yargı ışığı', lvl: 12, mp: 30, cd: 11, c: '#e0c860', desc: 'Nişan aldığın yere gökten ışık iner.', icon: 'M9 2v12M15 2v12M12 2v14M4 20c4-4 12-4 16 0M7 17l-3-2M17 17l3-2' },
    { id: 'curse', name: 'Lanet', lvl: 15, mp: 28, cd: 15, c: '#7a3a8a', desc: 'Alandakiler yavaşlar, %30 fazla hasar alır.', icon: 'M12 4a7 7 0 0 0-4 13v3h8v-3a7 7 0 0 0-4-13M9.5 11v1M14.5 11v1M11 20v-2M13 20v-2' },
  ],
};
// Skill bar'a konabilen diğer işler
const ACTIONS = {
  hp: { name: 'Can iksiri', c: '#a8262e', icon: 'M9 3h6M10 3v6l-5 8a3 3 0 0 0 3 4h8a3 3 0 0 0 3-4l-5-8V3M7 15h10' },
  mp: { name: 'Mana iksiri', c: '#2a4fa8', icon: 'M9 3h6M10 3v6l-5 8a3 3 0 0 0 3 4h8a3 3 0 0 0 3-4l-5-8V3M7 15h10' },
  town: { name: 'Kasabaya dön', c: '#7a6a3a', desc: 'Dövüşte değilken kasabaya ışınlar.', cd: 60, icon: 'M3 21V9l3-3 3 3v3h6V9l3-3 3 3v12zM10 21v-5h4v5' },
};
ACTIONS.roll = { name: 'Savuştur', c: '#4a7a6a', desc: 'Yuvarlanır, 0,4 saniye hasar almazsın. Q tuşu da olur.', cd: 1.2, icon: 'M4 14a8 8 0 0 1 14-5M18 4v5h-5M20 12a8 8 0 0 1-13 6' };
const BUFFS = { ward: ['Gök kalkanı', '#5a7fb8'], roar: ['Savaş narası', '#b3262e'], focus: ['Kartal gözü', '#3f7f8c'], bless: ['Kutsama', '#d8b04a'] };

const HALF = 200; // harita yarıçapı
const ZONES = [
  { id: 'cayir', name: 'Kurt Çayırı', lvl: '1-3', x: 0, z: 95, r: 42 },
  { id: 'orman', name: 'Goblin Ormanı', lvl: '4-6', x: -108, z: 5, r: 44 },
  { id: 'mezar', name: 'Sessiz Mezarlık', lvl: '7-9', x: 108, z: 5, r: 42 },
  { id: 'sinir', name: 'Sınır Boyu', lvl: '10-13', x: 0, z: -98, r: 40 },
  { id: 'magara', name: 'Gorum’un Çukuru', lvl: '15', x: 0, z: -162, r: 12 },
];

const MOBS = {
  wolf: { name: 'Bozkurt', lvl: 1, zone: 'cayir', n: 9, body: 'quad', color: 0x6d6a70, spd: 4.7, range: 2, aggro: 9, h: 1.1 },
  boar: { name: 'Yaban Domuzu', lvl: 3, zone: 'cayir', n: 7, body: 'quad', color: 0x5b3a28, tusk: 1, scale: 1.15, spd: 4.3, range: 2.1, aggro: 8, h: 1.2 },
  goblin: { name: 'Goblin', lvl: 4, zone: 'orman', n: 9, skin: 0x6f9a3c, cloth: 0x5a3b22, weapon: 'club', scale: 0.78, ears: 1, spd: 4.8, range: 2, aggro: 12 },
  shaman: { name: 'Goblin Şaman', lvl: 6, zone: 'orman', n: 5, skin: 0x5d8a4a, cloth: 0x5c2a5e, weapon: 'staff', scale: 0.85, ears: 1, spd: 3.4, range: 16, aggro: 17, shot: 0x9be04a },
  skeleton: { name: 'İskelet Er', lvl: 7, zone: 'mezar', n: 9, skin: 0xd9d2bd, cloth: 0xc7bfa8, weapon: 'sword', thin: 1, spd: 4.4, range: 2.2, aggro: 13 },
  bonearcher: { name: 'İskelet Okçu', lvl: 9, zone: 'mezar', n: 6, skin: 0xd9d2bd, cloth: 0x5c4a3a, weapon: 'bow', thin: 1, spd: 3.5, range: 20, aggro: 21, shot: 0xe8dfc8 },
  soldier: { name: 'Sınır Askeri', lvl: 11, zone: 'sinir', n: 9, skin: 0xc99a74, cloth: 'enemy', weapon: 'sword', helm: 1, spd: 5, range: 2.3, aggro: 16, honor: 10 },
  marksman: { name: 'Sınır Nişancısı', lvl: 13, zone: 'sinir', n: 5, skin: 0xc99a74, cloth: 'enemy', weapon: 'bow', helm: 1, spd: 4, range: 22, aggro: 24, honor: 15, shot: 0xe8dfc8 },
  gorum: { name: 'Taş Dev Gorum', lvl: 15, zone: 'magara', n: 1, skin: 0x7b7468, cloth: 0x4a4038, weapon: 'club', scale: 2.7, spd: 4.2, range: 5.2, aggro: 24, boss: 1, honor: 150 },
};
const mobHp = d => Math.round((26 + d.lvl * 14 + d.lvl * d.lvl * 3.2) * (d.boss ? 9 : 1));
const mobAtk = d => (5 + d.lvl * 4) * (d.boss ? 1.8 : 1) * (d.atkMul || 1);
const mobXp = d => Math.round(13 * Math.pow(d.lvl, 1.25) * (d.boss ? 12 : d.elite ? 4 : 1));
const xpNeed = l => Math.round(60 * Math.pow(l, 1.85));
const MAX_LVL = 20;

// ---- yetenek seviyeleri ve pasifler ----
const SK_MAX = 5, SK_DMG = 0.12, SK_CD = 0.05; // her seviye: +%12 etki, -%5 bekleme
// Vuruş çarpanı (saldırının katı) ve menzil: yalnızca gösterim için, etkisi SKILL_FX'te
const SK_INFO = { cleave: [2.3, 4], charge: [1.4, 10], whirl: [2.4, 5.2], roar: [0], slam: [2.6, 9], blood: [3.4, 3.9], triple: [2.85, 45], leap: [0.6, 4.5], rain: [3.75, 38], poison: [1.2, 45], pierce: [2.3, 60], focus: [0], fireball: [1.9, 45], frost: [0.9, 7.5], meteor: [3.4, 38], bolt: [1.7, 32], blink: [0], nova: [4.2, 6.5], heal: [0], smite: [2.4, 4.2], ward: [0], bless: [0], judge: [2.8, 38], curse: [0.6, 38] };
const PASSIVES = {
  savasci: [{ id: 'p1', name: 'Silah ustalığı', lvl: 2, c: '#a85a3a', b: { atk: 4 }, icon: 'M5 19 16 8M14 5l5 5M8 13l3 3M4 20l2-2' }, { id: 'p2', name: 'Demir deri', lvl: 4, c: '#7a8698', b: { red: 3 }, icon: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 7v9M8 11h8' }, { id: 'p3', name: 'Kana susamış', lvl: 8, c: '#8a1f34', b: { leech: 1 }, icon: 'M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12' }],
  okcu: [{ id: 'p1', name: 'Yay ustalığı', lvl: 2, c: '#9a6a34', b: { atk: 4 }, icon: 'M6 3c10 3 10 15 0 18M6 3v18M3 12h16M16 9l3 3-3 3' }, { id: 'p2', name: 'Keskin göz', lvl: 4, c: '#3f7f8c', b: { crit: 3 }, icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 2v6M12 16v6M2 12h6M16 12h6' }, { id: 'p3', name: 'Çevik adım', lvl: 8, c: '#5f8f4a', b: { spd: 3 }, icon: 'M7 3v9l-3 4v3h9l7-3-6-4V3M4 7h-2M4 11h-2' }],
  buyucu: [{ id: 'p1', name: 'Büyü ustalığı', lvl: 2, c: '#7a4ab8', b: { skill: 5 }, icon: 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z' }, { id: 'p2', name: 'Derin zihin', lvl: 4, c: '#3560b0', b: { mp: 12 }, icon: 'M12 3c5 6 7 8 7 12a7 7 0 0 1-14 0c0-4 2-6 7-12M9 15c1 2 3 3 5 2' }, { id: 'p3', name: 'Element uyumu', lvl: 8, c: '#b8702a', b: { crit: 3 }, icon: 'M12 3l8 14H4zM12 9l4 7H8z' }],
  rahip: [{ id: 'p1', name: 'Gürz ustalığı', lvl: 2, c: '#a8823a', b: { atk: 4 }, icon: 'M6 20 14 11M12 5l6 6 2-4-4-4z' }, { id: 'p2', name: 'İnanç', lvl: 4, c: '#b04a4a', b: { hp: 5 }, icon: 'M12 20C4 14 3 9 6 6c3-2 5 0 6 2 1-2 3-4 6-2 3 3 2 8-6 14' }, { id: 'p3', name: 'Işık eli', lvl: 8, c: '#c9a83a', b: { skill: 5 }, icon: 'M12 7v13M7 12v5c0 3 10 3 10 0v-5M9 8V5M15 8V5M12 2v2' }],
};
const BONUS_TEXT = { atk: 'Saldırı', hp: 'Can', mp: 'Mana', skill: 'Yetenek gücü', red: 'Hasar azaltma', leech: 'Can çalma', crit: 'Kritik şansı', spd: 'Hareket hızı' };

const TIER_LVL = [1, 4, 8, 12];
const TIER_PRICE = [60, 380, 1300, 4200];
const ITEM_NAMES = {
  sword: ['Paslı Kılıç', 'Çelik Pala', 'Mezar Bekçisi', 'Gorum Yaran'],
  bow: ['Dal Yay', 'Boynuz Yay', 'Kemik Yay', 'Fırtına Yayı'],
  staff: ['Kuru Asa', 'Şaman Asası', 'Ruh Asası', 'Kor Asası'],
  mace: ['Tahta Gürz', 'Demir Gürz', 'Türbe Gürzü', 'Şafak Gürzü'],
  armor: ['Deri Yelek', 'Zincir Zırh', 'Kemik Zırh', 'Sınır Beyi Zırhı'],
  helm: ['Keçe Başlık', 'Demir Miğfer', 'Kafatası Miğfer', 'Sınır Beyi Miğferi'],
  pants: ['Deri Pantolon', 'Zincir Dizlik', 'Kemik Dizlik', 'Sınır Beyi Dizliği'],
  glove: ['Deri Eldiven', 'Demir Eldiven', 'Kemik Pençe', 'Sınır Beyi Eldiveni'],
  boots: ['Yumuşak Çizme', 'Demir Çizme', 'Kemik Çizme', 'Sınır Beyi Çizmesi'],
  neck: ['Boncuk Kolye', 'Diş Kolye', 'Ruh Kolyesi', 'Ejder Kolyesi'],
  ring: ['Bakır Yüzük', 'Kurt Yüzüğü', 'Ruh Yüzüğü', 'Ejder Yüzüğü'],
};
const SLOTS = { helm: 'Miğfer', armor: 'Zırh', pants: 'Pantolon', boots: 'Çizme', weapon: 'Silah', glove: 'Eldiven', neck: 'Kolye', ring: 'Yüzük' };
const DEF_SLOTS = ['armor', 'helm', 'pants', 'glove', 'boots'], BAG = 48, STORE = 64;
// Eşya sınıfı. rar: 0 Low, 1 Middle, 2 High, 3 Unique. Sınıf arttıkça güç ve ek özellik sayısı artar.
const RARITY = [
  { name: 'Low', mul: 1, css: '#cfc6b8' },
  { name: 'Middle', mul: 1.25, css: '#62b8f0' },
  { name: 'High', mul: 1.6, css: '#f5b83a' },
  { name: 'Unique', mul: 2.1, css: '#d58bff' },
];
const DROP_GRADE = { mob: [64, 26, 9, 1], boss: [0, 0, 70, 30], elite: [0, 58, 36, 6] };
const rollGrade = w => { let x = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return i; return 0; };
// Ek özellikler: [ad, birim, en az, en çok]. Değer eşya kademesiyle büyür.
const AFFIX = {
  guc: ['Güç', '', 1, 2.4], can: ['Dayanıklılık', '', 1, 2.4], zeka: ['Zekâ', '', 1, 2.4], crit: ['Kritik şansı', '%', 1, 2], leech: ['Can çalma', '%', 0.6, 1.1],
  red: ['Hasar azaltma', '%', 0.8, 1.5], spd: ['Hareket hızı', '%', 1, 1.8], gold: ['Altın bulma', '%', 4, 8],
};
const AFFIX_FOR = { weapon: ['guc', 'zeka', 'crit', 'leech'], ring: ['guc', 'zeka', 'crit', 'gold'], neck: ['can', 'zeka', 'leech', 'gold'], boots: ['can', 'spd', 'red'], glove: ['guc', 'crit', 'red'] };
function rollAffixes(slot, tier, n) {
  const pool = [...(AFFIX_FOR[slot] || ['guc', 'can', 'zeka', 'red'])], out = [];
  while (n-- > 0 && pool.length) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], a = AFFIX[k]; out.push([k, Math.max(1, Math.round(rand(a[2], a[3]) * (1 + tier * 0.75)))]); } return out;
}
// Element: unique silahların vuruş etkisi ve aura rengi
const ELEMENT = {
  fire: { name: 'Alev', c: 0xff6a20, css: '#ff8a4a', text: 'Vuruşların %30 ihtimalle yakar' }, ice: { name: 'Ayaz', c: 0x6ad0ff, css: '#8adcff', text: 'Vuruşların %30 ihtimalle yavaşlatır' },
  storm: { name: 'Yıldırım', c: 0x8f7cff, css: '#b3a5ff', text: 'Vuruşların %22 ihtimalle yakındaki düşmana seker' }, holy: { name: 'Işık', c: 0xffd35a, css: '#ffe08a', text: 'Vuruşların %35 ihtimalle canını yeniler' }, venom: { name: 'Zehir', c: 0x86ee3c, css: '#a8f06a', text: 'Vuruşların %40 ihtimalle zehirler' },
};
const UNIQUE_W = { sword: [['Ay Kıran', 'ice'], ['Kızıl Fetih', 'fire']], mace: [['Gök Tokmağı', 'storm'], ['Güneş Hükmü', 'holy']], staff: [['Ayaz Nefesi', 'ice'], ['Evren Yüreği', 'fire']], bow: [['Engerek', 'venom'], ['Gök Yarığı', 'storm']] };
const UNIQUE_A = { armor: 'Zırhı', helm: 'Miğferi', pants: 'Dizliği', glove: 'Eldiveni', boots: 'Çizmesi', neck: 'Kolyesi', ring: 'Yüzüğü' };
const SETS = { t1: 'Zincir takım', t2: 'Kemik takım', t3: 'Sınır Beyi takımı', u4: 'Bozkurt takımı', u5: 'Evren takımı' };
const SET_BONUS = [[3, { hp: 6 }, 'Can +%6'], [5, { atk: 8, red: 4 }, 'Saldırı +%8, hasar azaltma +%4']];
const lookOf = it => !it ? -1 : it.rar === 3 && it.slot !== 'weapon' ? (it.tier < 3 ? 4 : 5) : it.tier;
const setOf = it => !it || !DEF_SLOTS.includes(it.slot) ? null : it.rar === 3 ? 'u' + lookOf(it) : it.tier ? 't' + it.tier : null;
const elementOf = it => it && it.slot === 'weapon' && it.rar === 3 ? UNIQUE_W[it.kind][it.tier < 3 ? 0 : 1][1] : null;
const BASE = { weapon: [8, 17, 29, 44], armor: [5, 9, 15, 22], helm: [3, 5, 8, 12], pants: [2, 4, 7, 10], glove: [1, 2, 4, 6], boots: [1, 2, 4, 6], neck: [2, 4, 7, 10], ring: [2, 4, 7, 11] };
const HP_MUL = { armor: 4, helm: 2, pants: 2, glove: 1, boots: 1, neck: 6 };
// +1 .. +10 başarı oranları (yüzde)
const UP_CHANCE = [100, 100, 95, 85, 75, 65, 50, 35, 25, 15];
const upMul = p => 1 + p * 0.09 + Math.max(0, p - 6) * 0.09;
const upCost = it => Math.round(35 * (it.tier + 1) * (it.tier + 1) * (it.plus + 1));

let itemSeq = Date.now();
function makeItem(slot, tier, rar = 0, plus = 0, weapon = null) {
  return { id: ++itemSeq, slot, tier, rar, plus, kind: slot === 'weapon' ? weapon : slot, af: rollAffixes(slot, tier, rar) };
}
const baseName = it => it.rar < 3 ? ITEM_NAMES[it.kind][it.tier] : it.slot === 'weapon' ? UNIQUE_W[it.kind][it.tier < 3 ? 0 : 1][0] : (it.tier < 3 ? 'Bozkurt ' : 'Evren ') + UNIQUE_A[it.slot];
const itemName = it => baseName(it) + (it.plus ? ' +' + it.plus : '');
const itemPower = it => Math.round(BASE[it.slot][it.tier] * RARITY[it.rar].mul * upMul(it.plus));
function itemStats(it) {
  const p = itemPower(it);
  if (it.slot === 'weapon') return ['Saldırı +' + p];
  if (DEF_SLOTS.includes(it.slot)) return ['Savunma +' + p, 'Can +' + p * HP_MUL[it.slot]];
  if (it.slot === 'neck') return ['Can +' + p * 6, 'Yetenek gücü +%' + p];
  return ['Kritik +%' + p, 'Mana +' + p * 4];
}
const itemValue = it => Math.round(TIER_PRICE[it.tier] * 0.3 * RARITY[it.rar].mul * (1 + it.plus * 0.35));

const QUESTS = [
  { mob: 'wolf', n: 5, text: 'Çayırdaki bozkurtlar sürüye dadandı. Beşini indir.', gold: 60, xp: 50, gear: ['armor', 0] },
  { mob: 'boar', n: 5, text: 'Domuzlar tarlayı deşiyor. Beş yaban domuzu kes.', gold: 110, xp: 120, gear: ['helm', 0] },
  { mob: 'goblin', n: 6, text: 'Batıdaki ormanda goblinler kamp kurmuş. Altısını temizle.', gold: 200, xp: 260, gear: ['weapon', 1] },
  { mob: 'shaman', n: 4, text: 'Şamanlar uzaktan büyü atıyor, ağaçları siper al. Dördünü kes.', gold: 320, xp: 420, gear: ['armor', 1] },
  { mob: 'skeleton', n: 8, text: 'Doğudaki mezarlık uyandı. Sekiz iskelet eri devir.', gold: 520, xp: 800, gear: ['ring', 2] },
  { mob: 'bonearcher', n: 5, text: 'İskelet okçular yolu tutuyor. Beşini sustur.', gold: 700, xp: 1000, gear: ['weapon', 2] },
  { mob: 'soldier', n: 8, text: 'Düşman kuzeyde sınırı geçti. Sekiz sınır askeri öldür.', gold: 1200, xp: 1700, gear: ['armor', 3] },
  { mob: 'gorum', n: 1, text: 'Gorum en kuzeydeki çukurda bekliyor. Onu devir.', gold: 5000, xp: 3000, gear: ['weapon', 3] },
  { mob: 'soldier', n: 10, text: 'Sınır hiç boş kalmaz. On asker daha indir.', gold: 1500, xp: 1500, repeat: 1 },
];
const RANKS = [[0, 'Er'], [50, 'Onbaşı'], [150, 'Çavuş'], [400, 'Yüzbaşı'], [1000, 'Binbaşı'], [2500, 'Sınır Beyi']];
const rankOf = h => RANKS.filter(r => h >= r[0]).pop()[1];
