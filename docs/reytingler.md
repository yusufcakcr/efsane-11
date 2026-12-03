# Reyting ölçütü

> Bu dosya `src/lib/ratingDoc.ts` tarafından üretilir; elle düzenleme. Güncellemek için `npx vitest run -u src/lib/rating.test.ts`.

Her kart, oyuncunun **kariyer sınıfı** ile **o sezonki katkısının** toplamıdır. Bütün sayılar Transfermarkt'tan alındı (3 Aralık 2026): sezon performans sayfaları, oyuncu maç kayıtları ve başarılar. Elle girilen tek bilgi Hagi'nin 1994 Ballon d'Or 4.'lüğü.

```
reyting = 64 + sınıf puanı + sezon puanı   (70-95 arasında tutulur)
```

## Kariyer sınıfı

Kurallar yukarıdan aşağı denenir; ilk tutan kural sınıfı belirler.

| Sınıf | Puan | Ölçüt |
|---|---|---|
| S · Dünya yıldızı | 20 | Ballon d'Or ilk 10; Dünya Kupası şampiyonu; Şampiyonlar Ligi şampiyonu (50+ ŞL, 100+ büyük lig maçı) |
| A · Efsane | 16 | 6+ Süper Lig şampiyonluğu; Süper Lig'de 2+ gol krallığı; Büyük beş ligde gol krallığı; Büyük beş ligde 300+ maç |
| B · Yıldız | 12 | 50+ milli maç; Büyük beş ligde 100+ maç; Şampiyonlar Ligi'nde 30+ maç; Süper Lig gol krallığı; 4+ Süper Lig şampiyonluğu; Milli takımla kıta şampiyonluğu |
| C · Tecrübeli | 8 | 10+ milli maç; Büyük beş ligde 40+ maç; Süper Lig'de 150+ maç; Şampiyonlar Ligi'nde 10+ maç |
| D · Lig oyuncusu | 4 | Diğer bütün oyuncular |

Milli maç ve Süper Lig maç sayıları kariyerin bugünkü toplamıdır. "Büyük beş lig" İngiltere, İspanya, İtalya, Almanya ve Fransa'nın birinci ligleridir.

## Sezon puanı (0-10)

O kadronun sezonundaki bütün resmi maçlar sayılır.

- **Forma payı (0-4):** oynadığı dakika / kadroda olduğu maçların dakikası. Devre arasında gelen oyuncu, takım maçlarının en az %40'ı üzerinden değerlendirilir. %85 ve üstü 4, %70 3, %55 2, %40 1.
- **Katkı (0-4):** 90 dakikada gol + asist. Forvet (SF) için 0,85 / 0,65 / 0,45 / 0,30; kanat (SLK, SĞK) için 0,60 / 0,45 / 0,30 / 0,18; orta saha (MO) için 0,45 / 0,30 / 0,18 / 0,08. Kaleci ve defans oyuncularında gol ölçüsü olmadığı için forma payının bir eksiği yazılır.
- **Takım (0-2):** oynadığı maçlarda takımın maç başına puanı 2,30 ve üstüyse 2, 2,00 ve üstüyse 1.

