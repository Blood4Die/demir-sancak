// Haritalar. Her harita aynı üreteçle kurulur; farkı bölgeleri, renkleri ve kimin girebildiğidir.
// Harita değişince sayfa yeni haritayla yeniden açılır (gecit.js), karakter kaydı taşınır.
// Küçük boss alanları önce gelir: içinde bulundukları bölgenin adını ezmeliler. h: boss alanının zemin yüksekliği
const HOME_ZONES = m => [ // iki yurt birbirinin aynası. m: 1 ya da -1
  { id: 'taht', name: 'Buz Beyi’nin Tahtı', lvl: '47', x: -236 * m, z: 104, r: 12, boss: 1, h: 9 },
  { id: 'saray', name: 'Kara Hakan’ın Sarayı', lvl: '63', x: -212 * m, z: -236, r: 12, boss: 1, h: 5 },
  { id: 'karakol', name: 'Sınır Karakolu', lvl: '30-33', x: 0, z: -98, r: 38 },
  { id: 'kara', name: m > 0 ? 'Ulu Orman' : 'Kuzgun Ormanı', lvl: '28-34', x: 0, z: 156, r: 46 },
  { id: 'col', name: 'Kızıl Çöl', lvl: '32-37', x: 172 * m, z: 40, r: 56 },
  { id: 'buz', name: 'Buz Yaylası', lvl: '39-44', x: -170 * m, z: 40, r: 56 },
  { id: 'yanar', name: 'Kor Vadisi', lvl: '46-51', x: 164 * m, z: -156, r: 56 },
  { id: 'harabe', name: 'Kayıp Tapınak', lvl: '54-59', x: -148 * m, z: -164, r: 46 },
];
const HOME_ROADS = m => [[[0, 40], [0, 156]], [[0, -40], [0, -98]], [[40, 0], [90, 10], [172, 40]].map(([x, z]) => [x * m, z]), [[-40, 0], [-90, 10], [-170, 40], [-236, 104]].map(([x, z]) => [x * m, z]), [[0, -98], [70, -140], [164, -156]].map(([x, z]) => [x * m, z]), [[0, -98], [-70, -140], [-148, -164], [-212, -236]].map(([x, z]) => [x * m, z])];
const MAPS = {
  maradon: {
    k: 'k', name: 'Maradon', lvl: '1-32', min: 1, rim: 312, seed: 0, own: null, cost: 0, text: 'İki ırkın barış içinde yaşadığı ortak şehir. Pazar, demirci ve ilk avlar burada.',
    ground: 0x72883a, dry: 0xa89c46, town: 0x97895a, stone: 0x9a8c80, dark: 0x776a63, flag: 0xe0b83c, roof: 0x5a6c94, foe: 0x4a4038, air: [1, 1, 1], leaf: null,
    zones: [
      { id: 'magara', name: 'Gorum’un Çukuru', lvl: '24', x: 0, z: -162, r: 12, boss: 1, h: -3 },
      { id: 'yuva', name: 'Örümcek Ana’nın Yuvası', lvl: '32', x: -214, z: -196, r: 12, boss: 1, h: -0.6 },
      { id: 'cayir', name: 'Kurt Çayırı', lvl: '1-3', x: 0, z: 103, r: 42 },
      { id: 'orman', name: 'Goblin Ormanı', lvl: '5-9', x: -112, z: 5, r: 44 },
      { id: 'mezar', name: 'Sessiz Mezarlık', lvl: '11-13', x: 112, z: 5, r: 42 },
      { id: 'vadi', name: 'Haydut Vadisi', lvl: '15-18', x: 150, z: 160, r: 48 },
      { id: 'sinir', name: 'Kaçak Kampı', lvl: '20-22', x: 0, z: -98, r: 40 },
      { id: 'bataklik', name: 'Kara Bataklık', lvl: '25-29', x: -152, z: -142, r: 54 },
    ],
    roads: [[[0, 40], [0, 140]], [[0, -40], [0, -128]], [[40, 0], [112, 5], [150, 70], [150, 160]], [[-40, 0], [-112, 5], [-150, -60], [-152, -142], [-205, -188]]],
  },
  elmorya: { k: 'e', name: 'Elmorya', lvl: '28-63', min: 20, rim: 340, seed: 1, own: 'akdogan', cost: 500, text: 'İnsanların yurdu. Orklar giremez.', ground: 0x5f8f3c, dry: 0x9aa84a, town: 0x9a9468, stone: 0xa49c94, dark: 0x7c7670, air: [0.93, 1.02, 1.12], leaf: null, zones: HOME_ZONES(1), roads: HOME_ROADS(1) },
  luferan: { k: 'l', name: 'Luferan', lvl: '28-63', min: 20, rim: 340, seed: 2, own: 'karakurt', cost: 500, text: 'Orkların yurdu. İnsanlar giremez.', ground: 0x86683a, dry: 0x9a5a34, town: 0x7a5a44, stone: 0x6e5c58, dark: 0x4a3c3c, air: [1.1, 0.86, 0.76], leaf: [0xa84a26, 0x8a5a2a, 0xb8702c, 0x7a4a2a, 0x96622e], zones: HOME_ZONES(-1), roads: HOME_ROADS(-1) },
  cephe: {
    k: 'c', name: 'Kızıl Cephe', lvl: '42-60', min: 30, rim: 262, seed: 3, own: null, pk: 1, luck: 1.5, cost: 1000, text: 'Savaş toprağı. Karşı ırktan herkes düşmandır, ganimet boldur. Kampının dışı güvenli değil.',
    ground: 0x6e4a34, dry: 0x7a3a2c, town: 0x5a3a30, stone: 0x6e5c58, dark: 0x4a3c3c, air: [1.06, 0.68, 0.62], leaf: [0x6a3a26, 0x5a3024, 0x7a4a2a],
    zones: [
      { id: 'kan', name: 'Kan Tahtı', lvl: '60', x: 0, z: 0, r: 13, boss: 1, h: 1 },
      { id: 'meydan', name: 'Kan Ovası', lvl: '42-48', x: 0, z: 0, r: 58 },
      { id: 'yanar', name: 'Kor Çukuru', lvl: '46-51', x: 142, z: 0, r: 46 },
      { id: 'harabe', name: 'Yıkık Tapınak', lvl: '54-59', x: -142, z: 0, r: 46 },
    ],
    roads: [[[0, 172], [0, 0], [0, -172]], [[0, 0], [142, 0]], [[0, 0], [-142, 0]]],
    camps: { akdogan: { x: 0, z: 186, r: 22 }, karakurt: { x: 0, z: -186, r: 22 } },
  },
};
for (const id in MAPS) MAPS[id].id = id;
const MAPKEY = 'demir-sancak-harita', URLQ = new URLSearchParams(location.search), HOME_OF = { akdogan: 'elmorya', karakurt: 'luferan' };
// Hangi harita: geçitten gelindiyse adresten, yoksa en son oynanan
const MAP = (() => { let id = URLQ.get('harita'); if (!Object.hasOwn(MAPS, id || '')) try { id = localStorage.getItem(MAPKEY); } catch (e) { } return Object.hasOwn(MAPS, id || '') ? MAPS[id] : MAPS.maradon; })();
const AUTO = URLQ.get('gir') ? { who: URLQ.get('gir'), t: performance.now() } : null; // geçitten geçen karakter kendiliğinden girer
if (location.search && (URLQ.has('harita') || AUTO)) try { history.replaceState(null, '', location.pathname); } catch (e) { }
const canEnter = (m, nation) => !m.own || m.own === nation;
