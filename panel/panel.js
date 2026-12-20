// Pafta Satış Paneli
// Akış: giriş → verileri yükle → ekranı çiz → canlı kanala abone ol.
// Değişiklikler veritabanına yazılır; aynı değişiklik canlı kanaldan hem bu panele
// hem de müşteri sitesine (Gökçekoy) aynı anda ulaşır.

const durum = { villalar: [], talepler: [], hareketler: [], secili: null, yetkili: false, kanal: null };

const $ = (id) => document.getElementById(id);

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

  const [y, v, t, h] = await Promise.all([
    pafta.from("yetkililer").select("eposta"),
    pafta.from("villalar").select("*").order("no"),
    pafta.from("talepler").select("*").order("olusturma", { ascending: false }).limit(50),
    pafta.from("hareketler").select("*").order("zaman", { ascending: false }).limit(15),
  ]);
  if (v.error) { bildir("Villa listesi alınamadı: " + v.error.message); return; }
  durum.yetkili = (y.data || []).length > 0;
  durum.villalar = v.data;
  durum.talepler = t.data || [];
  durum.hareketler = h.data || [];
  $("yetkiUyari").hidden = durum.yetkili;

  haritayiCiz();
  ozetiCiz();
  talepleriCiz();
  hareketleriCiz();
  sec(durum.secili || durum.villalar.find((x) => x.durum === "satista")?.no || "V01");
  canliKanalaBaglan();
  setInterval(() => { talepleriCiz(); hareketleriCiz(); duzenleyiciyiCiz(); }, 30000);
}

// ---------- Özet ----------
function ozetiCiz() {
  const say = (d) => durum.villalar.filter((v) => v.durum === d).length;
  const toplam = durum.villalar.length;
  const satilanDeger = durum.villalar.filter((v) => v.durum === "satildi")
    .reduce((t, v) => t + TIPLER[v.tip].fiyat, 0);
  const oran = (d) => (say(d) / toplam * 100).toFixed(1);
  $("ozet").innerHTML = `
    <div class="satista"><dt>Satışta</dt><dd>${say("satista")}</dd></div>
    <div class="rezerve"><dt>Rezerve</dt><dd>${say("rezerve")}</dd></div>
    <div class="satildi"><dt>Satıldı</dt><dd>${say("satildi")}</dd></div>
    <div class="oran"><dt>Satış oranı, ${toplam} villa</dt><dd>%${Math.round(say("satildi") / toplam * 100)}</dd>
      <span class="oran-cubugu" aria-hidden="true">
        <span style="width:${oran("satildi")}%;background:var(--murekkep)"></span>
        <span style="width:${oran("rezerve")}%;background:var(--rezerve)"></span>
      </span></div>
    <div><dt>Satılan villaların liste değeri</dt><dd>${tl(satilanDeger)}</dd></div>`;
}

// ---------- Vaziyet planı (kadastro paftası görünümünde) ----------
// Parsel yerleşimi Gökçekoy sitesindeki satış planıyla aynıdır.
const SIRALAR = { poyraz: { y: 70, w: 120, h: 74 }, lodos: { y: 190, w: 96, h: 66 }, gokce: { y: 300, w: 78, h: 58 } };
const W = 1000, H = 520;

