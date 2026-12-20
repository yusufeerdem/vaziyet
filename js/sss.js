// Vaziyet – sık sorulanlar: yazdıkça soruları süzer, eşleşenleri açar.
const ara = document.getElementById("sssAra");
const sorular = [...document.querySelectorAll("#sssListe details")];
// Türkçe karakterleri sadeleştir: "satildi" yazan da "satıldı"yı bulsun
const sade = (s) => s.toLocaleLowerCase("tr-TR").replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g")
  .replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c");
sorular.forEach((d) => { d.dataset.metin = sade(d.textContent); d.dataset.baslik = d.querySelector("summary").textContent; });

ara.addEventListener("input", () => {
  const q = sade(ara.value.trim());
  let bulunan = 0;
  sorular.forEach((d) => {
    const uyar = !q || d.dataset.metin.includes(q);
    d.hidden = !uyar;
    d.open = Boolean(q) && uyar;
    if (uyar) bulunan++;
  });
  document.querySelectorAll(".sss-grup").forEach((g) => { g.hidden = ![...g.querySelectorAll("details")].some((d) => !d.hidden); });
  document.getElementById("sssBos").hidden = bulunan > 0;
  document.getElementById("sssSonuc").textContent = q ? `${bulunan} soru bulundu.` : "";
});
