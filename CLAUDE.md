# Proje: Pafta – konut projeleri için satış yönetim yazılımı (hayali PropTech şirketi)

## Proje hakkında
Hayali bir PropTech şirketinin kurumsal sitesi ve çalışan ürünü (Satış Paneli).
Ürünün ilk müşterisi Gökçekoy Villaları sitesidir (ayrı depo: Gokcekoy-Villa-Web-Sitesi).
Panel, kurumsal site ve Gökçekoy aynı Supabase veritabanına bağlıdır; değişiklikler canlı yansır.
Tüm içerik hayalidir; gerçek kişi, şirket, marka veya veri kullanılmaz. Portföy çalışmasıdır.

## Dosyalar
| Dosya | İçerik |
|---|---|
| `index.html` | Ana sayfa: canlı pafta (veritabanından), kaydırmalı "Nasıl çalışır" anlatımı, özellikler, canlı rakamlar |
| `urun.html`, `projeler.html`, `sss.html`, `hakkimizda.html`, `iletisim.html`, `kvkk.html` | İç sayfalar; `araclar/sayfalar.py` ile üretilir |
| `panel/` | Satış Paneli: giriş, vaziyet planı, durum değiştirme, talepler, hareket kaydı |
| `css/temel.css` | Renkler, yazı tipi, düğmeler (panel ve site ortak) |
| `css/site.css` | Kurumsal site tasarımı |
| `js/baglanti.js` | Supabase bağlantısı ve villa tipleri |
| `js/ortak.js` | Üst menü ve alt bilgi (tek yerden) |
| `js/site.js` | Canlı pafta çizimi, canlı rakamlar, kaydırmalı anlatım |
| `js/supabase.js` | Supabase istemci kütüphanesi (npm'den sabit kopya) |

## Veritabanı (Supabase projesi: satis-paneli, Frankfurt)
- `villalar` (no, tip, durum, guncelleme): herkes okur, yalnızca yetkili danışman günceller
- `talepler` (ad, telefon, eposta, villa_no, mesaj, durum): herkes ekler, yalnızca yetkili görür ve günceller
- `hareketler`: durum değişikliklerinin kaydı (tetikleyici yazar), yalnızca yetkili görür
- `yetkililer`: panelde değişiklik yapabilecek e-postalar
- Yardımcı fonksiyonlar `ozel` şemasındadır (API'ye açık değil). Şema değişikliğinden sonra güvenlik
  danışmanı (advisors) çalıştırılır ve anon / yetkili / yabancı rolleriyle test edilir.
- Yayımlanabilir anahtar tarayıcıda görünebilir; gizli (service role) anahtar asla koda yazılmaz.

## Tasarım kuralları
- Fikir: tapu paftası / kadastro haritası. İnce ızgara, mürekkep çizgi, harita kâğıdı zemin.
- Renkler: kâğıt #ECEEE8, yüzey #F7F8F4, mürekkep #17201B, çizgi #C7CCC3, kadastro mavisi #2645A0;
  durumlar: satışta #2E7650, rezerve #A8721A, satıldı #8A908B (taralı). Kırmızı #B3261E yalnızca hata.
- Yazı tipi: Archivo (değişken; başlıklarda geniş harf `font-stretch`), `fonts/` klasöründen.
- Keskin köşeler (2px), gölge yok, büyük harfli etiket yok, emoji yok.
- Önce mobil; 760 px ve 1100 px kırılma noktaları. Klavye odağı görünür, hareket azaltma tercihi uygulanır.
- CSS/JS bağlantılarında `?v=N` sürüm numarası; dosya değişince artırılır.

## Kod kuralları
- Saf HTML, CSS, JavaScript; tek kütüphane `js/supabase.js`
- Kod içi yorumlar ve sınıf adları Türkçe
- Veritabanından gelen metin HTML'e yazılmadan önce `kacis()` ile kaçırılır
- Her değişiklikten sonra ne yapıldığını kullanıcıya sade bir dille anlat

## Yapma
- Gerçek kişi, şirket veya marka bilgisi kullanma
- Kurumsal sitenin iletişim formundan veri gönderme (yalnızca "mesajınız alındı" göster)
- Gizli anahtar, şifre veya kişisel veri depoya koyma
