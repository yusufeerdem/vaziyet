# Vaziyet kurumsal sitesinin iç sayfalarını üretir (ortak baş ve son kısım tek yerde).
# Çalıştırma: python3 araclar/sayfalar.py   (proje klasöründe)
SURUM = "4"

def sayfa(dosya, baslik, aciklama, govde, ek_js="", ek_bas=""):
    html = f"""<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
{ek_bas}<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{baslik} · Vaziyet</title>
<meta name="description" content="{aciklama}">
<meta property="og:type" content="website">
<meta property="og:locale" content="tr_TR">
<meta property="og:site_name" content="Vaziyet">
<meta property="og:title" content="{baslik} · Vaziyet">
<meta property="og:description" content="{aciklama}">
<meta property="og:url" content="https://yusufeerdem.github.io/vaziyet/{dosya}">
<meta property="og:image" content="https://yusufeerdem.github.io/vaziyet/img/paylasim.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Vaziyet: konut projeleri için canlı satış paneli">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0B0E13">
<link rel="icon" href="img/logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="css/temel.css?v={SURUM}">
<link rel="stylesheet" href="css/site.css?v={SURUM}">
</head>
<body>
<a class="atla" href="#icerik">İçeriğe atla</a>
<header data-ortak="ust"></header>
<main id="icerik">
{govde}
</main>
<footer data-ortak="alt"></footer>
<script src="js/ortak.js?v={SURUM}"></script>
{ek_js}</body>
</html>
"""
    open(dosya, "w").write(html)

GOKCEKOY = "https://yusufeerdem.github.io/Gokcekoy-Villa-Web-Sitesi/"
YESILSIRT = "https://yusufeerdem.github.io/yesilsirt/"

# ---------- Satış Paneli (ürün) ----------
sayfa("urun.html", "Satış Paneli", "Vaziyet Satış Paneli: vaziyet planı üzerinden satış yönetimi, canlı müşteri sitesi, görüşme talepleri ve hareket kaydı.", f"""
<section class="sayfa-basi"><div class="kap">
  <h1>Vaziyet Satış Paneli</h1>
  <p>Bir konut projesinin bütün satış bilgisini tek yerde tutan, müşteri sitesiyle canlı bağlı çalışan bir yönetim ekranı.</p>
  <div class="eylemler"><a class="dugme dugme-vurgu" href="panel/">Panele giriş yapın</a></div>
</div></section>

<section class="bolum"><div class="kap iki-sutun">
  <h2>Vaziyet planı üzerinden yönetim</h2>
  <div class="metin">
    <p>Panel açıldığında projenin kuşbakışı planı gelir. Her parsel bulunduğu yerde, satış durumunun rengiyle çizilir: satışta, rezerve ya da satıldı. Danışman listede satır aramaz; müşteriyle konuştuğu villayı planın üzerinde bulur.</p>
    <p>Parsele dokununca villanın tipi, oda sayısı, alanları ve liste fiyatı açılır. Durum tek dokunuşla değişir ve değişiklik saniyeler içinde bütün ekranlara ulaşır.</p>
  </div>
</div></section>

<section class="bolum" id="musteri-sitesi"><div class="kap iki-sutun">
  <h2>Müşteri sitesiyle canlı bağlantı</h2>
  <div class="metin">
    <p>Projenin tanıtım sitesi satış durumunu dosyadan değil, panelin veritabanından okur. Bir villa satıldığında sitedeki satış planı, sayaçlar, taksit hesaplayıcı ve görüşme formu sayfa yenilenmeden güncellenir.</p>
    <p>Böylece satılmış bir villa için hâlâ talep gelmesi, ya da sitenin günlerce eski bilgiyle kalması önlenir. Bağlantı kurulamazsa site son bilinen listeyle çalışmaya devam eder.</p>
    <p><a href="{GOKCEKOY}villalar.html#satis-durumu">Gökçekoy Villaları sitesinde canlı satış planını görün</a></p>
  </div>
</div></section>

<section class="bolum" id="talepler"><div class="kap iki-sutun">
  <h2>Görüşme talepleri</h2>
  <div class="metin">
    <p>Sitedeki form doldurulduğunda talep, ilgilenilen villa numarasıyla birlikte panele düşer ve danışmanın ekranında anında belirir. Her talep yeni, arandı ve kapandı durumlarıyla takip edilir.</p>
    <p>Talepleri yalnızca yetkili danışmanlar görür; site ziyaretçileri başkalarının taleplerine erişemez.</p>
  </div>
</div></section>

<section class="bolum"><div class="kap iki-sutun">
  <h2>Teknik yapı</h2>
  <div class="tablo-kaydir"><table class="tablo">
    <tr><th scope="row">Veritabanı</th><td>PostgreSQL (Supabase), Frankfurt bölgesi</td></tr>
    <tr><th scope="row">Canlı güncelleme</th><td>Veritabanı değişiklik yayını (Realtime); panel ve site aynı kanalı dinler</td></tr>
    <tr><th scope="row">Giriş</th><td>E-posta ve şifre; yalnızca yetkili danışman listesindeki hesaplar değişiklik yapabilir</td></tr>
    <tr><th scope="row">Yetki kuralları</th><td>Satır düzeyinde güvenlik (RLS): ziyaretçi villaları okur, talep gönderir; yetkili danışman durumu değiştirir ve talepleri görür</td></tr>
    <tr><th scope="row">Hareket kaydı</th><td>Her durum değişikliği veritabanı tetikleyicisiyle eski durum, yeni durum, yapan ve zamanla saklanır</td></tr>
    <tr><th scope="row">Arayüz</th><td>Saf HTML, CSS ve JavaScript; telefon, tablet ve bilgisayara uyumlu</td></tr>
    <tr><th scope="row">Kurulum</th><td>Veritabanı Claude'a MCP ile bağlanan Supabase bağlayıcısı üzerinden kuruldu ve güvenlik testleri yapıldı</td></tr>
  </table></div>
</div></section>
""")

