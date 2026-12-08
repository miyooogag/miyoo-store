import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import Link from "next/link";
import Header from "@/components/Header";

// Pesanan pembeli yang login: hanya pesanan dengan email akunnya.
// Belum login -> diarahkan ke /login?next=/pesanan.
export const dynamic = "force-dynamic";

type BuyerOrder = {
  id: string;
  order_code: string;
  total_amount: number;
  order_status: string;
  payment_status: string;
  created_at: string;
  order_items: { product_name: string; quantity: number }[];
};

function labelStatus(o: BuyerOrder): string {
  if (o.order_status === "completed") return "Selesai";
  if (o.order_status === "cancelled") return "Dibatalkan";
  if (o.order_status === "paid" || o.payment_status === "paid") return "Dibayar";
  return "Menunggu Pembayaran";
}

export default async function PesananPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet: { name: string; value: string; options: CookieOptions }[]) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {}
        },
      },
    }
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !user.email) redirect("/login?next=/pesanan");
  const { data } = await supabase
    .from("orders")
    .select("id,order_code,total_amount,order_status,payment_status,created_at,order_items(product_name,quantity)")
    .eq("customer_email", user.email)
    .order("created_at", { ascending: false });
  const orders = (data ?? []) as BuyerOrder[];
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
              <Link key={o.id} href={`/orders/${o.order_code}`} className="card" style={{ display: "block", textDecoration: "none", color: "inherit" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                  <strong>{o.order_code}</strong>
                  <span>{labelStatus(o)}</span>
                </div>
                <p style={{ margin: "0.5rem 0" }}>{o.order_items.map((i) => `${i.product_name} × ${i.quantity}`).join(", ")}</p>
                <p style={{ margin: "0.5rem 0", fontWeight: 800 }}>Rp{o.total_amount.toLocaleString("id-ID")}</p>
                <p style={{ margin: "0.5rem 0", fontSize: "0.85rem", color: "#9a6b80" }}>{new Date(o.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
