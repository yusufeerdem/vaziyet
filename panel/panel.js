// Vaziyet satış paneli
// Akış: giriş → verileri yükle → ekranı çiz → canlı kanala abone ol.
// Değişiklikler veritabanına yazılır; aynı değişiklik canlı kanaldan hem bu panele
// hem de müşteri sitesine (Gökçekoy) aynı anda ulaşır.

const durum = { villalar: [], talepler: [], hareketler: [], anahtarlar: [], secili: null, yetkili: false, kanal: null };
// Claude'un bağlanacağı MCP sunucusu (Supabase Edge Function). Anahtar adresin sonuna eklenir.
const MCP_ADRESI = PAFTA_URL + "/functions/v1/vaziyet-mcp/";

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
  $("avatar").textContent = oturum.user.email.slice(0, 1).toUpperCase();
  $("bugun").textContent = new Date().toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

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
  anahtarlariYukle();
  sec(durum.secili || durum.villalar.find((x) => x.durum === "satista")?.no || "V01");
  canliKanalaBaglan();
  setInterval(() => { talepleriCiz(); hareketleriCiz(); duzenleyiciyiCiz(); anahtarlariYukle(); }, 30000);
}

// ---------- Özet (KPI kartları) ve tiplere göre dağılım ----------
let oncekiOzet = {};
function ozetiCiz() {
  const say = (d, tip) => durum.villalar.filter((v) => v.durum === d && (!tip || v.tip === tip)).length;
  const toplam = durum.villalar.length;
  const satilanDeger = durum.villalar.filter((v) => v.durum === "satildi").reduce((t, v) => t + TIPLER[v.tip].fiyat, 0);
  const portfoy = durum.villalar.reduce((t, v) => t + TIPLER[v.tip].fiyat, 0);
  const yuzde = (n, t) => (n / t * 100).toFixed(1);
  const kartlar = {
    satista: [say("satista"), `/ ${toplam}`, "Satılabilir villa"],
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
      <p class="kpi-ad"><i aria-hidden="true"></i>Satılan değer</p>
      <p class="kpi-deger">₺${(satilanDeger / 1e6).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}<small>milyon</small></p>
      <div class="kpi-cubuk" aria-label="Portföyün yüzde ${Math.round(satilanDeger / portfoy * 100)} kadarı satıldı">
        <span style="width:${yuzde(satilanDeger, portfoy)}%;background:var(--vurgu)"></span></div>
    </div>`;
  oncekiOzet = { satista: kartlar.satista[0], rezerve: kartlar.rezerve[0], satildi: kartlar.satildi[0], deger: satilanDeger };

  // Tiplere göre satış dağılımı
  $("dagilim").innerHTML = Object.entries(TIPLER).map(([tip, t]) => {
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
  $("harita").innerHTML = planSvg(durum.villalar, { etkilesimli: true, aciklama: "Gökçekoy Villaları vaziyet planı, 24 parsel" });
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
    <p class="secim-no"><span>Parsel ${v.no}</span><span>${t.oda}</span></p>
    <h2 id="secimBaslik">${t.ad} villa</h2>
    <dl class="olculer">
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
  $("menuTalepSayisi").hidden = yeniSayi === 0;
  $("menuTalepSayisi").textContent = yeniSayi;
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
      </div>
      ${t.mesaj ? `<p class="talep-mesaj">${kacis(t.mesaj)}</p>` : ""}
      <div class="talep-alt">
        <span class="villa-etiket">${t.villa_no ? "Villa " + kacis(t.villa_no) : "Villa seçmedi"}</span>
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

// ---------- Claude bağlantısı (MCP anahtarları) ----------
async function anahtarlariYukle() {
  if (!durum.yetkili) { anahtarlariCiz(); return; }
  const { data, error } = await pafta.from("mcp_anahtarlari")
    .select("id, ad, onek, olusturma, son_kullanim, iptal").order("olusturma", { ascending: false });
  if (!error) durum.anahtarlar = data;
  anahtarlariCiz();
}

function anahtarlariCiz() {
  const liste = $("anahtarListesi");
  $("anahtarFormu").querySelectorAll("input, button").forEach((e) => (e.disabled = !durum.yetkili));
  if (!durum.yetkili) { liste.innerHTML = `<li class="bos">Bağlantıları yalnızca yetkili danışmanlar yönetir.</li>`; return; }
  if (!durum.anahtarlar.length) { liste.innerHTML = `<li class="bos">Henüz bağlantı yok. Yukarıdan ilk adresi oluşturun.</li>`; return; }
  liste.innerHTML = durum.anahtarlar.map((a) => `
    <li class="anahtar${a.iptal ? " kapali" : ""}">
      <div>
        <p class="anahtar-ad">${kacis(a.ad)}</p>
        <p class="anahtar-bilgi"><code>${kacis(a.onek)}…</code>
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
  const { data, error } = await pafta.rpc("mcp_anahtari_olustur", { p_ad: ad });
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
      bildir(`Yeni görüşme talebi: ${p.new.ad}${p.new.villa_no ? ", villa " + p.new.villa_no : ""}`);
    })
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "talepler" }, (p) => {
      const t = durum.talepler.find((x) => x.id === p.new.id);
      if (t) { Object.assign(t, p.new); talepleriCiz(); }
    })
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "hareketler" }, (p) => {
      if ((p.new.yapan || "").startsWith("Claude"))
        bildir(`Claude, ${p.new.villa_no} villasını "${DURUMLAR[p.new.yeni_durum]}" yaptı.`);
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