# ---------- Projeler ----------
sayfa("projeler.html", "Projeler", "Vaziyet Satış Paneli'ni kullanan projeler: Gökçekoy Villaları ve Yeşilsırt Konutları (hayali).", f"""
<section class="sayfa-basi"><div class="kap">
  <h1>Projeler</h1>
  <p>Vaziyet'in canlı çalıştığı iki proje. Hepsi hayalidir; panel ve siteler gerçekten birbirine bağlıdır.</p>
</div></section>
<section class="bolum"><div class="kap vaka">
  <a href="{GOKCEKOY}"><img src="img/gokcekoy.jpg?v=2" alt="Gökçekoy Villaları sitesinin girişi: denize açılan salon ve slogan" loading="lazy"></a>
  <div>
    <h2 style="font-size:clamp(1.6rem,3vw,2.2rem)">Gökçekoy Villaları</h2>
    <p class="kucuk-not" style="margin:.5rem 0 1.5rem">Ege kıyısı, 24 villa, 3 villa tipi</p>
    <div class="metin">
      <p>Yamaca üç sıra halinde yerleşmiş 24 villalık bir proje. Tanıtım sitesinde villa galerileri, mobilyalı 3B kat planları, taksit hesaplayıcı ve tanıtım filmi bulunuyor.</p>
      <p>Satış planı, sayaçlar ve görüşme formu Vaziyet Satış Paneli'ne bağlı. Panelde yapılan her değişiklik sitede aynı saniyede görünüyor.</p>
    </div>
    <dl class="rakamlar" style="margin:2rem 0;grid-template-columns:repeat(2,1fr)">
      <div><dt>parsel</dt><dd data-canli="toplam">24</dd></div>
      <div><dt>satıldı</dt><dd data-canli="satildi">–</dd></div>
    </dl>
    <div class="eylemler"><a class="dugme dugme-vurgu" href="{GOKCEKOY}">Siteyi açın</a>
      <a class="dugme dugme-ikincil" href="{GOKCEKOY}villalar.html#satis-durumu">Canlı satış planı</a></div>
  </div>
</div></section>
<section class="bolum"><div class="kap vaka">
  <a href="{YESILSIRT}"><img src="img/yesilsirt.jpg" alt="Yeşilsırt Konutları: akşam ışığında yamaca sıralanmış altı blok, arkada orman" loading="lazy"></a>
  <div>
    <h2 style="font-size:clamp(1.6rem,3vw,2.2rem)">Yeşilsırt Konutları</h2>
    <p class="kucuk-not" style="margin:.5rem 0 1.5rem">Orman kenarı, 6 blok, 312 konut, 4 daire tipi</p>
    <div class="metin">
      <p>Yamaçta altı bloktan oluşan bir konut projesi. Tanıtım sitesinde oda oda daire görselleri, kat planları ve blok blok şantiye durumu bulunuyor.</p>
      <p>Satış rakamları, şantiye durumu ve bilgi formu Vaziyet Satış Paneli'ne bağlı. Panelde yapılan değişiklik sitede en geç bir dakika içinde görünüyor.</p>
    </div>
    <dl class="rakamlar" style="margin:2rem 0;grid-template-columns:repeat(2,1fr)">
      <div><dt>konut</dt><dd data-yesilsirt="toplam">312</dd></div>
      <div><dt>satıldı</dt><dd data-yesilsirt="satildi">–</dd></div>
    </dl>
    <div class="eylemler"><a class="dugme dugme-vurgu" href="{YESILSIRT}">Siteyi açın</a>
      <a class="dugme dugme-ikincil" href="{YESILSIRT}santiye-durumu.html">Şantiye durumu</a></div>
  </div>
</div></section>
""", '<script src="js/supabase.js"></script>\n<script src="js/baglanti.js?v=3"></script>\n<script src="js/plan.js?v=2"></script>\n<script src="js/site.js?v=5"></script>\n')

