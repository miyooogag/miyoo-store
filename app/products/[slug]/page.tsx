import Header from "@/components/Header";
import AddToCartButton from "@/components/AddToCartButton";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";

// Selalu baca dari DB saat request (bukan prerender saat build).
export const dynamic = "force-dynamic";

export default async function ProductDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data: p } = await supabase.from("products").select("*").eq("slug", slug).eq("is_published", true).single();
  if (!p) notFound();
  return (
    <>
      <Header />
      <main className="container" style={{ padding: "42px 0" }}>
        <div className="card" style={{ padding: 24, display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 28 }}>
          <div style={{ background: "#FAE9EC", borderRadius: 18, minHeight: 300, display: "grid", placeItems: "center", overflow: "hidden" }}>
            {p.image_url ? (
              <img src={p.image_url} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <span style={{ fontSize: 100 }}>🎀</span>
            )}
          </div>
          <div>
            <span className="pill">{p.category ?? "DIGITAL PRODUCT"}</span>
            <h1 style={{ fontSize: 32 }}>{p.name}</h1>
            <h2 style={{ color: "#C23747" }}>Rp {Number(p.price).toLocaleString("id-ID")}</h2>
            <p style={{ lineHeight: 1.8, whiteSpace: "pre-wrap" }}>{p.description || "Deskripsi produk belum ditambahkan."}</p>
            <p style={{ fontSize: 13, color: "#987f87" }}>Produk digital. Tidak memerlukan pengiriman fisik — dikirim manual oleh owner setelah pembayaran terverifikasi.</p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <a className="btn" href={`/checkout?product=${p.id}`}>Beli sekarang ♡</a>
              <AddToCartButton id={p.id} slug={p.slug} name={p.name} price={Number(p.price)} image_url={p.image_url} />
            </div>
            <Link href={`/chat?product=${p.slug}`} className="btn secondary" style={{ marginTop: 10 }}>💬 Tanya owner tentang produk ini</Link>
          </div>
        </div>
      </main>
    </>
  );
}
