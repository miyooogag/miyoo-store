// Helper Nobar: URL sprite karakter gacha + ekstrak ID video YouTube.
// Karakter KHUSUS owner (rambut merah, kacamata) — tidak bisa di-gacha.
export const OWNER_CHAR_URL = "/nobar-chars/owner.png";

export function charUrl(idx: number): string {
  return `/nobar-chars/char-${String(idx).padStart(2, "0")}.png`;
}

export function extractVideoId(input: string): string | null {
  const s = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}
