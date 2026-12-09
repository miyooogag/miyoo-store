// Label status pesanan/pembayaran (Bahasa Indonesia) + pemetaan nilai DB.
// Nilai internal (disimpan di DB, JANGAN diubah sembarangan):
//  order_status: pending_payment | processing | completed | cancelled | rejected
//  payment_status: pending | waiting_verification | paid | failed | expired | refunded
export function orderStatusLabel(s: string): string {
  switch (s) {
    case "pending_payment": return "Menunggu pembayaran";
    case "processing": return "Diproses";
    case "completed": return "Selesai";
    case "cancelled": return "Dibatalkan";
    case "rejected": return "Ditolak";
    default: return s;
  }
}
export function paymentStatusLabel(s: string): string {
  switch (s) {
    case "pending": return "Menunggu pembayaran";
    case "waiting_verification": return "Menunggu verifikasi";
    case "paid": return "Lunas";
    case "failed": return "Pembayaran ditolak";
    case "expired": return "Kedaluwarsa";
    case "refunded": return "Dikembalikan";
    default: return s;
  }
}
export function formatRp(n: number): string {
  return "Rp " + Number(n || 0).toLocaleString("id-ID");
}
export function formatDate(s: string): string {
  try {
    return new Date(s).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return s;
  }
}
export const CATEGORIES = ["Semua", "AI Tools", "Editing", "Desain", "Produktivitas", "Edukasi", "Lainnya"] as const;