# ---------- Sık sorulanlar ----------
SSS = [
  ("baslangic", "Başlarken", [
    ("Vaziyet nedir?", "Konut projelerinde satış ofisinin kullandığı bir yönetim ekranıdır. Villaların satış durumu, görüşme talepleri ve projenin tanıtım sitesi aynı veritabanından beslenir."),
    ("Panele kimler girebilir?", "Yalnızca yetkili danışman listesine eklenmiş e-posta adresleri. Listede olmayan biri giriş yapsa bile villa durumunu değiştiremez ve talepleri göremez."),
    ("Telefondan kullanılabilir mi?", "Evet. Panel telefon ekranına göre düzenlenir; vaziyet planı telefonda yana kaydırılarak kullanılır, böylece parseller parmakla seçilebilecek büyüklükte kalır."),
  ]),
  ("canli", "Canlı güncelleme", [
    ("Bir villayı satıldı yaptığımda site ne kadar sürede güncellenir?", "Genellikle bir saniyeden kısa sürede. Site açık olan ziyaretçiler sayfayı yenilemeden değişikliği görür ve kısa bir duyuruyla haberdar olur."),
    ("İnternet bağlantısı koparsa ne olur?", "Panelin üst kısmındaki işaret Canlı yerine Bağlantı koptu olur. Müşteri sitesi son bilinen listeyle çalışmayı sürdürür; bağlantı gelince güncel duruma geçer."),
    ("Yanlışlıkla durum değiştirirsem geri alabilir miyim?", "Evet, parseli seçip doğru durumu yeniden işaretlemeniz yeterli. Her iki değişiklik de hareket kaydında görünür."),
  ]),
  ("talepler", "Görüşme talepleri", [
    ("Siteden gelen talepler nereye düşer?", "Panelin Görüşme talepleri bölümüne. Yeni talepler işaretlenir ve sayısı başlığın yanında gösterilir."),
    ("Satılmış bir villa için talep gelebilir mi?", "Hayır. Satılan villa sitedeki form listesinden anında kalkar; rezerve villalar için ziyaretçi sıraya girebilir."),
  ]),
  ("guvenlik", "Güvenlik ve veriler", [
    ("Veriler nerede saklanıyor?", "Frankfurt bölgesindeki bir PostgreSQL veritabanında. Yetki kuralları uygulamada değil veritabanının kendisinde tanımlıdır; arayüz atlatılsa bile kurallar geçerlidir."),
    ("Ziyaretçiler neye erişebilir?", "Yalnızca villaların satış durumunu okuyabilir ve görüşme talebi gönderebilir. Başkalarının taleplerini göremez, durum değiştiremez."),
    ("Kim, neyi değiştirdi, görülebilir mi?", "Evet. Her durum değişikliği yapan kişinin e-postası ve zamanıyla hareket kaydına yazılır."),
  ]),
]
kat = "".join(f'<a href="#{k}">{ad} ({len(s)})</a>' for k, ad, s in SSS)
gruplar = "".join(f'<section class="sss-grup"><h2 id="{k}">{ad}</h2>' + "".join(f"<details><summary>{q}</summary><p>{a}</p></details>" for q, a in s) + "</section>" for k, ad, s in SSS)
sayfa("sss.html", "Sık sorulanlar", "Vaziyet Satış Paneli hakkında sık sorulan sorular: giriş, canlı güncelleme, görüşme talepleri, güvenlik.", f"""
<section class="sayfa-basi"><div class="kap">
  <h1>Sık sorulanlar</h1>
  <p>Panel, canlı güncelleme, talepler ve güvenlik hakkında merak edilenler.</p>
</div></section>
<section class="bolum"><div class="kap">
  <div class="sss-arama" role="search">
    <label for="sssAra">Soru veya kelime arayın</label>
    <input type="search" id="sssAra" placeholder="ör. satıldı, telefon, güvenlik" autocomplete="off">
    <p class="sss-sonuc" id="sssSonuc" aria-live="polite"></p>
  </div>
  <div class="sss-duzen">
    <nav class="sss-kategoriler" aria-label="Kategoriler">{kat}</nav>
    <div id="sssListe">{gruplar}
      <p class="bos" id="sssBos" hidden>Aradığınız cevabı bulamadık. <a href="iletisim.html">Bize yazın</a>.</p>
    </div>
  </div>
</div></section>
""", '<script src="js/sss.js?v=2"></script>\n')

