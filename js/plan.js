// Vaziyet – Gökçekoy vaziyet planı çizimi (panel ve kurumsal site ortak kullanır)
// Parsel yerleşimi Gökçekoy sitesindeki satış planıyla aynıdır: Poyraz üstte, Lodos ortada, Gökçe sahile yakın.

const PLAN_SIRALARI = { poyraz: { y: 70, w: 120, h: 74 }, lodos: { y: 190, w: 96, h: 66 }, gokce: { y: 300, w: 78, h: 58 } };
const PLAN_ADLARI = { poyraz: "Poyraz", lodos: "Lodos", gokce: "Gökçe" };

// villalar: [{no, tip, durum}]  secenekler: izgara (arka ızgara), etiket (sıra adları), etkilesimli (tıklanabilir)
function planSvg(villalar, { izgara = true, etiket = true, etkilesimli = false, aciklama = "Gökçekoy Villaları vaziyet planı", yukseklik = 470 } = {}) {
  const W = 1000, H = yukseklik;
  let s = `<svg viewBox="0 0 ${W} ${H}" ${etkilesimli ? 'role="group"' : 'role="img"'} aria-label="${aciklama}" xmlns="http://www.w3.org/2000/svg">
    <defs><pattern id="tarama" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <rect width="8" height="8" fill="#141922"/><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(255,255,255,.12)" stroke-width="2"/></pattern></defs>`;
  if (izgara) {
    s += `<g class="plan-izgara">`;
    for (let x = 50; x < W; x += 50) s += `<line x1="${x}" y1="0" x2="${x}" y2="${H}"/>`;
    for (let y = 50; y < H; y += 50) s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`;
    s += `</g>`;
  }
  s += `<path class="plan-deniz" d="M0 400 C 180 380, 300 440, 420 430 C 520 420, 560 470, 640 450 C 760 420, 860 380, 1000 395 L1000 ${H} L0 ${H} Z"/>
        <path class="plan-kiyi" d="M0 400 C 180 380, 300 440, 420 430 C 520 420, 560 470, 640 450 C 760 420, 860 380, 1000 395"/>`;
  if (etiket) s += `<text class="plan-yazi" x="32" y="${Math.min(H - 16, 455)}">Ege Denizi</text>`;
  for (const [tip, sira] of Object.entries(PLAN_SIRALARI)) {
    const liste = villalar.filter((v) => v.tip === tip);
    const bosluk = (W - 60 - liste.length * sira.w) / (liste.length - 1);
    liste.forEach((v, i) => {
      const x = 30 + i * (sira.w + bosluk);
      const erisim = etkilesimli ? ` tabindex="0" role="button" aria-label="${v.no}, ${PLAN_ADLARI[tip]}, ${({ satista: "Satışta", rezerve: "Rezerve", satildi: "Satıldı" })[v.durum]}"` : "";
      s += `<g class="parsel ${v.durum}" data-no="${v.no}"${erisim}>
              <rect x="${x}" y="${sira.y}" width="${sira.w}" height="${sira.h}" rx="6"/>
              <text x="${x + sira.w / 2}" y="${sira.y + sira.h / 2 + 5}">${v.no}</text></g>`;
    });
    if (etiket) s += `<text class="plan-yazi" x="${W - 30}" y="${sira.y - 12}" text-anchor="end">${PLAN_ADLARI[tip]} sırası</text>`;
  }
  return s + "</svg>";
}
