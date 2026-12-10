// Hero pixel: latar toko Jepang pixel-art,
// kicker + H1 + tombol katalog, slider 3 banner, strip 3 kolom layanan,
// dan banner status toko buka.
"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import VerifiedBadge from "@/components/VerifiedBadge";
import MascotPria from "@/components/MascotPria";
import { STORE_BG } from "@/lib/site";

const BANNERS = [
  { title: "Produk digital pilihan", text: "AI Tools, Editing, Desain & lainnya — langsung dipakai setelah pembayaran terverifikasi.", cta: "Lihat katalog", href: "/#products" },
  { title: "Bayar manual, aman", text: "Bayar via DANA. Upload bukti, owner verifikasi, produk dikirim manual.", cta: "Cara belanja", href: "/#cara-belanja" },
  { title: "Ada yang ditanyakan?", text: "Chat owner langsung di dalam aplikasi — bisa kirim foto juga.", cta: "Buka chat", href: "/chat" },
];

// Judul hero (H1) ganti-ganti otomatis tiap 6 detik — 30 tagline.
const TAGLINES = [
  "Temukan hal kecil yang bikin harimu lebih seru.",
  "Hal kecil, harga kecil, harimu jadi lebih seru.",
  "Satu akun premium, harimu langsung beda.",
  "Belanja digital gampang, tanpa ribet, tanpa antre.",
  "Akun premium murah, harimu makin seru.",
  "Temukan produk digital yang kamu cari, di satu tempat.",
  "Hal kecil yang bikin harimu lebih berwarna.",
  "Dari Disney sampai CapCut, semua ada di sini.",
  "Satu klik, akun premium langsung jadi milikmu.",
  "Hari biasa jadi luar biasa, mulai dari hal kecil.",
  "Produk digital pilihan, harga ramah kantong.",
  "Nonton, edit, desain — semua makin seru.",
  "Temukan keseruan baru di setiap hal kecil.",
  "Akun sharing murah, serunya tetap maksimal.",
  "Belanja santai, owner yang urus semuanya.",
  "Hal kecil hari ini, cerita seru esok hari.",
  "Satu toko, semua kebutuhan digitalmu.",
  "Mulai harimu dengan hal kecil yang bikin senyum.",
  "Premium nggak harus mahal, buktinya di sini.",
  "Cari akun premium? Kamu datang ke tempat yang tepat.",
  "Hal kecil, dampak besar buat harimu.",
  "Streaming, editing, sampai desain — semua bisa.",
  "Toko kecil yang hangat, untuk harimu yang seru.",
  "Satu pesanan, sejuta keseruan.",
  "Temukan hal kecil yang bikin hidupmu makin seru.",
  "Dari hal kecil, lahir hari yang luar biasa.",
  "Belanja digital aman, manual, dan terpercaya.",
  "Harga kecil, seru yang kamu dapat besar.",
  "Hal kecil yang bikin harimu nggak biasa-biasa aja.",
  "Yuk, temukan keseruanmu hari ini.",
];

type Profile = { name: string; email: string; avatar: string | null };
export default function GameHero() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [banner, setBanner] = useState(0);
  const [tagline, setTagline] = useState(TAGLINES[0]);
  const [typedTagline, setTypedTagline] = useState("");
  const [tagPopTick, setTagPopTick] = useState(0);
  const taglineIdx = useRef(0);
  const tagRotateTimer = useRef<number | null>(null);
  const tagTypeTimer = useRef<number | null>(null);

  // Pilih tagline berikutnya (acak, tidak mengulang yang sama dua kali berturut-turut).
  const pickNextTagline = useCallback(() => {
    let next = taglineIdx.current;
    while (next === taglineIdx.current) next = Math.floor(Math.random() * TAGLINES.length);
    taglineIdx.current = next;
    setTagline(TAGLINES[next]);
  }, []);

  // Tagline ganti otomatis tiap 6 detik.
  useEffect(() => {
    tagRotateTimer.current = window.setInterval(pickNextTagline, 6000);
    return () => {
      if (tagRotateTimer.current) window.clearInterval(tagRotateTimer.current);
      if (tagTypeTimer.current) window.clearInterval(tagTypeTimer.current);
    };
  }, [pickNextTagline]);

  // Efek ketik: tagline muncul huruf per huruf, lalu judul nge-pop.
  useEffect(() => {
    setTypedTagline("");
    if (tagTypeTimer.current) window.clearInterval(tagTypeTimer.current);
    let i = 0;
    tagTypeTimer.current = window.setInterval(() => {
      i += 1;
      setTypedTagline(tagline.slice(0, i));
      if (i >= tagline.length) {
        if (tagTypeTimer.current) window.clearInterval(tagTypeTimer.current);
        setTagPopTick((t) => t + 1);
      }
    }, 20);
    return () => {
      if (tagTypeTimer.current) window.clearInterval(tagTypeTimer.current);
    };
  }, [tagline]);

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
            <h1 key={tagPopTick} className="pixel-hero-h1-rotating">
              {typedTagline}
              {typedTagline.length < tagline.length ? <span className="mascot-pria-caret" aria-hidden /> : null}
            </h1>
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
          <MascotPria />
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
        <div className="service-strip"><span aria-hidden>💳</span><div><strong>Pembayaran manual</strong><p>Bayar via DANA, lalu upload bukti di halaman pesanan.</p></div></div>
        <div className="service-strip"><span aria-hidden>📦</span><div><strong>Pengiriman manual</strong><p>Produk digital dikirim owner setelah pembayaran terverifikasi.</p></div></div>
        <div className="service-strip"><span aria-hidden>💬</span><div><strong>Dukungan pelanggan</strong><p>Chat di dalam aplikasi — tanya produk atau pesanan kapan saja.</p></div></div>
      </div>
    </section>
  );
}
