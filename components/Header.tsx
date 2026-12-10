// Header sticky coklat gelap: logo, pencarian, nav, lonceng, keranjang.
// Pencarian mengirim ke beranda (?q=...) dan katalog di sana menyaringnya.
"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import NotificationBell from "@/components/NotificationBell";
import VerifiedBadge from "@/components/VerifiedBadge";
import BorderAvatar from "@/components/BorderAvatar";
import { cartCount, CART_EVENT } from "@/lib/cart";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { authedFetch } from "@/lib/auth-fetch";
import { useEffect } from "react";

type HeaderProfile = { name: string; avatar: string | null };

function HeaderInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [count, setCount] = useState(0);
  const [profile, setProfile] = useState<HeaderProfile | null>(null);
  const [hasBorder, setHasBorder] = useState(false);
  const [coins, setCoins] = useState<number | null>(null);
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
      if (!user) { setProfile(null); setHasBorder(false); setCoins(null); return; }
      setProfile({
        name: (user.user_metadata?.display_name as string) || user.email?.split("@")[0] || "Pembeli",
        avatar: (user.user_metadata?.avatar_url as string) || null,
      });
      authedFetch("/api/wallet").then((r) => r.json().catch(() => null)).then((w) => {
        if (w && typeof w.balance === "number") setCoins(w.balance);
      }).catch(() => {});
      authedFetch("/api/border").then((r) => r.json().catch(() => null)).then((b) => {
        if (b && typeof b.hasBorder === "boolean") setHasBorder(b.hasBorder);
      }).catch(() => {});
    }
    void loadProfile();
    const { data: listener } = supabaseBrowser.auth.onAuthStateChange(() => { void loadProfile(); });
    return () => { listener.subscription.unsubscribe(); };
  }, []);
  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="site-logo" aria-label="MIYOO STORE — Beranda">
          <img src="/logo-miyoo-store-white.png" alt="MIYOO STORE" className="site-logo-img" />
          <VerifiedBadge size={15} />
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
        {/* Lonceng di luar nav supaya tetap kelihatan di HP (nav atas disembunyikan di HP). */}
        <NotificationBell />
        {profile && coins !== null ? (
          <Link href="/saldo" className="coin-chip" title="Saldo coin — ketuk untuk isi coin">
            🪙 {coins.toLocaleString("id-ID")}
          </Link>
        ) : null}
        <nav className="site-nav" aria-label="Navigasi utama">
          <Link href="/">Beranda</Link>
          <Link href="/#products">Katalog</Link>
          <Link href="/cart">Keranjang{count > 0 ? <span className="nav-badge">{count}</span> : null}</Link>
          <Link href="/pesanan">Pesanan</Link>
          <Link href="/chat">Chat</Link>
          <Link href="/chat-publik">Chat Publik</Link>
          <Link href="/nobar">Nobar</Link>
          {profile ? (
            <Link href="/profil" style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <BorderAvatar src={profile.avatar} name={profile.name} size={28} hasBorder={hasBorder} />
              <span style={{ maxWidth: 90, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{profile.name}</span>
            </Link>
          ) : (
            <Link href="/login">Masuk</Link>
          )}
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
