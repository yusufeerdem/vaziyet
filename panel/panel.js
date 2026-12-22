// Vaziyet satış paneli
// Akış: giriş → verileri yükle → ekranı çiz → canlı kanala abone ol.
// Değişiklikler veritabanına yazılır; aynı değişiklik canlı kanaldan hem bu panele
// hem de müşteri sitesine (Gökçekoy) aynı anda ulaşır.

// villalar, bloklar, hareketler ve ihale seçili projenindir; talepler bütün projelerden gelir, ekranda süzülür
const durum = { projeler: [], proje: null, villalar: [], bloklar: [], blok: null, talepler: [], hareketler: [], anahtarlar: [], ihale: null, teklifler: [], secili: null, yetkili: false, kanal: null };
let tipler = {};        // seçili projenin tipleri: { kod: {ad, oda, brut, net, arsa, fiyat} }
let butunTipler = [];   // bütün projelerin tipleri
// Claude'un bağlanacağı MCP sunucusu (Supabase Edge Function). Anahtar adresin sonuna eklenir.
const MCP_ADRESI = PAFTA_URL + "/functions/v1/vaziyet-mcp/";


const projeBul = (kod = durum.proje) => durum.projeler.find((p) => p.kod === kod);
const konutSozu = () => (projeBul()?.tur === "villa" ? "villa" : "konut");
const konutEtiketi = (v) => `${v.no}, ${tipler[v.tip].ad}, ${tipler[v.tip].oda}, ${DURUMLAR[v.durum]}`;

// ---------- Zaman biçimi ----------
function onceYaz(t) {
  const sn = (Date.now() - new Date(t).getTime()) / 1000;
  if (sn < 45) return "az önce";
  if (sn < 3600) return Math.round(sn / 60) + " dk önce";
  if (sn < 86400) return Math.round(sn / 3600) + " sa önce";
  return new Date(t).toLocaleDateString("tr-TR", { day: "numeric", month: "long" });
}

// ---------- Bildirim ----------
let bildirimZamani;
function bildir(metin) {
  const b = $("bildirim");
  b.textContent = metin;
  b.classList.add("gorunur");
  clearTimeout(bildirimZamani);
  bildirimZamani = setTimeout(() => b.classList.remove("gorunur"), 4000);
}

// ---------- Giriş ----------
$("girisFormu").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, hata = $("girisHata");
  const eposta = f.eposta.value.trim(), sifre = f.sifre.value;
  if (!eposta || !sifre) { hata.textContent = "E-posta ve şifreyi girin."; hata.hidden = false; return; }
  const dugme = f.querySelector("button");
  dugme.disabled = true; dugme.textContent = "Giriş yapılıyor";
  const { data, error } = await pafta.auth.signInWithPassword({ email: eposta, password: sifre });
  dugme.disabled = false; dugme.textContent = "Giriş yap";
  if (error) {
    hata.textContent = error.message.includes("Invalid login")
      ? "E-posta veya şifre hatalı. Tekrar deneyin."
      : "Giriş yapılamadı: " + error.message;
    hata.hidden = false;
    return;
  }
  hata.hidden = true; f.sifre.value = "";
  uygulamayiBaslat(data.session);
});

$("cikis").addEventListener("click", async () => {
  if (durum.kanal) await pafta.removeChannel(durum.kanal);
  await pafta.auth.signOut();
  location.reload();
});

// ---------- Başlat ----------
async function uygulamayiBaslat(oturum) {
  $("girisEkrani").hidden = true;
  $("uygulama").hidden = false;
  $("kullanici").textContent = oturum.user.email;
  $("avatar").textContent = oturum.user.email.slice(0, 1).toUpperCase();
  $("bugun").textContent = new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const [y, p, k, t] = await Promise.all([
    pafta.from("yetkililer").select("eposta"),
    pafta.from("projeler").select("*").order("sira"),
    pafta.from("tipler").select("*").order("sira"),
    pafta.from("talepler").select("*").order("olusturma", { ascending: false }).limit(200),
  ]);
  if (p.error || k.error) { bildir("Projeler alınamadı: " + (p.error || k.error).message); return; }
  durum.yetkili = (y.data || []).length > 0;
  durum.projeler = p.data;
  butunTipler = k.data;
  durum.talepler = t.data || [];
  $("yetkiUyari").hidden = durum.yetkili;
  $("projeSecimi").innerHTML = durum.projeler.map((x) => `<option value="${kacis(x.kod)}">${kacis(x.ad)}</option>`).join("");
  $("anahtarProjesi").innerHTML = `<option value="">Bütün projeler</option>` + $("projeSecimi").innerHTML;

  await projeyiAc(ilkProje());
  anahtarlariYukle();
  canliKanalaBaglan();
  setInterval(() => { talepleriCiz(); hareketleriCiz(); duzenleyiciyiCiz(); anahtarlariYukle(); artirmayiCiz(); }, 30000);
}

