import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "MIYOO STORE — Little Things, Happy Shopping ♡", description: "Your little happy place for digital goodies." };
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="id"><body>{children}</body></html>;
}