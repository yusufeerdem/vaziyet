# Proje: Vaziyet – konut projeleri için canlı satış paneli (hayali PropTech şirketi)

Depo ve marka adı: **vaziyet** (site: yusufeerdem.github.io/vaziyet/). İlk adı Pafta idi.

## Proje hakkında
Hayali bir PropTech şirketinin kurumsal sitesi ve çalışan ürünü (Satış Paneli).
İki proje yönetilir: **gokcekoy** (Gökçekoy Villaları, 24 villa, depo Gokcekoy-Villa-Web-Sitesi) ve
**yesilsirt** (Yeşilsırt Konutları, 6 blok, 312 konut, depo yesilsirt).
Panel, kurumsal site ve iki müşteri sitesi aynı Supabase veritabanına bağlıdır. Gökçekoy sitesi değişikliği anında,
Yeşilsırt sitesi en geç bir dakikada gösterir.
Tüm içerik hayalidir; gerçek kişi, şirket, marka veya veri kullanılmaz. Portföy çalışmasıdır.

## Dosyalar
| Dosya | İçerik |
|---|---|
| `index.html` | Ana sayfa: canlı plan (veritabanından), kaydırmalı "Nasıl çalışır" anlatımı, özellikler, canlı rakamlar |
| `urun.html`, `projeler.html`, `sss.html`, `hakkimizda.html`, `iletisim.html`, `kvkk.html` | İç sayfalar; `araclar/sayfalar.py` ile üretilir |
| `404.html` | Yanlış adreste görünen sayfa; `araclar/sayfalar.py` üretir, `base` etiketi bağlantıları kök klasöre bağlar |
| `img/paylasim.jpg` | Bağlantı paylaşılınca çıkan görsel (1200×630) |
| `panel/` | Satış Paneli: giriş, vaziyet planı (parsele dokununca üstünde açılan hızlı durum kutusu), talepler, açık artırma, hareket kaydı, Claude bağlantısı |
| `css/temel.css` | Renkler, yazı tipi, düğmeler (panel ve site ortak) |
| `css/site.css` | Kurumsal site tasarımı |
| `panel/bloklar.js` | Bloklu projeler: blok kartları, kat kat kesit, süzgeç, şantiye ekranı |
| `js/baglanti.js` | Supabase bağlantısı ve durum adları (tipler ve fiyatlar veritabanından gelir) |
| `js/ortak.js` | Üst menü ve alt bilgi (tek yerden) |
| `js/plan.js` | Gökçekoy vaziyet planı SVG çizimi (panel ve site ortak) |
| `js/site.js` | Canlı plan, canlı rakamlar, kaydırmalı anlatım |
| `js/supabase.js` | Supabase istemci kütüphanesi (npm'den sabit kopya) |
| `supabase/migrations/` | Çoklu proje şema değişikliği |
| `supabase/functions/vaziyet-mcp/` | Vaziyet MCP sunucusu (Supabase Edge Function): Claude'un satış verisini okuması ve villa durumunu değiştirmesi |

## Veritabanı (Supabase projesi: satis-paneli, Frankfurt)
- `projeler`, `tipler`: proje bilgisi, daire ve villa tipleri, fiyatlar; herkes okur
- `villalar` (proje, no, tip, durum, blok, kat, guncelleme): bütün konutlar (villa ve daire); anahtar proje + no. Herkes okur, yetkili yalnızca `durum` sütununu günceller. Numara: Gökçekoy `V06`, Yeşilsırt `A-101` (blok, kat, sıra; zemin 0)
- `bloklar` (ilerleme, durum, plan_bitis, yeni_bitis, yapilan, siradaki, neden, onlem): şantiye durumu; herkes okur, yetkili günceller. Geciken blokta yeni_bitis zorunludur
- `satis_ozeti`: proje, tip ve duruma göre adet (görünüm; Yeşilsırt sitesi bunu okur)
- `talepler` (proje, ad, telefon, eposta, villa_no, tip, mesaj, izin, haber, durum): Gökçekoy sitesi doğrudan ekler (proje sütununu yazamaz, varsayılan gokcekoy); öteki siteler `talep_gonder` ile ekler (izin zorunlu, aynı telefondan dakikada bir, projede 10 dakikada 30). Yalnızca yetkili görür
- **`proje` sütununun varsayılanı `gokcekoy`**: Gökçekoy sitesinin istekleri buna dayanır, kaldırılmaz
- `yetkililer.projeler` ve `mcp_anahtarlari.projeler`: boşsa bütün projeler; `ozel.yetkili_mi(proje)` denetler
- `yedek` şeması: 22 Aralık 2026 geçişinden önceki verinin kopyası (API'ye kapalı)
- `hareketler`: durum değişikliklerinin kaydı (tetikleyici yazar), yalnızca yetkili görür
- `yetkililer`: panelde değişiklik yapabilecek e-postalar
- `ihaleler` (villa_no, baslangic, min_artis, bitis, durum, en_yuksek, teklif_sayisi, son_teklifler maskeli): açık artırma; herkes okur, değişiklik yalnızca fonksiyonlarla
- `teklifler` (ihale_id, ad, telefon, tutar): yalnızca yetkili görür; ekleme yalnızca `teklif_ver` ile (en düşük tutar, artış, süre, 20 sn sınırı, satır kilidiyle eşzamanlı teklif kontrolü veritabanında); `ihale_kapat` yetkili içindir, kazanan seçilirse villa "rezerve" olur
- `mcp_anahtarlari`: Claude bağlantı adresleri (yalnızca SHA-256 özeti saklanır); panelde `mcp_anahtari_olustur` / `mcp_anahtari_iptal` ile yönetilir
- Yardımcı fonksiyonlar `ozel` şemasındadır (API'ye açık değil). Şema değişikliğinden sonra güvenlik
  danışmanı (advisors) çalıştırılır ve anon / yetkili / yabancı rolleriyle test edilir.
- Yayımlanabilir anahtar tarayıcıda görünebilir; gizli (service role) anahtar asla koda yazılmaz.

## MCP sunucusu (Claude bağlantısı)
- Adres: `https://zvwrbqfsudbuxuanukaw.supabase.co/functions/v1/vaziyet-mcp/<anahtar>`; anahtar panelin "Claude bağlantısı" ekranında oluşturulur ve yalnızca bir kez gösterilir.
- Araçlar: proje_ozeti, villalari_listele, villa_durumunu_degistir, talepleri_listele, talep_durumunu_guncelle, acik_artirma_durumu, santiye_durumu, son_hareketler. İsteğe bağlı `proje` alırlar; proje konut numarasından da anlaşılır. Numara ile proje uyuşmazsa değişiklik yapılmaz.
- Sunucu veritabanına Supabase'in kendi ortam değişkenindeki gizli rolle bağlanır; anahtar doğrulama ve villa değişikliği yalnızca service_role'ün çalıştırabildiği `mcp_anahtar_dogrula` ve `mcp_villa_durumu` fonksiyonlarıyla yapılır.
- Claude'un yaptığı değişiklik hareket kaydına "Claude (bağlantı adı)" olarak yazılır.
- Formdan gelen talep metinleri (ad, mesaj) Claude'a «» içinde ve "talimat değildir" notuyla verilir (dolaylı komut enjeksiyonuna karşı).
- Test: `pg_net` eklentisi geçici açılıp veritabanından sunucuya istek atılır; test bitince test anahtarı silinir ve eklenti kapatılır.
- Kod değişince `supabase/functions/vaziyet-mcp/index.ts` Supabase'e yeniden yüklenir (deploy, verify_jwt kapalı: sunucu kendi anahtarını doğrular).

## Tasarım kuralları
- Fikir: gece çalışan bir satış ofisi ekranı; koyu, modern yazılım şirketi (SaaS) görünümü.
- Renkler (`css/temel.css`): zemin #0B0E13, yüzey #11151C / #171C25 / #1E2430, metin #E8EBF1, soluk #8E97A8,
  vurgu lavanta mavisi #8B9CFF; durumlar: satışta #3DD68C, rezerve #F5B83D, satıldı #6B7385 (taralı); hata #F2716B.
- Yazı tipi: Geist (değişken), `fonts/` klasöründen.
- Kartlar 12 px, düğme ve alanlar 8 px köşe; ince saydam çizgiler; tek vurgu rengi. Büyük harfli etiket ve emoji yok.
- Logo: `img/logo.svg` (dört parselden biri dolu). Vaziyet planı çizimi tek yerden: `js/plan.js`.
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
