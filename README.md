# Demir Sancak

Tarayıcıda oynanan, birinci ve üçüncü şahıs kameralı fantastik RPG. Tek başına ya da aynı kanalda sekiz kişiye kadar oynanır.

- `index.html` ve `js/`: oyunun tamamı, derleme gerekmez
- `js/maps.js`: haritalar (Maradon, Elmorya, Luferan, Kızıl Cephe)
- `js/gecit.js`: haritalar arası geçit ve cephede oyuncu dövüşü
- `js/net.js`: hesap, bulut kaydı, kanallar ve bağlantı
- `js/coop.js`: ortak yaratıklar, parti, oyunculu savaş
- `js/anvil.js`: basma, takı birleştirme, Reverse, Kaos Çarkı
- `js/pazar.js`: satış ve alım ilanları, tezgâh
- `firebase-rules.json`: Firebase Realtime Database güvenlik kuralları

`net.js` içindeki Firebase bilgileri gizli değildir. Veriyi güvenlik kuralları korur.
