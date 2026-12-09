// Hero pixel: latar toko Jepang pixel-art + maskot cutout transparan,
// kicker + H1 + tombol katalog, slider 3 banner, strip 3 kolom layanan,
// dan banner status toko buka.
"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import VerifiedBadge from "@/components/VerifiedBadge";
import { MASCOT_CUTOUT, STORE_BG } from "@/lib/site";

const BANNERS = [
  { title: "Produk digital pilihan", text: "AI Tools, Editing, Desain & lainnya — langsung dipakai setelah pembayaran terverifikasi.", cta: "Lihat katalog", href: "/#products" },
  { title: "Bayar manual, aman", text: "Transfer bank atau QRIS. Upload bukti, owner verifikasi, produk dikirim manual.", cta: "Cara belanja", href: "/#cara-belanja" },
  { title: "Ada yang ditanyakan?", text: "Chat owner langsung di dalam aplikasi — bisa kirim foto juga.", cta: "Buka chat", href: "/chat" },
];

type Profile = { name: string; email: string; avatar: string | null };
export default function GameHero() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [banner, setBanner] = useState(0);
  useEffect(() => {
    supabaseBrowser.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) return;
      setProfile({
        name: (user.user_metadata?.display_name as string) || user.email?.split("@")[0] || "Pembeli",
        email: user.email ?? "",
        avatar: (user.user_metadata?.avatar_url as string) || null,
      });
    });
    const t = window.setInterval(() => setBanner((b) => (b + 1) % BANNERS.length), 5000);
    return () => window.clearInterval(t);
  }, []);
  const b = BANNERS[banner];
  return (
    <section aria-label="MIYOO STORE">
      <div className="pixel-hero">
        <img src={STORE_BG} alt="" aria-hidden className="pixel-hero-bg" />
        <div className="pixel-hero-overlay" aria-hidden />
        <div className="pixel-hero-content">
          <div className="pixel-hero-text">
            <span className="pixel-kicker">TOKO DIGITAL KECIL &amp; HANGAT<VerifiedBadge size={14} /></span>
            <h1>Temukan hal kecil yang bikin harimu lebih seru.</h1>
            <p>Produk digital pilihan owner, dibayar manual dan dikirim langsung setelah terverifikasi. Tanpa ribet, tanpa antre.</p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link href="/#products" className="btn btn-red">Jelajahi katalog →</Link>
              <Link href="/chat" className="btn btn-cream">💬 Chat owner</Link>
            </div>
            {profile ? (
              <p className="pixel-hero-hello" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                {profile.avatar ? (
                  <img src={profile.avatar} alt="" style={{ width: 32, height: 32, borderRadius: 9999, objectFit: "cover", border: "2px solid #fff" }} />
                ) : null}
                <span>Halo, <strong>{profile.name}</strong> ♡ — pesananmu tersimpan di akun {profile.email}.</span>
              </p>
            ) : (
              <p className="pixel-hero-hello">Halo, Tamu ♡ — <Link href="/login">masuk</Link> supaya pesananmu tersimpan di akunmu. Cukup login sekali, sesi tersimpan di perangkatmu.</p>
            )}
          </div>
          <img src={MASCOT_CUTOUT} alt="Maskot MIYOO STORE — gadis pirang berkacamata membawa keranjang roti" className="pixel-hero-mascot" />
        </div>
        <div className="pixel-banner" role="region" aria-label="Info toko">
          <div className="pixel-banner-slide" key={banner}>
            <strong>{b.title}</strong>
            <span>{b.text}</span>
            <Link href={b.href}>{b.cta} →</Link>
          </div>
          <div className="pixel-banner-dots" aria-hidden>
            {BANNERS.map((_, i) => (
              <button key={i} type="button" className={i === banner ? "active" : ""} onClick={() => setBanner(i)} aria-label={`Banner ${i + 1}`} />
            ))}
          </div>
        </div>
      </div>
      <p className="shop-open-banner">🟢 Toko buka — pembayaran &amp; pengiriman diproses manual oleh owner.</p>
      <div className="service-strips" id="cara-belanja">
        <div className="service-strip"><span aria-hidden>💳</span><div><strong>Pembayaran manual</strong><p>Transfer bank / QRIS, lalu upload bukti di halaman pesanan.</p></div></div>
        <div className="service-strip"><span aria-hidden>📦</span><div><strong>Pengiriman manual</strong><p>Produk digital dikirim owner setelah pembayaran terverifikasi.</p></div></div>
        <div className="service-strip"><span aria-hidden>💬</span><div><strong>Dukungan pelanggan</strong><p>Chat di dalam aplikasi — tanya produk atau pesanan kapan saja.</p></div></div>
      </div>
    </section>
  );
}
