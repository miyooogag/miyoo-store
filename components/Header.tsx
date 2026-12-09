// Header sticky coklat gelap: logo, pencarian, nav, lonceng, keranjang.
// Pencarian mengirim ke beranda (?q=...) dan katalog di sana menyaringnya.
"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import NotificationBell from "@/components/NotificationBell";
import VerifiedBadge from "@/components/VerifiedBadge";
import { cartCount, CART_EVENT } from "@/lib/cart";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { useEffect } from "react";

type HeaderProfile = { name: string; avatar: string | null };

function HeaderInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [count, setCount] = useState(0);
  const [profile, setProfile] = useState<HeaderProfile | null>(null);
  useEffect(() => {
    const refresh = () => setCount(cartCount());
    refresh();
    window.addEventListener(CART_EVENT, refresh);
    return () => window.removeEventListener(CART_EVENT, refresh);
  }, []);
  useEffect(() => {
    async function loadProfile() {
      const { data } = await supabaseBrowser.auth.getUser();
      const user = data.user;
      if (!user) { setProfile(null); return; }
      setProfile({
        name: (user.user_metadata?.display_name as string) || user.email?.split("@")[0] || "Pembeli",
        avatar: (user.user_metadata?.avatar_url as string) || null,
      });
    }
    void loadProfile();
    const { data: listener } = supabaseBrowser.auth.onAuthStateChange(() => { void loadProfile(); });
    return () => { listener.subscription.unsubscribe(); };
  }, []);
  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="site-logo">
          <span className="site-logo-mark" aria-hidden>🐰</span>
          <span>
            <span className="site-logo-name">MIYOO STORE<VerifiedBadge size={15} /></span>
            <span className="site-logo-sub">Digital little shop</span>
          </span>
        </Link>
        <form
          className="site-search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            router.push(q.trim() ? `/?q=${encodeURIComponent(q.trim())}` : "/");
          }}
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari produk digital…"
            aria-label="Cari produk"
          />
          <button type="submit" aria-label="Cari">🔍</button>
        </form>
        <nav className="site-nav" aria-label="Navigasi utama">
          <Link href="/">Beranda</Link>
          <Link href="/#products">Katalog</Link>
          <Link href="/cart">Keranjang{count > 0 ? <span className="nav-badge">{count}</span> : null}</Link>
          <Link href="/pesanan">Pesanan</Link>
          <Link href="/chat">Chat</Link>
          {profile ? (
            <Link href="/profil" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              {profile.avatar ? (
                <img src={profile.avatar} alt="" style={{ width: 28, height: 28, borderRadius: 9999, objectFit: "cover", border: "2px solid #f7afcb" }} />
              ) : (
                <span aria-hidden style={{ width: 28, height: 28, borderRadius: 9999, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, color: "#fff", background: "#e77aa8", fontSize: 14 }}>{profile.name.slice(0, 1).toUpperCase()}</span>
              )}
              <span style={{ maxWidth: 90, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{profile.name}</span>
            </Link>
          ) : (
            <Link href="/login">Masuk</Link>
          )}
          <NotificationBell />
        </nav>
      </div>
    </header>
  );
}

export default function Header() {
  return (
    <Suspense>
      <HeaderInner />
    </Suspense>
  );
}
