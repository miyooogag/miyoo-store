// Katalog Toko Border — 9 border avatar yang dibeli semua pengguna pakai
// coin (1 coin = Rp20). Harga per kategori: Imut 50, Keren 75, Horor 100.
// Border "eksklusif" bukan bagian katalog ini (diklaim lewat /api/border
// setelah 10 pembelian) — tapi bisa ikut dipakai lewat is_equipped.
export type BorderCategory = "Keren" | "Imut" | "Horor";

export type BorderItem = {
  key: string;
  name: string;
  category: BorderCategory;
  price: number; // coin
  desc: string;
};

export const BORDERS: BorderItem[] = [
  // Keren — 75 coin (Rp1.500)
  { key: "neon-cyber", name: "Neon Cyber", category: "Keren", price: 75, desc: "Cincin neon cyan–magenta berputar, garis scan menyapu avatar, dan titik sirkuit mengorbit." },
  { key: "emas-kerajaan", name: "Emas Kerajaan", category: "Keren", price: 75, desc: "Mahkota emas berayun di atas frame, cincin emas berkilau berputar, dan partikel emas beterbangan." },
  { key: "api-biru", name: "Api Biru", category: "Keren", price: 75, desc: "Api biru berkobar di bawah frame, bara biru naik, dan cahaya biru berdenyut." },
  // Imut — 50 coin (Rp1.000)
  { key: "sakura-mekar", name: "Sakura Mekar", category: "Imut", price: 50, desc: "Kelopak sakura pink berjatuhan mengelilingi avatar dengan cahaya lembut." },
  { key: "kelinci-pink", name: "Kelinci Pink", category: "Imut", price: 50, desc: "Telinga kelinci pink bergoyang, hati-hati kecil melayang, dan cincin pink berdenyut manis." },
  { key: "permen-manis", name: "Permen Manis", category: "Imut", price: 50, desc: "Cincin permen warna-warni berputar pelan, permen pastel melayang naik-turun." },
  // Horor — 100 coin (Rp2.000)
  { key: "darah-menetes", name: "Darah Menetes", category: "Horor", price: 100, desc: "Darah menetes dari atas frame, tetesan jatuh berulang, dan cahaya merah berdenyut menyeramkan." },
  { key: "hantu-melayang", name: "Hantu Melayang", category: "Horor", price: 100, desc: "Hantu kecil melayang di samping frame, kabut pucat bergerak, dan cahaya hijau pucat berkedip." },
  { key: "tengkorak", name: "Tengkorak", category: "Horor", price: 100, desc: "Tengkorak mengorbit mengelilingi frame, cahaya hijau beracun berdenyut, dan bingkai berkedip seperti lampu tua." },
];

export function findBorder(key: string): BorderItem | undefined {
  return BORDERS.find((b) => b.key === key);
}

export function isShopBorderKey(key: string): boolean {
  return BORDERS.some((b) => b.key === key);
}

// Semua key yang bisa dipakai, termasuk border eksklusif.
export function isKnownBorderKey(key: string): boolean {
  return key === "eksklusif" || isShopBorderKey(key);
}
