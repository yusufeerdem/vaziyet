// Vaziyet – kurumsal sitenin ortak parçaları: üst menü ve alt bilgi tek yerden üretilir.

const MENU = [
  { dosya: "index.html", ad: "Ana sayfa" },
  { dosya: "urun.html", ad: "Satış Paneli" },
  { dosya: "projeler.html", ad: "Projeler" },
  { dosya: "sss.html", ad: "Sık sorulanlar" },
  { dosya: "hakkimizda.html", ad: "Hakkımızda" },
  { dosya: "iletisim.html", ad: "İletişim" },
];
const GOKCEKOY_URL = "https://yusufeerdem.github.io/Gokcekoy-Villa-Web-Sitesi/";

function ustMenuyuOlustur() {
  const yer = document.querySelector('[data-ortak="ust"]');
  if (!yer) return;
  const sayfa = location.pathname.split("/").pop() || "index.html";
  yer.className = "site-ust";
  yer.innerHTML = `
    <div class="kap ust-ic">
      <a href="index.html" class="logo" aria-label="Vaziyet ana sayfa"><img src="img/logo.svg" alt="">Vaziyet</a>
      <button type="button" class="menu-dugme" aria-expanded="false" aria-controls="anaMenu">Menü</button>
      <nav id="anaMenu" class="ana-menu" aria-label="Ana menü">
        ${MENU.map((m) => `<a href="${m.dosya}"${m.dosya === sayfa ? ' aria-current="page"' : ""}>${m.ad}</a>`).join("")}
        <a class="dugme" href="panel/">Panele giriş</a>
      </nav>
    </div>`;
  const dugme = yer.querySelector(".menu-dugme"), menu = yer.querySelector(".ana-menu");
  // Telefonda menü ekranı kaplar: düğme "Kapat" olur, arkadaki sayfa kaymaz ve klavyeyle gezilmez; Esc kapatır
  const genis = matchMedia("(min-width: 1100px)");
  const ayarla = (ac) => {
    dugme.setAttribute("aria-expanded", String(ac));
    dugme.textContent = ac ? "Kapat" : "Menü";
    menu.classList.toggle("acik", ac);
    document.documentElement.style.overflow = ac ? "hidden" : "";
    document.querySelectorAll("main, footer").forEach((b) => { b.inert = ac; });
  };
  dugme.addEventListener("click", () => ayarla(dugme.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("acik")) { ayarla(false); dugme.focus(); } });
  menu.addEventListener("click", (e) => { if (e.target.closest("a") && menu.classList.contains("acik")) ayarla(false); });
  genis.addEventListener("change", () => { if (genis.matches) ayarla(false); });
}

function altBilgiyiOlustur() {
  const yer = document.querySelector('[data-ortak="alt"]');
  if (!yer) return;
  yer.className = "site-alt";
  yer.innerHTML = `
    <div class="kap alt-izgara">
      <div class="alt-marka">
        <a href="index.html" class="logo"><img src="img/logo.svg" alt="">Vaziyet</a>
        <p>Konut projeleri için satış yönetim yazılımı.</p>
      </div>
      <nav aria-label="Ürün"><h2>Ürün</h2>
        <a href="urun.html">Satış Paneli</a><a href="urun.html#musteri-sitesi">Müşteri sitesi bağlantısı</a>
        <a href="urun.html#talepler">Talep yönetimi</a><a href="panel/">Panele giriş</a></nav>
      <nav aria-label="Şirket"><h2>Şirket</h2>
        <a href="projeler.html">Projeler</a><a href="hakkimizda.html">Hakkımızda</a><a href="iletisim.html">İletişim</a></nav>
      <nav aria-label="Destek"><h2>Destek</h2>
        <a href="sss.html">Sık sorulanlar</a><a href="kvkk.html">KVKK aydınlatma metni</a><a href="kvkk.html#cerezler">Çerez politikası</a></nav>
    </div>
    <div class="kap alt-not">
      <p>Vaziyet hayali bir şirkettir; Gökçekoy Villaları ve Yeşilsırt Konutları hayali projelerdir. Bu site bir portföy çalışmasıdır.
      Görseller yapay zekâ ile üretilmiştir, fiyat ve bilgiler gerçek değildir.</p>
      <p>Claude ile tasarlanıp kodlandı.</p>
    </div>`;
}

ustMenuyuOlustur();
altBilgiyiOlustur();
