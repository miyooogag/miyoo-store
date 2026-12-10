// Daftar pesanan owner: verifikasi bukti pembayaran (setujui/tolak),
// tandai pengiriman digital manual (selesai), batalkan. Bukti pembayaran
// ditampilkan lewat signed URL (bucket privat). Chat pembeli lewat inbox
// chat di dashboard — TIDAK ada lagi tautan WhatsApp.
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import CompletionCelebration from "@/components/CompletionCelebration";
import { authedFetch } from "@/lib/auth-fetch";
import { formatRp, formatDate, orderStatusLabel, paymentStatusLabel } from "@/lib/status";

type OrderItem = { product_name: string; product_display_name?: string; product_slug?: string | null; quantity: number; unit_price: number; line_total: number };
type Order = { id: string; order_code: string; customer_name: string; customer_email: string; whatsapp: string | null; total_amount: number; payment_method: string; payment_status: string; order_status: string; payment_proof_path: string | null; buyer_completed: boolean; owner_completed: boolean; created_at: string; items: OrderItem[] };

function paymentLabel(m: string) { return m === "dana" ? "DANA" : m === "qris" ? "QRIS" : m === "bank_transfer" ? "Transfer Bank" : m; }

export default function OwnerOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [proofUrl, setProofUrl] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [celebrateKey, setCelebrateKey] = useState(0);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const res = await authedFetch("/api/owner/orders");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memuat pesanan");
      setOrders(data.orders || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat pesanan");
    } finally {
      setLoading(false);
    }
  }
  async function loadProof(order: Order) {
    if (!order.payment_proof_path || proofUrl[order.id]) return;
    try {
      const res = await authedFetch(`/api/owner/proof?path=${encodeURIComponent(order.payment_proof_path)}`);
      const data = await res.json().catch(() => null);
      if (res.ok && data?.url) setProofUrl((prev) => ({ ...prev, [order.id]: data.url }));
    } catch {}
  }
  async function updateOrder(order: Order, patch: { payment_status?: string; order_status?: string }, confirmMessage?: string) {
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    setNotice("");
    setBusy(`${order.id}-${patch.order_status ?? patch.payment_status}`);
    try {
      const res = await authedFetch("/api/owner/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order.id, code: order.order_code, ...patch }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Gagal memperbarui status pesanan.");
      setNotice("Status pesanan diperbarui.");
      if (patch.order_status === "completed") setCelebrateKey((k) => k + 1);
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Gagal memperbarui status pesanan.");
    } finally {
      setBusy(null);
    }
  }
  // Selesai dua arah: owner menekan Selesai di sini; pesanan baru berstatus
  // Selesai setelah pembeli juga menekan Selesai di halaman pesanannya.
  async function completeOrder(order: Order) {
    if (!window.confirm(`Kamu setuju pesanan ${order.order_code} selesai? Pesanan baru berstatus Selesai setelah pembeli juga menekan Selesai.`)) return;
    setNotice("");
    setBusy(`${order.id}-completed`);
    try {
      const res = await authedFetch(`/api/orders/${order.order_code}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Gagal menandai selesai.");
      if (data?.order_status === "completed") {
        setNotice("Pesanan selesai — pembeli dan owner sudah sama-sama setuju.");
        setCelebrateKey((k) => k + 1);
      } else {
        setNotice("Kamu sudah menekan Selesai. Menunggu pembeli menekan Selesai juga.");
      }
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Gagal menandai selesai.");
    } finally {
      setBusy(null);
    }
  }
  // Hapus riwayat pesanan (owner saja, permanen): pesanan + item +
  // pembayaran + hadiah terkait + file bukti bayar ikut terhapus.
  async function deleteOrder(order: Order) {
    if (!window.confirm(`Hapus riwayat pesanan ${order.order_code}? Pesanan, item, pembayaran, dan hadiah terkait akan dihapus permanen dan tidak bisa dikembalikan.`)) return;
    setNotice("");
    setBusy(`${order.id}-delete`);
    try {
      const res = await authedFetch("/api/owner/orders", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: order.id, code: order.order_code }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Gagal menghapus pesanan.");
      setNotice(`Riwayat pesanan ${order.order_code} sudah dihapus.`);
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Gagal menghapus pesanan.");
    } finally {
      setBusy(null);
    }
  }
  useEffect(() => { void load(); }, []);

  return (
    <section id="owner-pesanan" style={{ marginTop: 32 }}>
      <CompletionCelebration trigger={celebrateKey} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div><h2 style={{ margin: "0 0 4px" }}>Pesanan</h2><p style={{ margin: 0 }}>Daftar semua pesanan dari toko, diurutkan dari yang terbaru.</p></div>
        <button className="btn secondary" onClick={() => void load()} disabled={loading}>Muat ulang</button>
      </div>
      {notice ? <p role="status" style={{ marginTop: 12 }}>{notice}</p> : null}
      {loading ? <p style={{ marginTop: 16 }}>Memuat pesanan…</p> : null}
      {!loading && error ? <p style={{ marginTop: 16, color: "#DC2626" }}>Gagal memuat pesanan: {error}</p> : null}
      {!loading && !error && orders.length === 0 ? (
        <div className="card" style={{ padding: 24, marginTop: 16, textAlign: "center" }}>
          <h3 style={{ margin: "0 0 8px" }}>Belum ada pesanan</h3>
          <p style={{ margin: 0 }}>Pesanan yang dibuat pembeli di toko akan tampil di sini.</p>
        </div>
      ) : null}
      {!loading && !error && orders.length > 0 ? (
        <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
          {orders.map((order) => {
            const isOpen = selected === order.order_code;
            const needsVerify = order.payment_status === "waiting_verification";
            return (
              <article key={order.id} className="card" style={{ padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <div><strong>{order.order_code}</strong><div style={{ fontSize: 13, opacity: 0.8 }}>{formatDate(order.created_at)}</div></div>
                  <div style={{ textAlign: "right" }}><div style={{ fontWeight: 700 }}>{formatRp(order.total_amount)}</div><div style={{ fontSize: 13, opacity: 0.8 }}>{order.items.length} item</div></div>
                </div>
                <p style={{ margin: "12px 0 0" }}><strong>{order.customer_name}</strong> · {order.customer_email}<br />{order.whatsapp ?? "-"}</p>
                <ul style={{ margin: "12px 0 0", paddingLeft: 18 }}>{order.items.map((item, idx) => (<li key={idx}>{item.product_display_name || item.product_name} × {item.quantity} — {formatRp(item.line_total)}</li>))}</ul>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                  <span className="pill">Pembayaran: {paymentLabel(order.payment_method)}</span>
                  <span className="pill">Status pembayaran: {paymentStatusLabel(order.payment_status)}</span>
                  <span className="pill">Status pesanan: {orderStatusLabel(order.order_status)}</span>
                </div>
                {needsVerify ? <p style={{ background: "#FEF9C3", border: "2px solid #D97706", borderRadius: 12, padding: "10px 12px" }}>⏳ Bukti pembayaran menunggu verifikasi — lihat bukti di detail, lalu setujui atau tolak.</p> : null}
                {order.payment_proof_path && isOpen ? (
                  <div style={{ marginTop: 12 }}>
                    <strong>Bukti pembayaran:</strong>
                    {proofUrl[order.id] ? (
                      <a href={proofUrl[order.id]} target="_blank" rel="noreferrer"><img src={proofUrl[order.id]} alt="Bukti pembayaran" style={{ display: "block", maxWidth: 320, marginTop: 8, borderRadius: 12, border: "2px solid #E2E8F0" }} /></a>
                    ) : (
                      <button className="btn secondary" style={{ marginLeft: 8 }} onClick={() => void loadProof(order)}>Lihat bukti</button>
                    )}
                  </div>
                ) : null}
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
                  <button className="btn secondary" onClick={() => { setSelected(isOpen ? null : order.order_code); if (!isOpen) void loadProof(order); }}>{isOpen ? "Tutup detail" : "Lihat detail"}</button>
                  <Link className="btn secondary" href="/owner#owner-chat">💬 Chat pembeli</Link>
                  {needsVerify ? (
                    <>
                      <button className="btn" disabled={busy !== null} onClick={() => void updateOrder(order, { payment_status: "paid", order_status: "processing" }, `Setujui bukti pembayaran ${order.order_code}? Pesanan jadi Diproses.`)}>{busy === `${order.id}-processing` ? "Menyimpan…" : "✓ Setujui bukti (Diproses)"}</button>
                      <button className="btn secondary" disabled={busy !== null} onClick={() => void updateOrder(order, { payment_status: "failed", order_status: "rejected" }, `Tolak bukti pembayaran ${order.order_code}?`)}>{busy === `${order.id}-rejected` ? "Menyimpan…" : "✕ Tolak bukti"}</button>
                    </>
                  ) : null}
                  {order.payment_status !== "paid" && !needsVerify && order.order_status !== "cancelled" && order.order_status !== "completed" ? (
                    <button className="btn" disabled={busy !== null} onClick={() => void updateOrder(order, { payment_status: "paid" })}>{busy === `${order.id}-paid` ? "Menyimpan…" : "Tandai Dibayar"}</button>
                  ) : null}
                  {order.order_status === "processing" ? (
                    <>
                      <p style={{ margin: "0 0 8px", fontSize: 13 }}>Konfirmasi Selesai — Owner: {order.owner_completed ? "✓ sudah" : "… belum"} · Pembeli: {order.buyer_completed ? "✓ sudah" : "… belum"}</p>
                      <button className="btn" disabled={busy !== null} onClick={() => void completeOrder(order)}>{busy === `${order.id}-completed` ? "Menyimpan…" : "✅ Selesai"}</button>
                    </>
                  ) : null}
                  {order.order_status !== "cancelled" && order.order_status !== "completed" && order.order_status !== "rejected" ? (
                    <button className="btn secondary" disabled={busy !== null} onClick={() => void updateOrder(order, { order_status: "cancelled" }, `Batalkan pesanan ${order.order_code}? Pesanan yang dibatalkan tidak bisa dikembalikan.`)}>{busy === `${order.id}-cancelled` ? "Menyimpan…" : "Batalkan"}</button>
                  ) : null}
                  <button className="btn secondary" disabled={busy !== null} onClick={() => void deleteOrder(order)}>{busy === `${order.id}-delete` ? "Menghapus…" : "🗑 Hapus riwayat"}</button>
                </div>
                {isOpen ? (
                  <div style={{ marginTop: 16, borderTop: "2px solid #E2E8F0", paddingTop: 12, fontSize: 14 }}>
                    <p style={{ margin: "0 0 6px" }}><strong>Email:</strong> {order.customer_email}</p>
                    <p style={{ margin: "0 0 6px" }}><strong>WhatsApp:</strong> {order.whatsapp ?? "-"}</p>
                    <p style={{ margin: "0 0 6px" }}><strong>Total:</strong> {formatRp(order.total_amount)}</p>
                    <p style={{ margin: "0 0 6px" }}><strong>Status pembayaran:</strong> {paymentStatusLabel(order.payment_status)}</p>
                    <p style={{ margin: 0 }}><strong>Status pesanan:</strong> {orderStatusLabel(order.order_status)}</p>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
