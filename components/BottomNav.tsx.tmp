"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { cartCount, CART_EVENT } from "@/lib/cart";
// Navigasi bawah toko — HANYA 5 menu yang perlu: Beranda, Produk,
// Keranjang, Pesanan, Owner. Tanpa Story, Gacha, dan sejenisnya.
const ITEMS = [
  { href: "/", label: "Beranda", icon: "🏠", active: (p: string) => p === "/" },
  { href: "/#products", label: "Produk", icon: "🛍️", active: (p: string) => p.startsWith("/products") },
  { href: "/cart", label: "Keranjang", icon: "🧺", active: (p: string) => p.startsWith("/cart") || p.startsWith("/checkout") },
  { href: "/pesanan", label: "Pesanan", icon: "📦", active: (p: string) => p.startsWith("/pesanan") || p.startsWith("/orders") },
  { href: "/owner", label: "Owner", icon: "👑", active: (p: string) => p.startsWith("/owner") },
];
export default function BottomNav() {
  const pathname = usePathname() ?? "/";
  const [count, setCount] = useState(0);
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
            {item.label === "Keranjang" && count > 0 ? (
              <span className="bottom-nav-badge">{count}</span>
            ) : null}
            <span>{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
