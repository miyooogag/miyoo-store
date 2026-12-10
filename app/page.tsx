// Beranda: hero pixel + katalog nyata dari Supabase (hanya yang diterbitkan).
// Filter kategori + pencarian (?q=) berjalan di klien (komponen Catalog).
import Header from "@/components/Header";
import GameHero from "@/components/GameHero";
import PremiumTerms from "@/components/PremiumTerms";
import Catalog from "@/components/Catalog";
import { supabase } from "@/lib/supabase";
import type { Product } from "@/lib/types";

export const revalidate = 0;

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { data } = await supabase.from("products").select("*").eq("is_published", true).order("created_at", { ascending: false });
  const products = (data || []) as Product[];
  return (
    <>
      <Header />
      <main>
        <div className="container" style={{ paddingTop: 24 }}>
          <GameHero />
        </div>
        <PremiumTerms />
        <section className="container" id="products" style={{ padding: "32px 0 40px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", marginBottom: 8 }}>
            <div>
              <span className="pill">KATALOG TOKO</span>
              <h2 style={{ fontSize: 30, margin: "9px 0 0" }}>Produk pilihan untukmu ♡</h2>
            </div>
            <span style={{ color: "#987f87", fontSize: 13 }}>{products.length} produk</span>
          </div>
          <Catalog products={products} initialQuery={q ?? ""} />
        </section>
      </main>
      <footer className="site-footer">
        <div className="container">
          <strong>MIYOO STORE</strong> · Digital little shop ♡<br />
          Pembayaran &amp; pengiriman diproses manual oleh owner. Chat owner di dalam aplikasi.
          <br />© {new Date().getFullYear()} MIYOO STORE
        </div>
      </footer>
    </>
  );
}