// ---------- Proje seçimi ----------
// Önce adresteki ?proje=, sonra bu tarayıcıda en son açılan proje
function ilkProje() {
  let son = new URLSearchParams(location.search).get("proje");
  try { son = son || localStorage.getItem("vaziyet-proje"); } catch { /* depolama kapalı */ }
  return projeBul(son) ? son : durum.projeler[0].kod;
}

let acilis = 0;
async function projeyiAc(kod) {
  const sira = ++acilis;
  $("projeSecimi").value = kod;
  const [v, b, h] = await Promise.all([
    pafta.from("villalar").select("*").eq("proje", kod).order("no"),
    pafta.from("bloklar").select("*").eq("proje", kod).order("kod"),
    pafta.from("hareketler").select("*").eq("proje", kod).order("zaman", { ascending: false }).limit(15),
  ]);
  if (sira !== acilis) return;   // bu arada başka proje seçildi
  if (v.error || b.error) {
    bildir("Konut listesi alınamadı: " + (v.error || b.error).message);
    if (durum.proje) $("projeSecimi").value = durum.proje;
    return;
  }
  hizliKutuyuKapat(false);
  try { localStorage.setItem("vaziyet-proje", kod); } catch { /* depolama kapalı */ }
  Object.assign(durum, { proje: kod, villalar: v.data, bloklar: b.data, blok: b.data[0]?.kod || null, hareketler: h.data || [], ihale: null, teklifler: [], secili: null });
  tipler = Object.fromEntries(butunTipler.filter((t) => t.proje === kod).map((t) => [t.kod, t]));
  oncekiOzet = {};
  santiyeKirli = false;

  const p = projeBul(), villa = p.tur === "villa";
  document.title = `${p.ad} · Vaziyet satış paneli`;
  $("projeSimge").textContent = p.ad.slice(0, 1);
  $("projeSimge").dataset.proje = p.kod;
  $("projeAdi").textContent = p.ad;
  $("projeBilgi").textContent = p.aciklama || "";
  $("siteBag").href = villa ? p.site + "villalar.html#satis-durumu" : p.site;
  $("haritaBaslik").textContent = villa ? "Vaziyet planı" : "Bloklar ve daireler";
  $("haritaIpucu").textContent = villa ? "Durumunu değiştirmek için bir parsel seçin" : "Bloğu seçin, durumunu değiştirmek için daireye dokunun";
  $("menuHarita").textContent = villa ? "Vaziyet planı" : "Bloklar";
  $("menuSantiye").hidden = !blokluMu();
  $("menuArtirma").hidden = $("artirmaKarti").hidden = !villa;
  $("ornekSorular").innerHTML = (villa ? [
    "Satışta kaç Poyraz kaldı, hangileri?", "V06'yı rezerve et.", "Satılan villaların toplam değeri ne, en çok hangi tip satılıyor?",
  ] : [
    "A blokta satışta kaç Meşe var, hangi katlarda?", "A-101'i rezerve et.", "E blok neden gecikti, ne zaman bitecek?",
  ]).concat("Bu hafta gelen talepleri özetle, her birine bir dönüş mesajı taslağı yaz.", "İki projenin satışını karşılaştır.")
    .map((x) => `<li>${x}</li>`).join("");

  suzgeciKur();
  haritayiCiz();
  ozetiCiz();
  talepleriCiz();
  hareketleriCiz();
  santiyeyiCiz();
  if (villa) artirmayiYukle();
  sec((durum.villalar.find((x) => x.durum === "satista") || durum.villalar[0])?.no);
}

$("projeSecimi").addEventListener("change", (e) => {
  if (santiyeKirli && !confirm("Şantiye bilgisindeki değişiklikler kaydedilmedi. Yine de proje değiştirilsin mi?")) { e.target.value = durum.proje; return; }
  projeyiAc(e.target.value);
});

