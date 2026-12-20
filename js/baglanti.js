// Vaziyet – veritabanı bağlantısı (Supabase)
// Bu anahtar "yayımlanabilir" (publishable) anahtardır: tarayıcıda görünmesi normaldir.
// Neyin okunup değiştirilebileceğini veritabanındaki güvenlik kuralları (RLS) belirler.
const PAFTA_URL = "https://zvwrbqfsudbuxuanukaw.supabase.co";
const PAFTA_ANAHTAR = "sb_publishable_HvP9NF3n00T6vblri2Sh2Q_g5-Tr9JS";

const pafta = supabase.createClient(PAFTA_URL, PAFTA_ANAHTAR);

// Villa tipleri (Gökçekoy projesi). Değerler gokcekoy-marka skill'indeki tabloyla aynıdır.
const TIPLER = {
  gokce:  { ad: "Gökçe",  oda: "3+1", kapali: 220, arsa: 450, fiyat: 32500000 },
  lodos:  { ad: "Lodos",  oda: "4+1", kapali: 300, arsa: 600, fiyat: 44000000 },
  poyraz: { ad: "Poyraz", oda: "5+1", kapali: 420, arsa: 900, fiyat: 68000000 },
};
const DURUMLAR = { satista: "Satışta", rezerve: "Rezerve", satildi: "Satıldı" };

// Yardımcılar
const tl = (n) => "₺" + Math.round(n).toLocaleString("tr-TR");
const kacis = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
