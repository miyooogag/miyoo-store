// Pesanan Saya — untuk pembeli LOGIN (via sesi) maupun TAMU (guest_id).
// Data diambil dari /api/orders?mine=1 (service-role, difilter server).
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { authedFetch } from "@/lib/auth-fetch";
import { getGuestId } from "@/lib/guest";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { orderStatusLabel } from "@/lib/status";

type BuyerOrder = {
  id: string;
  order_code: string;
  total_amount: number;
  order_status: string;
  payment_status: string;
  created_at: string;
  order_items: { product_name: string; quantity: number }[];
};

export default function PesananPage() {
  const [orders, setOrders] = useState<BuyerOrder[]>([]);
  const [email, setEmail] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    async function load() {
      setError("");
      try {
        const { data } = await supabaseBrowser.auth.getUser();
        setEmail(data.user?.email ?? null);
        const res = await authedFetch(`/api/orders?mine=1&guest_id=${encodeURIComponent(getGuestId())}`);
        const body = await res.json().catch(() => null);
        if (res.ok && Array.isArray(body?.orders)) setOrders(body.orders);
        else if (!res.ok) setError("Gagal memuat pesanan. Coba lagi ya.");
      } catch {
        setError("Gagal memuat pesanan. Periksa koneksi lalu coba lagi.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);
  return (
    <>
      <Header />
      <main style={{ maxWidth: 720, margin: "0 auto", padding: "1.5rem 1rem 2rem" }}>
        <h1 style={{ marginTop: 0 }}>Pesanan Saya 📦</h1>
        <p style={{ color: "#9a6b80" }}>
          {email ? `Pesanan di akun ${email}.` : "Pesanan sebagai tamu di perangkat ini. Masuk akun supaya tersimpan permanen."}
        </p>
        {!email ? (
          <p><Link href="/login?next=/pesanan" className="btn">Masuk / Daftar</Link></p>
        ) : null}
        {loading ? (
          <p>Memuat pesanan…</p>
        ) : error ? (
          <div className="card">
            <p>{error}</p>
            <button type="button" className="btn" onClick={() => window.location.reload()}>Coba lagi</button>
          </div>
        ) : orders.length === 0 ? (
          <div className="card">
            <p>Belum ada pesanan. Yuk mulai belanja! ♡</p>
            <Link href="/#products" className="btn">Lihat Produk</Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {orders.map((o) => (
              <Link key={o.id} href={`/orders/${o.order_code}`} className="card" style={{ display: "block", textDecoration: "none", color: "inherit" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                  <strong>{o.order_code}</strong>
                  <span>{orderStatusLabel(o.order_status)}</span>
                </div>
                <p style={{ margin: "0.5rem 0" }}>{o.order_items.map((i) => `${i.product_name} × ${i.quantity}`).join(", ")}</p>
                <p style={{ margin: "0.5rem 0", fontWeight: 800 }}>Rp {Number(o.total_amount).toLocaleString("id-ID")}</p>
                <p style={{ margin: "0.5rem 0", fontSize: "0.85rem", color: "#9a6b80" }}>{new Date(o.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