// ---------- Özet (KPI kartları) ve tiplere göre dağılım ----------
let oncekiOzet = {};
function ozetiCiz() {
  const say = (d, tip) => durum.villalar.filter((v) => v.durum === d && (!tip || v.tip === tip)).length;
  const toplam = durum.villalar.length;
  const satilanDeger = durum.villalar.filter((v) => v.durum === "satildi").reduce((t, v) => t + tipler[v.tip].fiyat, 0);
  const portfoy = durum.villalar.reduce((t, v) => t + tipler[v.tip].fiyat, 0);
  const yuzde = (n, t) => (n / t * 100).toFixed(1);
  const kartlar = {
    satista: [say("satista"), `/ ${toplam}`, `Satılabilir ${konutSozu()}`],
    rezerve: [say("rezerve"), `/ ${toplam}`, "Ön ödeme bekleyen"],
    satildi: [say("satildi"), `/ ${toplam}`, `Satış oranı %${Math.round(say("satildi") / toplam * 100)}`],
  };
  $("ozet").innerHTML = Object.entries(kartlar).map(([k, [n, ek, alt]]) => `
    <div class="kart kpi ${k}${oncekiOzet[k] !== undefined && oncekiOzet[k] !== n ? " degisti" : ""}">
      <p class="kpi-ad"><i aria-hidden="true"></i>${DURUMLAR[k]}</p>
      <p class="kpi-deger">${n}<small>${ek}</small></p>
      <p class="kpi-alt">${alt}</p>
    </div>`).join("") + `
    <div class="kart kpi deger${oncekiOzet.deger !== undefined && oncekiOzet.deger !== satilanDeger ? " degisti" : ""}">
      <p class="kpi-ad"><i aria-hidden="true"></i>Satılan değer${konutSozu() === "villa" ? "" : " <span>(başlangıç fiyatıyla)</span>"}</p>
      <p class="kpi-deger">₺${(satilanDeger / 1e6).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}<small>milyon</small></p>
      <div class="kpi-cubuk" aria-label="Portföyün yüzde ${Math.round(satilanDeger / portfoy * 100)} kadarı satıldı">
        <span style="width:${yuzde(satilanDeger, portfoy)}%;background:var(--vurgu)"></span></div>
    </div>`;
  oncekiOzet = { satista: kartlar.satista[0], rezerve: kartlar.rezerve[0], satildi: kartlar.satildi[0], deger: satilanDeger };

  // Tiplere göre satış dağılımı
  $("dagilim").innerHTML = Object.entries(tipler).map(([tip, t]) => {
    const n = durum.villalar.filter((v) => v.tip === tip).length;
    return `<div class="dagilim-satir">
      <p class="dagilim-ust"><strong>${t.ad} <span>${t.oda}</span></strong><span>${say("satildi", tip)} / ${n} satıldı</span></p>
      <div class="dagilim-cubuk" role="img" aria-label="${t.ad}: ${say("satildi", tip)} satıldı, ${say("rezerve", tip)} rezerve, ${say("satista", tip)} satışta">
        ${["satildi", "rezerve", "satista"].map((d) => `<b class="${d}" style="width:${yuzde(say(d, tip), n)}%"></b>`).join("")}
      </div></div>`;
  }).join("");
}

// ---------- Vaziyet planı ----------
function haritayiCiz() {
  $("lejant").innerHTML = Object.entries(DURUMLAR).map(([k, ad]) => `<li class="${k}"><i></i>${ad}</li>`).join("");
  bloklariCiz();
  if (blokluMu()) return;   // bloklu projede plan yerine kesit çizilir (bloklar.js)
  $("harita").innerHTML = planSvg(durum.villalar, { etkilesimli: true, aciklama: "Gökçekoy Villaları vaziyet planı, 24 parsel" });
  $("harita").querySelectorAll(".parsel").forEach((p) => {
    p.addEventListener("click", (e) => { e.stopPropagation(); sec(p.dataset.no); hizliKutuyuAc(p.dataset.no); });
    p.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sec(p.dataset.no); hizliKutuyuAc(p.dataset.no, true); }
    });
  });
}

// ---------- Parselin üstünde açılan hızlı durum kutusu ----------
// Tıklanan parselin hemen üstünde (yer yoksa altında) açılır; durum tek dokunuşla değişir.
// Telefonda aşağı kaydırıp düzenleyiciyi aramak gerekmez; masaüstünde sağdaki ayrıntı kartı da kalır.
let hizliNo = null, hizliKapatZamani;

function hizliKutu() {
  let k = $("hizliKutu");
  if (!k) {
    k = document.createElement("div");
    k.id = "hizliKutu";
    k.className = "hizli-kutu";
    k.setAttribute("role", "dialog");
    k.hidden = true;
    document.querySelector(".harita-karti").appendChild(k);
    k.addEventListener("click", (e) => e.stopPropagation());
    k.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); hizliKutuyuKapat(true); } });
  }
  return k;
}

