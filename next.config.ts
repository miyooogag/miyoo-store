import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  images: { remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }] },
  // Web owner sudah pisah ke https://miyoo-store-owner.vercel.app — semua
  // halaman /owner di toko dialihkan ke sana (sementara, bukan permanen).
  async redirects() {
    return [
      { source: "/owner/:path*", destination: "https://miyoo-store-owner.vercel.app/owner/:path*", permanent: false },
    ];
  },
};
export default nextConfig;