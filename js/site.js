// Vaziyet – kurumsal site: canlı plan çizimi, canlı rakamlar ve "Nasıl çalışır" kaydırmalı anlatımı.
// Gökçekoy Villaları'nın satış durumu panelle aynı veritabanından okunur.


// Yalnızca veritabanına ulaşılamazsa, "Örnek veri" etiketiyle kullanılan liste
const YEDEK_VILLALAR = [
  ["V01","poyraz","satildi"],["V02","poyraz","satista"],["V03","poyraz","satildi"],["V04","poyraz","satildi"],["V05","poyraz","rezerve"],["V06","poyraz","satista"],
  ["V07","lodos","satildi"],["V08","lodos","satildi"],["V09","lodos","satista"],["V10","lodos","satildi"],["V11","lodos","satista"],["V12","lodos","rezerve"],["V13","lodos","satista"],["V14","lodos","satista"],
  ["V15","gokce","satildi"],["V16","gokce","satildi"],["V17","gokce","satista"],["V18","gokce","satildi"],["V19","gokce","satista"],["V20","gokce","rezerve"],
  ["V21","gokce","satista"],["V22","gokce","satista"],["V23","gokce","satista"],["V24","gokce","satista"],
].map(([no, tip, durum]) => ({ no, tip, durum }));

const sayVilla = (liste, d) => liste.filter((v) => v.durum === d).length;

// ---------- Canlı plan (ana sayfa girişi) ve canlı rakamlar ----------
const canliListe = YEDEK_VILLALAR.map((v) => ({ ...v }));
// Canlı liste gelene kadar durum gösterilmez: eski bir durum bir an bile görünmesin diye parseller renksiz, sayılar "–" kalır
let canliHazir = false;

function canliCiz(degisen) {
  const yer = document.getElementById("canliPafta");
  if (yer && !canliHazir) yer.innerHTML = planSvg(canliListe.map((v) => ({ ...v, durum: "bekliyor" })), { izgara: false, aciklama: "Gökçekoy Villaları: satış durumu okunuyor" });
  else if (yer) {
    yer.innerHTML = planSvg(canliListe, { izgara: false, aciklama: `Gökçekoy Villaları: ${sayVilla(canliListe, "satista")} satışta, ${sayVilla(canliListe, "rezerve")} rezerve, ${sayVilla(canliListe, "satildi")} satıldı` });
    if (degisen) yer.querySelector(`[data-no="${degisen}"]`)?.classList.add("parla");
  }
  // "Claude ile sorun" bölümündeki örnek cevap, satıştaki Poyraz villalarını canlı listeden yazar
  const poyraz = document.getElementById("sohbetPoyraz");
  if (poyraz && !canliHazir) poyraz.textContent = "Satıştaki Poyraz villaları okunuyor.";
  else if (poyraz) {
    const nolar = canliListe.filter((v) => v.tip === "poyraz" && v.durum === "satista").map((v) => v.no);
    poyraz.textContent = !nolar.length ? "Şu anda satışta Poyraz kalmadı."
      : nolar.length === 1 ? `1 Poyraz satışta: ${nolar[0]}. 5+1, 420 m² ve ₺68.000.000.`
      : `${nolar.length} Poyraz satışta: ${nolar.slice(0, -1).join(", ")} ve ${nolar.at(-1)}. ${nolar.length === 2 ? "İkisi de" : "Hepsi"} 5+1, 420 m² ve ₺68.000.000.`;
  }
  document.querySelectorAll("[data-canli]").forEach((e) => {
    const k = e.dataset.canli, toplam = canliListe.length;
    if (!canliHazir && k !== "toplam") e.textContent = "–";
    else if (k === "oran") e.textContent = "%" + Math.round(sayVilla(canliListe, "satildi") / toplam * 100);
    else if (k === "toplam") e.textContent = toplam;
    else e.textContent = sayVilla(canliListe, k);
  });
}

function rozetYaz(durum, metin) {
  document.querySelectorAll(".canli-rozet").forEach((r) => { r.dataset.durum = durum; r.querySelector("span").textContent = metin; });
}