function hizliKutuyuAc(no, klavyeyle) {
  clearTimeout(hizliKapatZamani);
  const k = hizliKutu(), v = durum.villalar.find((x) => x.no === no);
  if (!v) return;
  const t = tipler[v.tip];
  hizliNo = no;
  k.setAttribute("aria-label", `${v.no} için satış durumu`);
  k.innerHTML = `
    <div class="hizli-ust"><strong>${kacis(v.no)}</strong><span>${t.ad}, ${t.oda}</span><span class="hizli-fiyat">${tl(t.fiyat)}</span></div>
    <div class="hizli-secenekler">
      ${Object.entries(DURUMLAR).map(([d, ad]) => `
        <button type="button" class="hizli-secenek" data-durum="${d}" aria-pressed="${v.durum === d}" ${durum.yetkili ? "" : "disabled"}>
          <i aria-hidden="true"></i>${ad}</button>`).join("")}
    </div>
    ${durum.yetkili ? "" : `<p class="hizli-not">Değiştirmek için yetkili danışman olmalısınız.</p>`}`;
  k.querySelectorAll(".hizli-secenek").forEach((b) => b.addEventListener("click", async () => {
    if (b.getAttribute("aria-pressed") === "true") { hizliKutuyuKapat(true); return; }
    k.querySelectorAll(".hizli-secenek").forEach((x) => (x.disabled = true));
    await durumuDegistir(no, b.dataset.durum);
    hizliKutuyuAc(no);                       // yeni durumu göster
    hizliKapatZamani = setTimeout(() => hizliKutuyuKapat(true), 900);
  }));
  k.hidden = false;
  hizliKutuyuYerlestir();
  if (klavyeyle) (k.querySelector('[aria-pressed="true"]') || k.querySelector("button"))?.focus();
}

function hizliKutuyuYerlestir() {
  const k = $("hizliKutu");
  if (!k || k.hidden || !hizliNo) return;
  const p = $("harita").querySelector(`[data-no="${hizliNo}"]`);
  if (!p) return;
  const kart = document.querySelector(".harita-karti").getBoundingClientRect();
  const r = p.getBoundingClientRect(), g = k.offsetWidth, y = k.offsetHeight;
  const sol = Math.min(Math.max(r.left + r.width / 2 - kart.left - g / 2, 8), kart.width - g - 8);
  let ust = r.top - kart.top - y - 10, altta = false;
  if (ust < 8) { ust = r.bottom - kart.top + 10; altta = true; }
  k.style.left = sol + "px";
  k.style.top = ust + "px";
  k.classList.toggle("altta", altta);
  // küçük ok, kutu kenara yaslansa da parseli göstersin
  k.style.setProperty("--ok", Math.min(Math.max(r.left + r.width / 2 - kart.left - sol, 16), g - 16) + "px");
}

function hizliKutuyuKapat(odakGeri) {
  const k = $("hizliKutu");
  if (!k || k.hidden) return;
  const no = hizliNo;
  k.hidden = true; hizliNo = null;
  if (odakGeri && no && k.contains(document.activeElement))
    $("harita").querySelector(`[data-no="${no}"]`)?.focus();
}

