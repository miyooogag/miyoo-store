// Identitas tamu (guest_id) — dipakai pembeli yang belum login untuk
// keranjang, pesanan, chat, dan notifikasi. Disimpan permanen di
// localStorage (bukan sessionStorage) supaya tidak hilang saat browser
// ditutup. Saat tamu akhirnya login + checkout, pesanan tetap tercatat
// dengan user_id akunnya; guest_id hanya pengikat sebelum login.
const KEY = "miyoo-guest-id";

export function getGuestId(): string {
  if (typeof window === "undefined") return "";
  let id = "";
  try {
    id = localStorage.getItem(KEY) ?? "";
    if (!id) {
      id = `guest_${crypto.randomUUID()}`;
      localStorage.setItem(KEY, id);
    }
  } catch {
    id = `guest_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
  }
  return id;
}
