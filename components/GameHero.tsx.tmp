"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { GAME_REFERENCE_IMAGE, WA_LINK } from "@/lib/site";
// Hero tema game UI: kiri panel buku catatan berisi profil pembeli, tengah
// karakter BESAR dari gambar referensi ASLI (hanya animasi CSS mengambang
// dan berkedip, gambarnya tidak diubah), kanan tombol-tombol bulat seperti
// di gambar referensi. Tulisan besar samar di belakang: MIYOO STORE.
// Di HP urutannya menumpuk: karakter di atas, lalu profil, lalu tombol.
type Profile = { name: string; email: string; avatar: string | null };
export default function GameHero() {
  const [profile, setProfile] = useState<Profile | null>(null);
  useEffect(() => {
    supabaseBrowser.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) return;
      setProfile({
        name:
          (user.user_metadata?.display_name as string) ||
          user.email?.split("@")[0] ||
          "Pembeli",
        email: user.email ?? "",
        avatar: (user.user_metadata?.avatar_url as string) || null,
      });
    });
  }, []);
  return (
    <section className="game-hero" aria-label="MIYOO STORE">
      <div className="game-hero-bgtext" aria-hidden>MIYOO STORE</div>
      <div className="game-hero-grid">
        <aside className="notebook order-2 lg:order-1" aria-label="Profil pembeli">
          {profile ? (
            <>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                {profile.avatar ? (
                  <img src={profile.avatar} alt="Foto profil" style={{ width: 56, height: 56, borderRadius: 9999, objectFit: "cover", border: "3px solid #fff", boxShadow: "0 4px 10px rgba(231,122,168,.4)" }} />
                ) : (
                  <span style={{ width: 56, height: 56, borderRadius: 9999, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.6rem", fontWeight: 900, color: "#fff", background: "#e77aa8", border: "3px solid #fff" }} aria-hidden>{profile.name.slice(0, 1).toUpperCase()}</span>
                )}
                <div>
                  <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 900 }}>{profile.name}</h3>
                  <p style={{ margin: 0, fontSize: "0.8rem", color: "#9a6b80", wordBreak: "break-all" }}>{profile.email}</p>
                </div>
              </div>
              <p style={{ margin: "0.75rem 0 0", fontSize: "0.9rem", color: "#5b3a4a" }}>♡ Level Pembeli — pesananmu tersimpan di akun ini.</p>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.9rem", flexWrap: "wrap" }}>
                <Link href="/profil" className="btn">Atur Profil</Link>
                <Link href="/pesanan" className="btn">Pesanan Saya</Link>
              </div>
            </>
          ) : (
            <>
              <h3 style={{ margin: 0, fontSize: "1.15rem", fontWeight: 900 }}>Halo, Tamu ♡</h3>
              <p style={{ margin: "0.5rem 0 0", fontSize: "0.9rem", color: "#5b3a4a", lineHeight: 1.6 }}>
                Masuk dulu yuk, supaya pesananmu tersimpan di akunmu dan bisa dilihat lagi kapan saja.
              </p>
              <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.9rem", flexWrap: "wrap" }}>
                <Link href="/login" className="btn">Masuk</Link>
                <Link href="/login?mode=daftar" className="btn">Daftar</Link>
              </div>
            </>
          )}
          <p style={{ margin: "0.9rem 0 0", fontSize: "0.8rem", color: "#9a6b80" }}>✦ Little Things, Happy Shopping ♡</p>
        </aside>
        <div className="order-1 lg:order-2">
          <img src={GAME_REFERENCE_IMAGE} alt="Karakter MIYOO STORE menyapa di toko" className="game-character" />
          <p style={{ margin: "0.75rem 0 0", textAlign: "center", fontWeight: 800, color: "#a34a70" }}>
            Halo! Selamat datang di MIYOO STORE ♡
          </p>
        </div>
        <div className="game-hero-rounds order-3" aria-label="Jalan pintas toko">
          <a className="game-round-btn" href={WA_LINK} target="_blank" rel="noreferrer"><span className="game-round-icon" aria-hidden>💬</span>WA</a>
          <Link className="game-round-btn" href="/#products"><span className="game-round-icon" aria-hidden>🛍️</span>Produk</Link>
          <Link className="game-round-btn" href="/cart"><span className="game-round-icon" aria-hidden>🧺</span>Keranjang</Link>
          <Link className="game-round-btn" href="/pesanan"><span className="game-round-icon" aria-hidden>📦</span>Pesanan</Link>
        </div>
      </div>
    </section>
  );
}
