# EFSANE-11

EFSANE-11, Türk futbolseverlerin kulüp tarihindeki efsane oyunculardan kendi rüya 11'lerini kurabildiği, kaptanını seçip turnuvaya sokabildiği ve sosyal medya için kadro görseli üretebildiği bir Next.js oyunudur.

## Canlı Demo

[efsane-11.vercel.app](https://efsane-11.vercel.app/)

## Vizyon

Referans noktamız, 7a0.com.br'nin hızlı ve kullanıcı dostu kadro kurma deneyimi. Farkımız ise Türkiye futbol kültürüne yaslanan oyunlaştırma: Galatasaray, Fenerbahçe, Beşiktaş, Trabzonspor, Milli Takım ve diğer yerel hikâyeler üzerinden efsane kadrolar kurmak, onları turnuvada sahaya çıkarmak ve paylaşılabilir çıktılar üretmek.

## Özellikler

- 7a0.com.br tarzında hızlı kadro kurma akışı.
- Kadro adı, diziliş, zihniyet ve zorluk seçimi.
- Pozisyon uyumlu tıkla-seç/tıkla-yerleştir oyuncu draft sistemi.
- 11/11 tamamlanınca roll akışı kapanır ve büyük kaptan seçimi ekranı açılır.
- Kaptan seçimi zorunludur; kaptan liderlik bonusu verir.
- Turnuva modu: çeyrek finalden finale kadar canlı skor, istatistik ve maç raporu.
- Normal, Hızlı ve Hiper simülasyon hızları.
- Paylaşım linki, Story PNG ve kare kadro görseli export'u.
- Yerel istatistik paneli: en çok seçilen efsaneler.

## Teknolojiler

- Next.js 16
- React 19
- Tailwind CSS 4
- Zustand
- lucide-react
- html-to-image

## Geliştirme

```bash
npm install
npm run dev
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışır.

## Kontroller

```bash
npm run lint
npm run build
```

## Yol Haritası

- Daha geniş oyuncu ve sezon havuzu.
- Takım logoları ve oyuncu görselleri.
- Kimya sistemi: aynı takım, aynı dönem ve pozisyon uyumu bonusları.
- Daha zengin maç olayları: penaltı, kırmızı kart, son dakika golü.
- Özel domain ve paylaşım sayfası.

## Lisans

[MIT](LICENSE)
