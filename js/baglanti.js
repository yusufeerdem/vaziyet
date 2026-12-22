// Vaziyet – veritabanı bağlantısı (Supabase)
// Bu anahtar "yayımlanabilir" (publishable) anahtardır: tarayıcıda görünmesi normaldir.
// Neyin okunup değiştirilebileceğini veritabanındaki güvenlik kuralları (RLS) belirler.
const PAFTA_URL = "https://zvwrbqfsudbuxuanukaw.supabase.co";
const PAFTA_ANAHTAR = "sb_publishable_HvP9NF3n00T6vblri2Sh2Q_g5-Tr9JS";

const pafta = supabase.createClient(PAFTA_URL, PAFTA_ANAHTAR);

// Projeler, tipler ve fiyatlar veritabanındaki projeler ve tipler tablolarından gelir.
const DURUMLAR = { satista: "Satışta", rezerve: "Rezerve", satildi: "Satıldı" };

// Yardımcılar
const tl = (n) => "₺" + Math.round(n).toLocaleString("tr-TR");
const kacis = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
