"use client";
import { useEffect, useState } from "react";
import CompletionCelebration from "@/components/CompletionCelebration";

type OrderItem = { product_name: string; product_display_name?: string; product_slug?: string | null; quantity: number; unit_price: number; line_total: number };
type Order = { id: string; order_code: string; customer_name: string; customer_email: string; whatsapp: string; total_amount: number; payment_method: string; payment_status: string; order_status: string; created_at: string; items: OrderItem[] };

function waNumber(raw: string) {
  const d = (raw || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("62")) return d;
  if (d.startsWith("0")) return "62" + d.slice(1);
  return "62" + d;
}
function formatRp(n: number) { return "Rp " + Number(n || 0).toLocaleString("id-ID"); }
function formatDate(s: string) { try { return new Date(s).toLocaleString("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }); } catch { return s; } }
function paymentLabel(m: string) { return m === "qris" ? "QRIS" : m === "bank_transfer" ? "Transfer Bank" : m; }

export default function OwnerOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [celebrateKey, setCelebrateKey] = useState(0);
  async function load() {
    setLoading(true); setError("");
    try {
      const res = await fetch("/api/owner/orders");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memuat pesanan");
      setOrders(data.orders || []);
    } catch (e: any) { setError(e.message || "Gagal memuat pesanan"); }
    finally { setLoading(false); }
  }
  // Ubah status pesanan lewat PATCH /api/owner/orders (hanya Owner).
  // Setelah berhasil, tampilkan pesan dan muat ulang daftar supaya status
  // baru langsung terlihat. Menandai selesai memicu efek perayaan sekali.
  async function updateOrder(order: Order, patch: { payment_status?: string; order_status?: string }, confirmMessage?: string) {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setNotice("");
    setBusy(`${order.id}-${patch.order_status ?? patch.payment_status}`);
    try {
      const res = await fetch("/api/owner/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order.id, code: order.order_code, ...patch }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Gagal memperbarui status pesanan.");
      setNotice("Status pesanan diperbarui.");
      if (patch.order_status === "completed") setCelebrateKey((k) => k + 1);
      await load();
    } catch (e: any) {
      setNotice(e.message || "Gagal memperbarui status pesanan.");
    } finally {
      setBusy(null);
    }
  }
  useEffect(() => { load(); }, []);
  return (
    <section style={{ marginTop: 32 }}>
      <CompletionCelebration trigger={celebrateKey} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div><h2 style={{ margin: "0 0 4px" }}>Pesanan</h2><p style={{ margin: 0 }}>Daftar semua pesanan dari toko, diurutkan dari yang terbaru.</p></div>
        <button className="btn secondary" onClick={load} disabled={loading}>Muat ulang</button>
      </div>
      {notice && <p role="status" style={{ marginTop: 12 }}>{notice}</p>}
      {loading && <p style={{ marginTop: 16 }}>Memuat pesanan…</p>}
      {!loading && error && <p style={{ marginTop: 16, color: "#b00020" }}>Gagal memuat pesanan: {error}</p>}
      {!loading && !error && orders.length === 0 && (
        <div className="card" style={{ padding: 24, marginTop: 16, textAlign: "center" }}>
          <h3 style={{ margin: "0 0 8px" }}>Belum ada pesanan</h3>
          <p style={{ margin: 0 }}>Pesanan yang dibuat pembeli di toko akan tampil di sini.</p>
        </div>
      )}
      {!loading && !error && orders.length > 0 && (
        <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
          {orders.map((order) => {
            const wa = waNumber(order.whatsapp);
            const chatText = `Halo ${order.customer_name}, saya Owner MIYOO STORE. Mengenai pesanan ${order.order_code}.`;
            const chatUrl = wa ? `https://wa.me/${wa}?text=${encodeURIComponent(chatText)}` : "";
            const isOpen = selected === order.order_code;
            return (
              <article key={order.id} className="card" style={{ padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div><strong>{order.order_code}</strong><div style={{ fontSize: 13, opacity: 0.8 }}>{formatDate(order.created_at)}</div></div>
                  <div style={{ textAlign: "right" }}><div style={{ fontWeight: 700 }}>{formatRp(order.total_amount)}</div><div style={{ fontSize: 13, opacity: 0.8 }}>{order.items.length} item</div></div>
                </div>
                <p style={{ margin: "12px 0 0" }}><strong>{order.customer_name}</strong> · {order.customer_email}<br />{order.whatsapp}</p>
                <ul style={{ margin: "12px 0 0", paddingLeft: 18 }}>{order.items.map((item, idx) => (<li key={idx}>{item.product_display_name || item.product_name} × {item.quantity} — {formatRp(item.line_total)}</li>))}</ul>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}><span className="pill">Pembayaran: {paymentLabel(order.payment_method)}</span><span className="pill">Status pembayaran: {order.payment_status}</span><span className="pill">Status pesanan: {order.order_status}</span></div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
                  <button className="btn secondary" onClick={() => setSelected(isOpen ? null : order.order_code)}>{isOpen ? "Tutup detail" : "Lihat detail"}</button>
                  {chatUrl && <a className="btn secondary" href={chatUrl} target="_blank" rel="noreferrer">Chat WhatsApp</a>}
                  {order.payment_status !== "paid" && order.order_status !== "cancelled" && (
                    <button className="btn" disabled={busy !== null} onClick={() => updateOrder(order, { payment_status: "paid" })}>{busy === `${order.id}-paid` ? "Menyimpan…" : "Tandai Dibayar"}</button>
                  )}
                  {order.order_status !== "completed" && order.order_status !== "cancelled" && (
                    <button className="btn" disabled={busy !== null} onClick={() => updateOrder(order, { order_status: "completed" })}>{busy === `${order.id}-completed` ? "Menyimpan…" : "Tandai Selesai"}</button>
                  )}
                  {order.order_status !== "cancelled" && order.order_status !== "completed" && (
                    <button className="btn secondary" disabled={busy !== null} onClick={() => updateOrder(order, { order_status: "cancelled" }, `Batalkan pesanan ${order.order_code}? Pesanan yang dibatalkan tidak bisa dikembalikan.`)}>{busy === `${order.id}-cancelled` ? "Menyimpan…" : "Batalkan"}</button>
                  )}
                </div>
                {isOpen && (
                  <div style={{ marginTop: 16, borderTop: "1px solid #eee", paddingTop: 12, fontSize: 14 }}>
                    <p style={{ margin: "0 0 6px" }}><strong>Email:</strong> {order.customer_email}</p>
                    <p style={{ margin: "0 0 6px" }}><strong>WhatsApp:</strong> {order.whatsapp}</p>
                    <p style={{ margin: "0 0 6px" }}><strong>Total:</strong> {formatRp(order.total_amount)}</p>
                    <p style={{ margin: "0 0 6px" }}><strong>Status pembayaran:</strong> {order.payment_status}</p>
                    <p style={{ margin: 0 }}><strong>Status pesanan:</strong> {order.order_status}</p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
