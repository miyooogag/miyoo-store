// Navigasi bawah HP — 5 tombol: Beranda, Katalog, Keranjang, Pesanan, Chat.
// Badge keranjang + badge notifikasi belum dibaca (dari hook yang sama
// dengan lonceng header, supaya angkanya konsisten).
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cartCount, CART_EVENT } from "@/lib/cart";
import { useNotifications } from "@/components/NotificationBell";

const ITEMS = [
  { href: "/", label: "Beranda", icon: "🏠", active: (p: string) => p === "/" },
  { href: "/#products", label: "Katalog", icon: "🛍️", active: (p: string) => p.startsWith("/products") },
  { href: "/cart", label: "Keranjang", icon: "🧺", active: (p: string) => p.startsWith("/cart") || p.startsWith("/checkout") },
  { href: "/pesanan", label: "Pesanan", icon: "📦", active: (p: string) => p.startsWith("/pesanan") || p.startsWith("/orders") },
  { href: "/chat", label: "Chat", icon: "💬", active: (p: string) => p.startsWith("/chat") },
];
export default function BottomNav() {
  const pathname = usePathname() ?? "/";
  const [count, setCount] = useState(0);
  const { unreadCount } = useNotifications();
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
  return (
    <nav className="bottom-nav" aria-label="Navigasi utama">
      <div className="bottom-nav-inner">
        {ITEMS.map((item) => (
          <Link key={item.href} href={item.href} className={`bottom-nav-item${item.active(pathname) ? " active" : ""}`}>
            <span className="bottom-nav-icon" aria-hidden>{item.icon}</span>
            {item.label === "Keranjang" && count > 0 ? <span className="bottom-nav-badge">{count}</span> : null}
            {item.label === "Chat" && unreadCount > 0 ? <span className="bottom-nav-badge">{unreadCount > 9 ? "9+" : unreadCount}</span> : null}
            <span>{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