# ---------- Hakkımızda ----------
sayfa("hakkimizda.html", "Hakkımızda", "Vaziyet hakkında: konut projeleri için satış yönetim yazılımı geliştiren hayali bir PropTech şirketi.", """
<section class="sayfa-basi"><div class="kap">
  <h1>Satış ofisi ile web sitesi arasındaki boşluğu kapatıyoruz.</h1>
</div></section>
<section class="bolum"><div class="kap iki-sutun">
  <h2>Neden Vaziyet?</h2>
  <div class="metin">
    <p>Konut projelerinde satış bilgisi çoğu zaman üç ayrı yerde yaşar: satış ofisindeki tablo, danışmanların mesaj grubu ve projenin web sitesi. Biri güncellendiğinde diğerleri geride kalır; sitede satılmış bir daire haftalarca satışta görünür.</p>
    <p>Vaziyet bu üç yeri tek bir veritabanına bağlar. Adını mimarlıktaki vaziyet planından alır: bir projenin bütün parsellerini tek bakışta gösteren kuşbakışı plan. Günlük dildeki anlamı da işimizi anlatıyor: projenin satış vaziyeti, her an güncel.</p>
  </div>
</div></section>
<section class="bolum"><div class="kap iki-sutun">
  <h2>Nasıl çalışıyoruz?</h2>
  <div class="metin">
    <p>Gayrimenkul ve yazılımın kesiştiği alanda, yani PropTech'te çalışıyoruz. Önce satış ofisinin gerçek işini izliyor, sonra en küçük çalışan çözümü kuruyor ve bir proje üzerinde deniyoruz.</p>
    <p>Panel bugün iki projeyi, Gökçekoy Villaları'nı ve Yeşilsırt Konutları'nı birlikte yönetiyor. Sonraki adımlar: ödeme planı takibi ve yapay zekâ destekli talep özetleri.</p>
  </div>
</div></section>
<section class="bolum"><div class="kap iki-sutun">
  <h2>Bu site hakkında</h2>
  <div class="metin">
    <p>Vaziyet hayali bir şirkettir ve bu site bir portföy çalışmasıdır. Kurumsal site, satış paneli, veritabanı ve Gökçekoy Villaları sitesi Claude ile tasarlanıp kodlandı; veritabanı Claude'a MCP ile bağlanan Supabase üzerinden kuruldu.</p>
  </div>
</div></section>
""")

