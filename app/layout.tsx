import type { Metadata } from "next";
import { Baloo_2, Nunito, Press_Start_2P } from "next/font/google";
import "./globals.css";
import "./game-ui.css";
import LoadingScreen from "@/components/LoadingScreen";
import BottomNav from "@/components/BottomNav";
import MusicToggle from "@/components/MusicToggle";
import TapEffect from "@/components/TapEffect";
import SessionSync from "@/components/SessionSync";

const baloo = Baloo_2({ subsets: ["latin"], weight: ["600", "700", "800"], variable: "--font-baloo", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], weight: ["400", "600", "700", "800"], variable: "--font-nunito", display: "swap" });
const pressStart = Press_Start_2P({ subsets: ["latin"], weight: ["400"], variable: "--font-press", display: "swap" });

export const metadata: Metadata = { title: "MIYOO STORE — Toko Digital Kecil & Hangat", description: "Produk digital pilihan: AI Tools, Editing, Desain & lainnya. Pembayaran manual, dikirim owner setelah terverifikasi." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${baloo.variable} ${nunito.variable} ${pressStart.variable}`}>
      <body>
        <SessionSync />
        <LoadingScreen />
        {children}
        <MusicToggle />
        <TapEffect />
        <BottomNav />
      </body>
    </html>
  );
}