document.addEventListener("click", () => hizliKutuyuKapat(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") hizliKutuyuKapat(true); });
addEventListener("resize", hizliKutuyuYerlestir);
$("harita").addEventListener("scroll", hizliKutuyuYerlestir, { passive: true });

// Tek bir parselin rengini güncelle (bütün planı yeniden çizmeden)
function parseliGuncelle(no, parla) {
  const p = $("harita").querySelector(`[data-no="${no}"]`);
  const v = durum.villalar.find((x) => x.no === no);
  if (!p || !v) return;
  p.classList.remove("satista", "rezerve", "satildi");
  p.classList.add(v.durum);
  p.setAttribute("aria-label", konutEtiketi(v));
  if (parla) { p.classList.remove("parlama"); void p.getBoundingClientRect(); p.classList.add("parlama"); }
}

// ---------- Seçili villa düzenleyicisi ----------
function sec(no) {
  durum.secili = no;
  $("harita").querySelectorAll("[data-no]").forEach((p) => p.classList.toggle("secili", p.dataset.no === no));
  duzenleyiciyiCiz();
}

function duzenleyiciyiCiz() {
  const v = durum.villalar.find((x) => x.no === durum.secili);
  if (!v) return;
  const t = tipler[v.tip];
  const kapali = durum.yetkili ? "" : "disabled";
  $("duzenleyici").innerHTML = `
    <p class="secim-no"><span>${t.arsa ? "Parsel" : "Daire"} ${v.no}</span><span>${t.oda}</span></p>
    <h2 id="secimBaslik">${t.ad}${t.arsa ? " villa" : ""}</h2>
    <dl class="olculer">
      ${t.arsa ? `<dt>Kapalı alan</dt><dd>${t.brut} m²</dd>
      <dt>Arsa</dt><dd>${t.arsa} m²</dd>
      <dt>Liste fiyatı</dt><dd>${tl(t.fiyat)}</dd>` : `<dt>Yeri</dt><dd>${v.blok} blok, ${katAdi(v.kat).toLocaleLowerCase("tr")}</dd>
      <dt>Brüt / net</dt><dd>${t.brut} / ${t.net} m²</dd>
      <dt>Başlangıç fiyatı</dt><dd>${tl(t.fiyat)}</dd>`}
    </dl>
    <fieldset class="durum-secici">
      <legend>Satış durumu</legend>
      ${Object.entries(DURUMLAR).map(([k, ad]) => `
        <button type="button" class="durum-secenek" data-durum="${k}" aria-pressed="${v.durum === k}" ${kapali}>
          <i aria-hidden="true"></i>${ad}
        </button>`).join("")}
    </fieldset>
    <p class="guncelleme">Son değişiklik: ${onceYaz(v.guncelleme)}</p>`;
  $("duzenleyici").querySelectorAll(".durum-secenek").forEach((b) =>
    b.addEventListener("click", () => durumuDegistir(v.no, b.dataset.durum)));
}

async function durumuDegistir(no, yeni) {
  const v = durum.villalar.find((x) => x.no === no);
  if (!v || v.durum === yeni) return;
  const dugmeler = $("duzenleyici").querySelectorAll(".durum-secenek");
  dugmeler.forEach((b) => (b.disabled = true));
  const { data, error } = await pafta.from("villalar").update({ durum: yeni }).eq("proje", v.proje).eq("no", no).select().single();
  if (error || !data) {
    bildir("Değişiklik kaydedilemedi. " + (error ? error.message : "Bu konutu değiştirme yetkiniz yok."));
    duzenleyiciyiCiz();
    return;
  }
  villaGeldi(data, false);
  bildir(`${no} "${DURUMLAR[yeni]}" olarak kaydedildi. ${blokluMu() ? "Müşteri sitesindeki sayılar bir dakika içinde güncellenir." : "Müşteri sitesi de güncellendi."}`);
}

// Veritabanından (kendi değişikliğimiz ya da canlı kanal) gelen villa bilgisini ekrana işle
function villaGeldi(kayit, parla) {
  if (kayit.proje !== durum.proje) return;
  const v = durum.villalar.find((x) => x.no === kayit.no);
  if (!v) return;
  const degisti = v.durum !== kayit.durum;
  Object.assign(v, kayit);
  if (degisti) bloklariCiz();
  parseliGuncelle(v.no, parla && degisti);
  if (hizliNo === v.no && !$("hizliKutu").hidden) hizliKutuyuAc(v.no);
  ozetiCiz();
  if (durum.secili === v.no) duzenleyiciyiCiz();
}

// ---------- Görüşme talepleri ----------
function talepKonusu(t) {
  if (t.villa_no) return "Villa " + kacis(t.villa_no);
  const tip = butunTipler.find((x) => x.proje === t.proje && x.kod === t.tip);
  if (tip) return `${kacis(tip.ad)}, ${kacis(tip.oda)}`;
  return projeBul(t.proje)?.tur === "villa" ? "Villa seçmedi" : "Tip seçmedi";
}

function talepleriCiz(tazeId) {
  const liste = $("talepListesi");
  const talepler = durum.talepler.filter((t) => t.proje === durum.proje);
  const yeniSayi = talepler.filter((t) => t.durum === "yeni").length;
  // Öteki projede bekleyen yeni talep varsa seçicide adının yanında yazar
  [...$("projeSecimi").options].forEach((o) => {
    const n = durum.talepler.filter((t) => t.proje === o.value && t.durum === "yeni").length;
    o.textContent = projeBul(o.value).ad + (n ? ` (${n} yeni talep)` : "");
  });
  const digerYeni = durum.talepler.filter((t) => t.durum === "yeni" && t.proje !== durum.proje).length;
  $("digerTalep").hidden = !digerYeni;
  $("digerTalep").textContent = digerYeni;
  $("digerTalep").title = `Öteki projede ${digerYeni} yeni talep`;
  $("yeniTalepSayisi").hidden = yeniSayi === 0;
  $("yeniTalepSayisi").textContent = `${yeniSayi} yeni`;
  $("menuTalepSayisi").hidden = yeniSayi === 0;
  $("menuTalepSayisi").textContent = yeniSayi;
  if (!durum.yetkili) { liste.innerHTML = `<li class="bos">Talepleri yalnızca yetkili danışmanlar görür.</li>`; return; }
  if (!talepler.length) {
    liste.innerHTML = `<li class="bos">Henüz talep yok. Müşteri sitesindeki formdan gelen talepler burada anında görünür.</li>`;
    return;
  }
  liste.innerHTML = talepler.map((t) => `
    <li class="talep ${t.durum === "yeni" ? "yeni" : ""} ${t.id === tazeId ? "taze" : ""}">
      <div class="talep-ust"><span class="talep-ad">${kacis(t.ad)}</span><span class="talep-zaman">${onceYaz(t.olusturma)}</span></div>
      <div class="talep-bilgi">
        <a href="tel:${kacis(t.telefon.replace(/[^\d+]/g, ""))}">${kacis(t.telefon)}</a>
        ${t.eposta ? `<span>${kacis(t.eposta)}</span>` : ""}
        ${t.haber ? `<span>Gelişmeleri e-postayla istiyor</span>` : ""}
      </div>
      ${t.mesaj ? `<p class="talep-mesaj">${kacis(t.mesaj)}</p>` : ""}
      <div class="talep-alt">
        <span class="villa-etiket">${talepKonusu(t)}</span>
        <label for="td${kacis(t.id)}" class="gizli">Talep durumu</label>
        <select id="td${kacis(t.id)}" data-id="${kacis(t.id)}">
          <option value="yeni" ${t.durum === "yeni" ? "selected" : ""}>Yeni</option>
          <option value="arandi" ${t.durum === "arandi" ? "selected" : ""}>Arandı</option>
          <option value="kapandi" ${t.durum === "kapandi" ? "selected" : ""}>Kapandı</option>
        </select>
      </div>
    </li>`).join("");
  liste.querySelectorAll("select").forEach((s) => s.addEventListener("change", async () => {
    const { error } = await pafta.from("talepler").update({ durum: s.value }).eq("id", s.dataset.id);
    if (error) { bildir("Talep güncellenemedi: " + error.message); return; }
    const t = durum.talepler.find((x) => x.id === Number(s.dataset.id));
    if (t) t.durum = s.value;
    talepleriCiz();
  }));
}

// ---------- Son hareketler ----------
function hareketleriCiz() {
  const liste = $("hareketListesi");
  if (!durum.yetkili) { liste.innerHTML = `<li class="bos">Hareket kaydını yalnızca yetkili danışmanlar görür.</li>`; return; }
  if (!durum.hareketler.length) { liste.innerHTML = `<li class="bos">Henüz değişiklik yapılmadı.</li>`; return; }
  liste.innerHTML = durum.hareketler.map((h) => `
    <li class="hareket">
      <span class="hareket-no">${kacis(h.villa_no)}</span>
      <span><span class="etiket ${kacis(h.eski_durum)}">${DURUMLAR[h.eski_durum] || "?"}</span>
        <span class="ok" aria-label="durumundan">→</span>
        <span class="etiket ${kacis(h.yeni_durum)}">${DURUMLAR[h.yeni_durum] || "?"}</span>
        ${h.yapan ? `<span class="hareket-yapan${h.yapan.startsWith("Claude") ? " claude" : ""}">${kacis(h.yapan)}</span>` : ""}</span>
      <span class="hareket-zaman">${onceYaz(h.zaman)}</span>
    </li>`).join("");
}

// ---------- Açık artırma ----------
async function artirmayiYukle() {
  const proje = durum.proje;
  const { data } = await pafta.from("ihaleler").select("*").eq("proje", proje).order("id", { ascending: false }).limit(1);
  if (proje !== durum.proje) return;
  durum.ihale = data?.[0] || null;
  if (durum.ihale && durum.yetkili) {
    const t = await pafta.from("teklifler").select("id, ad, telefon, tutar, olusturma").eq("ihale_id", durum.ihale.id).order("tutar", { ascending: false });
    durum.teklifler = t.data || [];
  }
  artirmayiCiz();
}

const artirmaAcikMi = (i) => i && i.durum === "acik" && new Date(i.bitis) > new Date();

function kalanSure(bitis) {
  const ms = new Date(bitis) - new Date();
  if (ms <= 0) return "süre doldu";
  const g = Math.floor(ms / 86400000), s = Math.floor(ms / 3600000) % 24, d = Math.floor(ms / 60000) % 60;
  return g ? `${g} gün ${s} saat kaldı` : s ? `${s} saat ${d} dk kaldı` : `${d} dk kaldı`;
}

function artirmayiCiz(tazeId) {
  const i = durum.ihale;
  if (!i) { $("menuTeklifSayisi").hidden = $("artirmaDurum").hidden = true; $("artirmaAlt").textContent = "Açık artırma yok."; $("artirmaAltDugmeler").innerHTML = ""; $("artirmaOzet").innerHTML = ""; $("teklifListesi").innerHTML = ""; return; }
  const v = durum.villalar.find((x) => x.no === i.villa_no), t = v ? tipler[v.tip] : null;
  const acik = artirmaAcikMi(i);
  $("artirmaAlt").textContent = `${i.villa_no}${t ? ", " + t.ad : ""}. Başlangıç ${tl(i.baslangic)}, en az ${tl(i.min_artis)} artış.`;
  $("artirmaDurum").hidden = false;
  $("artirmaDurum").textContent = acik ? kalanSure(i.bitis) : "Sona erdi";
  $("artirmaDurum").classList.toggle("kapali", !acik);
  $("artirmaOzet").innerHTML = `
    <div><p>En yüksek teklif</p><strong>${i.en_yuksek ? tl(i.en_yuksek) : "Henüz yok"}</strong></div>
    <div><p>Teklif sayısı</p><strong>${i.teklif_sayisi}</strong></div>
    <div><p>Liste fiyatına göre</p><strong>${i.en_yuksek ? "+" + tl(i.en_yuksek - i.baslangic) : "-"}</strong></div>`;

  const yeniSayi = acik ? i.teklif_sayisi : 0;
  $("menuTeklifSayisi").hidden = !yeniSayi;
  $("menuTeklifSayisi").textContent = yeniSayi;

  const liste = $("teklifListesi");
  if (!durum.yetkili) liste.innerHTML = `<li class="bos">Teklif sahiplerini yalnızca yetkili danışmanlar görür.</li>`;
  else if (!durum.teklifler.length) liste.innerHTML = `<li class="bos">Henüz teklif yok. Gökçekoy sitesindeki açık artırmadan gelen teklifler burada anında görünür.</li>`;
  else liste.innerHTML = durum.teklifler.map((x, n) => `
    <li class="teklif${n === 0 ? " en-yuksek" : ""}${x.id === tazeId ? " taze" : ""}${x.id === i.kazanan_teklif ? " kazanan" : ""}">
      <div class="teklif-sol">
        <span class="teklif-ad">${kacis(x.ad)}</span>
        <a href="tel:${kacis(x.telefon)}">${kacis(x.telefon)}</a>
      </div>
      <strong class="teklif-tutar">${tl(x.tutar)}</strong>
      <span class="teklif-zaman">${onceYaz(x.olusturma)}</span>
      ${x.id === i.kazanan_teklif ? `<span class="kazanan-etiket">Kabul edildi</span>`
        : acik || (!i.kazanan_teklif && i.durum === "acik") ? `<button type="button" class="dugme dugme-ikincil kucuk" data-kabul="${kacis(x.id)}" aria-label="${kacis(x.ad)} teklifini kabul et">Kabul et</button>` : ""}
    </li>`).join("");

  $("artirmaAltDugmeler").innerHTML = durum.yetkili && i.durum === "acik"
    ? `<button type="button" class="dugme dugme-ikincil kucuk" id="artirmaBitir">Açık artırmayı tekliflere kapat</button>` : "";

  liste.querySelectorAll("[data-kabul]").forEach((b) => b.addEventListener("click", async () => {
    const x = durum.teklifler.find((k) => String(k.id) === b.dataset.kabul);
    if (!confirm(`${x.ad} adlı kişinin ${tl(x.tutar)} teklifi kabul edilsin mi? Açık artırma kapanır ve ${i.villa_no} "Rezerve" olur.`)) return;
    b.disabled = true;
    const { error } = await pafta.rpc("ihale_kapat", { p_ihale: i.id, p_kazanan: x.id });
    if (error) { bildir("Teklif kabul edilemedi: " + error.message); b.disabled = false; return; }
    bildir(`Teklif kabul edildi. ${i.villa_no} rezerve edildi; Gökçekoy sitesi de güncellendi.`);
    artirmayiYukle();
  }));
  $("artirmaBitir")?.addEventListener("click", async () => {
    if (!confirm("Açık artırma yeni tekliflere kapatılsın mı? Kazanan seçmeden kapatırsınız; villa satışta kalır.")) return;
    const { error } = await pafta.rpc("ihale_kapat", { p_ihale: i.id, p_kazanan: null });
    if (error) { bildir("Kapatılamadı: " + error.message); return; }
    bildir("Açık artırma tekliflere kapatıldı.");
    artirmayiYukle();
  });
}

// ---------- Claude bağlantısı (MCP anahtarları) ----------
async function anahtarlariYukle() {
  if (!durum.yetkili) { anahtarlariCiz(); return; }
  const { data, error } = await pafta.from("mcp_anahtarlari")
    .select("id, ad, onek, olusturma, son_kullanim, iptal, projeler").order("olusturma", { ascending: false });
  if (!error) durum.anahtarlar = data;
  anahtarlariCiz();
}

function anahtarlariCiz() {
  const liste = $("anahtarListesi");
  $("anahtarFormu").querySelectorAll("input, select, button").forEach((e) => (e.disabled = !durum.yetkili));
  if (!durum.yetkili) { liste.innerHTML = `<li class="bos">Bağlantıları yalnızca yetkili danışmanlar yönetir.</li>`; return; }
  if (!durum.anahtarlar.length) { liste.innerHTML = `<li class="bos">Henüz bağlantı yok. Yukarıdan ilk adresi oluşturun.</li>`; return; }
  liste.innerHTML = durum.anahtarlar.map((a) => `
    <li class="anahtar${a.iptal ? " kapali" : ""}">
      <div>
        <p class="anahtar-ad">${kacis(a.ad)}</p>
        <p class="anahtar-bilgi"><code>${kacis(a.onek)}…</code>
          <span>${a.projeler ? a.projeler.map((k) => kacis(projeBul(k)?.ad || k)).join(", ") : "Bütün projeler"}</span>
          ${a.iptal ? "Kapatıldı" : a.son_kullanim ? `Claude son kullanım: ${onceYaz(a.son_kullanim)}` : "Henüz kullanılmadı"}</p>
      </div>
      ${a.iptal ? "" : `<button type="button" class="dugme dugme-ikincil kucuk" data-id="${kacis(a.id)}" aria-label="${kacis(a.ad)} bağlantısını kapat">Kapat</button>`}
    </li>`).join("");
  liste.querySelectorAll("button[data-id]").forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    const { error } = await pafta.rpc("mcp_anahtari_iptal", { p_id: b.dataset.id });
    if (error) { bildir("Bağlantı kapatılamadı: " + error.message); b.disabled = false; return; }
    bildir("Bağlantı kapatıldı. Bu adresle Claude artık bağlanamaz.");
    anahtarlariYukle();
  }));
}