# ---------- İletişim ----------
sayfa("iletisim.html", "İletişim", "Vaziyet ile iletişim: demo talebi ve sorular.", """
<section class="sayfa-basi"><div class="kap">
  <h1>Demo isteyin</h1>
  <p>Panelin kendi projenizde nasıl çalışacağını konuşalım.</p>
</div></section>
<section class="bolum"><div class="kap iki-sutun">
  <div class="metin">
    <h2>Bize yazın</h2>
    <p style="margin-top:1rem">E-posta: merhaba@vaziyet.example</p>
    <p class="kucuk-not" style="margin-top:1rem">Bu adres hayalidir. Vaziyet bir portföy çalışmasıdır; bu formdaki bilgiler hiçbir yere gönderilmez.</p>
  </div>
  <form class="form-izgara" id="iletisimFormu" novalidate>
    <label class="alan">Ad soyad<input name="ad" required minlength="2" maxlength="80" autocomplete="name"></label>
    <label class="alan">Şirket<input name="sirket" maxlength="80" autocomplete="organization"></label>
    <label class="alan tam">E-posta<input type="email" name="eposta" required maxlength="120" autocomplete="email"></label>
    <label class="alan tam">Konu<select name="konu"><option>Demo talebi</option><option>Fiyat bilgisi</option><option>İş birliği</option><option>Diğer</option></select></label>
    <label class="alan tam">Mesajınız<textarea name="mesaj" maxlength="500"></textarea></label>
    <p class="form-hata tam" id="iletisimHata" role="alert" hidden></p>
    <div class="tam"><button class="dugme dugme-vurgu" type="submit">Mesajı gönder</button></div>
    <p class="form-tamam tam" id="iletisimTamam" tabindex="-1" hidden>Mesajınız alındı. Bu bir portföy çalışması olduğu için bilgileriniz hiçbir yere kaydedilmedi.</p>
  </form>
</div></section>
""", """<script>
  // Demo formu: doğrular, hiçbir yere göndermez
  const f = document.getElementById("iletisimFormu");
  f.addEventListener("submit", (e) => {
    e.preventDefault();
    const hata = document.getElementById("iletisimHata"), tamam = document.getElementById("iletisimTamam");
    const zorunlu = [...f.querySelectorAll("[required]")];
    zorunlu.forEach((a) => a.setAttribute("aria-invalid", String(!a.checkValidity())));
    if (zorunlu.some((a) => !a.checkValidity())) { hata.textContent = "Adınızı ve geçerli bir e-posta adresi girin."; hata.hidden = false; tamam.hidden = true; return; }
    hata.hidden = true; f.reset(); tamam.hidden = false; tamam.focus();
  });
</script>
""")

# ---------- KVKK ve çerezler ----------
sayfa("kvkk.html", "KVKK ve çerezler", "Vaziyet örnek KVKK aydınlatma metni ve çerez politikası.", """
<section class="sayfa-basi"><div class="kap">
  <h1>KVKK aydınlatma metni ve çerez politikası</h1>
</div></section>
<section class="bolum"><div class="kap yasal">
  <p class="ornek-uyari">Bu metin örnek olarak hazırlanmıştır ve hukuki geçerliliği yoktur. Vaziyet hayali bir şirkettir.</p>
  <h2 id="kvkk">Kişisel verilerin işlenmesi</h2>
  <p>Gökçekoy Villaları ve Yeşilsırt Konutları sitelerindeki formlar aracılığıyla ad, telefon, e-posta, mesaj ve ilgilenilen konut bilgileri toplanır. Bu bilgiler yalnızca satış danışmanının sizinle iletişime geçmesi amacıyla işlenir ve yalnızca yetkili danışmanlar tarafından görüntülenebilir.</p>
  <p>Vaziyet kurumsal sitesindeki iletişim formu herhangi bir veri kaydetmez.</p>
  <h2>Haklarınız</h2>
  <ul>
    <li>Kişisel verilerinizin işlenip işlenmediğini öğrenme</li>
    <li>İşlenmişse bilgi talep etme ve düzeltilmesini isteme</li>
    <li>Silinmesini veya yok edilmesini isteme</li>
  </ul>
  <h2 id="cerezler">Çerez politikası</h2>
  <p>Bu sitede reklam veya izleme çerezi kullanılmaz. Satış paneline giriş yapıldığında oturumun açık kalması için tarayıcıda bir oturum anahtarı saklanır; çıkış yapıldığında silinir.</p>
</div></section>
""")
# ---------- Bulunamayan sayfa ----------
# GitHub Pages bu dosyayı her derinlikteki yanlış adreste gösterir; base etiketi bağlantıları kök klasöre bağlar
sayfa("404.html", "Sayfa bulunamadı", "Aradığınız sayfa bulunamadı.", """
<section class="sayfa-basi"><div class="kap">
  <h1>Bu sayfa bulunamadı</h1>
  <p>Adres değişmiş ya da yanlış yazılmış olabilir.</p>
  <div class="eylemler"><a class="dugme dugme-vurgu" href="index.html">Ana sayfaya dönün</a>
    <a class="dugme dugme-ikincil" href="projeler.html">Projeleri görün</a></div>
</div></section>
""", ek_bas='<base href="/vaziyet/">\n<meta name="robots" content="noindex">\n')
p404 = open("404.html").read().replace('<a class="atla" href="#icerik">İçeriğe atla</a>\n', "")   # base ile sayfa içi bağlantı ana sayfaya giderdi
open("404.html", "w").write(p404)
print("tamam")
