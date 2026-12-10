// Navigasi bawah HP — 2 halaman tombol, diganti lewat tombol "Lainnya".
// Halaman 1: Beranda, Keranjang, Pesanan, Chat, Lainnya.
// Halaman 2 (tekan Lainnya): Chat Publik, Profil, Giveaway, Testimoni, Kembali.
// Kalau sedang membuka halaman 2, langsung tampil halaman 2.
// (Katalog tidak ada di sini — katalog memang ada di Beranda, jadi
//  tombol Beranda sudah cukup; slotnya dipakai Chat Publik & Profil.)
// Badge keranjang + badge notifikasi belum dibaca (dari hook yang sama
// dengan lonceng header, supaya angkanya konsisten).
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cartCount, CART_EVENT } from "@/lib/cart";
import { useNotifications } from "@/components/NotificationBell";

type NavItem = { href: string; label: string; icon: string; active: (p: string) => boolean };

const PAGE_1: NavItem[] = [
  { href: "/", label: "Beranda", icon: "🏠", active: (p) => p === "/" },
  { href: "/cart", label: "Keranjang", icon: "🧺", active: (p) => p.startsWith("/cart") || p.startsWith("/checkout") },
  { href: "/pesanan", label: "Pesanan", icon: "📦", active: (p) => p.startsWith("/pesanan") || p.startsWith("/orders") },
  { href: "/chat", label: "Chat", icon: "💬", active: (p) => p === "/chat" || p.startsWith("/chat/") },
];

const PAGE_2: NavItem[] = [
  { href: "/chat-publik", label: "Chat Publik", icon: "📣", active: (p) => p.startsWith("/chat-publik") },
  { href: "/profil", label: "Profil", icon: "👤", active: (p) => p.startsWith("/profil") || p.startsWith("/login") },
  { href: "/giveaway", label: "Giveaway", icon: "🎁", active: (p) => p.startsWith("/giveaway") },
  { href: "/testimoni", label: "Testimoni", icon: "⭐", active: (p) => p.startsWith("/testimoni") },
];

function isPage2Route(p: string): boolean {
  return PAGE_2.some((item) => item.active(p));
}

export default function BottomNav() {
  const pathname = usePathname() ?? "/";
  const [count, setCount] = useState(0);
  const { unreadCount } = useNotifications();
  const [page, setPage] = useState<1 | 2>(() => (isPage2Route(pathname) ? 2 : 1));

  useEffect(() => {
    const refresh = () => setCount(cartCount());
    refresh();
    window.addEventListener(CART_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CART_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  // Kalau pindah ke halaman 2 (misalnya lewat banner), tampilkan halaman 2.
  useEffect(() => {
    if (isPage2Route(pathname)) setPage(2);
  }, [pathname]);

  const items = page === 1 ? PAGE_1 : PAGE_2;

  return (
    <nav className="bottom-nav" aria-label="Navigasi utama">
      <div className="bottom-nav-inner">
        {items.map((item) => (
          <Link key={item.href} href={item.href} className={`bottom-nav-item${item.active(pathname) ? " active" : ""}`}>
            <span className="bottom-nav-icon" aria-hidden>{item.icon}</span>
            {item.label === "Keranjang" && count > 0 ? <span className="bottom-nav-badge">{count}</span> : null}
            {item.label === "Chat" && unreadCount > 0 ? <span className="bottom-nav-badge">{unreadCount > 9 ? "9+" : unreadCount}</span> : null}
            <span>{item.label}</span>
          </Link>
        ))}
        <button
          type="button"
          className="bottom-nav-item"
          aria-label={page === 1 ? "Tampilkan menu lainnya" : "Kembali ke menu utama"}
          onClick={() => setPage(page === 1 ? 2 : 1)}
          style={{ background: "none", border: 0, cursor: "pointer", fontFamily: "inherit" }}
        >
          <span className="bottom-nav-icon" aria-hidden>{page === 1 ? "⋯" : "↩"}</span>
          <span>{page === 1 ? "Lainnya" : "Kembali"}</span>
        </button>
      </div>
    </nav>
  );
}
