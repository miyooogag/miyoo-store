// Format pesan pesanan MIYOO STORE untuk WhatsApp owner (Format 3 — Singkat,
// dipilih user 2026-12-10). Dipakai halaman detail pesanan: pembeli menekan
// tombol hijau dan pesanan langsung masuk ke WA owner dengan format rapi,
// tanpa perlu mengetik manual.
export const OWNER_WA_NUMBER = "6281533278757";

export type WaOrderItem = { product_name: string; quantity: number; unit_price: number; line_total: number };
export type WaOrder = { order_code: string; customer_name: string; customer_email: string; whatsapp: string | null; total_amount: number; payment_method: string };

function rp(n: number) {
  return `Rp${Number(n).toLocaleString("id-ID")}`;
}

export function buildWaOrderMessage(order: WaOrder, items: WaOrderItem[]): string {
  const lines = [
    "Halo kak, mau order ya ♡",
    "",
    `📦 ${order.order_code}`,
    ...items.map((i) => `🛍️ ${i.product_name} x${i.quantity} — ${rp(i.line_total)}`),
    `💰 Total: ${rp(order.total_amount)}`,
    "",
    `👤 ${order.customer_name} — ${order.whatsapp ?? "-"}`,
  ];
  return lines.join("\n");
}

export function buildWaOrderUrl(order: WaOrder, items: WaOrderItem[]): string {
  return `https://wa.me/${OWNER_WA_NUMBER}?text=${encodeURIComponent(buildWaOrderMessage(order, items))}`;
}
