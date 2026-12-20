# Pafta: konut projeleri için satış yönetim yazılımı

> Hayali bir PropTech şirketi ve **gerçekten çalışan** ürünü. Portföy çalışmasıdır.

**Canlı site:** https://yusufeerdem.github.io/Pafta/
**Satış paneli:** https://yusufeerdem.github.io/Pafta/panel/
**Müşteri projesi:** https://yusufeerdem.github.io/Gokcekoy-Villa-Web-Sitesi/

![Ana sayfa](docs/ana-sayfa.jpg)

## Ne yapıyor?
Danışman panelde bir villayı **Satıldı** yaptığında:
1. Değişiklik veritabanına yazılır, hareket kaydına kim ve ne zaman yaptığı düşer.
2. Gökçekoy Villaları sitesindeki satış planı, sayaçlar, taksit hesaplayıcı ve form **sayfa yenilenmeden** güncellenir.
3. Pafta'nın kurumsal sitesindeki canlı pafta da aynı anda değişir.

Siteden gönderilen görüşme talebi de panelde anında belirir.

![Satış paneli](docs/panel.jpg)

## Mimari
```
 Pafta Satış Paneli ──┐                        ┌── Gökçekoy Villaları sitesi
 (yetkili danışman)   │   Supabase (Postgres)  │   (ziyaretçi: okur, talep gönderir)
                      ├──  villalar, talepler  ├──
 Pafta kurumsal site ─┘   hareketler, RLS      └── canlı değişiklik yayını (Realtime)
```
- **Yetki kuralları veritabanında (RLS):** ziyaretçi villaları okur ve talep gönderir; yalnızca
  `yetkililer` listesindeki danışman durum değiştirir ve talepleri görür.
- **Hareket kaydı:** veritabanı tetikleyicisi her değişikliği kaydeder.
- **Arayüz:** saf HTML, CSS, JavaScript; tek kütüphane Supabase istemcisi.

![Nasıl çalışır](docs/nasil-calisir.jpg)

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
| `index.html` | Canlı pafta, kaydırmalı "Nasıl çalışır" anlatımı, canlı rakamlar |
| `urun.html`, `projeler.html`, `sss.html` (aramalı), `hakkimizda.html`, `iletisim.html`, `kvkk.html` | İç sayfalar |
| `panel/` | Satış Paneli |
| `js/baglanti.js` | Veritabanı bağlantısı (yayımlanabilir anahtar) |
| `araclar/sayfalar.py` | İç sayfaları üreten betik |

---
Pafta hayali bir şirkettir, Gökçekoy Villaları hayali bir projedir. Bilgiler gerçek değildir.