## Galatasaray 1999-2000

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Taffarel](https://www.transfermarkt.com.tr/claudio-taffarel/profil/spieler/5855) | KL | S | Dünya Kupası şampiyonu | %96 | 0,02 | 2,24 | 4+3+1 | **92** |
| [Capone](https://www.transfermarkt.com.tr/capone/profil/spieler/99854) | SĞB | C | Şampiyonlar Ligi'nde 10+ maç | %90 | 0,18 | 2,33 | 4+3+2 | **81** |
| [Popescu](https://www.transfermarkt.com.tr/gheorghe-popescu/profil/spieler/3129) | STP | B | 50+ milli maç | %90 | 0,07 | 2,29 | 4+3+1 | **84** |
| [B. Korkmaz](https://www.transfermarkt.com.tr/bulent-korkmaz/profil/spieler/3380) | STP | A | 6+ Süper Lig şampiyonluğu | %60 | 0,08 | 2,36 | 2+1+2 | **85** |
| [H. Ünsal](https://www.transfermarkt.com.tr/hakan-unsal/profil/spieler/8050) | SLB | B | Şampiyonlar Ligi'nde 30+ maç | %74 | 0,26 | 2,03 | 3+2+1 | **82** |
| [Suat Kaya](https://www.transfermarkt.com.tr/suat-kaya/profil/spieler/92208) | MO | A | 6+ Süper Lig şampiyonluğu | %88 | 0,10 | 2,42 | 4+1+2 | **87** |
| [Hagi](https://www.transfermarkt.com.tr/gheorghe-hagi/profil/spieler/7939) | MO | S | Ballon d'Or ilk 10 | %75 | 0,84 | 2,11 | 3+4+1 | **92** |
| [Hasan Şaş](https://www.transfermarkt.com.tr/hasan-sas/profil/spieler/6102) | SLK | B | Şampiyonlar Ligi'nde 30+ maç | %54 | 0,58 | 2,42 | 1+3+2 | **82** |
| [Okan Buruk](https://www.transfermarkt.com.tr/okan-buruk/profil/spieler/5791) | SĞK | A | 6+ Süper Lig şampiyonluğu | %85 | 0,43 | 2,35 | 3+2+2 | **87** |
| [H**** Ş****](https://www.transfermarkt.com.tr/hakan-sukur/profil/spieler/3363) | SF | A | 6+ Süper Lig şampiyonluğu | %98 | 0,83 | 2,31 | 4+3+2 | **89** |
| [Arif Erdem](https://www.transfermarkt.com.tr/arif-erdem/profil/spieler/3377) | SF | A | 6+ Süper Lig şampiyonluğu | %59 | 0,68 | 2,13 | 2+3+1 | **86** |

## Galatasaray 2012-2013

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Muslera](https://www.transfermarkt.com.tr/fernando-muslera/profil/spieler/58088) | KL | A | 6+ Süper Lig şampiyonluğu | %100 | 0,00 | 2,00 | 4+3+1 | **88** |
| [Eboué](https://www.transfermarkt.com.tr/emmanuel-eboue/profil/spieler/13058) | SĞB | B | 50+ milli maç | %86 | 0,17 | 2,05 | 4+3+1 | **84** |
| [Nounkeu](https://www.transfermarkt.com.tr/dany-nounkeu/profil/spieler/113938) | STP | C | 10+ milli maç | %83 | 0,00 | 2,09 | 3+2+1 | **78** |
| [Semih Kaya](https://www.transfermarkt.com.tr/semih-kaya/profil/spieler/60709) | STP | B | 4+ Süper Lig şampiyonluğu | %82 | 0,03 | 1,97 | 3+2+0 | **81** |
| [Riera](https://www.transfermarkt.com.tr/albert-riera/profil/spieler/7373) | SLB | B | Büyük beş ligde 100+ maç | %78 | 0,16 | 2,06 | 3+2+1 | **82** |
| [Felipe Melo](https://www.transfermarkt.com.tr/felipe-melo/profil/spieler/35537) | MO | B | Büyük beş ligde 100+ maç | %85 | 0,23 | 1,94 | 3+2+0 | **81** |
| [Selçuk İnan](https://www.transfermarkt.com.tr/selcuk-inan/profil/spieler/35026) | MO | B | 50+ milli maç | %97 | 0,48 | 2,00 | 4+4+1 | **85** |
| [Sneijder](https://www.transfermarkt.com.tr/wesley-sneijder/profil/spieler/4673) | MO | S | Şampiyonlar Ligi şampiyonu (50+ ŞL, 100+ büyük lig maçı) | %64 | 0,45 | 2,25 | 2+3+1 | **90** |
| [Amrabat](https://www.transfermarkt.com.tr/nordin-amrabat/profil/spieler/55619) | SLK | B | 50+ milli maç | %50 | 0,50 | 1,98 | 1+3+0 | **80** |
| [Drogba](https://www.transfermarkt.com.tr/didier-drogba/profil/spieler/3924) | SF | S | Şampiyonlar Ligi şampiyonu (50+ ŞL, 100+ büyük lig maçı) | %87 | 0,78 | 2,24 | 4+3+1 | **92** |
| [Burak Yılmaz](https://www.transfermarkt.com.tr/burak-yilmaz/profil/spieler/34987) | SF | A | Süper Lig'de 2+ gol krallığı | %84 | 1,13 | 1,92 | 3+4+0 | **87** |

## Fenerbahçe 2007-2008

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Volkan D.](https://www.transfermarkt.com.tr/volkan-demirel/profil/spieler/7079) | KL | B | 50+ milli maç | %92 | 0,00 | 2,05 | 4+3+1 | **84** |
| [Gökhan G.](https://www.transfermarkt.com.tr/gokhan-gonul/profil/spieler/33793) | SĞB | B | 50+ milli maç | %79 | 0,21 | 2,06 | 3+2+1 | **82** |
| [Lugano](https://www.transfermarkt.com.tr/diego-lugano/profil/spieler/13829) | STP | B | 50+ milli maç | %94 | 0,03 | 2,00 | 4+3+1 | **84** |
| [Edu Dracena](https://www.transfermarkt.com.tr/edu-dracena/profil/spieler/15419) | STP | C | Şampiyonlar Ligi'nde 10+ maç | %93 | 0,07 | 2,07 | 4+3+1 | **80** |
| [R. Carlos](https://www.transfermarkt.com.tr/roberto-carlos/profil/spieler/7518) | SLB | S | Dünya Kupası şampiyonu | %98 | 0,12 | 2,23 | 4+3+1 | **92** |
| [Aurelio](https://www.transfermarkt.com.tr/mehmet-aurelio/profil/spieler/7421) | MO | C | 10+ milli maç | %94 | 0,38 | 2,06 | 4+3+1 | **80** |
| [Alex](https://www.transfermarkt.com.tr/alex/profil/spieler/18537) | MO | A | Süper Lig'de 2+ gol krallığı | %93 | 0,90 | 2,12 | 4+4+1 | **89** |
| [Uğur Boral](https://www.transfermarkt.com.tr/ugur-boral/profil/spieler/7346) | SLK | C | 10+ milli maç | %64 | 0,23 | 2,05 | 2+1+1 | **76** |
| [Deivid](https://www.transfermarkt.com.tr/deivid/profil/spieler/6800) | SĞK | C | Şampiyonlar Ligi'nde 10+ maç | %87 | 0,63 | 2,00 | 4+4+1 | **81** |
| [Kežman](https://www.transfermarkt.com.tr/mateja-kezman/profil/spieler/4358) | SF | B | Şampiyonlar Ligi'nde 30+ maç | %74 | 0,78 | 2,22 | 3+3+1 | **83** |
| [Semih Ş.](https://www.transfermarkt.com.tr/semih-senturk/profil/spieler/7043) | SF | B | Süper Lig gol krallığı | %57 | 1,05 | 2,00 | 2+4+1 | **83** |

## Fenerbahçe 2013-2014

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Volkan D.](https://www.transfermarkt.com.tr/volkan-demirel/profil/spieler/7079) | KL | B | 50+ milli maç | %98 | 0,00 | 2,09 | 4+3+1 | **84** |
| [Gökhan G.](https://www.transfermarkt.com.tr/gokhan-gonul/profil/spieler/33793) | SĞB | B | 50+ milli maç | %90 | 0,10 | 2,00 | 4+3+1 | **84** |
| [Bruno Alves](https://www.transfermarkt.com.tr/bruno-alves/profil/spieler/13121) | STP | B | 50+ milli maç | %96 | 0,10 | 2,03 | 4+3+1 | **84** |
| [Egemen K.](https://www.transfermarkt.com.tr/egemen-korkmaz/profil/spieler/7319) | STP | C | Süper Lig'de 150+ maç | %79 | 0,15 | 2,24 | 3+2+1 | **78** |
| [Caner Erkin](https://www.transfermarkt.com.tr/caner-erkin/profil/spieler/39333) | SLB | B | 50+ milli maç | %81 | 0,57 | 2,06 | 3+2+1 | **82** |
| [Mehmet Topal](https://www.transfermarkt.com.tr/mehmet-topal/profil/spieler/44402) | MO | B | 50+ milli maç | %85 | 0,14 | 1,94 | 3+1+0 | **80** |
| [Meireles](https://www.transfermarkt.com.tr/raul-meireles/profil/spieler/13168) | MO | B | 50+ milli maç | %78 | 0,31 | 1,96 | 3+3+0 | **82** |
| [Sow](https://www.transfermarkt.com.tr/moussa-sow/profil/spieler/22382) | SLK | A | Büyük beş ligde gol krallığı | %91 | 0,76 | 1,94 | 4+4+0 | **88** |
| [Kuyt](https://www.transfermarkt.com.tr/dirk-kuyt/profil/spieler/4010) | SĞK | B | 50+ milli maç | %95 | 0,51 | 2,03 | 4+3+1 | **84** |
| [Emenike](https://www.transfermarkt.com.tr/emmanuel-emenike/profil/spieler/120630) | SF | B | Milli takımla kıta şampiyonluğu | %76 | 0,86 | 2,00 | 3+4+1 | **84** |
| [Webo](https://www.transfermarkt.com.tr/pierre-webo/profil/spieler/16589) | SF | B | 50+ milli maç | %57 | 0,67 | 1,91 | 2+3+0 | **81** |

## Beşiktaş 2002-2003

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Cordoba](https://www.transfermarkt.com.tr/oscar-cordoba/profil/spieler/6862) | KL | B | 50+ milli maç | %96 | 0,02 | 2,23 | 4+3+1 | **84** |
| [Tayfur H.](https://www.transfermarkt.com.tr/tayfur-havutcu/profil/spieler/6869) | MO | C | 10+ milli maç | %84 | 0,14 | 2,19 | 3+1+1 | **77** |
| [Zago](https://www.transfermarkt.com.tr/antonio-carlos-zago/profil/spieler/6913) | STP | B | Büyük beş ligde 100+ maç | %93 | 0,16 | 2,33 | 4+3+2 | **85** |
| [R. Guiaro](https://www.transfermarkt.com.tr/ronaldo-guiaro/profil/spieler/6887) | STP | C | Şampiyonlar Ligi'nde 10+ maç | %99 | 0,09 | 2,24 | 4+3+1 | **80** |
| [İbrahim Ü.](https://www.transfermarkt.com.tr/ibrahim-uzulmez/profil/spieler/6914) | SLB | C | 10+ milli maç | %83 | 0,15 | 2,33 | 3+2+2 | **79** |
| [Giunti](https://www.transfermarkt.com.tr/federico-giunti/profil/spieler/6874) | MO | B | Büyük beş ligde 100+ maç | %64 | 0,08 | 2,44 | 2+0+2 | **80** |
| [Sergen Y.](https://www.transfermarkt.com.tr/sergen-yalcin/profil/spieler/6904) | MO | A | 6+ Süper Lig şampiyonluğu | %72 | 0,71 | 2,24 | 3+4+1 | **88** |
| [Tümer M.](https://www.transfermarkt.com.tr/tumer-metin/profil/spieler/6879) | MO | C | 10+ milli maç | %48 | 0,67 | 2,58 | 1+4+2 | **79** |
| [Kaan Dobra](https://www.transfermarkt.com.tr/roman-dabrowski/profil/spieler/6889) | SĞK | C | Süper Lig'de 150+ maç | %74 | 0,35 | 2,21 | 3+2+1 | **78** |
| [İlhan Mansız](https://www.transfermarkt.com.tr/ilhan-mansiz/profil/spieler/6875) | SF | B | Süper Lig gol krallığı | %87 | 0,67 | 2,23 | 4+3+1 | **84** |
| [Pascal Nouma](https://www.transfermarkt.com.tr/pascal-nouma/profil/spieler/5333) | SF | B | Büyük beş ligde 100+ maç | %43 | 0,60 | 2,07 | 1+2+1 | **80** |

## Beşiktaş 2015-2016

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Tolga Z.](https://www.transfermarkt.com.tr/tolga-zengin/profil/spieler/16816) | KL | C | Süper Lig'de 150+ maç | %94 | 0,00 | 2,32 | 4+3+2 | **81** |
| [Andreas Beck](https://www.transfermarkt.com.tr/andreas-beck/profil/spieler/31182) | SĞB | B | Büyük beş ligde 100+ maç | %86 | 0,03 | 2,21 | 4+3+1 | **84** |
| [Marcelo](https://www.transfermarkt.com.tr/marcelo/profil/spieler/52920) | STP | B | Büyük beş ligde 100+ maç | %82 | 0,13 | 1,94 | 3+2+0 | **81** |
| [Rhodolfo](https://www.transfermarkt.com.tr/rhodolfo/profil/spieler/55322) | STP | D | Üst ligde forma | %96 | 0,04 | 2,19 | 4+3+1 | **76** |
| [İsmail K.](https://www.transfermarkt.com.tr/ismail-koybasi/profil/spieler/74641) | SLB | C | 10+ milli maç | %76 | 0,09 | 2,31 | 3+2+2 | **79** |
| [Atiba H.](https://www.transfermarkt.com.tr/atiba-hutchinson/profil/spieler/16101) | MO | B | 50+ milli maç | %99 | 0,09 | 2,14 | 4+1+1 | **82** |
| [Oğuzhan Ö.](https://www.transfermarkt.com.tr/oguzhan-ozyakup/profil/spieler/77966) | MO | C | 10+ milli maç | %90 | 0,49 | 2,15 | 4+4+1 | **81** |
| [Sosa](https://www.transfermarkt.com.tr/jose-sosa/profil/spieler/20137) | MO | C | 10+ milli maç | %86 | 0,64 | 2,02 | 4+4+1 | **81** |
| [Quaresma](https://www.transfermarkt.com.tr/ricardo-quaresma/profil/spieler/4188) | SĞK | B | 50+ milli maç | %69 | 0,48 | 2,00 | 2+3+1 | **82** |
| [Mario Gomez](https://www.transfermarkt.com.tr/mario-gomez/profil/spieler/6288) | SF | A | Büyük beş ligde gol krallığı | %86 | 0,92 | 2,22 | 4+4+1 | **89** |
| [Cenk Tosun](https://www.transfermarkt.com.tr/cenk-tosun/profil/spieler/45671) | SF | B | 50+ milli maç | %34 | 1,41 | 2,00 | 0+4+1 | **81** |

## Trabzonspor 2010-2011

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Onur K.](https://www.transfermarkt.com.tr/onur-kivrak/profil/spieler/56747) | KL | C | 10+ milli maç | %94 | 0,00 | 2,07 | 4+3+1 | **80** |
| [Serkan B.](https://www.transfermarkt.com.tr/serkan-balci/profil/spieler/7345) | SĞB | C | 10+ milli maç | %96 | 0,23 | 2,30 | 4+3+2 | **81** |
| [Egemen K.](https://www.transfermarkt.com.tr/egemen-korkmaz/profil/spieler/7319) | STP | C | Süper Lig'de 150+ maç | %94 | 0,18 | 2,24 | 4+3+1 | **80** |
| [Giray Kaçar](https://www.transfermarkt.com.tr/giray-kacar/profil/spieler/55839) | STP | C | Süper Lig'de 150+ maç | %78 | 0,10 | 2,17 | 3+2+1 | **78** |
| [Hrvoje Čale](https://www.transfermarkt.com.tr/hrvoje-cale/profil/spieler/24609) | SLB | D | Üst ligde forma | %72 | 0,04 | 2,15 | 3+2+1 | **74** |
| [Selçuk İnan](https://www.transfermarkt.com.tr/selcuk-inan/profil/spieler/35026) | MO | B | 50+ milli maç | %100 | 0,42 | 2,32 | 4+3+2 | **85** |
| [Colman](https://www.transfermarkt.com.tr/gustavo-colman/profil/spieler/40500) | MO | C | Süper Lig'de 150+ maç | %90 | 0,38 | 2,17 | 4+3+1 | **80** |
| [Jaja](https://www.transfermarkt.com.tr/jaja-coelho/profil/spieler/27245) | MO | D | Üst ligde forma | %71 | 0,68 | 2,32 | 3+4+2 | **77** |
| [Yattara](https://www.transfermarkt.com.tr/ibrahim-yattara/profil/spieler/6917) | SĞK | C | 10+ milli maç | %41 | 0,63 | 1,93 | 1+4+0 | **77** |
| [Burak Yılmaz](https://www.transfermarkt.com.tr/burak-yilmaz/profil/spieler/34987) | SF | A | Süper Lig'de 2+ gol krallığı | %84 | 0,77 | 2,22 | 3+3+1 | **87** |
| [Umut Bulut](https://www.transfermarkt.com.tr/umut-bulut/profil/spieler/10143) | SF | C | 10+ milli maç | %86 | 0,70 | 2,26 | 4+3+1 | **80** |

## Trabzonspor 2021-2022

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Uğurcan Ç.](https://www.transfermarkt.com.tr/ugurcan-cakir/profil/spieler/292199) | KL | C | 10+ milli maç | %100 | 0,00 | 2,05 | 4+3+1 | **80** |
| [Bruno Peres](https://www.transfermarkt.com.tr/bruno-peres/profil/spieler/148751) | SĞB | B | Büyük beş ligde 100+ maç | %83 | 0,10 | 2,09 | 3+2+1 | **82** |
| [Edgar Ié](https://www.transfermarkt.com.tr/edgar-ie/profil/spieler/191987) | STP | C | Büyük beş ligde 40+ maç | %101 | 0,05 | 2,19 | 4+3+1 | **80** |
| [Vitor Hugo](https://www.transfermarkt.com.tr/vitor-hugo/profil/spieler/149752) | STP | C | Büyük beş ligde 40+ maç | %94 | 0,09 | 2,08 | 4+3+1 | **80** |
| [Puchacz](https://www.transfermarkt.com.tr/tymoteusz-puchacz/profil/spieler/361575) | SLB | C | 10+ milli maç | %61 | 0,00 | 2,15 | 2+1+1 | **76** |
| [Hamšík](https://www.transfermarkt.com.tr/marek-hamsik/profil/spieler/38593) | MO | A | Büyük beş ligde 300+ maç | %87 | 0,21 | 2,00 | 4+2+1 | **87** |
| [Bakasetas](https://www.transfermarkt.com.tr/anastasios-bakasetas/profil/spieler/162571) | MO | B | 50+ milli maç | %75 | 0,52 | 2,02 | 3+4+1 | **84** |
| [Nwakaeme](https://www.transfermarkt.com.tr/anthony-nwakaeme/profil/spieler/175988) | SLK | C | Süper Lig'de 150+ maç | %79 | 0,86 | 2,00 | 3+4+1 | **80** |
| [Edin Višća](https://www.transfermarkt.com.tr/edin-visca/profil/spieler/109217) | SĞK | B | 50+ milli maç | %95 | 0,55 | 1,81 | 4+3+0 | **83** |
| [Cornelius](https://www.transfermarkt.com.tr/andreas-cornelius/profil/spieler/203412) | SF | B | Büyük beş ligde 100+ maç | %69 | 0,74 | 2,00 | 2+3+1 | **82** |
| [Djaniny](https://www.transfermarkt.com.tr/djaniny/profil/spieler/197170) | SF | C | 10+ milli maç | %72 | 0,62 | 2,00 | 3+2+1 | **78** |

## Bursaspor 2009-2010

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Ivankov](https://www.transfermarkt.com.tr/dimitar-ivankov/profil/spieler/15256) | KL | B | 50+ milli maç | %97 | 0,15 | 2,12 | 4+3+1 | **84** |
| [Ali Tandoğan](https://www.transfermarkt.com.tr/ali-tandogan/profil/spieler/7054) | SĞB | C | Süper Lig'de 150+ maç | %95 | 0,42 | 2,14 | 4+3+1 | **80** |
| [Ömer Erdoğan](https://www.transfermarkt.com.tr/omer-erdogan/profil/spieler/7423) | STP | C | Süper Lig'de 150+ maç | %86 | 0,30 | 2,15 | 4+3+1 | **80** |
| [İbrahim Ö.](https://www.transfermarkt.com.tr/ibrahim-ozturk/profil/spieler/58660) | STP | C | Süper Lig'de 150+ maç | %62 | 0,00 | 2,21 | 2+1+1 | **76** |
| [Mustafa Keçeli](https://www.transfermarkt.com.tr/mustafa-keceli/profil/spieler/7072) | SLB | C | Süper Lig'de 150+ maç | %87 | 0,03 | 2,16 | 4+3+1 | **80** |
| [Ivan Ergić](https://www.transfermarkt.com.tr/ivan-ergic/profil/spieler/2893) | MO | C | Şampiyonlar Ligi'nde 10+ maç | %82 | 0,24 | 2,09 | 3+2+1 | **78** |
| [Batalla](https://www.transfermarkt.com.tr/pablo-batalla/profil/spieler/26432) | MO | C | Süper Lig'de 150+ maç | %51 | 0,77 | 2,25 | 1+4+1 | **78** |
| [Ozan İpek](https://www.transfermarkt.com.tr/ozan-ipek/profil/spieler/77362) | SLK | D | Üst ligde forma | %86 | 0,48 | 2,25 | 4+3+1 | **76** |
| [Volkan Şen](https://www.transfermarkt.com.tr/volkan-sen/profil/spieler/56386) | SĞK | C | 10+ milli maç | %79 | 0,59 | 2,13 | 3+3+1 | **79** |
| [Sercan Y.](https://www.transfermarkt.com.tr/sercan-yildirim/profil/spieler/47604) | SF | C | 10+ milli maç | %71 | 0,56 | 2,23 | 3+2+1 | **78** |
| [Turgay B.](https://www.transfermarkt.com.tr/turgay-bahadir/profil/spieler/16499) | SF | D | Üst ligde forma | %89 | 0,49 | 2,19 | 4+2+1 | **75** |

## Bursaspor 2014-2015

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Harun Tekin](https://www.transfermarkt.com.tr/harun-tekin/profil/spieler/85213) | KL | C | Süper Lig'de 150+ maç | %93 | 0,00 | 1,76 | 4+3+0 | **79** |
| [Şener Ö.](https://www.transfermarkt.com.tr/sener-ozbayrakli/profil/spieler/169873) | SĞB | C | 10+ milli maç | %96 | 0,14 | 1,67 | 4+3+0 | **79** |
| [Serdar Aziz](https://www.transfermarkt.com.tr/serdar-aziz/profil/spieler/44996) | STP | C | 10+ milli maç | %94 | 0,09 | 1,65 | 4+3+0 | **79** |
| [Civelli](https://www.transfermarkt.com.tr/renato-civelli/profil/spieler/30757) | STP | B | Büyük beş ligde 100+ maç | %93 | 0,15 | 1,73 | 4+3+0 | **83** |
| [Aziz Behich](https://www.transfermarkt.com.tr/aziz-behich/profil/spieler/136834) | SLB | B | 50+ milli maç | %80 | 0,06 | 1,56 | 3+2+0 | **81** |
| [Ozan Tufan](https://www.transfermarkt.com.tr/ozan-tufan/profil/spieler/236471) | MO | B | 50+ milli maç | %92 | 0,28 | 1,67 | 4+2+0 | **82** |
| [Belluschi](https://www.transfermarkt.com.tr/fernando-belluschi/profil/spieler/26460) | MO | C | Şampiyonlar Ligi'nde 10+ maç | %93 | 0,30 | 1,71 | 4+3+0 | **79** |
| [Josué](https://www.transfermarkt.com.tr/josue/profil/spieler/72772) | MO | D | Üst ligde forma | %87 | 0,46 | 1,74 | 4+4+0 | **76** |
| [Volkan Şen](https://www.transfermarkt.com.tr/volkan-sen/profil/spieler/56386) | SĞK | C | 10+ milli maç | %84 | 0,80 | 1,66 | 3+4+0 | **79** |
| [Bakambu](https://www.transfermarkt.com.tr/cedric-bakambu/profil/spieler/127048) | SF | B | 50+ milli maç | %77 | 0,91 | 1,69 | 3+4+0 | **83** |
| [Fernandão](https://www.transfermarkt.com.tr/fernandao/profil/spieler/83886) | SF | B | Süper Lig gol krallığı | %91 | 0,83 | 1,75 | 4+3+0 | **83** |

## Başakşehir 2019-2020

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Mert Günok](https://www.transfermarkt.com.tr/mert-gunok/profil/spieler/51894) | KL | C | 10+ milli maç | %99 | 0,02 | 1,89 | 4+3+0 | **79** |
| [Caiçara](https://www.transfermarkt.com.tr/junior-caicara/profil/spieler/112062) | SĞB | C | Süper Lig'de 150+ maç | %101 | 0,16 | 1,86 | 4+3+0 | **79** |
| [Škrtel](https://www.transfermarkt.com.tr/martin-skrtel/profil/spieler/24180) | STP | B | 50+ milli maç | %81 | 0,19 | 2,03 | 3+2+1 | **82** |
| [Epureanu](https://www.transfermarkt.com.tr/alexandru-epureanu/profil/spieler/45340) | STP | B | 50+ milli maç | %88 | 0,03 | 2,09 | 4+3+1 | **84** |
| [Clichy](https://www.transfermarkt.com.tr/gael-clichy/profil/spieler/7449) | SLB | A | Büyük beş ligde 300+ maç | %99 | 0,23 | 1,91 | 4+3+0 | **87** |
| [Mahmut T.](https://www.transfermarkt.com.tr/mahmut-tekdemir/profil/spieler/54177) | MO | C | 10+ milli maç | %75 | 0,11 | 1,91 | 3+1+0 | **76** |
| [İrfan Can](https://www.transfermarkt.com.tr/irfan-can-kahveci/profil/spieler/216603) | MO | C | 10+ milli maç | %87 | 0,30 | 1,92 | 4+3+0 | **79** |
| [Aleksić](https://www.transfermarkt.com.tr/danijel-aleksic/profil/spieler/48119) | MO | C | Süper Lig'de 150+ maç | %62 | 0,44 | 1,91 | 2+3+0 | **77** |
| [Elia](https://www.transfermarkt.com.tr/eljero-elia/profil/spieler/27805) | SLK | B | Büyük beş ligde 100+ maç | %50 | 0,27 | 1,77 | 1+1+0 | **78** |
| [Demba Ba](https://www.transfermarkt.com.tr/demba-ba/profil/spieler/40205) | SF | B | Büyük beş ligde 100+ maç | %58 | 0,78 | 1,93 | 2+3+0 | **81** |
| [Edin Višća](https://www.transfermarkt.com.tr/edin-visca/profil/spieler/109217) | SĞK | B | 50+ milli maç | %99 | 0,71 | 1,79 | 4+4+0 | **84** |

## Galatasaray 2023-2024

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Muslera](https://www.transfermarkt.com.tr/fernando-muslera/profil/spieler/58088) | KL | A | 6+ Süper Lig şampiyonluğu | %97 | 0,00 | 2,42 | 4+3+2 | **89** |
| [Sacha Boey](https://www.transfermarkt.com.tr/sacha-boey/profil/spieler/475413) | SĞB | C | Büyük beş ligde 40+ maç | %100 | 0,06 | 2,29 | 4+3+1 | **80** |
| [D. Sánchez](https://www.transfermarkt.com.tr/davinson-sanchez/profil/spieler/341429) | STP | B | 50+ milli maç | %69 | 0,20 | 2,34 | 2+1+2 | **81** |
| [Abdülkerim](https://www.transfermarkt.com.tr/abdulkerim-bardakci/profil/spieler/199316) | STP | B | 4+ Süper Lig şampiyonluğu | %85 | 0,18 | 2,32 | 3+2+2 | **83** |
| [Köhn](https://www.transfermarkt.com.tr/derrick-kohn/profil/spieler/391780) | SLB | C | Büyük beş ligde 40+ maç | %63 | 0,22 | 2,60 | 2+1+2 | **77** |
| [Torreira](https://www.transfermarkt.com.tr/lucas-torreira/profil/spieler/318077) | MO | B | Büyük beş ligde 100+ maç | %85 | 0,09 | 2,38 | 4+1+2 | **83** |
| [K. Demirbay](https://www.transfermarkt.com.tr/kerem-demirbay/profil/spieler/125858) | MO | B | Büyük beş ligde 100+ maç | %58 | 0,47 | 2,55 | 2+4+2 | **84** |
| [Mertens](https://www.transfermarkt.com.tr/dries-mertens/profil/spieler/56416) | MO | B | 50+ milli maç | %67 | 0,86 | 2,41 | 2+4+2 | **84** |
| [K. Aktürkoğlu](https://www.transfermarkt.com.tr/kerem-akturkoglu/profil/spieler/382528) | SLK | B | 50+ milli maç | %74 | 0,59 | 2,39 | 3+3+2 | **84** |
| [Icardi](https://www.transfermarkt.com.tr/mauro-icardi/profil/spieler/68863) | SF | A | Büyük beş ligde gol krallığı | %88 | 1,04 | 2,45 | 4+4+2 | **90** |
| [Barış Alper](https://www.transfermarkt.com.tr/baris-alper-yilmaz/profil/spieler/541537) | SĞK | B | 4+ Süper Lig şampiyonluğu | %69 | 0,50 | 2,44 | 2+3+2 | **83** |

## Fenerbahçe 2000-2001

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Rüştü Reçber](https://www.transfermarkt.com.tr/rustu-recber/profil/spieler/4077) | KL | B | 50+ milli maç | %102 | 0,03 | 2,32 | 4+3+2 | **85** |
| [Mustafa D.](https://www.transfermarkt.com.tr/mustafa-dogan/profil/spieler/3255) | STP | C | Büyük beş ligde 40+ maç | %101 | 0,00 | 2,28 | 4+3+1 | **80** |
| [Uche](https://www.transfermarkt.com.tr/uche-okechukwu/profil/spieler/102313) | STP | B | 50+ milli maç | %50 | 0,33 | 2,10 | 1+0+1 | **78** |
| [Mirković](https://www.transfermarkt.com.tr/zoran-mirkovic/profil/spieler/7076) | SĞB | C | Büyük beş ligde 40+ maç | %97 | 0,03 | 2,21 | 4+3+1 | **80** |
| [Abdullah E.](https://www.transfermarkt.com.tr/abdullah-ercan/profil/spieler/7236) | SLB | B | 50+ milli maç | %96 | 0,06 | 2,32 | 4+3+2 | **85** |
| [Ogün T.](https://www.transfermarkt.com.tr/ogun-temizkanoglu/profil/spieler/6932) | MO | B | 50+ milli maç | %89 | 0,35 | 2,23 | 4+3+1 | **84** |
| [Yusuf Şimşek](https://www.transfermarkt.com.tr/yusuf-simsek/profil/spieler/7034) | MO | C | Süper Lig'de 150+ maç | %56 | 0,58 | 2,33 | 2+4+2 | **80** |
| [Revivo](https://www.transfermarkt.com.tr/haim-revivo/profil/spieler/2917) | MO | B | 50+ milli maç | %73 | 1,12 | 2,32 | 3+4+2 | **85** |
| [Rapaić](https://www.transfermarkt.com.tr/milan-rapaic/profil/spieler/12567) | SLK | B | 50+ milli maç | %76 | 1,13 | 2,30 | 3+4+2 | **85** |
| [K. Andersson](https://www.transfermarkt.com.tr/kennet-andersson/profil/spieler/3429) | SF | B | 50+ milli maç | %80 | 0,87 | 2,10 | 3+4+1 | **84** |
| [Baljić](https://www.transfermarkt.com.tr/elvir-baljic/profil/spieler/6900) | SĞK | C | 10+ milli maç | %58 | 0,67 | 2,16 | 2+4+1 | **79** |

## Beşiktaş 2020-2021

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Ersin D.](https://www.transfermarkt.com.tr/ersin-destanoglu/profil/spieler/500091) | KL | D | Üst ligde forma | %81 | 0,00 | 2,03 | 3+2+1 | **74** |
| [Rosier](https://www.transfermarkt.com.tr/valentin-rosier/profil/spieler/441170) | SĞB | B | Büyük beş ligde 100+ maç | %100 | 0,27 | 2,24 | 4+3+1 | **84** |
| [Vida](https://www.transfermarkt.com.tr/domagoj-vida/profil/spieler/46083) | STP | B | 50+ milli maç | %91 | 0,15 | 2,15 | 4+3+1 | **84** |
| [Welinton](https://www.transfermarkt.com.tr/welinton/profil/spieler/95152) | STP | C | Süper Lig'de 150+ maç | %93 | 0,08 | 2,05 | 4+3+1 | **80** |
| [Rıdvan Y.](https://www.transfermarkt.com.tr/ridvan-yilmaz/profil/spieler/477930) | SLB | D | Üst ligde forma | %35 | 0,20 | 2,05 | 0+0+1 | **70** |
| [Josef](https://www.transfermarkt.com.tr/souza/profil/spieler/73741) | MO | C | Süper Lig'de 150+ maç | %92 | 0,17 | 2,18 | 4+1+1 | **78** |
| [Atiba H.](https://www.transfermarkt.com.tr/atiba-hutchinson/profil/spieler/16101) | MO | B | 50+ milli maç | %89 | 0,41 | 2,18 | 4+3+1 | **84** |
| [Mensah](https://www.transfermarkt.com.tr/bernard-mensah/profil/spieler/324321) | MO | D | Üst ligde forma | %45 | 0,27 | 2,06 | 1+2+1 | **72** |
| [Larin](https://www.transfermarkt.com.tr/cyle-larin/profil/spieler/343463) | SLK | B | 50+ milli maç | %83 | 0,78 | 2,07 | 3+4+1 | **84** |
| [Aboubakar](https://www.transfermarkt.com.tr/vincent-aboubakar/profil/spieler/147487) | SF | B | 50+ milli maç | %87 | 0,83 | 2,21 | 4+3+1 | **84** |
| [Ghezzal](https://www.transfermarkt.com.tr/rachid-ghezzal/profil/spieler/118287) | SĞK | B | Büyük beş ligde 100+ maç | %79 | 0,86 | 2,29 | 3+4+1 | **84** |

## Galatasaray 1988-1989

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Simović](https://www.transfermarkt.com.tr/zoran-simovic/profil/spieler/215085) | KL | C | 10+ milli maç | %90 | 0,05 | 1,84 | 4+3+0 | **79** |
| [İ. Demiriz](https://www.transfermarkt.com.tr/ismail-demiriz/profil/spieler/115886) | SĞB | B | 4+ Süper Lig şampiyonluğu | %89 | 0,18 | 1,90 | 4+3+0 | **83** |
| [S. Yuvakuran](https://www.transfermarkt.com.tr/semih-yuvakuran/profil/spieler/92242) | SLB | C | 10+ milli maç | %95 | 0,05 | 1,82 | 4+3+0 | **79** |
| [Cüneyt Tanman](https://www.transfermarkt.com.tr/cuneyt-tanman/profil/spieler/91666) | STP | C | 10+ milli maç | %99 | 0,15 | 1,81 | 4+3+0 | **79** |
| [Erhan Önal](https://www.transfermarkt.com.tr/erhan-onal/profil/spieler/92217) | STP | C | 10+ milli maç | %96 | 0,03 | 1,92 | 4+3+0 | **79** |
| [Savaş Koç](https://www.transfermarkt.com.tr/savas-koc/profil/spieler/101678) | MO | D | Üst ligde forma | %66 | 0,71 | 1,74 | 2+4+0 | **74** |
| [A. Kocabıyık](https://www.transfermarkt.com.tr/arif-kocabiyik/profil/spieler/215088) | SĞK | B | 4+ Süper Lig şampiyonluğu | %51 | 0,29 | 2,08 | 1+1+1 | **79** |
| [U. Tütüneker](https://www.transfermarkt.com.tr/ugur-tutuneker/profil/spieler/91668) | MO | B | 4+ Süper Lig şampiyonluğu | %87 | 0,57 | 1,75 | 4+4+0 | **84** |
| [Tanju Çolak](https://www.transfermarkt.com.tr/tanju-colak/profil/spieler/90976) | SF | A | Süper Lig'de 2+ gol krallığı | %90 | 1,09 | 1,84 | 4+4+0 | **88** |
| [Prekazi](https://www.transfermarkt.com.tr/xhevat-prekazi/profil/spieler/91663) | SLK | C | Süper Lig'de 150+ maç | %85 | 0,72 | 1,90 | 3+4+0 | **79** |
| [Kovačević](https://www.transfermarkt.com.tr/mirsad-kovacevic/profil/spieler/215097) | SF | C | Süper Lig'de 150+ maç | %68 | 0,69 | 1,78 | 2+3+0 | **77** |

## Fenerbahçe 1988-1989

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Schumacher](https://www.transfermarkt.com.tr/toni-schumacher/profil/spieler/39670) | KL | A | Büyük beş ligde 300+ maç | %99 | 0,00 | 2,29 | 4+3+1 | **88** |
| [İsmail Kartal](https://www.transfermarkt.com.tr/ismail-kartal/profil/spieler/214914) | SĞB | C | Süper Lig'de 150+ maç | %82 | 0,20 | 2,15 | 3+2+1 | **78** |
| [Ş. Ustaömer](https://www.transfermarkt.com.tr/senol-ustaomer/profil/spieler/214911) | SLB | C | Süper Lig'de 150+ maç | %98 | 0,35 | 2,30 | 4+3+2 | **81** |
| [M. Yetkiner](https://www.transfermarkt.com.tr/mujdat-yetkiner/profil/spieler/92241) | STP | C | 10+ milli maç | %101 | 0,00 | 2,34 | 4+3+2 | **81** |
| [N. Tosuncuk](https://www.transfermarkt.com.tr/nezihi-tosuncuk/profil/spieler/214912) | STP | C | Süper Lig'de 150+ maç | %94 | 0,03 | 2,26 | 4+3+1 | **80** |
| [T. Sofuoğlu](https://www.transfermarkt.com.tr/turhan-sofuoglu/profil/spieler/114638) | MO | C | Süper Lig'de 150+ maç | %92 | 0,45 | 2,23 | 4+4+1 | **81** |
| [Hakan Tecimer](https://www.transfermarkt.com.tr/hakan-tecimer/profil/spieler/214917) | SĞK | C | Süper Lig'de 150+ maç | %72 | 0,30 | 2,47 | 3+2+2 | **79** |
| [Oğuz Çetin](https://www.transfermarkt.com.tr/oguz-cetin/profil/spieler/92221) | MO | B | 50+ milli maç | %93 | 0,61 | 2,24 | 4+4+1 | **85** |
| [Aykut Kocaman](https://www.transfermarkt.com.tr/aykut-kocaman/profil/spieler/92225) | SF | A | Süper Lig'de 2+ gol krallığı | %90 | 0,96 | 2,26 | 4+4+1 | **89** |
| [Rıdvan Dilmen](https://www.transfermarkt.com.tr/ridvan-dilmen/profil/spieler/92222) | MO | C | 10+ milli maç | %98 | 1,13 | 2,34 | 4+4+2 | **82** |
| [Hasan Vezir](https://www.transfermarkt.com.tr/hasan-vezir/profil/spieler/197172) | SF | C | 10+ milli maç | %96 | 0,97 | 2,52 | 4+4+2 | **82** |

## Beşiktaş 1991-1992

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Bako](https://www.transfermarkt.com.tr/jaroslaw-bako/profil/spieler/92273) | KL | C | 10+ milli maç | %99 | 0,00 | 2,41 | 4+3+2 | **81** |
| [Recep Çetin](https://www.transfermarkt.com.tr/recep-cetin/profil/spieler/92275) | SĞB | B | 50+ milli maç | %98 | 0,07 | 2,33 | 4+3+2 | **85** |
| [Kadir Akbulut](https://www.transfermarkt.com.tr/kadir-akbulut/profil/spieler/92271) | SLB | B | 4+ Süper Lig şampiyonluğu | %97 | 0,06 | 2,44 | 4+3+2 | **85** |
| [Ulvi G.](https://www.transfermarkt.com.tr/ulvi-guveneroglu/profil/spieler/92278) | STP | B | 4+ Süper Lig şampiyonluğu | %94 | 0,04 | 2,35 | 4+3+2 | **85** |
| [Gökhan Keskin](https://www.transfermarkt.com.tr/gokhan-keskin/profil/spieler/92263) | STP | B | 4+ Süper Lig şampiyonluğu | %99 | 0,10 | 2,44 | 4+3+2 | **85** |
| [Rıza Çalımbay](https://www.transfermarkt.com.tr/riza-calimbay/profil/spieler/92274) | MO | A | 6+ Süper Lig şampiyonluğu | %100 | 0,39 | 2,39 | 4+3+2 | **89** |
| [Metin Tekin](https://www.transfermarkt.com.tr/metin-tekin/profil/spieler/92281) | SĞK | B | 4+ Süper Lig şampiyonluğu | %90 | 0,85 | 2,38 | 4+4+2 | **86** |
| [Zejer](https://www.transfermarkt.com.tr/adam-zejer/profil/spieler/92283) | SLK | D | Üst ligde forma | %45 | 0,41 | 2,31 | 1+2+2 | **73** |
| [Feyyaz Uçar](https://www.transfermarkt.com.tr/feyyaz-ucar/profil/spieler/92239) | SF | B | Süper Lig gol krallığı | %96 | 0,84 | 2,41 | 4+3+2 | **85** |
| [M. Özdilek](https://www.transfermarkt.com.tr/mehmet-ozdilek/profil/spieler/17126) | MO | B | 4+ Süper Lig şampiyonluğu | %99 | 0,63 | 2,37 | 4+4+2 | **86** |
| [Ali Gültiken](https://www.transfermarkt.com.tr/ali-gultiken/profil/spieler/92276) | SF | B | 4+ Süper Lig şampiyonluğu | %87 | 0,36 | 2,36 | 4+1+2 | **83** |

## Trabzonspor 1995-1996

| Oyuncu | Mevki | Sınıf | Neden | Forma payı | G+A/90 | Puan/maç | Sezon | Reyting |
|---|---|---|---|---|---|---|---|---|
| [Metin Mert](https://www.transfermarkt.com.tr/metin-mert/profil/spieler/114650) | KL | C | Süper Lig'de 150+ maç | %51 | 0,00 | 1,95 | 1+0+0 | **73** |
| [Lemi Çelik](https://www.transfermarkt.com.tr/lemi-celik/profil/spieler/114998) | MO | C | Süper Lig'de 150+ maç | %98 | 0,28 | 2,23 | 4+2+1 | **79** |
| [Abdullah E.](https://www.transfermarkt.com.tr/abdullah-ercan/profil/spieler/7236) | SLK | B | 50+ milli maç | %98 | 0,23 | 2,28 | 4+1+1 | **82** |
| [Cengiz Atila](https://www.transfermarkt.com.tr/cengiz-atila/profil/spieler/115892) | STP | C | Süper Lig'de 150+ maç | %99 | 0,08 | 2,23 | 4+3+1 | **80** |
| [Ogün T.](https://www.transfermarkt.com.tr/ogun-temizkanoglu/profil/spieler/6932) | STP | B | 50+ milli maç | %100 | 0,13 | 2,28 | 4+3+1 | **84** |
| [Osman Özköylü](https://www.transfermarkt.com.tr/osman-ozkoylu/profil/spieler/7170) | STP | C | 10+ milli maç | %77 | 0,07 | 2,21 | 3+2+1 | **78** |
| [H. Mandıralı](https://www.transfermarkt.com.tr/hami-mandirali/profil/spieler/84880) | SF | C | 10+ milli maç | %84 | 0,84 | 2,22 | 3+3+1 | **79** |
| [T. Kafkas](https://www.transfermarkt.com.tr/tolunay-kafkas/profil/spieler/3011) | MO | C | 10+ milli maç | %98 | 0,29 | 2,28 | 4+2+1 | **79** |
| [Arveladze](https://www.transfermarkt.com.tr/shota-arveladze/profil/spieler/9487) | SF | B | 50+ milli maç | %91 | 0,88 | 2,24 | 4+4+1 | **85** |
| [Ünal Karaman](https://www.transfermarkt.com.tr/unal-karaman/profil/spieler/115016) | MO | C | 10+ milli maç | %88 | 0,52 | 2,23 | 4+4+1 | **81** |
| [O. Çıkırıkçı](https://www.transfermarkt.com.tr/orhan-cikirikci/profil/spieler/103796) | SLK | C | 10+ milli maç | %63 | 0,29 | 2,27 | 2+1+1 | **76** |
