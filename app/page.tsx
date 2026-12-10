// Beranda: hero pixel + katalog nyata dari Supabase (hanya yang diterbitkan).
// Filter kategori + pencarian (?q=) berjalan di klien (komponen Catalog).
import Header from "@/components/Header";
import GameHero from "@/components/GameHero";
import PublicChatTicker from "@/components/PublicChatTicker";
import PremiumTerms from "@/components/PremiumTerms";
import Catalog from "@/components/Catalog";
import TestimonialsSection from "@/components/TestimonialsSection";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { Product } from "@/lib/types";

export const revalidate = 0;

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { data } = await supabase.from("products").select("*").eq("is_published", true).order("created_at", { ascending: false });
  const products = (data || []) as Product[];
  const { data: testimonialData } = await supabase.from("testimonials").select("id,name,rating,message,is_verified,created_at").eq("is_approved", true).order("created_at", { ascending: false }).limit(6);
  const testimonials = (testimonialData || []) as { id: string; name: string; rating: number; message: string; is_verified: boolean; created_at: string }[];
  return (
    <>
      <Header />
      <main>
        <div className="container" style={{ paddingTop: 24 }}>
          <GameHero />
        </div>
        <PremiumTerms />
        <section className="container" style={{ padding: "12px 0 4px" }}>
          <Link href="/giveaway" style={{ display: "block", background: "linear-gradient(135deg, #DE4A5B, #F39C3D)", color: "#fff", textDecoration: "none", borderRadius: 18, padding: "16px 20px", boxShadow: "0 4px 0 rgba(59,35,32,.15)" }}>
            <strong style={{ fontSize: 18 }}>🎁 GIVEAWAY — Canva Invite 1 Bulan (2 pemenang) &amp; Alight Motion Pro 1 Tahun (1 pemenang)!</strong>
            <span style={{ display: "block", fontSize: 14, marginTop: 4, opacity: 0.95 }}>Ikut undian slot machine-nya sekarang, wajib login dulu ya →</span>
          </Link>
        </section>
        <section className="container" style={{ padding: "8px 0 4px" }}>
          <Link href="/chat-publik" style={{ display: "block", background: "linear-gradient(135deg, #6b21a8, #a855f7 55%, #2e1065)", color: "#fff", textDecoration: "none", borderRadius: 18, padding: "16px 20px", boxShadow: "0 4px 0 rgba(59,35,32,.15)" }}>
            <strong style={{ fontSize: 18 }}>💬 Chat Publik Eksklusif — khusus pemilik border berapi!</strong>
            <span style={{ display: "block", fontSize: 14, marginTop: 4, opacity: 0.95 }}>Obrolan lewat gaya banner ungu, cuma buat pemilik border + owner. Belanja 10x lalu klaim bordernya di profil →</span>
          </Link>
        </section>
        <PublicChatTicker />
        <section className="container" style={{ padding: "8px 0 4px" }}>
          <Link href="/nobar" style={{ display: "block", background: "linear-gradient(135deg, #241533, #6b21a8 55%, #DE4A5B)", color: "#fff", textDecoration: "none", borderRadius: 18, padding: "16px 20px", boxShadow: "0 4px 0 rgba(59,35,32,.15)" }}>
            <strong style={{ fontSize: 18 }}>🎬 Nobar Bareng — nonton YouTube bareng di kursi bioskop!</strong>
            <span style={{ display: "block", fontSize: 14, marginTop: 4, opacity: 0.95 }}>Karakter pixel gacha-mu duduk di kursi (kursi owner emas ✨), chat-nya muncul jadi bubble di atas karakter →</span>
          </Link>
        </section>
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
        <TestimonialsSection testimonials={testimonials} />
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
