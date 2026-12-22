// Vaziyet satış paneli – bloklu projeler (Yeşilsırt Konutları)
// Blok kartları, seçili bloğun kat kat kesiti, süzgeçler ve şantiye ekranı.
// panel.js'ten önce yüklenir; durum, sec, hizliKutuyuAc gibi ortak parçaları oradan kullanır.

const $ = (id) => document.getElementById(id);
const SANTIYE_DURUMLARI = { planda: "Planda", riskli: "Riskli", gecikmis: "Gecikmiş" };
const suzgec = { tip: "", durum: "", no: "" };

const blokluMu = () => durum.bloklar.length > 0;
const katAdi = (kat) => (kat === 0 ? "Zemin" : kat + ". kat");
const ayAdi = (tarih) => new Date(tarih).toLocaleDateString("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" });
const bitisi = (b) => b.yeni_bitis || b.plan_bitis;

function suzgeceUyar(v) {
  const aranan = suzgec.no.replace(/[^a-z0-9]/gi, "").toLocaleUpperCase("en");
  return (!suzgec.tip || v.tip === suzgec.tip) && (!suzgec.durum || v.durum === suzgec.durum)
    && (!aranan || v.no.replace("-", "").startsWith(aranan) || v.no.slice(2).startsWith(aranan));
}
const suzgecAcik = () => Boolean(suzgec.tip || suzgec.durum || suzgec.no.trim());

// ---------- Süzgeç çubuğu ----------
function suzgeciKur() {
  $("suzgec").hidden = !blokluMu();
  if (!blokluMu()) return;
  Object.assign(suzgec, { tip: "", durum: "", no: "" });
  $("suzgec").reset();
  $("suzgec").tip.innerHTML = `<option value="">Bütün tipler</option>` +
    Object.entries(tipler).map(([k, t]) => `<option value="${kacis(k)}">${kacis(t.ad)}, ${kacis(t.oda)}</option>`).join("");
}
$("suzgec").addEventListener("submit", (e) => e.preventDefault());
$("suzgec").addEventListener("input", (e) => {
  const f = $("suzgec");
  Object.assign(suzgec, { tip: f.tip.value, durum: f.durum.value, no: f.no.value });
  // Aranan daire başka bloktaysa o bloğa geç
  if (e.target === f.no && suzgec.no.trim()) {
    const uyan = durum.villalar.filter(suzgeceUyar);
    if (uyan.length && !uyan.some((v) => v.blok === durum.blok)) durum.blok = uyan[0].blok;
  }
  hizliKutuyuKapat(false);
  bloklariCiz();
});

// ---------- Blok kartları ve kesit ----------
function bloklariCiz() {
  $("blokKartlari").hidden = !blokluMu();
  if (!blokluMu()) return;
  const acik = suzgecAcik();
  $("blokKartlari").innerHTML = durum.bloklar.map((b) => {
    const liste = durum.villalar.filter((v) => v.blok === b.kod);
    const say = (d) => liste.filter((v) => v.durum === d).length;
    const alt = acik ? `${liste.filter(suzgeceUyar).length} daire uyuyor` : `${say("satista")} satışta`;
    return `<button type="button" class="blok-karti" data-blok="${b.kod}" aria-pressed="${durum.blok === b.kod}">
      <span class="blok-ust"><strong>${b.kod} blok</strong><span>${alt}</span></span>
      <span class="dagilim-cubuk" role="img" aria-label="${say("satildi")} satıldı, ${say("rezerve")} rezerve, ${say("satista")} satışta">
        ${["satildi", "rezerve", "satista"].map((d) => `<b class="${d}" style="width:${say(d) / liste.length * 100}%"></b>`).join("")}</span>
      <span class="blok-alt">İnşaat %${b.ilerleme}<span class="santiye-durumu ${b.durum}">${SANTIYE_DURUMLARI[b.durum]}</span></span>
    </button>`;
  }).join("");
  $("blokKartlari").querySelectorAll("button").forEach((d) => d.addEventListener("click", () => {
    durum.blok = d.dataset.blok;
    hizliKutuyuKapat(false);
    bloklariCiz();
    $("blokKartlari").querySelector(`[data-blok="${durum.blok}"]`).focus({ preventScroll: true });
  }));
  kesitiCiz();
}

function kesitiCiz() {
  const liste = durum.villalar.filter((v) => v.blok === durum.blok);
  const katlar = [...new Set(liste.map((v) => v.kat))].sort((a, b) => b - a);   // en üst kat üstte
  $("harita").innerHTML = `<div class="kesit" role="group" aria-label="${durum.blok} blok, ${liste.length} daire">
    <p class="kesit-baslik">${durum.blok} blok<span>${liste.length} daire, ${katlar.length} kat</span></p>
    ${katlar.map((kat) => `<div class="kat"><span class="kat-adi">${katAdi(kat)}</span><div class="kat-daireleri">
      ${liste.filter((v) => v.kat === kat).map((v) => `
        <button type="button" class="konut ${v.durum}${v.no === durum.secili ? " secili" : ""}${suzgeceUyar(v) ? "" : " soluk"}" data-no="${v.no}" aria-label="${konutEtiketi(v)}">
          <b>${v.no.slice(2)}</b><small>${kacis(tipler[v.tip].oda)}</small></button>`).join("")}
    </div></div>`).join("")}</div>`;
  $("harita").querySelectorAll(".konut").forEach((k) => k.addEventListener("click", (e) => {
    e.stopPropagation(); sec(k.dataset.no); hizliKutuyuAc(k.dataset.no, e.detail === 0);
  }));
}

