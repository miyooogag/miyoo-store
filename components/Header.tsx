// Header sticky coklat gelap: logo, pencarian, nav, lonceng, keranjang.
// Pencarian mengirim ke beranda (?q=...) dan katalog di sana menyaringnya.
"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import NotificationBell from "@/components/NotificationBell";
import { cartCount, CART_EVENT } from "@/lib/cart";
import { useEffect } from "react";

function HeaderInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") ?? "");
  const [count, setCount] = useState(0);
  useEffect(() => {
    const refresh = () => setCount(cartCount());
    refresh();
    window.addEventListener(CART_EVENT, refresh);
    return () => window.removeEventListener(CART_EVENT, refresh);
  }, []);
  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link href="/" className="site-logo">
          <span className="site-logo-mark" aria-hidden>🐰</span>
          <span>
            <span className="site-logo-name">MIYOO STORE</span>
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
          <Link href="/profil">Akun</Link>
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