function haritayiCiz() {
  let s = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Gökçekoy Villaları vaziyet planı, 24 parsel" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="tarama" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="7" height="7" fill="#fff"/><line x1="0" y1="0" x2="0" y2="7" stroke="#8A908B" stroke-width="2"/>
      </pattern>
    </defs>
    <g class="izgara">`;
  // Pafta ızgarası ve kenar koordinatları
  for (let x = 50; x < W; x += 50) s += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
  for (let y = 50; y < H; y += 50) s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
  s += `</g>`;
  for (let x = 100; x < W; x += 100) s += `<text class="koordinat" x="${x + 3}" y="14">${(436200 + x).toLocaleString("tr-TR")}</text>`;
  for (let y = 100; y < H; y += 100) s += `<text class="koordinat" x="4" y="${y - 4}">${(4152900 - y).toLocaleString("tr-TR")}</text>`;
  // Kıyı çizgisi
  s += `<path d="M0 400 C 180 380, 300 440, 420 430 C 520 420, 560 470, 640 450 C 760 420, 860 380, 1000 395" fill="none" stroke="#3E6B80" stroke-width="2"/>
        <path d="M0 412 C 180 392, 300 452, 420 442 C 520 432, 560 482, 640 462 C 760 432, 860 392, 1000 407" fill="none" stroke="#3E6B80" stroke-width="1" stroke-dasharray="4 5"/>
        <text class="yer-adi" x="40" y="480">Ege Denizi</text>
        <text class="yer-adi" x="380" y="470">Özel plaj</text>`;
  // Parseller
  for (const [tip, sira] of Object.entries(SIRALAR)) {
    const liste = durum.villalar.filter((v) => v.tip === tip);
    const bosluk = (W - 60 - liste.length * sira.w) / (liste.length - 1);
    liste.forEach((v, i) => {
      const x = 30 + i * (sira.w + bosluk);
      s += `<g class="parsel ${v.durum}" data-no="${v.no}" tabindex="0" role="button"
               aria-label="${v.no}, ${TIPLER[tip].ad}, ${DURUMLAR[v.durum]}">
              <rect x="${x}" y="${sira.y}" width="${sira.w}" height="${sira.h}"/>
              <text x="${x + sira.w / 2}" y="${sira.y + sira.h / 2 + 5}">${v.no}</text>
            </g>`;
    });
    s += `<text class="sira-adi" x="${W - 30}" y="${sira.y - 10}" text-anchor="end">${TIPLER[tip].ad} sırası</text>`;
  }
  $("harita").innerHTML = s + "</svg>";

  $("harita").querySelectorAll(".parsel").forEach((p) => {
    p.addEventListener("click", () => sec(p.dataset.no));
    p.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sec(p.dataset.no); }
    });
  });
  $("lejant").innerHTML = Object.entries(DURUMLAR).map(([k, ad]) => `<li class="${k}"><i></i>${ad}</li>`).join("");
}

// Tek bir parselin rengini güncelle (bütün planı yeniden çizmeden)
function parseliGuncelle(no, parla) {
  const p = $("harita").querySelector(`.parsel[data-no="${no}"]`);
  const v = durum.villalar.find((x) => x.no === no);
  if (!p || !v) return;
  p.classList.remove("satista", "rezerve", "satildi");
  p.classList.add(v.durum);
  p.setAttribute("aria-label", `${v.no}, ${TIPLER[v.tip].ad}, ${DURUMLAR[v.durum]}`);
  if (parla) { p.classList.remove("parlama"); void p.getBBox(); p.classList.add("parlama"); }
}

// ---------- Seçili villa düzenleyicisi ----------
function sec(no) {
  durum.secili = no;
  $("harita").querySelectorAll(".parsel").forEach((p) => p.classList.toggle("secili", p.dataset.no === no));
  duzenleyiciyiCiz();
}

function duzenleyiciyiCiz() {
  const v = durum.villalar.find((x) => x.no === durum.secili);
  if (!v) return;
  const t = TIPLER[v.tip];
  const kapali = durum.yetkili ? "" : "disabled";
  $("duzenleyici").innerHTML = `
    <p class="secim-no">Parsel ${v.no}</p>
    <h2 id="secimBaslik">${t.ad} villa</h2>
    <dl class="olculer">
      <dt>Oda</dt><dd>${t.oda}</dd>
      <dt>Kapalı alan</dt><dd>${t.kapali} m²</dd>
      <dt>Arsa</dt><dd>${t.arsa} m²</dd>
      <dt>Liste fiyatı</dt><dd>${tl(t.fiyat)}</dd>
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
  const { data, error } = await pafta.from("villalar").update({ durum: yeni }).eq("no", no).select().single();
  if (error || !data) {
    bildir("Değişiklik kaydedilemedi. " + (error ? error.message : "Bu villayı değiştirme yetkiniz yok."));
    duzenleyiciyiCiz();
    return;
  }
  villaGeldi(data, false);
  bildir(`${no} "${DURUMLAR[yeni]}" olarak kaydedildi. Müşteri sitesi de güncellendi.`);
}

