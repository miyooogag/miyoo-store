// Katalog hadiah Nobar.
// DAFTAR HADIAH — owner atur di sini nanti (tambah/hapus/ganti bebas).
// Hadiah emoji gratis langsung terkirim; hadiah produk toko dibayar dulu
// lewat pesanan, baru masuk ke profil penerima setelah dibayar.
export const EMOJI_GIFTS: { key: string; emoji: string; label: string }[] = [
  { key: "kotak", emoji: "🎁", label: "Kotak Hadiah" },
  { key: "mawar", emoji: "🌹", label: "Mawar" },
  { key: "berlian", emoji: "💎", label: "Berlian" },
  { key: "kelinci", emoji: "🐰", label: "Kelinci" },
  { key: "kue", emoji: "🍰", label: "Kue" },
  { key: "bintang", emoji: "⭐", label: "Bintang" },
];

export function findEmojiGift(key: string) {
  return EMOJI_GIFTS.find((g) => g.key === key) ?? null;
}
