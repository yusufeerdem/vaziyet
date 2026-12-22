# Vaziyet: konut projeleri için canlı satış paneli

> Hayali bir PropTech şirketi ve **gerçekten çalışan** ürünü. Portföy çalışmasıdır.

**Canlı site:** https://yusufeerdem.github.io/vaziyet/
**Satış paneli:** https://yusufeerdem.github.io/vaziyet/panel/
**Müşteri projeleri:** https://yusufeerdem.github.io/Gokcekoy-Villa-Web-Sitesi/ ve https://yusufeerdem.github.io/yesilsirt/

![Ana sayfa](docs/ana-sayfa.jpg)

## Ne yapıyor?
Danışman panelde bir villayı **Satıldı** yaptığında:
1. Değişiklik veritabanına yazılır, hareket kaydına kim ve ne zaman yaptığı düşer.
2. Gökçekoy Villaları sitesindeki satış planı, sayaçlar, taksit hesaplayıcı ve form **sayfa yenilenmeden** güncellenir.
3. Vaziyet'in kurumsal sitesindeki canlı plan da aynı anda değişir.

Siteden gönderilen görüşme talebi de panelde anında belirir.

Panel iki projeyi yönetir. **Yeşilsırt Konutları**'nda (6 blok, 312 konut) her blok kat kat açılır; satış
rakamları, şantiye durumu ve bilgi formu projenin sitesine bağlıdır ve site en geç bir dakikada güncellenir.

![Satış paneli](docs/panel.jpg)

## Claude ile konuşan satış ofisi (MCP sunucusu)
Vaziyet'in kendi **MCP sunucusu** var. Danışman panelin "Claude bağlantısı" ekranından kişiye özel
bir adres oluşturup Claude'a **özel bağlayıcı** olarak ekler. Sonra Claude'a Türkçe sorar:

- "Satışta kaç Poyraz kaldı?" → Claude canlı veritabanından cevaplar.
- "V06'yı rezerve et." → Claude durumu değiştirir; panel ve Gökçekoy sitesi anında güncellenir,
  hareket kaydına "Claude (bağlantı adı)" yazılır.
- "Bu haftaki talepleri özetle, her birine dönüş taslağı yaz." → Claude talepleri okuyup taslak hazırlar.

Sunucu bir Supabase Edge Function'dır (`supabase/functions/vaziyet-mcp/`). Bağlantı adresleri
veritabanında yalnızca SHA-256 özetiyle saklanır, panelden tek tıkla kapatılır; gizli veritabanı
anahtarı koda yazılmaz.

## Mimari
```
 Vaziyet Satış Paneli┐                        ┌── Gökçekoy Villaları sitesi
 (yetkili danışman)   │   Supabase (Postgres)  │   (ziyaretçi: okur, talep gönderir)
                      ├──  villalar, talepler  ├──
 Vaziyet kurumsal ───┘   hareketler, RLS      └── canlı değişiklik yayını (Realtime)
                              │
                     Vaziyet MCP sunucusu ── Claude (özel bağlayıcı)
```
- **Yetki kuralları veritabanında (RLS):** ziyaretçi villaları okur ve talep gönderir; yalnızca
  `yetkililer` listesindeki danışman durum değiştirir ve talepleri görür.
- **Hareket kaydı:** veritabanı tetikleyicisi her değişikliği kaydeder.
- **Arayüz:** saf HTML, CSS, JavaScript; tek kütüphane Supabase istemcisi.

![Nasıl çalışır](docs/nasil-calisir.jpg)

## Tasarım
Koyu, modern bir yazılım şirketi görünümü: Geist yazı tipi, lavanta mavisi tek vurgu rengi, ince çizgili kartlar.
Logo dört parselden birinin dolu olduğu bir işaret; ad, mimarlıktaki *vaziyet planı*ndan geliyor.

## Nasıl yapıldı?
Tamamı **Claude** ile yapıldı:
- Veritabanı, Claude'a **MCP** ile bağlanan **Supabase bağlayıcısı** üzerinden kuruldu.
  Tablolar, güvenlik kuralları ve tetikleyiciyi Claude yazdı. Ardından Supabase güvenlik danışmanı
  çalıştırıldı ve ziyaretçi, yetkili ve yabancı rolleriyle testler yapıldı.
- Proje kuralları `CLAUDE.md` dosyasında. Gökçekoy sitesindeki değişiklikler, o projenin
  **denetçi ajanı** tarafından incelendi ve bulunan hatalar düzeltildi.
- Gökçekoy'un görselleri ve tanıtım filmi Higgsfield (MCP) ile üretildi.

## Dosyalar
| Yol | İçerik |
|---|---|
| `index.html` | Canlı plan, kaydırmalı "Nasıl çalışır" anlatımı, canlı rakamlar |
| `urun.html`, `projeler.html`, `sss.html` (aramalı), `hakkimizda.html`, `iletisim.html`, `kvkk.html` | İç sayfalar |
| `panel/` | Satış Paneli |
| `js/baglanti.js` | Veritabanı bağlantısı (yayımlanabilir anahtar) |
| `araclar/sayfalar.py` | İç sayfaları üreten betik |

---
Vaziyet hayali bir şirkettir, Gökçekoy Villaları ve Yeşilsırt Konutları hayali projelerdir. Bilgiler gerçek değildir.
