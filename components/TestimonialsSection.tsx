// Seksi testimoni di beranda — menampilkan testimoni yang sudah disetujui owner.
// Data diambil server-side di app/page.tsx (anon client, hanya yang is_approved).
import Link from "next/link";
import { TestimonialCard } from "@/components/TestimonialPanel";

export type HomeTestimonial = { id: string; name: string; rating: number; message: string; is_verified: boolean; created_at: string };

export default function TestimonialsSection({ testimonials }: { testimonials: HomeTestimonial[] }) {
  if (testimonials.length === 0) return null;
  return (
    <section className="container" style={{ padding: "8px 0 32px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", marginBottom: 8 }}>
        <div>
          <span className="pill">TESTIMONI</span>
          <h2 style={{ fontSize: 30, margin: "9px 0 0" }}>Kata mereka ♡</h2>
        </div>
        <Link href="/testimoni" style={{ color: "#DE4A5B", fontWeight: 700, fontSize: 14 }}>Lihat semua →</Link>
      </div>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        {testimonials.map((t) => (
          <TestimonialCard key={t.id} t={t} />
        ))}
      </div>
    </section>
  );
}
