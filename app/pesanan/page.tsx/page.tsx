import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import Link from "next/link";
import Header from "@/components/Header";
import { supabase } from "@/lib/supabase";
import type { Order } from "@/lib/types";
// Pesanan pembeli yang login: hanya pesanan dengan email akunnya.
// Belum login -> diarahkan ke /login?next=/pesanan.
export const dynamic = "force-dynamic";
const STATUS_LABEL: Record<string, string> = {
  pending_payment: "Menunggu Pembayaran",
  paid: "Dibayar",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};
export default async function PesananPage() {
  const cookieStore = await cookies();
  const sb = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (all) => {
          try {
            all.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {}
        },
      },
    }
  );
  const { data: { user } } = await sb.auth.getUser();
  if (!user || !user.email) redirect("/login?next=/pesanan");
  const { data } = await supabase
    .from("orders")
    .select("*")
    .eq("customer_email", user.email)
    .order("created_at", { ascending: false });
  const orders = (data ?? []) as Order[];
  return (
    <>
      <Header />
      <main style={{ maxWidth: 720, margin: "0 auto", padding: "1.5rem 1rem 2rem" }}>
        <h1 style={{ marginTop: 0 }}>Pesanan Saya 📦</h1>
        <p style={{ color: "#9a6b80" }}>Pesanan di akun {user.email}.</p>
        {orders.length === 0 ? (
          <div className="card">
            <p>Belum ada pesanan. Yuk mulai belanja! ♡</p>
            <Link href="/#products" className="btn">Lihat Produk</Link>
          </div>
        ) : (
          <div style={{ display: "grid", gap: "0.75rem" }}>
            {orders.map((o) => (
              <div key={o.id} className="card">
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                  <strong>{o.code}</strong>
                  <span>{STATUS_LABEL[o.status] ?? o.status}</span>
                </div>
                <p style={{ margin: "0.5rem 0" }}>{o.product_name} × {o.qty}</p>
                <p style={{ margin: "0.5rem 0", fontWeight: 800 }}>Rp{o.total.toLocaleString("id-ID")}</p>
                <p style={{ margin: "0.5rem 0", fontSize: "0.85rem", color: "#9a6b80" }}>{new Date(o.created_at).toLocaleString("id-ID")}</p>
                <Link href={`/orders/${o.code}`} className="btn">Lihat Detail</Link>
              </div>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