// ---------- Şantiye ekranı ----------
let santiyeBlok = null, santiyeKirli = false;

function santiyeyiCiz(formuKoru) {
  $("santiyeKarti").hidden = !blokluMu();
  if (!blokluMu()) return;
  if (!durum.bloklar.some((b) => b.kod === santiyeBlok)) { santiyeBlok = durum.bloklar[0].kod; santiyeKirli = false; }
  const ort = Math.round(durum.bloklar.reduce((t, b) => t + b.ilerleme, 0) / durum.bloklar.length);
  $("santiyeToplam").textContent = `Toplam %${ort}`;
  $("santiyeListesi").innerHTML = durum.bloklar.map((b) => `
    <button type="button" class="santiye-satiri" data-blok="${b.kod}" aria-pressed="${b.kod === santiyeBlok}">
      <strong>${b.kod} blok</strong><span class="santiye-durumu ${b.durum}">${SANTIYE_DURUMLARI[b.durum]}</span><span class="santiye-yuzde">%${b.ilerleme}</span>
      <span class="santiye-cubuk ${b.durum}"><i style="width:${b.ilerleme}%"></i></span>
      <small>Tahmini bitiş ${ayAdi(bitisi(b))}</small>
    </button>`).join("");
  $("santiyeListesi").querySelectorAll("button").forEach((d) => d.addEventListener("click", () => {
    if (d.dataset.blok === santiyeBlok) return;
    if (santiyeKirli && !confirm(`${santiyeBlok} bloktaki değişiklikler kaydedilmedi. Yine de geçilsin mi?`)) return;
    santiyeBlok = d.dataset.blok; santiyeKirli = false;
    santiyeyiCiz();
    $("santiyeListesi").querySelector(`[data-blok="${santiyeBlok}"]`).focus({ preventScroll: true });
  }));
  if (!(formuKoru && santiyeKirli)) santiyeFormunuDoldur();
}

function santiyeFormunuDoldur() {
  const b = durum.bloklar.find((x) => x.kod === santiyeBlok), f = $("santiyeFormu");
  const aylar = [];
  for (let y = 2027; y <= 2030; y++) for (let a = 1; a <= 12; a++) aylar.push(`${y}-${String(a).padStart(2, "0")}-01`);
  const secenekler = aylar.map((t) => `<option value="${t}">${ayAdi(t)}</option>`).join("");
  f.plan_bitis.innerHTML = secenekler;
  f.yeni_bitis.innerHTML = `<option value="">Tarih değişmedi</option>` + secenekler;
  $("santiyeFormBaslik").textContent = `${b.kod} blok`;
  $("santiyeGuncelleme").textContent = `Son güncelleme: ${onceYaz(b.guncelleme)}`;
  for (const k of ["ilerleme", "durum", "plan_bitis", "yeni_bitis", "yapilan", "siradaki", "neden", "onlem"]) f[k].value = b[k] ?? "";
  f.querySelectorAll("input, select, textarea, button").forEach((e) => (e.disabled = !durum.yetkili));
  $("santiyeHata").hidden = true;
  santiyeKirli = false;
  nedenAlanlari();
}
// Gecikme nedeni ve önlem yalnızca plan dışı bloklarda sorulur
const nedenAlanlari = () => $("santiyeFormu").querySelectorAll("[data-neden]").forEach((a) => (a.hidden = $("santiyeFormu").durum.value === "planda"));

$("santiyeFormu").addEventListener("input", () => { santiyeKirli = true; nedenAlanlari(); });
$("santiyeFormu").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target, hata = $("santiyeHata"), metin = (k) => f[k].value.trim();
  const planda = f.durum.value === "planda", yuzde = Number(f.ilerleme.value);
  const uyar = (m, alan) => { hata.textContent = m; hata.hidden = false; f[alan].focus(); };
  if (metin("ilerleme") === "" || !Number.isInteger(yuzde) || yuzde < 0 || yuzde > 100) return uyar("İlerlemeyi 0 ile 100 arasında tam sayı olarak yazın.", "ilerleme");
  if (f.durum.value === "gecikmis" && !f.yeni_bitis.value) return uyar("Geciken blok için yeni bitiş tarihini seçin.", "yeni_bitis");
  if (!planda && !metin("neden")) return uyar("Sitede de görünecek nedeni kısaca yazın.", "neden");
  const dugme = f.querySelector('button[type="submit"]'), kod = santiyeBlok, proje = durum.proje;
  dugme.disabled = true;
  const { data, error } = await pafta.from("bloklar").update({
    ilerleme: yuzde, durum: f.durum.value, plan_bitis: f.plan_bitis.value,
    yeni_bitis: planda ? null : f.yeni_bitis.value || null, yapilan: metin("yapilan"), siradaki: metin("siradaki"),
    neden: planda ? null : metin("neden"), onlem: planda ? null : metin("onlem") || null,
  }).eq("proje", proje).eq("kod", kod).select().single();
  dugme.disabled = false;
  if (error || !data) { hata.textContent = "Kaydedilemedi. " + (error ? error.message : ""); hata.hidden = false; return; }
  santiyeKirli = false;
  blokGeldi(data);
  bildir(`${kod} blok kaydedildi. Müşteri sitesi bir dakika içinde güncellenir.`);
});

// Kendi kaydımızdan ya da canlı kanaldan gelen blok bilgisi
function blokGeldi(kayit) {
  if (kayit.proje !== durum.proje) return;
  const b = durum.bloklar.find((x) => x.kod === kayit.kod);
  if (!b) return;
  Object.assign(b, kayit);
  bloklariCiz();
  santiyeyiCiz(true);
}