// Projeler sayfasındaki Yeşilsırt sayıları (veritabanındaki satis_ozeti görünümünden)
async function yesilsirtOzeti() {
  const yerler = document.querySelectorAll("[data-yesilsirt]");
  if (!yerler.length) return;
  const { data, error } = await pafta.from("satis_ozeti").select("durum,adet").eq("proje", "yesilsirt");
  if (error || !data?.length) return;
  yerler.forEach((e) => { e.textContent = data.filter((x) => e.dataset.yesilsirt === "toplam" || x.durum === e.dataset.yesilsirt).reduce((t, x) => t + x.adet, 0); });
}

async function canliBagla() {
  canliCiz();
  const ornekGoster = () => { if (canliHazir) return; canliHazir = true; canliCiz(); rozetYaz("kopuk", "Örnek veri"); };
  if (!window.supabase || typeof pafta === "undefined") { ornekGoster(); return; }
  setTimeout(ornekGoster, 8000);   // bağlantı çok yavaşsa sayfa boş kalmasın; canlı liste gelince yerine geçer
  const { data, error } = await pafta.from("villalar").select("no,tip,durum").eq("proje", "gokcekoy").order("no");
  if (error || !data) { ornekGoster(); return; }
  data.forEach((k) => { const v = canliListe.find((x) => x.no === k.no); if (v) v.durum = k.durum; });
  canliHazir = true;
  canliCiz();
  yesilsirtOzeti();
  pafta.channel("vaziyet-site")
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "villalar" }, (p) => {
      if (p.new.proje !== "gokcekoy") { yesilsirtOzeti(); return; }
      const v = canliListe.find((x) => x.no === p.new.no);
      if (v && v.durum !== p.new.durum) { v.durum = p.new.durum; canliCiz(v.no); }
    })
    .subscribe((s) => { if (s === "SUBSCRIBED") rozetYaz("acik", "Canlı"); });
}

// ---------- "Nasıl çalışır": kaydırdıkça sahne adım adım değişir ----------
function anlatimiKur() {
  const sahne = document.getElementById("sahne");
  if (!sahne) return;
  const panelListe = YEDEK_VILLALAR.map((v) => ({ ...v }));
  const telListe = YEDEK_VILLALAR.map((v) => ({ ...v }));
  const NOTLAR = {
    1: "Panelde V09 seçili. Şu an satışta.",
    2: "Danışman \"Satıldı\" düğmesine bastı.",
    3: "Değişiklik veritabanına yazıldı ve kim, ne zaman yaptı kaydı düştü.",
    4: "Müşteri sitesinde V09 aynı saniyede satılmış görünüyor.",
    5: "Siteden gelen görüşme talebi panelde belirdi.",
  };
  const ciz = (adim) => {
    panelListe.find((v) => v.no === "V09").durum = adim >= 2 ? "satildi" : "satista";
    telListe.find((v) => v.no === "V09").durum = adim >= 4 ? "satildi" : "satista";
    sahne.querySelector(".mini-panel").innerHTML = planSvg(panelListe, { izgara: false, etiket: false, yukseklik: 400, aciklama: "Panel ekranındaki plan" });
    sahne.querySelector(".mini-tel").innerHTML = planSvg(telListe, { izgara: false, etiket: false, yukseklik: 400, aciklama: "Müşteri sitesindeki satış planı" });
    sahne.dataset.adim = adim;
    document.getElementById("sahneNot").textContent = NOTLAR[adim];
  };
  ciz(1);
  const adimlar = [...document.querySelectorAll(".adim")];
  const gozlemci = new IntersectionObserver((kayitlar) => {
    kayitlar.forEach((k) => {
      if (!k.isIntersecting) return;
      adimlar.forEach((a) => a.classList.toggle("aktif", a === k.target));
      ciz(Number(k.target.dataset.adim));
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  adimlar.forEach((a) => gozlemci.observe(a));
  adimlar[0].classList.add("aktif");
}

canliBagla();
anlatimiKur();
