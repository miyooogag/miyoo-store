// Helper Nobar: URL sprite karakter gacha + ekstrak ID video YouTube.
// Karakter KHUSUS owner (rambut merah, kacamata) — tidak bisa di-gacha.
export const OWNER_CHAR_URL = "/nobar-chars/owner.png";

// Ekspresi karakter owner di nobar — cuma owner yang punya.
// Gambar di public/nobar-chars/owner-expr/. "normal" = wajah biasa.
export const OWNER_EXPRESSIONS = ["normal", "senang", "sedih", "marah", "cinta", "malu", "sange", "keren", "ngakak"] as const;
export type OwnerExpression = (typeof OWNER_EXPRESSIONS)[number];
export const OWNER_EXPR_LABELS: Record<OwnerExpression, string> = {
  normal: "Biasa",
  senang: "Senang",
  sedih: "Sedih",
  marah: "Marah",
  cinta: "Cinta",
  malu: "Malu",
  sange: "Sange",
  keren: "Keren",
  ngakak: "Ngakak",
};
export function ownerExprUrl(expr: string): string {
  return (OWNER_EXPRESSIONS as readonly string[]).includes(expr)
    ? `/nobar-chars/owner-expr/owner-${expr}.png`
    : OWNER_CHAR_URL;
}
// Mulut terbuka — dipakai bergantian saat karakter lagi "ngomong" di chat.
export const OWNER_TALK_URL = "/nobar-chars/owner-expr/owner-ngomong.png";

// DAFTAR GIF nobar — owner atur di sini nanti (tambah/hapus/ganti bebas).
// cost = harga dalam coin (0 = gratis). GIF berefek (cost > 0) dibayar pakai
// coin saat dikirim; GIF gratis & link tempel sendiri tidak dipotong coin.
// preview = gambar kecil buat picker; url = GIF yang dikirim ke chat.
export const NOBAR_GIFS: { label: string; preview: string; url: string; cost: number }[] = [
  { label: "Happy Dance", preview: "https://media.giphy.com/media/JVATITgf6mGibToWNm/giphy-preview.gif", url: "https://media.giphy.com/media/JVATITgf6mGibToWNm/200w.gif", cost: 0 },
  { label: "Happy Oh Yeah", preview: "https://media.giphy.com/media/bwIxDepWgyjZeIiHIa/giphy-preview.gif", url: "https://media.giphy.com/media/bwIxDepWgyjZeIiHIa/200w.gif", cost: 0 },
  { label: "I Love You", preview: "https://media.giphy.com/media/7Ef5jd0YtbbVWezflf/giphy-preview.gif", url: "https://media.giphy.com/media/7Ef5jd0YtbbVWezflf/200w.gif", cost: 0 },
  { label: "Cute", preview: "https://media.giphy.com/media/3KCLypa2m2TTGfr5FM/giphy-preview.gif", url: "https://media.giphy.com/media/3KCLypa2m2TTGfr5FM/200w.gif", cost: 0 },
  { label: "Party", preview: "https://media.giphy.com/media/PtTbDkv15Zk18O5xfM/giphy-preview.gif", url: "https://media.giphy.com/media/PtTbDkv15Zk18O5xfM/200w.gif", cost: 0 },
  { label: "Heart Love", preview: "https://media.giphy.com/media/OWGfGtAgRnWo3wLAUA/giphy-preview.gif", url: "https://media.giphy.com/media/OWGfGtAgRnWo3wLAUA/200w.gif", cost: 0 },
  { label: "Kembang Api ✨", preview: "https://media.giphy.com/media/zeW7UbPaH3ZzOE3WTV/giphy-preview.gif", url: "https://media.giphy.com/media/zeW7UbPaH3ZzOE3WTV/200w.gif", cost: 5 },
  { label: "Confetti 🎉", preview: "https://media.giphy.com/media/l44Qxkz88LKyNlZbW/giphy-preview.gif", url: "https://media.giphy.com/media/l44Qxkz88LKyNlZbW/200w.gif", cost: 5 },
  { label: "Pesta Kembang Api 🎆", preview: "https://media.giphy.com/media/UBSQHP9AkK6khtCKOc/giphy-preview.gif", url: "https://media.giphy.com/media/UBSQHP9AkK6khtCKOc/200w.gif", cost: 5 },
];

export function findNobarGif(url: string) {
  return NOBAR_GIFS.find((g) => g.url === url) ?? null;
}

export function charUrl(idx: number): string {
  return `/nobar-chars/char-${String(idx).padStart(2, "0")}.png`;
}

export function extractVideoId(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}