$("anahtarFormu").addEventListener("submit", async (e) => {
  e.preventDefault();
  const ad = e.target.ad.value.trim();
  if (ad.length < 2) { bildir("Bağlantıya en az 2 harflik bir ad verin."); e.target.ad.focus(); return; }
  const dugme = e.target.querySelector("button");
  dugme.disabled = true;
  const { data, error } = await pafta.rpc("mcp_anahtari_olustur", { p_ad: ad, p_projeler: e.target.proje.value ? [e.target.proje.value] : null });
  dugme.disabled = false;
  if (error) { bildir("Adres oluşturulamadı: " + error.message); return; }
  e.target.reset();
  $("yeniAdresMetin").textContent = MCP_ADRESI + data;
  $("yeniAdres").hidden = false;
  $("adresKopyala").focus();
  anahtarlariYukle();
});

$("adresKopyala").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("yeniAdresMetin").textContent);
    bildir("Adres kopyalandı. Şimdi Claude'da özel bağlayıcı olarak ekleyin.");
  } catch {
    // Pano izni yoksa metni seçili bırak; kullanıcı kendisi kopyalar
    const r = document.createRange(); r.selectNodeContents($("yeniAdresMetin"));
    getSelection().removeAllRanges(); getSelection().addRange(r);
    bildir("Adres seçildi; kopyalamak için Ctrl+C (telefonda Kopyala) kullanın.");
  }
});