// Veritabanından (kendi değişikliğimiz ya da canlı kanal) gelen villa bilgisini ekrana işle
function villaGeldi(kayit, parla) {
  const v = durum.villalar.find((x) => x.no === kayit.no);
  if (!v) return;
  const degisti = v.durum !== kayit.durum;
  Object.assign(v, kayit);
  parseliGuncelle(v.no, parla && degisti);
  ozetiCiz();
  if (durum.secili === v.no) duzenleyiciyiCiz();
}

// ---------- Görüşme talepleri ----------
function talepleriCiz(tazeId) {
  const liste = $("talepListesi");
  const yeniSayi = durum.talepler.filter((t) => t.durum === "yeni").length;
  $("yeniTalepSayisi").hidden = yeniSayi === 0;
  $("yeniTalepSayisi").textContent = `${yeniSayi} yeni`;
  if (!durum.yetkili) { liste.innerHTML = `<li class="bos">Talepleri yalnızca yetkili danışmanlar görür.</li>`; return; }
  if (!durum.talepler.length) {
    liste.innerHTML = `<li class="bos">Henüz talep yok. Müşteri sitesindeki formdan gelen talepler burada anında görünür.</li>`;
    return;
  }
  liste.innerHTML = durum.talepler.map((t) => `
    <li class="talep ${t.durum === "yeni" ? "yeni" : ""} ${t.id === tazeId ? "taze" : ""}">
      <div class="talep-ust"><span class="talep-ad">${kacis(t.ad)}</span><span class="talep-zaman">${onceYaz(t.olusturma)}</span></div>
      <div class="talep-bilgi">
        <a href="tel:${kacis(t.telefon.replace(/[^\d+]/g, ""))}">${kacis(t.telefon)}</a>
        ${t.eposta ? `<span>${kacis(t.eposta)}</span>` : ""}
        <span>${t.villa_no ? "Villa " + kacis(t.villa_no) : "Villa seçmedi"}</span>
      </div>
      ${t.mesaj ? `<p class="talep-mesaj">${kacis(t.mesaj)}</p>` : ""}
      <div class="talep-alt">
        <label for="td${t.id}" class="ipucu">Durum</label>
        <select id="td${t.id}" data-id="${t.id}">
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
        <span aria-label="durumundan">→</span>
        <span class="etiket ${kacis(h.yeni_durum)}">${DURUMLAR[h.yeni_durum] || "?"}</span></span>
      <span class="hareket-zaman">${onceYaz(h.zaman)}</span>
    </li>`).join("");
}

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
      bildir(`Yeni görüşme talebi: ${p.new.ad}${p.new.villa_no ? ", villa " + p.new.villa_no : ""}`);
    })
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "talepler" }, (p) => {
      const t = durum.talepler.find((x) => x.id === p.new.id);
      if (t) { Object.assign(t, p.new); talepleriCiz(); }
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "hareketler" }, (p) => {
      durum.hareketler.unshift(p.new);
      durum.hareketler = durum.hareketler.slice(0, 15);
      hareketleriCiz();
    })
    .subscribe((s) => {
      if (s === "SUBSCRIBED") yaz("acik", "Canlı");
      else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") yaz("kopuk", "Bağlantı koptu");
    });
}

// ---------- Sayfa açılışı: oturum varsa doğrudan panele geç ----------
pafta.auth.getSession().then(({ data }) => { if (data.session) uygulamayiBaslat(data.session); });
