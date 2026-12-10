import type { Metadata, Viewport } from "next";
import { Baloo_2, Nunito, Press_Start_2P } from "next/font/google";
import "./globals.css";
import "./game-ui.css";
import "./borders.css";
import LoadingScreen from "@/components/LoadingScreen";
import BottomNav from "@/components/BottomNav";
import MusicToggle from "@/components/MusicToggle";
import PwaInstall from "@/components/PwaInstall";
import TapEffect from "@/components/TapEffect";
import SessionSync from "@/components/SessionSync";

const baloo = Baloo_2({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-baloo", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-nunito", display: "swap" });
const pressStart = Press_Start_2P({ subsets: ["latin"], weight: ["400"], variable: "--font-press", display: "swap" });

export const metadata: Metadata = {
  title: "MIYOO STORE — Toko Digital Kecil & Hangat",
  description: "Produk digital pilihan: AI Tools, Editing, Desain & lainnya. Pembayaran manual, dikirim owner setelah terverifikasi.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "MIYOO STORE" },
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = { themeColor: "#DE4A5B" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${baloo.variable} ${nunito.variable} ${pressStart.variable}`}>
      <body>
        <SessionSync />
        <LoadingScreen />
        {children}
        <MusicToggle />
        <PwaInstall />
        <TapEffect />
        <BottomNav />
      </body>
    </html>
  );
}