// ---------- Canlı kanal ----------
function canliKanalaBaglan() {
  const gosterge = $("canliDurum");
  const yaz = (d, metin) => { gosterge.dataset.durum = d; gosterge.querySelector("span").textContent = metin; };
  durum.kanal = pafta.channel("pafta-panel")
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "villalar" }, (p) => villaGeldi(p.new, true))
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "talepler" }, (p) => {
      if (durum.talepler.some((t) => t.id === p.new.id)) return;
      durum.talepler.unshift(p.new);
      talepleriCiz(p.new.id);
      bildir(`${projeBul(p.new.proje)?.ad || "Yeni"}, yeni görüşme talebi: ${p.new.ad}${p.new.villa_no ? ", villa " + p.new.villa_no : ""}`);
    })
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "talepler" }, (p) => {
      const t = durum.talepler.find((x) => x.id === p.new.id);
      if (t) { Object.assign(t, p.new); talepleriCiz(); }
    })
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "bloklar" }, (p) => blokGeldi(p.new))
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "ihaleler" }, (p) => {
      if (durum.ihale && p.new.id === durum.ihale.id) { durum.ihale = p.new; artirmayiCiz(); }
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "teklifler" }, (p) => {
      if (!durum.ihale || p.new.ihale_id !== durum.ihale.id || durum.teklifler.some((x) => x.id === p.new.id)) return;
      durum.teklifler.push(p.new);
      durum.teklifler.sort((a, b) => b.tutar - a.tutar);
      artirmayiCiz(p.new.id);
      bildir(`Yeni teklif: ${p.new.ad}, ${tl(p.new.tutar)}`);
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "hareketler" }, (p) => {
      if ((p.new.yapan || "").startsWith("Claude"))
        bildir(`Claude, ${projeBul(p.new.proje)?.ad || ""} ${p.new.villa_no} durumunu "${DURUMLAR[p.new.yeni_durum]}" yaptı.`);
      if (p.new.proje !== durum.proje) return;
      durum.hareketler.unshift(p.new);
      durum.hareketler = durum.hareketler.slice(0, 15);
      hareketleriCiz();
    })
    .subscribe((s) => {
      if (s === "SUBSCRIBED") yaz("acik", "Canlı");
      else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") yaz("kopuk", "Bağlantı koptu");
    });
}

// Yan menüde tıklanan bölümü işaretle
document.querySelectorAll(".yan-menu a").forEach((a) => a.addEventListener("click", () => {
  document.querySelectorAll(".yan-menu a").forEach((b) => b.setAttribute("aria-current", String(b === a)));
}));

// ---------- Sayfa açılışı: oturum varsa doğrudan panele geç ----------
pafta.auth.getSession().then(({ data }) => { if (data.session) uygulamayiBaslat(data.session); });
