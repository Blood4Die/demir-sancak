// Oyunun bütün dengesi burada: sınıflar, yaratıklar, eşyalar, görevler.
const $ = id => document.getElementById(id);
// Çevrimiçi durum. on: odada mıyız, host: yaratıkları biz mi yönetiyoruz (net.js, coop.js)
const NET = { on: false, host: true, tap: false, uid: null, user: null, ev: null, war: null, peers: new Map(), party: [] };
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const NATIONS = {
  akdogan: { name: 'İnsan', color: 0x2f5fb8, css: '#78a4f5', enemy: 'karakurt' },
  karakurt: { name: 'Ork', color: 0xb3262e, css: '#e2575a', enemy: 'akdogan' },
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
    { id: 'charge', name: 'Hücum', lvl: 5, mp: 12, cd: 8, c: '#c98a2e', desc: 'İleri atılır, çarptığını sersemletir.', icon: 'M3 12h14M12 6l6 6-6 6M3 7h5M3 17h5' },
    { id: 'whirl', name: 'Kasırga', lvl: 12, mp: 20, cd: 11, c: '#7d8fa8', desc: 'Çevrendeki herkese vurur.', icon: 'M12 12a3 3 0 1 1 3 3 6 6 0 1 1-6-6 9 9 0 1 1 9 11' },
    { id: 'roar', name: 'Savaş narası', lvl: 20, mp: 18, cd: 25, c: '#b3262e', desc: '12 saniye boyunca %30 fazla hasar.', icon: 'M4 9v6h4l6 4V5L8 9zM17 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12' },
    { id: 'slam', name: 'Yer sarsan', lvl: 30, mp: 26, cd: 14, c: '#8a6a48', desc: 'Sıçrayıp yere çakılır, çevreyi sersemletir.', icon: 'M12 3v11M8 10l4 4 4-4M3 20l4-3 3 3 3-3 3 3 5-3' },
    { id: 'blood', name: 'Kan darbesi', lvl: 40, mp: 24, cd: 10, c: '#9a1c34', desc: 'Tek düşmana çok ağır vurur, canının %20’sini geri verir.', icon: 'M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12M9 15a3 3 0 0 0 3 3' },
    { id: 'doom', name: 'Kıyamet darbesi', lvl: 50, mp: 60, cd: 40, c: '#d83a1c', desc: 'Havalanıp çakılır, çevresini üç kez sarsar ve sersemletir.', icon: 'M12 2v9M8 7l4 4 4-4M12 13l3 3-3 5-3-5zM3 17l4 1M21 17l-4 1' },
  ],
  okcu: [
    { id: 'triple', name: 'Üçlü ok', lvl: 1, mp: 9, cd: 4, c: '#c98a2e', desc: 'Yan yana üç ok atar.', icon: 'M4 20 12 4M12 20V4M20 20 12 4' },
    { id: 'leap', name: 'Geri sıçra', lvl: 5, mp: 10, cd: 7, c: '#5f8fb0', desc: 'Geri sıçrar, yakındakileri yavaşlatır.', icon: 'M20 18c0-8-8-12-15-7M5 5v6h6' },
    { id: 'rain', name: 'Ok yağmuru', lvl: 12, mp: 24, cd: 12, c: '#b06a2a', desc: 'Nişan aldığın yere iki saniye ok yağar.', icon: 'M6 3v12M12 6v13M18 3v12M4 13l2 3 2-3M10 17l2 3 2-3M16 13l2 3 2-3' },
    { id: 'poison', name: 'Zehirli ok', lvl: 20, mp: 14, cd: 8, c: '#5f9a3a', desc: 'Vurduğu düşman 6 saniye zehirlenir.', icon: 'M4 20 14 10M14 10l1-5 4-1-1 4zM6 14l4 4M17 14c2 3 3 4 3 5a2 2 0 0 1-5 0c0-1 1-2 2-5' },
    { id: 'pierce', name: 'Delici ok', lvl: 30, mp: 20, cd: 9, c: '#7a5fb0', desc: 'Yolundaki herkesi delip geçer.', icon: 'M2 12h19M16 7l5 5-5 5M8 6v12M12 8v8' },
    { id: 'focus', name: 'Kartal gözü', lvl: 40, mp: 22, cd: 26, c: '#3f7f8c', desc: '10 saniye boyunca kritik şansı %35 artar.', icon: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0' },
    { id: 'hunt', name: 'Gök avı', lvl: 50, mp: 58, cd: 40, c: '#3a8ad8', desc: 'Dört yana dönen ok fırtınası, çevrendeki herkesi vurur.', icon: 'M12 12 4 4M4 8V4h4M12 12l8-8M16 4h4v4M12 12l8 8M20 16v4h-4M12 12l-8 8M8 20H4v-4' },
  ],
  buyucu: [
    { id: 'fireball', name: 'Alev topu', lvl: 1, mp: 14, cd: 3.5, c: '#d8622a', desc: 'Çarptığı yerde patlar.', icon: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 4 4' },
    { id: 'frost', name: 'Buz halkası', lvl: 5, mp: 20, cd: 10, c: '#4a9ac8', desc: 'Çevrendekileri dondurur.', icon: 'M12 3v18M4 7.5l16 9M20 7.5l-16 9' },
    { id: 'meteor', name: 'Göktaşı', lvl: 12, mp: 36, cd: 13, c: '#a83a1c', desc: 'Nişan aldığın yere göktaşı düşer.', icon: 'M9 15m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M13 10l7-7M15 14l6-5M10 9l4-6' },
    { id: 'bolt', name: 'Zincir yıldırım', lvl: 20, mp: 22, cd: 6, c: '#6a6ad8', desc: 'Dört düşman arasında seken yıldırım.', icon: 'M13 2 5 14h6l-1 8 8-12h-6z' },
    { id: 'blink', name: 'Işınlan', lvl: 30, mp: 18, cd: 9, c: '#8a4ab0', desc: 'On metre ileri ışınlanır.', icon: 'M4 12h3M9 12h3M14 6l6 6-6 6M4 7h1M4 17h1' },
    { id: 'nova', name: 'Kor fırtınası', lvl: 40, mp: 48, cd: 18, c: '#e08a2a', desc: 'Çevrende dört kez patlayan ateş çemberi.', icon: 'M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2' },
    { id: 'armag', name: 'Yıldız yağmuru', lvl: 50, mp: 90, cd: 45, c: '#e0401c', desc: 'Nişan aldığın alana art arda beş göktaşı düşer.', icon: 'M6 18m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M8 15l5-6M16 14m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M18 11l3-6M8 6l3-4' },
  ],
  rahip: [
    { id: 'heal', name: 'Şifa', lvl: 1, mp: 16, cd: 6, c: '#4f9a4a', desc: 'Canının yaklaşık %40’ını geri verir.', icon: 'M12 4v16M4 12h16' },
    { id: 'smite', name: 'Kutsal darbe', lvl: 5, mp: 14, cd: 6, c: '#c9a02e', desc: 'Önündekilere vurur ve sersemletir.', icon: 'M7 21 14 10M12 4l7 5-3 5-7-5z' },
    { id: 'ward', name: 'Gök kalkanı', lvl: 12, mp: 26, cd: 20, c: '#5a7fb8', desc: '10 saniye az hasar alır, sert vurursun.', icon: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z' },
    { id: 'bless', name: 'Kutsama', lvl: 20, mp: 24, cd: 24, c: '#d8b04a', desc: '12 saniye boyunca can yenilenir, hasar azalır.', icon: 'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z' },
    { id: 'judge', name: 'Yargı ışığı', lvl: 30, mp: 30, cd: 11, c: '#e0c860', desc: 'Nişan aldığın yere gökten ışık iner.', icon: 'M9 2v12M15 2v12M12 2v14M4 20c4-4 12-4 16 0M7 17l-3-2M17 17l3-2' },
    { id: 'curse', name: 'Lanet', lvl: 40, mp: 28, cd: 15, c: '#7a3a8a', desc: 'Alandakiler yavaşlar, %30 fazla hasar alır.', icon: 'M12 4a7 7 0 0 0-4 13v3h8v-3a7 7 0 0 0-4-13M9.5 11v1M14.5 11v1M11 20v-2M13 20v-2' },
    { id: 'heaven', name: 'Göklerin hükmü', lvl: 50, mp: 80, cd: 45, c: '#f0d060', desc: 'Canını tazeler, çevrene üç dalga kutsal ışık indirir.', icon: 'M12 2v20M5 7h14M8 12h8M4 21c5-5 11-5 16 0' },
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

const HALF = 370, TOWN = 44; // harita yarıçapı, kasaba surunun uzaklığı
const myNat = () => typeof P !== 'undefined' && P ? P.nation : 'akdogan'; // karakter yokken insan sayılır
const ZONES = MAP.zones, zAt = id => ZONES.find(q => q.id === id); // bulunduğumuz haritanın bölgeleri
// Bölgeyi bütün haritalarda arar: önce Maradon, sonra kendi yurdu, sonra cephe
const myMaps = () => [MAPS.maradon, MAPS[HOME_OF[myNat()]], MAPS.cephe];
const mapOfZone = id => myMaps().find(m => m.zones.some(z => z.id === id)), zoneInfo = id => zAt(id) || mapOfZone(id).zones.find(z => z.id === id), mapsOfZone = id => myMaps().filter(m => m.zones.some(z => z.id === id));
const zoneText = id => zoneInfo(id).name + (zAt(id) ? '' : ', ' + mapOfZone(id).name);

// hpm, dm: can ve hasar çarpanı. Vurucular çok acıtır ama çabuk ölür, dayanıklılar tersi.
const MOBS = {
  wolf: { name: 'Bozkurt', lvl: 1, zone: 'cayir', n: 9, body: 'quad', color: 0x6d6a70, spd: 4.7, range: 2, aggro: 9, h: 1.1 },
  boar: { name: 'Yaban Domuzu', lvl: 3, zone: 'cayir', n: 7, body: 'quad', color: 0x5b3a28, tusk: 1, scale: 1.15, spd: 4.3, range: 2.1, aggro: 8, h: 1.2, hpm: 1.2, dm: 0.9 },
  goblin: { name: 'Goblin', lvl: 5, zone: 'orman', n: 9, skin: 0x6f9a3c, cloth: 0x5a3b22, weapon: 'club', scale: 0.78, ears: 1, spd: 4.8, range: 2, aggro: 12 },
  shaman: { name: 'Goblin Şaman', lvl: 8, zone: 'orman', n: 5, skin: 0x5d8a4a, cloth: 0x5c2a5e, weapon: 'staff', scale: 0.85, ears: 1, spd: 3.4, range: 16, aggro: 17, shot: 0x9be04a, hpm: 0.6, dm: 1.4 },
  ogre: { name: 'Orman Devi', lvl: 9, zone: 'orman', n: 3, skin: 0x7a8a4a, cloth: 0x4a3420, weapon: 'club', scale: 1.7, ears: 1, spd: 3.6, range: 3.4, aggro: 12, hpm: 2.4, dm: 0.7 },
  skeleton: { name: 'İskelet Er', lvl: 11, zone: 'mezar', n: 9, skin: 0xd9d2bd, cloth: 0xc7bfa8, weapon: 'sword', thin: 1, spd: 4.4, range: 2.2, aggro: 13 },
  bonearcher: { name: 'İskelet Okçu', lvl: 13, zone: 'mezar', n: 6, skin: 0xd9d2bd, cloth: 0x5c4a3a, weapon: 'bow', thin: 1, spd: 3.5, range: 20, aggro: 21, shot: 0xe8dfc8, hpm: 0.7, dm: 1.2 },
  bear: { name: 'Mağara Ayısı', lvl: 15, zone: 'vadi', n: 6, body: 'quad', color: 0x4a3226, bear: 1, scale: 1.75, spd: 4.4, range: 2.9, aggro: 11, h: 1.2, hpm: 2.2, dm: 0.75 },
  bandit: { name: 'Haydut', lvl: 16, zone: 'vadi', n: 8, skin: 0xb98a64, cloth: 0x4a4438, weapon: 'sword', wtier: 1, hood: 1, look: { armor: 0, glove: 0, boots: 0, pants: 0 }, spd: 5.6, range: 2.2, aggro: 15, hpm: 0.6, dm: 1.7 },
  ambusher: { name: 'Pusucu', lvl: 18, zone: 'vadi', n: 4, skin: 0xa8714c, cloth: 0x5a4a2a, weapon: 'bow', wtier: 1, hood: 1, look: { armor: 0, boots: 0 }, spd: 4, range: 21, aggro: 23, shot: 0xe8dfc8, hpm: 0.75, dm: 1.2 },
  soldier: { name: 'Kaçak Asker', lvl: 20, zone: 'sinir', n: 9, skin: 0xc99a74, cloth: 'enemy', weapon: 'sword', helm: 1, spd: 5, range: 2.3, aggro: 16, honor: 10, hpm: 1.15 },
  marksman: { name: 'Kaçak Nişancı', lvl: 22, zone: 'sinir', n: 5, skin: 0xc99a74, cloth: 'enemy', weapon: 'bow', helm: 1, spd: 4, range: 22, aggro: 24, honor: 15, shot: 0xe8dfc8, hpm: 0.75, dm: 1.25 },
  direwolf: { name: 'Ulu Kurt', lvl: 28, zone: 'kara', n: 9, body: 'quad', color: 0x3a3438, scale: 1.45, lit: 0xffc04a, spd: 6, range: 2.6, aggro: 14, h: 1.1, hpm: 0.75, dm: 1.4 },
  treant: { name: 'Kadim Ağaç', lvl: 34, zone: 'kara', n: 5, body: 'golem', skin: 0x5a4430, lit: 0x8af04a, scale: 1.6, spd: 3.3, range: 3.5, aggro: 12, hpm: 2.5, dm: 0.65 },
  hguard: { name: 'Muhafızı', foe: 1, lvl: 30, zone: 'karakol', n: 9, skin: 0xc99a74, cloth: 'enemy', weapon: 'sword', wtier: 3, look: { armor: 3, helm: 3, glove: 3, boots: 3, pants: 3 }, spd: 5.2, range: 2.4, aggro: 16, honor: 14, hpm: 1.15 },
  hbow: { name: 'Okçusu', foe: 1, lvl: 33, zone: 'karakol', n: 5, skin: 0xc99a74, cloth: 'enemy', weapon: 'bow', wtier: 3, look: { armor: 1, helm: 1, glove: 1, boots: 1, pants: 1 }, spd: 4.2, range: 22, aggro: 24, honor: 18, shot: 0xe8dfc8, hpm: 0.75, dm: 1.25 },
  bloodguard: { name: 'Akıncısı', foe: 1, lvl: 42, zone: 'meydan', n: 10, skin: 0xc99a74, cloth: 'enemy', weapon: 'sword', wtier: 5, look: { armor: 7, helm: 7, glove: 7, boots: 7, pants: 7 }, spd: 5.6, range: 2.4, aggro: 17, honor: 25 },
  reaper: { name: 'Kan Biçen', lvl: 48, zone: 'meydan', n: 7, skin: 0x8a2a2a, cloth: 0x2a0c10, weapon: 'staff', wtier: 7, robe: 1, hood: 1, spd: 4, range: 18, aggro: 20, shot: 0xff3a4a, honor: 25, hpm: 0.6, dm: 1.7 },
  ardan: { name: 'Kan Beyi Ardan', lvl: 60, zone: 'kan', n: 1, skin: 0x8a3a34, cloth: 0x4a0c14, weapon: 'sword', wtier: 7, look: { armor: 5, helm: 5, glove: 5, boots: 5, pants: 5 }, scale: 2.6, spd: 5, range: 5.3, aggro: 24, h: 2, boss: 1, honor: 500 },
  gorum: { name: 'Taş Dev Gorum', lvl: 24, zone: 'magara', n: 1, body: 'golem', skin: 0x7b7468, scale: 2.7, spd: 4.2, range: 5.2, aggro: 24, boss: 1, honor: 150 },
  spider: { name: 'Bataklık Örümceği', lvl: 25, zone: 'bataklik', n: 9, body: 'crawl', color: 0x3c4430, lit: 0xa6f04a, spd: 6, range: 2.3, aggro: 14, h: 0.95, hpm: 0.55, dm: 1.8 },
  swamp: { name: 'Çamur Devi', lvl: 28, zone: 'bataklik', n: 5, body: 'golem', skin: 0x4c5638, lit: 0x9adf4a, scale: 1.35, spd: 3.5, range: 3.1, aggro: 12, hpm: 2.5, dm: 0.65 },
  hag: { name: 'Bataklık Cadısı', lvl: 29, zone: 'bataklik', n: 4, skin: 0x8a9a6a, cloth: 0x34402c, weapon: 'staff', wtier: 4, robe: 1, hood: 1, spd: 3.6, range: 17, aggro: 19, shot: 0x9adf4a, hpm: 0.6, dm: 1.5 },
  queen: { name: 'Örümcek Ana', lvl: 32, zone: 'yuva', n: 1, body: 'crawl', color: 0x2a2030, lit: 0xc04aff, scale: 3, spd: 4.6, range: 4.6, aggro: 24, h: 0.95, boss: 1, honor: 200 },
  scorpion: { name: 'Kum Akrebi', lvl: 32, zone: 'col', n: 8, body: 'crawl', sting: 1, color: 0x9a5a2c, lit: 0xffc04a, scale: 1.15, spd: 5, range: 2.5, aggro: 13, h: 0.9, venom: 1 },
  raider: { name: 'Çöl Akıncısı', lvl: 34, zone: 'col', n: 7, skin: 0x9a6a44, cloth: 0xb0562c, weapon: 'sword', wtier: 5, look: { armor: 7, glove: 7, boots: 0, pants: 0 }, hood: 1, spd: 6, range: 2.3, aggro: 17, hpm: 0.6, dm: 1.75 },
  sandgolem: { name: 'Kum Golemi', lvl: 37, zone: 'col', n: 4, body: 'golem', skin: 0xb08a54, lit: 0x4ad8d0, scale: 1.5, spd: 3.4, range: 3.3, aggro: 12, hpm: 2.6, dm: 0.65 },
  icewolf: { name: 'Buz Kurdu', lvl: 39, zone: 'buz', n: 8, body: 'quad', color: 0xa8c0d4, scale: 1.3, spd: 6, range: 2.4, aggro: 15, h: 1.1 },
  icewitch: { name: 'Ayaz Cadısı', lvl: 42, zone: 'buz', n: 5, skin: 0xb4cfe0, cloth: 0x3c6a94, weapon: 'staff', wtier: 6, robe: 1, hood: 1, spd: 3.8, range: 18, aggro: 20, shot: 0x8adcff, hpm: 0.6, dm: 1.6 },
  icegiant: { name: 'Buzul Devi', lvl: 44, zone: 'buz', n: 4, body: 'golem', skin: 0x7fa4bc, lit: 0x7fe0ff, scale: 1.7, spd: 3.5, range: 3.6, aggro: 12, hpm: 2.7, dm: 0.65 },
  icelord: { name: 'Buz Beyi', lvl: 47, zone: 'taht', n: 1, skin: 0xb4cfe0, cloth: 0x2c5a8a, weapon: 'sword', wtier: 6, look: { armor: 8, helm: 8, glove: 8, boots: 8, pants: 8 }, scale: 2.2, spd: 4.6, range: 4.8, aggro: 24, h: 2, boss: 1, honor: 300 },
  imp: { name: 'Kor İblisi', lvl: 46, zone: 'yanar', n: 8, skin: 0xb83a24, cloth: 0x2a1a1a, weapon: 'sword', wtier: 7, ears: 1, scale: 0.9, spd: 6.4, range: 2.2, aggro: 16, hpm: 0.5, dm: 1.9 },
  hound: { name: 'Cehennem Tazısı', lvl: 48, zone: 'yanar', n: 7, body: 'quad', color: 0x3a1c18, scale: 1.4, lit: 0xff5a1a, spd: 6.4, range: 2.5, aggro: 15, h: 1.1 },
  lavagolem: { name: 'Lav Golemi', lvl: 51, zone: 'yanar', n: 4, body: 'golem', skin: 0x4a3630, lit: 0xff5a14, scale: 1.7, spd: 3.5, range: 3.6, aggro: 12, hpm: 2.8, dm: 0.7 },
  darkknight: { name: 'Kara Şövalye', lvl: 54, zone: 'harabe', n: 8, skin: 0x8a8494, cloth: 0x3a1c34, weapon: 'sword', wtier: 7, look: { armor: 9, helm: 9, glove: 9, boots: 9, pants: 9 }, scale: 1.1, spd: 5.2, range: 2.6, aggro: 17, hpm: 1.2 },
  deathmage: { name: 'Ölüm Büyücüsü', lvl: 57, zone: 'harabe', n: 5, skin: 0xa8a0b0, cloth: 0x2a1c3a, weapon: 'staff', wtier: 7, robe: 1, hood: 1, spd: 3.9, range: 19, aggro: 21, shot: 0xc04aff, hpm: 0.6, dm: 1.7 },
  guardian: { name: 'Tapınak Muhafızı', lvl: 59, zone: 'harabe', n: 4, body: 'golem', skin: 0x8a8478, lit: 0xc04aff, scale: 1.9, spd: 3.6, range: 3.8, aggro: 13, hpm: 3, dm: 0.7 },
  hakan: { name: 'Kara Hakan', lvl: 63, zone: 'saray', n: 1, skin: 0x6a5a6a, cloth: 0x5a1020, weapon: 'sword', wtier: 7, look: { armor: 9, helm: 9, glove: 9, boots: 9, pants: 9 }, scale: 2.5, spd: 5, range: 5.2, aggro: 26, h: 2, boss: 1, honor: 500 },
};
const mobHp = d => Math.round((26 + d.lvl * 14 + d.lvl * d.lvl * 2.2) * (1.2 + d.lvl * 0.036) * (d.boss ? 22 : 1) * (d.hpm || 1));
const mobAtk = d => (5 + d.lvl * 4) * (1.1 + d.lvl * 0.026) * (d.boss ? 2 : 1) * (d.atkMul || 1) * (d.dm || 1);
const mobXp = d => Math.round(13 * Math.pow(d.lvl, 1.25) * (d.boss ? 12 : d.elite ? 4 : 1) * ((d.hpm || 1) > 2 ? 1.8 : 1));
const xpNeed = l => Math.round(60 * Math.pow(l, 1.85) * (1 + l / 60));
const MAX_LVL = 63;
const mobName = d => (d.foe ? NATIONS[NATIONS[myNat()].enemy].name + ' ' : '') + d.name; // karşı ırkın askeri: Ork Muhafızı, İnsan Muhafızı
const traitOf = d => d.boss ? 'Boss' : (d.hpm || 1) >= 2 ? 'Dayanıklı: canı çok, hasarı düşük' : (d.hpm || 1) <= 0.75 ? 'Vurucu: canı az, hasarı yüksek' : 'Dengeli';

// Canavara özel ganimet: [eşya türü, kademe, yüzde]. Başka yerden düşmez.
const DROPS = {
  wolf: [['boots', 0, 9], ['glove', 0, 9], ['ring', 0, 5]], boar: [['armor', 0, 8], ['helm', 0, 8], ['pants', 0, 8], ['belt', 0, 6]],
  goblin: [['sword', 1, 4], ['bow', 1, 4], ['boots', 1, 5], ['ear', 1, 4]], shaman: [['staff', 1, 6], ['neck', 1, 7]], ogre: [['mace', 1, 10], ['armor', 1, 10], ['helm', 1, 9], ['belt', 1, 9]],
  skeleton: [['sword', 2, 5], ['pants', 1, 6], ['glove', 1, 6], ['ear', 1, 5]], bonearcher: [['bow', 2, 7], ['ring', 1, 8], ['belt', 1, 5]],
  bear: [['mace', 2, 7], ['armor', 2, 8], ['belt', 2, 7]], bandit: [['staff', 2, 5], ['neck', 2, 6], ['glove', 2, 6], ['ear', 2, 5]], ambusher: [['boots', 2, 9], ['helm', 2, 9], ['ring', 2, 5]],
  soldier: [['sword', 3, 4], ['helm', 3, 5], ['pants', 2, 6], ['belt', 3, 4]], marksman: [['bow', 3, 7], ['boots', 3, 8], ['ring', 2, 7], ['ear', 3, 4]],
  direwolf: [['sword', 4, 4], ['boots', 4, 6], ['ear', 4, 5]], treant: [['mace', 4, 9], ['helm', 4, 9], ['belt', 4, 7]], hguard: [['sword', 4, 5], ['glove', 4, 6], ['ring', 4, 5]], hbow: [['bow', 4, 7], ['pants', 4, 7], ['neck', 4, 5]],
  bloodguard: [['sword', 6, 4], ['armor', 5, 6], ['glove', 6, 5]], reaper: [['staff', 6, 7], ['ring', 6, 6], ['ear', 6, 5]], ardan: [['mace', 7, 40], ['staff', 7, 40], ['bow', 7, 40], ['helm', 7, 40], ['neck', 7, 35], ['ring', 7, 35]],
  gorum: [['mace', 3, 45], ['staff', 3, 45], ['armor', 3, 40], ['neck', 3, 30], ['belt', 3, 35]],
  spider: [['bow', 4, 4], ['glove', 3, 6], ['ear', 3, 5]], swamp: [['mace', 4, 9], ['armor', 4, 9], ['belt', 4, 8]], hag: [['staff', 4, 8], ['ring', 3, 9], ['pants', 3, 8], ['ear', 4, 6]],
  queen: [['sword', 4, 45], ['helm', 4, 40], ['neck', 4, 35], ['pants', 4, 40], ['ear', 4, 40]],
  scorpion: [['bow', 5, 5], ['boots', 4, 7], ['ring', 4, 5]], raider: [['sword', 5, 5], ['glove', 4, 7], ['neck', 5, 4], ['ear', 5, 4]], sandgolem: [['mace', 5, 10], ['armor', 5, 10], ['ring', 4, 9], ['belt', 5, 8]],
  icewolf: [['boots', 5, 6], ['glove', 5, 6], ['ear', 5, 5]], icewitch: [['staff', 5, 9], ['ring', 5, 7], ['neck', 5, 5]], icegiant: [['helm', 5, 10], ['pants', 5, 10], ['belt', 6, 7]],
  icelord: [['sword', 6, 40], ['staff', 6, 40], ['armor', 6, 35], ['neck', 6, 30], ['belt', 6, 35]],
  imp: [['bow', 6, 5], ['glove', 6, 6], ['ear', 6, 5]], hound: [['boots', 6, 7], ['ring', 6, 5], ['belt', 6, 5]], lavagolem: [['mace', 6, 11], ['helm', 6, 10], ['pants', 6, 10], ['neck', 6, 6]],
  darkknight: [['sword', 7, 4], ['helm', 7, 4], ['pants', 7, 4], ['belt', 7, 4]], deathmage: [['staff', 7, 6], ['neck', 7, 5], ['glove', 7, 6], ['ear', 7, 5]], guardian: [['mace', 7, 9], ['boots', 7, 9], ['ring', 7, 6]],
  hakan: [['bow', 7, 45], ['armor', 7, 50], ['ring', 7, 40], ['sword', 7, 35], ['ear', 7, 40], ['belt', 7, 40]],
};
const WKIND = { sword: 'savasci', bow: 'okcu', staff: 'buyucu', mace: 'rahip' };
const dropItem = ([k, tier], rar, plus = 0) => WKIND[k] ? makeItem('weapon', tier, rar, plus, k) : makeItem(k, tier, rar, plus);

// ---- yetenek seviyeleri ve pasifler ----
const SK_MAX = 10, SK_DMG = 0.08, SK_CD = 0.03; // her seviye: +%8 etki, -%3 bekleme
// Vuruş çarpanı (saldırının katı) ve menzil: yalnızca gösterim için, etkisi SKILL_FX'te
const SK_INFO = { cleave: [2.3, 4], charge: [1.4, 10], whirl: [2.4, 5.2], roar: [0], slam: [2.6, 9], blood: [3.4, 3.9], triple: [2.85, 45], leap: [0.6, 4.5], rain: [3.75, 38], poison: [1.2, 45], pierce: [2.3, 60], focus: [0], fireball: [1.9, 45], frost: [0.9, 7.5], meteor: [3.4, 38], bolt: [1.7, 32], blink: [0], nova: [4.2, 6.5], heal: [0], smite: [2.4, 4.2], ward: [0], bless: [0], judge: [2.8, 38], curse: [0.6, 38], doom: [6.6, 8], hunt: [5.6, 13], armag: [9, 38], heaven: [5.4, 11] };
const PASSIVES = {
  savasci: [{ id: 'p1', name: 'Silah ustalığı', lvl: 2, c: '#a85a3a', b: { atk: 3 }, icon: 'M5 19 16 8M14 5l5 5M8 13l3 3M4 20l2-2' }, { id: 'p2', name: 'Demir deri', lvl: 6, c: '#7a8698', b: { red: 1.5 }, icon: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 7v9M8 11h8' }, { id: 'p3', name: 'Kana susamış', lvl: 14, c: '#8a1f34', b: { leech: 0.5 }, icon: 'M12 3c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12' }, { id: 'p4', name: 'Sarsılmaz', lvl: 24, c: '#7a5a3a', b: { hp: 3 }, icon: 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z' }, { id: 'p5', name: 'Savaş ustası', lvl: 38, c: '#c04a2a', b: { skill: 2.5 }, icon: 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z' }],
  okcu: [{ id: 'p1', name: 'Yay ustalığı', lvl: 2, c: '#9a6a34', b: { atk: 3 }, icon: 'M6 3c10 3 10 15 0 18M6 3v18M3 12h16M16 9l3 3-3 3' }, { id: 'p2', name: 'Keskin göz', lvl: 6, c: '#3f7f8c', b: { crit: 2 }, icon: 'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0-16 0M12 2v6M12 16v6M2 12h6M16 12h6' }, { id: 'p3', name: 'Çevik adım', lvl: 14, c: '#5f8f4a', b: { spd: 1.5 }, icon: 'M7 3v9l-3 4v3h9l7-3-6-4V3M4 7h-2M4 11h-2' }, { id: 'p4', name: 'Zayıf nokta', lvl: 24, c: '#a83a4a', b: { skill: 3 }, icon: 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z' }, { id: 'p5', name: 'Avcı kanı', lvl: 38, c: '#4a7a4a', b: { leech: 0.4 }, icon: 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z' }],
  buyucu: [{ id: 'p1', name: 'Büyü ustalığı', lvl: 2, c: '#7a4ab8', b: { skill: 3 }, icon: 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z' }, { id: 'p2', name: 'Derin zihin', lvl: 6, c: '#3560b0', b: { mp: 7 }, icon: 'M12 3c5 6 7 8 7 12a7 7 0 0 1-14 0c0-4 2-6 7-12M9 15c1 2 3 3 5 2' }, { id: 'p3', name: 'Element uyumu', lvl: 14, c: '#b8702a', b: { crit: 2 }, icon: 'M12 3l8 14H4zM12 9l4 7H8z' }, { id: 'p4', name: 'Büyü kalkanı', lvl: 24, c: '#4a6a9a', b: { red: 1.5 }, icon: 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z' }, { id: 'p5', name: 'Yoğun güç', lvl: 38, c: '#a83ac0', b: { atk: 3 }, icon: 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z' }],
  rahip: [{ id: 'p1', name: 'Gürz ustalığı', lvl: 2, c: '#a8823a', b: { atk: 3 }, icon: 'M6 20 14 11M12 5l6 6 2-4-4-4z' }, { id: 'p2', name: 'İnanç', lvl: 6, c: '#b04a4a', b: { hp: 3 }, icon: 'M12 20C4 14 3 9 6 6c3-2 5 0 6 2 1-2 3-4 6-2 3 3 2 8-6 14' }, { id: 'p3', name: 'Işık eli', lvl: 14, c: '#c9a83a', b: { skill: 3 }, icon: 'M12 7v13M7 12v5c0 3 10 3 10 0v-5M9 8V5M15 8V5M12 2v2' }, { id: 'p4', name: 'Kutsal deri', lvl: 24, c: '#8a8ab0', b: { red: 1.5 }, icon: 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z' }, { id: 'p5', name: 'Adanmışlık', lvl: 38, c: '#d0a040', b: { mp: 6 }, icon: 'M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z' }],
};
const BONUS_TEXT = { atk: 'Saldırı', hp: 'Can', mp: 'Mana', skill: 'Yetenek gücü', red: 'Hasar azaltma', leech: 'Can çalma', crit: 'Kritik şansı', spd: 'Hareket hızı' };

// Statlar: taban değer sınıfa göre, üstüne oyuncunun dağıttığı puan gelir
const STATS = { guc: ['STR', 'Güç'], can: ['HP', 'Can'], dex: ['DEX', 'Çeviklik'], zeka: ['INT', 'Zekâ'], mana: ['MP', 'Mana'] };
const ST_BASE = { savasci: { guc: 65, can: 65, dex: 60, zeka: 50, mana: 50 }, okcu: { guc: 60, can: 60, dex: 70, zeka: 50, mana: 50 }, buyucu: { guc: 50, can: 50, dex: 60, zeka: 70, mana: 70 }, rahip: { guc: 65, can: 60, dex: 50, zeka: 60, mana: 55 } };
const ST_MAIN = { savasci: 'guc', okcu: 'dex', buyucu: 'zeka', rahip: 'guc' }, ST_MIX = { savasci: { guc: 2, can: 1 }, okcu: { dex: 2, can: 1 }, buyucu: { zeka: 1.5, mana: 0.7, can: 0.8 }, rahip: { guc: 1.5, zeka: 0.7, can: 0.8 } }; // ST_MIX: önerilen dağılım
// Bir eşyayı kuşanmak için gereken statlar. Çarpan, kademenin seviyesiyle büyür; seviye şartı yoktur
const NEED_W = { sword: { guc: 2 }, bow: { dex: 2 }, staff: { zeka: 1.4, mana: 0.6 }, mace: { guc: 1.4, zeka: 0.6 } };
function needOf(it) { // [[stat, değer]]
  const c = it.slot === 'weapon' ? WKIND[it.kind] : P.cls, k = it.slot === 'weapon' ? NEED_W[it.kind] : JEWEL.includes(it.slot) ? { [ST_MAIN[c]]: 1 } : { [ST_MAIN[c]]: 1.3, can: 0.6 }; return Object.entries(k).map(([s, v]) => [s, ST_BASE[c][s] + Math.round(v * (TIER_LVL[it.tier] - 1))]);
}
const statOf = k => ST_BASE[P.cls][k] + P.st[k], canWear = it => it.slot !== 'mat' && needOf(it).every(([s, v]) => statOf(s) >= v); // eşyanın verdiği stat sayılmaz
const needText = it => needOf(it).map(([s, v]) => STATS[s][0] + ' ' + v).join(', ');
const TIER_LVL = [1, 6, 12, 19, 27, 36, 46, 56], TIERS = 8;
const TIER_PRICE = [60, 380, 1300, 3600, 9000, 20000, 42000, 85000];
const ITEM_NAMES = {
  sword: ['Paslı Kılıç', 'Çelik Pala', 'Mezar Bekçisi', 'Gorum Yaran', 'Zehir Dişi', 'Çöl Hilali', 'Ayaz Kılıcı', 'Kara Hüküm'],
  bow: ['Dal Yay', 'Boynuz Yay', 'Kemik Yay', 'Fırtına Yayı', 'Sazlık Yayı', 'Akrep Yayı', 'Buz Kirişi', 'Gece Avcısı'],
  staff: ['Kuru Asa', 'Şaman Asası', 'Ruh Asası', 'Kor Asası', 'Bataklık Asası', 'Serap Asası', 'Kış Asası', 'Ölüm Asası'],
  mace: ['Tahta Gürz', 'Demir Gürz', 'Türbe Gürzü', 'Şafak Gürzü', 'Kabuk Kıran', 'Kum Tokmağı', 'Buzul Gürzü', 'Mahşer Gürzü'],
  armor: ['Deri Yelek', 'Zincir Zırh', 'Kemik Zırh', 'Sınır Beyi Zırhı', 'Kabuk Zırh', 'Altın Kum Zırhı', 'Buzul Zırhı', 'Kara Hakan Zırhı'],
  helm: ['Keçe Başlık', 'Demir Miğfer', 'Kafatası Miğfer', 'Sınır Beyi Miğferi', 'Kabuk Miğfer', 'Altın Kum Miğferi', 'Buzul Miğferi', 'Kara Hakan Miğferi'],
  pants: ['Deri Pantolon', 'Zincir Dizlik', 'Kemik Dizlik', 'Sınır Beyi Dizliği', 'Kabuk Dizlik', 'Altın Kum Dizliği', 'Buzul Dizliği', 'Kara Hakan Dizliği'],
  glove: ['Deri Eldiven', 'Demir Eldiven', 'Kemik Pençe', 'Sınır Beyi Eldiveni', 'Kabuk Eldiven', 'Altın Kum Eldiveni', 'Buzul Eldiveni', 'Kara Hakan Eldiveni'],
  boots: ['Yumuşak Çizme', 'Demir Çizme', 'Kemik Çizme', 'Sınır Beyi Çizmesi', 'Kabuk Çizme', 'Altın Kum Çizmesi', 'Buzul Çizmesi', 'Kara Hakan Çizmesi'],
  neck: ['Boncuk Kolye', 'Diş Kolye', 'Ruh Kolyesi', 'Ejder Kolyesi', 'Zehir Kolyesi', 'Güneş Kolyesi', 'Ayaz Kolyesi', 'Karanlık Kolye'],
  ear: ['Bakır Küpe', 'Diş Küpe', 'Ruh Küpesi', 'Ejder Küpesi', 'Zehir Küpesi', 'Güneş Küpesi', 'Ayaz Küpesi', 'Karanlık Küpe'],
  belt: ['Deri Kemer', 'Zincir Kemer', 'Ruh Kemeri', 'Ejder Kemeri', 'Zehir Kemeri', 'Güneş Kemeri', 'Ayaz Kemeri', 'Karanlık Kemer'],
  ring: ['Bakır Yüzük', 'Kurt Yüzüğü', 'Ruh Yüzüğü', 'Ejder Yüzüğü', 'Zehir Yüzüğü', 'Güneş Yüzüğü', 'Ayaz Yüzüğü', 'Karanlık Yüzük'],
};
const SLOTS = { helm: 'Miğfer', armor: 'Zırh', pants: 'Pantolon', boots: 'Çizme', weapon: 'Silah', glove: 'Eldiven', ear: 'Küpe', neck: 'Kolye', ring: 'Yüzük', belt: 'Kemer' };
// Üstte taşınan yerler: iki küpe, iki yüzük. Değer, oraya giren eşya türü
const EQ = { helm: 'helm', armor: 'armor', pants: 'pants', glove: 'glove', boots: 'boots', weapon: 'weapon', ear: 'ear', ear2: 'ear', neck: 'neck', ring: 'ring', ring2: 'ring', belt: 'belt' };
const JEWEL = ['ear', 'neck', 'ring', 'belt'], isJ = it => JEWEL.includes(it.slot);
const DEF_SLOTS = ['armor', 'helm', 'pants', 'glove', 'boots'], BAG = 48, STORE = 64;
// Eşya sınıfı. rar: 0 Low, 1 Middle, 2 High, 3 Unique. Sınıf arttıkça güç ve ek özellik sayısı artar.
const RARITY = [
  { name: 'Low', mul: 1, css: '#cfc6b8' },
  { name: 'Middle', mul: 1.25, css: '#62b8f0' },
  { name: 'High', mul: 1.6, css: '#c99bff' },
  { name: 'Unique', mul: 2.1, css: '#ffcb3d' },
];
const DROP_GRADE = { mob: [64, 26, 9, 1], boss: [0, 0, 70, 30], elite: [0, 58, 36, 6] };
const rollGrade = w => { let x = Math.random() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return i; return 0; };
// Ek özellikler: [ad, birim, en az, en çok]. Değer eşya kademesiyle büyür.
const AFFIX = {
  guc: ['STR', '', 1, 2.4], can: ['HP', '', 1, 2.4], dex: ['DEX', '', 1, 2.4], zeka: ['INT', '', 1, 2.4], mana: ['MP', '', 1, 2.4], crit: ['Kritik şansı', '%', 1, 2], leech: ['Can çalma', '%', 0.6, 1.1],
  red: ['Hasar azaltma', '%', 0.8, 1.5], spd: ['Hareket hızı', '%', 1, 1.8], gold: ['Altın bulma', '%', 4, 8],
};
const AFFIX_FOR = { weapon: ['guc', 'dex', 'zeka', 'crit', 'leech'], ring: ['guc', 'dex', 'zeka', 'crit', 'gold'], neck: ['can', 'zeka', 'mana', 'leech', 'gold'], ear: ['guc', 'dex', 'can', 'zeka', 'red'], belt: ['can', 'guc', 'dex', 'red', 'gold'], boots: ['can', 'dex', 'spd', 'red'], glove: ['guc', 'dex', 'crit', 'red'] };
function rollAffixes(slot, tier, n) {
  const pool = [...(AFFIX_FOR[slot] || ['guc', 'can', 'dex', 'zeka', 'mana', 'red'])], out = [];
  while (n-- > 0 && pool.length) { const k = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], a = AFFIX[k]; out.push([k, Math.max(1, Math.round(rand(a[2], a[3]) * (1 + tier * (a[1] ? 0.45 : 0.9))))]); } return out;
}
// Element: unique silahların vuruş etkisi ve aura rengi
const ELEMENT = {
  fire: { name: 'Alev', c: 0xff6a20, css: '#ff8a4a', text: 'Vuruşların %30 ihtimalle yakar' }, ice: { name: 'Ayaz', c: 0x6ad0ff, css: '#8adcff', text: 'Vuruşların %30 ihtimalle yavaşlatır' },
  storm: { name: 'Yıldırım', c: 0x8f7cff, css: '#b3a5ff', text: 'Vuruşların %22 ihtimalle yakındaki düşmana seker' }, holy: { name: 'Işık', c: 0xffd35a, css: '#ffe08a', text: 'Vuruşların %35 ihtimalle canını yeniler' }, venom: { name: 'Zehir', c: 0x86ee3c, css: '#a8f06a', text: 'Vuruşların %40 ihtimalle zehirler' },
};
const UNIQUE_W = { sword: [['Ay Kıran', 'ice'], ['Kızıl Fetih', 'fire'], ['Gök Yaran', 'storm']], mace: [['Gök Tokmağı', 'storm'], ['Güneş Hükmü', 'holy'], ['Kor Çekici', 'fire']], staff: [['Ayaz Nefesi', 'ice'], ['Evren Yüreği', 'fire'], ['Zehir Tacı', 'venom']], bow: [['Engerek', 'venom'], ['Gök Yarığı', 'storm'], ['Kış Fısıltısı', 'ice']] };
const uqNo = t => t < 3 ? 0 : t < 6 ? 1 : 2; // unique silahın hangi biçimi
const UNIQUE_A = { armor: 'Zırhı', helm: 'Miğferi', pants: 'Dizliği', glove: 'Eldiveni', boots: 'Çizmesi', neck: 'Kolyesi', ring: 'Yüzüğü', ear: 'Küpesi', belt: 'Kemeri' };
const SETS = { t1: 'Zincir takım', t2: 'Kemik takım', t3: 'Sınır Beyi takımı', t4: 'Kabuk takım', t5: 'Altın Kum takımı', t6: 'Buzul takım', t7: 'Kara Hakan takımı', u4: 'Bozkurt takımı', u5: 'Evren takımı' };
const SET_BONUS = [[3, { hp: 6 }, 'Can +%6'], [5, { atk: 8, red: 4 }, 'Saldırı +%8, hasar azaltma +%4']];
const lookOf = it => !it ? -1 : it.rar === 3 && it.slot !== 'weapon' ? (it.tier < 4 ? 4 : 5) : it.tier < 4 || it.slot === 'weapon' ? it.tier : it.tier + 2; // 0-3 ve 6-9 kademeler, 4 Bozkurt, 5 Evren
const setOf = it => !it || !DEF_SLOTS.includes(it.slot) ? null : it.rar === 3 ? 'u' + lookOf(it) : it.tier ? 't' + it.tier : null;
const elementOf = it => it && it.slot === 'weapon' && it.rar === 3 ? UNIQUE_W[it.kind][uqNo(it.tier)][1] : null;
const BASE = { weapon: [8, 17, 29, 44, 64, 90, 122, 160], armor: [5, 9, 15, 23, 34, 47, 62, 80], helm: [3, 5, 8, 13, 19, 26, 34, 44], pants: [2, 4, 7, 11, 16, 22, 29, 38], glove: [1, 2, 4, 6, 9, 13, 17, 22], boots: [1, 2, 4, 6, 9, 13, 17, 22], neck: [2, 4, 7, 10, 14, 18, 23, 28], ring: [2, 4, 6, 8, 10, 12, 14, 16], ear: [1, 2, 3, 5, 7, 9, 11, 14], belt: [2, 3, 5, 8, 12, 16, 21, 27] };
const HP_MUL = { armor: 4, helm: 2, pants: 2, glove: 1, boots: 1, neck: 6, ear: 3, belt: 5 };
// Basma: +1 .. +10 başarı oranları (yüzde). Kutsanmış parşömen 1,25 ile, Trina 1,2 ile çarpar. Tutmazsa eşya yanar.
const UP_CHANCE = [100, 100, 100, 70, 70, 60, 35, 15, 8, 4], BUS_MUL = 1.25, TRINA_MUL = 1.2;
const upMul = p => 1 + p * 0.09 + Math.max(0, p - 6) * 0.09;
const upCost = it => Math.round(35 * (it.tier + 1) * (it.tier + 1) * (it.plus + 1));
// Takılar basılmaz, birleştirilir: aynısından üç tane bir üst basamağı verir, en çok +3
const JMAX = 3, J_MUL = [1, 1.35, 1.75, 2.3], jOld = p => p < 4 ? p && 1 : p < 8 ? 2 : 3; // jOld: eski +10'lu takının karşılığı
// Reverse: +7..+10 High ve Unique eşya çevrilir, sonra +30'a kadar güçlenir
const REB_MAX = 30, REB_OF = { 7: 1, 8: 5, 9: 11, 10: 21 }, rebPlus = r => r < 5 ? 7 : r < 11 ? 8 : r < 21 ? 9 : 10, rebRate = r => r < 5 ? 60 : r < 11 ? 45 : r < 21 ? 35 : 25;
const rebStat = it => it.reb ? 1 + Math.floor(it.reb / 3) : 0; // beş stata da eklenir
function pMul(it) {
  if (isJ(it)) return J_MUL[Math.min(JMAX, it.plus)]; if (!it.reb) return upMul(it.plus); if (it.reb >= 21) return upMul(10) * (1 + (it.reb - 21) * 0.0128);
  const k = [1, 5, 11, 21], i = it.reb < 5 ? 0 : it.reb < 11 ? 1 : 2; return lerp(upMul(7 + i), upMul(8 + i), (it.reb - k[i]) / (k[i + 1] - k[i]));
}

// ---- malzemeler: çantada yer tutmaz, P.mat içinde sayılır ----
// rar: ad rengi. price: Parşömenci Haluk'un fiyatı (yoksa satmaz)
const MATS = {
  lus: { name: 'Low basma parşömeni', rar: 0, price: 150, c: 0xcfc6b8, text: 'Low eşyayı basar.' },
  mus: { name: 'Middle basma parşömeni', rar: 1, price: 900, c: 0x62b8f0, text: 'Middle eşyayı basar.' },
  hus: { name: 'High basma parşömeni', rar: 2, price: 4500, c: 0xc99bff, text: 'High eşyayı basar.' },
  bus: { name: 'Kutsanmış basma parşömeni', rar: 3, price: 30000, c: 0xffcb3d, text: 'Unique eşyayı yalnızca bu basar. High eşyada şansı 1,25 katına çıkarır.' },
  trina: { name: 'Trina Taşı', rar: 3, c: 0xff6ad8, text: 'Basma sırasında örse eklenir, tutma şansını 1,2 katına çıkarır (%50 ise %60 olur). Satılmaz, düşer.' },
  logos: { name: 'Logos kutsaması', rar: 2, price: 9000, c: 0xffffff, text: 'Basma tutmazsa eşya yanmaz, ama bir basamak düşebilir. Trina ile birlikte kullanılmaz.' },
  comp: { name: 'Takı birleştirme parşömeni', rar: 1, price: 600, c: 0x4ad8a0, text: 'Aynı üç takıyı bir üst basamakta birleştirir. Hep tutar.' },
  rev: { name: 'Reverse parşömeni', rar: 3, price: 45000, c: 0x3affc8, text: '+7 ve üstü High ya da Unique eşyayı Reverse yapar.' },
  rstr: { name: 'Reverse güçlendirme parşömeni', rar: 2, price: 9000, c: 0x2ab8ff, text: 'Reverse eşyayı bir basamak güçlendirir. Tutmazsa eşya kalır, parşömen gider.' },
  rest: { name: 'Rebirth geri dönüş parşömeni', rar: 1, price: 8000, c: 0xd8a08a, text: 'Reverse +1, +5, +11 ve +21 eşyayı eski hâline döndürür.' },
  g1: { name: 'Yeşil Kaos Taşı', rar: 1, gem: 1, c: 0x4ae05a, text: 'Kaos Çarkı’nda kırılır. 6-12. seviye eşyaları.' },
  g2: { name: 'Mavi Kaos Taşı', rar: 1, gem: 2, c: 0x3a8cff, text: 'Kaos Çarkı’nda kırılır. 19-27. seviye eşyaları.' },
  g3: { name: 'Kızıl Kaos Taşı', rar: 2, gem: 3, c: 0xff3a3a, text: 'Kaos Çarkı’nda kırılır. 36-46. seviye eşyaları.' },
  g4: { name: 'Kara Kaos Taşı', rar: 3, gem: 4, c: 0x6a3aa8, text: 'Kaos Çarkı’nda kırılır. 46-56. seviye eşyaları.' },
  toz: { name: 'Büyü tozu', rar: 1, c: 0xa8c8ff, text: 'Eşya parçalayınca çıkar. Simyacı Zühre’de çevirme ve takas için kullanılır.' },
};
const matVal = k => MATS[k].price || { trina: 20000, g1: 600, g2: 2400, g3: 8000, g4: 20000, toz: 1500 }[k];
// Bütün canavarlardan düşebilen malzemeler: [ad, yüzde]. Seviyeye göre değişir
function matDrops(d) {
  const l = d.lvl, L = l < 20 ? [['lus', 10], ['comp', 2], ['g1', 3]] : l < 36 ? [['lus', 4], ['mus', 8], ['comp', 2.5], ['g2', 3], ['trina', 0.2]] : l < 50 ? [['mus', 5], ['hus', 5], ['comp', 3], ['g3', 3], ['trina', 0.5], ['bus', 0.3]] : [['hus', 7], ['comp', 3], ['g4', 3], ['trina', 0.9], ['bus', 0.9], ['rstr', 2], ['rev', 0.3]];
  if (!d.boss) return L; return [[L.find(e => MATS[e[0]].gem)[0], 100, 3], ['trina', 50], ['bus', 60], ['comp', 100, 2], ['logos', 60], ...(l > 40 ? [['rstr', 100, 3], ['rev', 35]] : [])];
}

let itemSeq = Date.now();
function makeItem(slot, tier, rar = 0, plus = 0, weapon = null) {
  return { id: ++itemSeq, slot, tier, rar, plus: JEWEL.includes(slot) ? Math.min(JMAX, plus) : plus, kind: slot === 'weapon' ? weapon : slot, af: rollAffixes(slot, tier, rar) };
}
const stackOf = (k, n = 1) => ({ id: ++itemSeq, slot: 'mat', kind: k, n, tier: 0, rar: MATS[k].rar, plus: 0, af: [] }); // takas ve pazarda malzeme destesi
const baseName = it => it.slot === 'mat' ? MATS[it.kind].name : it.rar < 3 ? ITEM_NAMES[it.kind][it.tier] : it.slot === 'weapon' ? UNIQUE_W[it.kind][uqNo(it.tier)][0] : (it.tier < 4 ? 'Bozkurt ' : 'Evren ') + UNIQUE_A[it.slot];
const itemName = it => baseName(it) + (it.slot === 'mat' ? (it.n > 1 ? ' (' + it.n + ' tane)' : '') : it.reb ? ' (Reverse) +' + it.reb : it.plus ? ' +' + it.plus : '');
const broken = it => it.du !== undefined && it.du <= 0, nameCss = it => it.reb ? '#5cf0c0' : RARITY[it.rar].css;
const itemPower = it => it.slot === 'mat' ? 0 : Math.round(BASE[it.slot][it.tier] * RARITY[it.rar].mul * pMul(it) * (broken(it) ? 0.5 : 1));
function itemStats(it) {
  if (it.slot === 'mat') return [MATS[it.kind].text]; const p = itemPower(it), r = rebStat(it), R = r ? ['Reverse: bütün statlar +' + r] : [];
  if (it.slot === 'weapon') return ['Saldırı +' + p, ...R];
  if (DEF_SLOTS.includes(it.slot)) return ['Savunma +' + p, 'Can +' + p * HP_MUL[it.slot], ...R];
  if (it.slot === 'neck') return ['Can +' + p * 6, 'Yetenek gücü +%' + p];
  if (it.slot === 'ring') return ['Saldırı +' + p, 'Kritik +%' + p / 2, 'Mana +' + p * 3];
  return ['Savunma +' + p, 'Can +' + p * HP_MUL[it.slot]];
}
const itemValue = it => it.slot === 'mat' ? Math.round(matVal(it.kind) * 0.25) * it.n : Math.round(TIER_PRICE[it.tier] * 0.3 * RARITY[it.rar].mul * (isJ(it) ? 0.8 * Math.pow(3, it.plus) : 1 + it.plus * 0.35 + (it.reb || 0) * 0.3));
const buyPrice = k => t => Math.round(TIER_PRICE[t] * (WKIND[k] ? 1.2 : { armor: 1, helm: 0.7, neck: 0.8, ring: 0.7, ear: 0.6, belt: 0.7 }[k] || 0.45));
const fixCost = it => it && it.du < 100 ? Math.ceil(TIER_PRICE[it.tier] * 0.12 * RARITY[it.rar].mul * (100 - Math.max(0, it.du)) / 100) : 0;

// ---- görevler ----
// g: hedefler. t: talk (npc), kill (mob, n), zone (bölge), plus (n), wear (n parça), pet, elite (n), war. w: kendi sınıfının silahı
const CHAPTERS = [
  ['bas', 'Başlangıç', 'Kasabayı tanı, silahını kuşan'], ['cayir', 'Kurt Çayırı', '1-3. seviye'], ['orman', 'Goblin Ormanı', '5-9. seviye'], ['mezar', 'Sessiz Mezarlık', '11-13. seviye'], ['vadi', 'Haydut Vadisi', '15-18. seviye'],
  ['sinir', 'Kaçak Kampı', '20-24. seviye'], ['bataklik', 'Kara Bataklık', '25-32. seviye'], ['yurt', 'Yurdun', '20-34. seviye, geçitten gidilir'], ['col', 'Kızıl Çöl', '32-37. seviye'], ['buz', 'Buz Yaylası', '39-47. seviye'], ['yanar', 'Kor Vadisi', '46-51. seviye'], ['harabe', 'Kayıp Tapınak', '54-63. seviye'], ['cephe', 'Kızıl Cephe', '30-60. seviye, savaş toprağı'], ['emir', 'Avcı emirleri', 'Tekrar tekrar yapılır'],
];
const Q_ = (id, ch, lvl, name, text, g, o = {}) => ({ id, ch, lvl, name, text, g, gold: o.gold ?? Math.round(20 + lvl * 25 + lvl * lvl * 1.5), xp: o.xp ?? Math.round(xpNeed(lvl) * 0.35), ...o });
const K_ = (mob, n) => ({ t: 'kill', mob, n });
const QUESTS = [
  Q_('silah', 'bas', 1, 'İlk silahın', 'Elin boş yola çıkılmaz. Silahçı Kaya sana göre bir silah ayırdı, yanına uğra. Güney yolunun solundaki tezgâhta.', [{ t: 'talk', npc: 'arms' }], { item: ['w', 0, 1], gold: 30, xp: 20 }),
  Q_('zirh', 'bas', 1, 'Sırtını kolla', 'Zırhçı Elif yeni erlere eski yeleklerinden veriyor. Yolun karşısında bekliyor.', [{ t: 'talk', npc: 'armor' }], { after: 'silah', item: ['armor', 0, 0], gold: 20, xp: 20 }),
  Q_('kusan', 'bas', 1, 'Er gibi görün', 'Envanteri aç (I) ve en az iki parça kuşan. Sağ tık kuşandırır.', [{ t: 'wear', n: 2 }], { after: 'zirh', hpPot: 5, gold: 20, xp: 25 }),
  Q_('parsomen', 'bas', 3, 'Parşömenin dili', 'Demirci yalnızca örsü döver, işi parşömen görür. Parşömenci Haluk ilk desteyi bedava verir.', [{ t: 'talk', npc: 'scroll' }], { mat: { lus: 5 }, gold: 60 }),
  Q_('dost', 'bas', 4, 'Can dostu', 'Terbiyeci Umay’ın bir yavrusu sahipsiz kaldı. Yanında yürür, düşen eşyayı senin için toplar.', [{ t: 'talk', npc: 'pet' }], { pet: 'dog', gold: 40 }),
  Q_('demir', 'bas', 6, 'Örsün başında', 'Demirci Baran’da bir eşyayı +3 yap. İlk üç basma hep tutar, sonrası kısmet. Eşyanın sınıfına uygun parşömen ister.', [{ t: 'plus', n: 3 }], { scroll: 1, mat: { lus: 5, mus: 2 } }),
  Q_('taki', 'bas', 10, 'Üçü bir araya', 'Takılar basılmaz, birleştirilir. Aynı takıdan üç tane bul ya da Nergis’ten al, Baran’ın örsünde birleştir.', [{ t: 'comp', n: 1 }], { mat: { comp: 3 }, item: ['ear', 1, 1] }),
  Q_('kaos', 'bas', 14, 'Kaos Çarkı', 'Canavarlardan düşen Kaos Taşlarını Simyacı Zühre’nin çarkında kır. İçinden ne çıkacağını o da bilmez.', [{ t: 'kaos', n: 1 }], { mat: { g1: 2 } }),
  Q_('reverse', 'bas', 40, 'Tersine dönen çelik', 'High ya da Unique bir eşyayı +7 yap, sonra Baran’da Reverse’e çevir.', [{ t: 'reb', n: 1 }], { mat: { rstr: 5, trina: 1 } }),
  Q_('elit', 'bas', 8, 'Altın adlılar', 'Arada bir iri, parlayan, adı altın renkli yaratıklar çıkar. İkisini devir.', [{ t: 'elite', n: 2 }], { item: ['ring', 1, 1] }),
  Q_('kurt', 'cayir', 1, 'Sürünün başı belada', 'Çayırdaki bozkurtlar sürüye dadandı. Beşini indir. Güney kapısından çık.', [K_('wolf', 5)], { after: 'silah', item: ['helm', 0, 1], xp: 50 }),
  Q_('domuz', 'cayir', 2, 'Deşilen tarla', 'Domuzlar tarlayı deşiyor. Altı yaban domuzu kes.', [K_('boar', 6)], { after: 'kurt', item: ['pants', 0, 1] }),
  Q_('cayirson', 'cayir', 4, 'Çayır temizliği', 'Köylüler ürünü toplayana kadar çayırı boş tut.', [K_('wolf', 8), K_('boar', 8)], { after: 'domuz', item: ['w', 1, 0], hpPot: 5 }),
  Q_('goblin', 'orman', 5, 'Ormandaki kamp', 'Batıdaki ormanda goblinler kamp kurmuş. Sekizini temizle.', [K_('goblin', 8)], { item: ['boots', 1, 1] }),
  Q_('saman', 'orman', 7, 'Uzaktan gelen büyü', 'Şamanlar çok acıtır ama bir vuruşta sallanır. Ağaçları siper al, altısını kes.', [K_('shaman', 6)], { after: 'goblin', item: ['neck', 1, 1] }),
  Q_('dev', 'orman', 9, 'Ormanın devi', 'Orman devleri zor ölür, sabır ister. Dördünü devir.', [K_('ogre', 4)], { after: 'saman', item: ['armor', 1, 1] }),
  Q_('iskelet', 'mezar', 10, 'Uyanan mezarlar', 'Doğudaki mezarlık uyandı. On iskelet eri devir.', [K_('skeleton', 10)], { item: ['glove', 1, 1] }),
  Q_('kemikok', 'mezar', 12, 'Yolu tutan okçular', 'İskelet okçular yolu tutuyor. Sekizini sustur.', [K_('bonearcher', 8)], { after: 'iskelet', item: ['w', 2, 1] }),
  Q_('ayi', 'vadi', 14, 'Mağaranın sahibi', 'Güneydoğudaki vadiyi ayılar basmış. Altı mağara ayısı kes.', [{ t: 'zone', zone: 'vadi' }, K_('bear', 6)], { item: ['armor', 2, 1] }),
  Q_('haydut', 'vadi', 16, 'Yol kesenler', 'Haydutlar bıçağı hızlı savurur. Onunu durdur, önce sen vur.', [K_('bandit', 10)], { after: 'ayi', item: ['helm', 2, 1] }),
  Q_('pusu', 'vadi', 18, 'Pusuyu boz', 'Kayaların ardındaki pusucuları bul.', [K_('ambusher', 8)], { after: 'haydut', item: ['ring', 2, 1] }),
  Q_('sinir1', 'sinir', 19, 'Ordudan kaçanlar', 'Kuzeyde iki ırkın kaçakları kamp kurdu, yolcu soyuyorlar. Onunu durdur.', [K_('soldier', 10)], { item: ['w', 3, 1] }),
  Q_('sinir2', 'sinir', 21, 'Kuledeki gözler', 'Nişancılar adım attırmıyor. Sekizini indir.', [K_('marksman', 8)], { after: 'sinir1', item: ['boots', 3, 1] }),
  Q_('savas', 'sinir', 20, 'Sancak uğruna', 'Maradon’da bir Sancak Savaşı kazan. Komutan Tuğrul’dan katılırsın.', [{ t: 'war', n: 1 }], { scroll: 3 }),
  Q_('gorum', 'sinir', 24, 'Taş dev', 'Gorum kuzeydeki çukurda bekliyor. Tek başına zor, yanına birini al.', [K_('gorum', 1)], { after: 'sinir2', item: ['armor', 3, 2] }),
  Q_('orumcek', 'bataklik', 25, 'Sekiz bacaklı ölüm', 'Örümcekler iki ısırıkta devirir ama kabukları incedir. On ikisini ez.', [{ t: 'zone', zone: 'bataklik' }, K_('spider', 12)], { item: ['glove', 3, 1] }),
  Q_('camur', 'bataklik', 28, 'Çamurdan gelen', 'Çamur devleri yavaş ve dayanıklı. Altısını dağıt.', [K_('swamp', 6)], { after: 'orumcek', item: ['pants', 4, 1] }),
  Q_('cadi', 'bataklik', 29, 'Kazanın başı', 'Cadıların lanetini durdur.', [K_('hag', 8)], { after: 'camur', item: ['w', 4, 1] }),
  Q_('ana', 'bataklik', 32, 'Yuvanın anası', 'Örümcek Ana bataklığın en ucunda. Yuvayı kapat.', [K_('queen', 1)], { after: 'cadi', item: ['helm', 4, 2] }),
  Q_('yurt', 'yurt', 20, 'Yurdun çağırıyor', 'Maradon ortak şehir, ama asıl evin başka yerde. Geçit Bekçisi Toygar’la konuş ve kendi yurduna geç.', [{ t: 'map', map: 'home' }], { mat: { mus: 5, bus: 1 } }),
  Q_('ulukurt', 'yurt', 28, 'Ormanın dişleri', 'Yurdunun güney ormanında sürü irileşti. Ulu kurtlar sert ısırır, çabuk düşer. On ikisini kes.', [{ t: 'zone', zone: 'kara' }, K_('direwolf', 12)], { item: ['boots', 4, 1] }),
  Q_('karakol1', 'yurt', 30, 'Karakol düştü', 'Karşı ırk kuzeydeki karakolu ele geçirdi. On iki muhafızı devir.', [K_('hguard', 12)], { after: 'ulukurt', item: ['glove', 4, 1] }),
  Q_('karakol2', 'yurt', 32, 'Surdaki yaylar', 'Karakolun okçuları yolu kesiyor. Onunu indir.', [K_('hbow', 10)], { after: 'karakol1', item: ['neck', 4, 1] }),
  Q_('kadim', 'yurt', 33, 'Yürüyen kökler', 'Kadim ağaçlar yavaş ama sağlamdır. Altısını devir.', [K_('treant', 6)], { after: 'ulukurt', item: ['w', 4, 1] }),
  Q_('akrep', 'col', 32, 'Kızgın kum', 'Akreplerin iğnesi zehirler. Kasabada zehir geçer. On ikisini kes.', [{ t: 'zone', zone: 'col' }, K_('scorpion', 12)], { item: ['boots', 4, 1] }),
  Q_('akinci', 'col', 34, 'Kervan kıranlar', 'Akıncılar kervanlara göz açtırmıyor.', [K_('raider', 12)], { after: 'akrep', item: ['ring', 4, 1] }),
  Q_('kum', 'col', 37, 'Yürüyen kumul', 'Kum golemlerinden altısını yere ser.', [K_('sandgolem', 6)], { after: 'akinci', item: ['w', 5, 1] }),
  Q_('buzkurt', 'buz', 39, 'Beyaz sürü', 'Yaylada sürü büyüdü. On dört buz kurdu avla.', [{ t: 'zone', zone: 'buz' }, K_('icewolf', 14)], { item: ['glove', 5, 1] }),
  Q_('ayaz', 'buz', 42, 'Donduran nefes', 'Ayaz cadıları uzaktan dondurur. Onunu sustur.', [K_('icewitch', 10)], { after: 'buzkurt', item: ['neck', 5, 1] }),
  Q_('buzul', 'buz', 44, 'Buzdan duvar', 'Buzul devleri geçidi kapattı.', [K_('icegiant', 7)], { after: 'ayaz', item: ['armor', 5, 1] }),
  Q_('buzbey', 'buz', 47, 'Donmuş taht', 'Buz Beyi tahtında uyuyor. Uyandır ve devir.', [K_('icelord', 1)], { after: 'buzul', item: ['w', 6, 2] }),
  Q_('iblis', 'yanar', 46, 'Kor yağmuru', 'Kor iblisleri hızlı ve acımasız. On dördünü kes.', [{ t: 'zone', zone: 'yanar' }, K_('imp', 14)], { item: ['boots', 6, 1] }),
  Q_('tazi', 'yanar', 48, 'Alevli dişler', 'Cehennem tazılarının izini sür.', [K_('hound', 12)], { after: 'iblis', item: ['ring', 6, 1] }),
  Q_('lav', 'yanar', 51, 'Erimiş kaya', 'Lav golemlerini soğut.', [K_('lavagolem', 7)], { after: 'tazi', item: ['armor', 6, 1] }),
  Q_('sovalye', 'harabe', 54, 'Yeminini bozanlar', 'Kara şövalyeler tapınağı bekliyor. On dördünü devir.', [{ t: 'zone', zone: 'harabe' }, K_('darkknight', 14)], { item: ['glove', 7, 1] }),
  Q_('olum', 'harabe', 57, 'Ölümü okuyanlar', 'Ölüm büyücülerinin ayinini boz.', [K_('deathmage', 12)], { after: 'sovalye', item: ['w', 7, 1] }),
  Q_('muhafiz', 'harabe', 59, 'Kapının bekçisi', 'Muhafızlar düşmeden saraya girilmez.', [K_('guardian', 8)], { after: 'olum', item: ['helm', 7, 2] }),
  Q_('hakan', 'harabe', 61, 'Kara Hakan', 'Her şey onunla başladı. Bitir.', [K_('hakan', 1)], { after: 'muhafiz', item: ['w', 7, 3], scroll: 10 }),
  Q_('cephe1', 'cephe', 30, 'Cepheye ilk adım', 'Kızıl Cephe’de iki ırk karşı karşıya. Geçitten geç, kampını gör. Kampın dışında karşı ırktan herkes sana saldırabilir.', [{ t: 'map', map: 'cephe' }], { hpPot: 15, mpPot: 10 }),
  Q_('pk1', 'cephe', 30, 'İlk düello', 'Kızıl Cephe’de karşı ırktan bir oyuncu devir.', [{ t: 'pk', n: 1 }], { after: 'cephe1', mat: { trina: 1 } }),
  Q_('cephe2', 'cephe', 42, 'Kan Ovası', 'Ovayı tutan akıncıların on ikisini devir.', [K_('bloodguard', 12)], { after: 'cephe1', item: ['armor', 5, 2] }),
  Q_('cephe3', 'cephe', 47, 'Kırmızı tırpan', 'Kan Biçenler uzaktan vurur, yaklaşınca dağılır. Onunu kes.', [K_('reaper', 10)], { after: 'cephe2', item: ['ring', 6, 2] }),
  Q_('ardan', 'cephe', 58, 'Kan Beyi', 'Ardan ovanın ortasındaki tahtında. Onu devirirken arkanı kollamayı unutma.', [K_('ardan', 1)], { after: 'cephe3', item: ['w', 7, 2], mat: { bus: 2, trina: 1 } }),
  Q_('e_pk', 'emir', 30, 'Cephe avı', 'Kızıl Cephe’de karşı ırktan üç oyuncu devir. Dilediğin kadar tekrar et.', [{ t: 'pk', n: 3 }], { repeat: 1, mat: { hus: 2 }, hpPot: 5 }),
];
// Seviyene göre yinelenen av emirleri
for (const [mob, n] of [['boar', 12], ['goblin', 14], ['skeleton', 14], ['bandit', 14], ['soldier', 16], ['spider', 18], ['direwolf', 18], ['raider', 18], ['icewolf', 18], ['imp', 18], ['bloodguard', 18], ['darkknight', 20]]) QUESTS.push(Q_('e_' + mob, 'emir', MOBS[mob].lvl, (MOBS[mob].foe ? 'Düşman akıncısı' : MOBS[mob].name) + ' avı', 'Ayla’nın iksirleri için ' + n + ' tane gerekiyor. Dilediğin kadar tekrar et.', [K_(mob, n)], { repeat: 1, xp: Math.round(xpNeed(MOBS[mob].lvl) * 0.22), hpPot: 3, mpPot: 2 }));
const questById = Object.fromEntries(QUESTS.map(q => [q.id, q]));

// ---- evcil hayvanlar ----
// r: toplama uzaklığı, spd: hız, b: sahibine katkısı
const PETS = {
  dog: { name: 'Karabaş', kind: 'Çoban köpeği', lvl: 4, price: 0, r: 13, spd: 7.5, b: { hp: 2 }, text: 'Sadık. “Can dostu” görevinden gelir.' },
  fox: { name: 'Alaz', kind: 'Tilki', lvl: 10, price: 6000, r: 16, spd: 9, b: { gold: 10 }, text: 'Parlayan her şeye düşkün.' },
  cat: { name: 'Pars', kind: 'Kar parsı', lvl: 22, price: 24000, r: 18, spd: 10, b: { crit: 2, spd: 3 }, text: 'Sessiz ve çok hızlı.' },
  hawk: { name: 'Tuğrul', kind: 'Doğan', lvl: 34, price: 70000, r: 26, spd: 13, fly: 1, b: { atk: 3, gold: 5 }, text: 'Yukarıdan görür, en uzaktakini de toplar.' },
  drake: { name: 'Kıvılcım', kind: 'Ejder yavrusu', lvl: 48, price: 220000, r: 24, spd: 12, fly: 1, b: { atk: 4, skill: 4, hp: 4 }, text: 'Evren soyundan. Küçük ama gururlu.' },
};
const RANKS = [[0, 'Er'], [50, 'Onbaşı'], [150, 'Çavuş'], [400, 'Yüzbaşı'], [1000, 'Binbaşı'], [2500, 'Sınır Beyi'], [6000, 'Paşa'], [15000, 'Hakan']];
const rankOf = h => RANKS.filter(r => h >= r[0]).pop()[1];
