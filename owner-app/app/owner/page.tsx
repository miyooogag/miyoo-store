// Dashboard owner — hanya email owner (cek server-side via cookie sesi
// yang disinkronkan <SessionSync/>; semua API owner juga cek Bearer/cookie).
import { redirect } from "next/navigation";
import { getServerUser, isOwnerEmail } from "@/lib/auth-server";
import { adminSupabase } from "@/lib/supabase";
import { formatRp } from "@/lib/status";
import OwnerProducts from "./products/OwnerProducts";
import OwnerOrders from "./orders/OwnerOrders";
import OwnerInbox from "@/components/OwnerInbox";
import NotificationBell from "@/components/NotificationBell";
import VerifiedBadge from "@/components/VerifiedBadge";
import Link from "next/link";

export const dynamic = "force-dynamic";

function maskAccount(n: string | undefined): string {
  if (!n) return "";
  const digits = n.replace(/\D/g, "");
  if (digits.length <= 4) return "••••";
  return `•••• ${digits.slice(-4)}`;
}

export default async function OwnerPage() {
  const user = await getServerUser();
  if (!user || !isOwnerEmail(user.email)) redirect("/owner/login");
  const db = adminSupabase();
  const { data: orders } = await db.from("orders").select("order_code,customer_name,customer_email,total_amount,payment_status,order_status,created_at");
  const list = (orders ?? []) as { order_code: string; customer_name: string; customer_email: string; total_amount: number; payment_status: string; order_status: string; created_at: string }[];
  const revenue = list.filter((o) => o.payment_status === "paid").reduce((s, o) => s + Number(o.total_amount), 0);
  const countBy = (s: string) => list.filter((o) => o.order_status === s).length;
  const waitingVerify = list.filter((o) => o.payment_status === "waiting_verification").length;
  const customers = new Map<string, { name: string; email: string; orders: number; total: number }>();
  for (const o of list) {
    const cur = customers.get(o.customer_email) ?? { name: o.customer_name, email: o.customer_email, orders: 0, total: 0 };
    cur.orders += 1;
    cur.total += Number(o.total_amount);
    customers.set(o.customer_email, cur);
  }
  const bankConfigured = !!process.env.BANK_NAME && !!process.env.BANK_ACCOUNT_NUMBER && !!process.env.BANK_ACCOUNT_HOLDER;

  return (
    <main className="container" style={{ padding: "35px 0" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <span className="pill">PRIVATE OWNER AREA</span>
          <h1 style={{ margin: "8px 0 4px" }}>Dashboard MIYOO ♡<VerifiedBadge size={20} /></h1>
          <p style={{ margin: 0 }}>Halo, Owner ♡</p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <NotificationBell />
          <Link href="/profil" className="btn secondary">Profil</Link>
          <Link href="https://miyoo-store.vercel.app" target="_blank" rel="noreferrer" className="btn secondary">Lihat toko ↗</Link>
          <form action="/api/owner/logout" method="post"><button className="btn secondary">Logout</button></form>
        </div>
      </div>

      {/* Tombol khusus owner: lompat cepat ke Transaksi / Produk / Chat / Pengaturan */}
      <nav aria-label="Navigasi owner" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 20 }}>
        <a href="#owner-pesanan" className="btn btn-red">🧾 Transaksi</a>
        <a href="#owner-produk" className="btn secondary">📦 Produk</a>
        <a href="#owner-chat" className="btn secondary">💬 Chat pembeli</a>
        <a href="#owner-pelanggan" className="btn secondary">👥 Pelanggan</a>
        <a href="#owner-pengaturan" className="btn secondary">⚙️ Pengaturan</a>
      </nav>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, marginTop: 20 }}>
        <div className="card"><strong style={{ fontSize: 20 }}>{formatRp(revenue)}</strong><p style={{ margin: "4px 0 0", fontSize: 13 }}>Total pemasukan (paid)</p></div>
        <div className="card"><strong style={{ fontSize: 20 }}>{list.length}</strong><p style={{ margin: "4px 0 0", fontSize: 13 }}>Total pesanan</p></div>
        <div className="card"><strong style={{ fontSize: 20 }}>{waitingVerify}</strong><p style={{ margin: "4px 0 0", fontSize: 13 }}>Menunggu verifikasi bukti</p></div>
        <div className="card"><strong style={{ fontSize: 20 }}>{countBy("processing")}</strong><p style={{ margin: "4px 0 0", fontSize: 13 }}>Diproses</p></div>
        <div className="card"><strong style={{ fontSize: 20 }}>{countBy("completed")}</strong><p style={{ margin: "4px 0 0", fontSize: 13 }}>Selesai</p></div>
        <div className="card"><strong style={{ fontSize: 20 }}>{countBy("cancelled") + countBy("rejected")}</strong><p style={{ margin: "4px 0 0", fontSize: 13 }}>Dibatalkan / ditolak</p></div>
      </div>

      <OwnerProducts />
      <OwnerOrders />
      <OwnerInbox />

      <section className="card" id="owner-pelanggan" style={{ marginTop: 20 }}>
        <h2 style={{ marginTop: 0 }}>👥 Pelanggan</h2>
        {customers.size === 0 ? (
          <p>Belum ada pelanggan.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {[...customers.values()].sort((a, b) => b.total - a.total).map((c) => (
              <li key={c.email} style={{ padding: "6px 0" }}>
                <strong>{c.name}</strong> · {c.email} — {c.orders} pesanan · {formatRp(c.total)}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card" id="owner-pengaturan" style={{ marginTop: 20 }}>
        <h2 style={{ marginTop: 0 }}>⚙️ Pengaturan toko</h2>
        <p><strong>Bank transfer:</strong> {bankConfigured ? `dikonfigurasi — ${process.env.BANK_NAME} a.n. ${process.env.BANK_ACCOUNT_HOLDER} (${maskAccount(process.env.BANK_ACCOUNT_NUMBER)})` : "belum dikonfigurasi — isi BANK_NAME, BANK_ACCOUNT_NUMBER, BANK_ACCOUNT_HOLDER di Vercel Environment Variables."}</p>
        <p><strong>QRIS:</strong> belum dikonfigurasi — gateway pembayaran (mis. Midtrans/Xendit) belum dipasang. Jangan tampilkan QR palsu; pembeli diarahkan hubungi owner lewat chat.</p>
        <p><strong>Owner:</strong> akun ini (satu-satunya akun owner; dicek server-side).</p>
        <p style={{ fontSize: 13, color: "#64748B" }}>Nilai rahasia tidak pernah ditampilkan di UI ini — hanya status konfigurasi.</p>
      </section>
    </main>
  );
}
