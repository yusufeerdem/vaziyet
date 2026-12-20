// Pafta – kurumsal site: canlı pafta çizimi, canlı rakamlar ve "Nasıl çalışır" kaydırmalı anlatımı.
// Gökçekoy Villaları'nın satış durumu panelle aynı veritabanından okunur.

const SIRA_YERLERI = { poyraz: { y: 70, w: 120, h: 74 }, lodos: { y: 190, w: 96, h: 66 }, gokce: { y: 300, w: 78, h: 58 } };

// Bağlantı yoksa kullanılacak başlangıç listesi (veritabanındaki ilk kayıtlarla aynı)
const YEDEK_VILLALAR = [
  ["V01","poyraz","satildi"],["V02","poyraz","satildi"],["V03","poyraz","satista"],["V04","poyraz","satildi"],["V05","poyraz","rezerve"],["V06","poyraz","satista"],
  ["V07","lodos","satildi"],["V08","lodos","satildi"],["V09","lodos","satista"],["V10","lodos","satildi"],["V11","lodos","satista"],["V12","lodos","rezerve"],["V13","lodos","satista"],["V14","lodos","satista"],
  ["V15","gokce","satildi"],["V16","gokce","satildi"],["V17","gokce","satista"],["V18","gokce","satildi"],["V19","gokce","satista"],["V20","gokce","rezerve"],
  ["V21","gokce","satista"],["V22","gokce","satista"],["V23","gokce","satista"],["V24","gokce","satista"],
].map(([no, tip, durum]) => ({ no, tip, durum }));

// Paftayı SVG olarak çizer. sade: ızgara ve yazılar olmadan küçük çizim
function paftaSvg(villalar, { sade = false, etiket = "Gökçekoy Villaları vaziyet planı" } = {}) {
  const W = 1000, H = sade ? 400 : 470;
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${etiket}" xmlns="http://www.w3.org/2000/svg">
    <defs><pattern id="p-tarama" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="7" height="7" fill="#fff"/><line x1="0" y1="0" x2="0" y2="7" stroke="#8A908B" stroke-width="2"/></pattern></defs>
    <rect width="${W}" height="${H}" fill="#fff"/>`;
  if (!sade) {
    s += `<g class="p-izgara">`;
    for (let x = 50; x < W; x += 50) s += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
    for (let y = 50; y < H; y += 50) s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
    s += `</g>`;
  }
  s += `<path class="p-kiyi" d="M0 400 C 180 380, 300 440, 420 430 C 520 420, 560 470, 640 450 C 760 420, 860 380, 1000 395"/>`;
  for (const [tip, sira] of Object.entries(SIRA_YERLERI)) {
    const liste = villalar.filter((v) => v.tip === tip);
    const bosluk = (W - 60 - liste.length * sira.w) / (liste.length - 1);
    liste.forEach((v, i) => {
      const x = 30 + i * (sira.w + bosluk);
      s += `<g class="p-parsel ${v.durum}" data-no="${v.no}"><rect x="${x}" y="${sira.y}" width="${sira.w}" height="${sira.h}"/>
            <text x="${x + sira.w / 2}" y="${sira.y + sira.h / 2 + 6}">${v.no}</text></g>`;
    });
  }
  return s + "</svg>";
}

const sayVilla = (liste, d) => liste.filter((v) => v.durum === d).length;

// ---------- Canlı pafta (ana sayfa girişi) ve canlı rakamlar ----------
const canliListe = YEDEK_VILLALAR.map((v) => ({ ...v }));

function canliCiz(degisen) {
  const yer = document.getElementById("canliPafta");
  if (yer) {
    yer.innerHTML = paftaSvg(canliListe, { etiket: `Gökçekoy Villaları: ${sayVilla(canliListe, "satista")} satışta, ${sayVilla(canliListe, "rezerve")} rezerve, ${sayVilla(canliListe, "satildi")} satıldı` });
    if (degisen) yer.querySelector(`[data-no="${degisen}"]`)?.classList.add("parla");
  }
  document.querySelectorAll("[data-canli]").forEach((e) => {
    const k = e.dataset.canli, toplam = canliListe.length;
    if (k === "oran") e.textContent = "%" + Math.round(sayVilla(canliListe, "satildi") / toplam * 100);
    else if (k === "toplam") e.textContent = toplam;
    else e.textContent = sayVilla(canliListe, k);
  });
}

function rozetYaz(durum, metin) {
  document.querySelectorAll(".canli-rozet").forEach((r) => { r.dataset.durum = durum; r.querySelector("span").textContent = metin; });
}

async function canliBagla() {
  canliCiz();
  if (!window.supabase || typeof pafta === "undefined") { rozetYaz("kopuk", "Örnek veri"); return; }
  const { data, error } = await pafta.from("villalar").select("no,tip,durum").order("no");
  if (error || !data) { rozetYaz("kopuk", "Örnek veri"); return; }
  data.forEach((k) => { const v = canliListe.find((x) => x.no === k.no); if (v) v.durum = k.durum; });
  canliCiz();
  pafta.channel("pafta-site")
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "villalar" }, (p) => {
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
    sahne.querySelector(".mini-panel").innerHTML = paftaSvg(panelListe, { sade: true, etiket: "Panel ekranındaki pafta" });
    sahne.querySelector(".mini-tel").innerHTML = paftaSvg(telListe, { sade: true, etiket: "Müşteri sitesindeki satış planı" });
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
