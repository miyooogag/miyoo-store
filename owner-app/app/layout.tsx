import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import SessionSync from "@/components/SessionSync";
import VerifiedBadge from "@/components/VerifiedBadge";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  title: "MIYOO STORE — Owner Dashboard",
  description: "Dashboard pemilik MIYOO STORE: transaksi, produk, chat pembeli, dan pengaturan toko.",
};

const STORE_URL = "https://miyoo-store.vercel.app";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={inter.className}>
      <body>
        <SessionSync />
        <header className="admin-topbar">
          <div className="container admin-topbar-inner">
            <Link href="/owner" className="admin-brand">
              MIYOO STORE<VerifiedBadge size={15} />
              <span className="admin-brand-sub">Owner</span>
            </Link>
            <nav className="admin-nav" aria-label="Navigasi owner">
              <Link href="/owner">Dashboard</Link>
              <Link href="/profil">Profil</Link>
              <Link href={STORE_URL} target="_blank" rel="noreferrer">Lihat toko ↗</Link>
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
