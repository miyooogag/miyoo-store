// Panel Testimoni — halaman /testimoni (client component).
// Pembeli login lalu tulis testimoni (bintang + pesan, 1 akun = 1 testimoni).
// Owner melihat daftar menunggu persetujuan dan bisa menyetujui/menolak.
"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { authedFetch } from "@/lib/auth-fetch";

type Testimonial = { id: string; name: string; rating: number; message: string; is_verified: boolean; created_at: string };
type TestimonialData = {
  testimonials: Testimonial[];
  pending: Testimonial[];
  isOwner: boolean;
  loggedIn: boolean;
  mine: boolean;
};

function Stars({ rating, size = 18 }: { rating: number; size?: number }) {
  return (
    <span style={{ color: "#F39C3D", fontSize: size, letterSpacing: 2 }} aria-label={`${rating} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((n) => (n <= rating ? "★" : "☆")).join("")}
    </span>
  );
}

export function TestimonialCard({ t }: { t: Testimonial }) {
  const date = new Date(t.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <strong>{t.name}</strong>
        <Stars rating={t.rating} />
      </div>
      <p style={{ margin: "10px 0 8px", lineHeight: 1.6 }}>{t.message}</p>
      <div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12, color: "#987f87" }}>
        <span>{date}</span>
        {t.is_verified ? (
          <span style={{ background: "#E3F2FD", color: "#1565C0", borderRadius: 999, padding: "2px 8px", fontWeight: 700 }}>
            ✓ Pembeli Terverifikasi
          </span>
        ) : null}
      </div>
    </div>
  );
}

export default function TestimonialPanel() {
  const [data, setData] = useState<TestimonialData | null>(null);
  const [loadError, setLoadError] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [rating, setRating] = useState(5);
  const [formMsg, setFormMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [moderating, setModerating] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await authedFetch("/api/testimonials");
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal memuat testimoni.");
      setData(body as TestimonialData);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Gagal memuat testimoni.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setFormMsg("");
      setSubmitting(true);
      try {
        const res = await authedFetch("/api/testimonials", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, message, rating }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal mengirim testimoni.");
        setFormMsg(body?.message ?? "Testimoni terkirim!");
        setName("");
        setMessage("");
        await load();
      } catch (err) {
        setFormMsg(err instanceof Error ? err.message : "Gagal mengirim testimoni.");
      } finally {
        setSubmitting(false);
      }
    },
    [name, message, rating, load]
  );

  const handleModerate = useCallback(
    async (id: string, approved: boolean) => {
      setModerating(id);
      try {
        const res = await authedFetch("/api/testimonials/approve", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, approved }),
        });
        const body = await res.json().catch(() => null);
        if (!res.ok) throw new Error(body?.error || "Gagal memoderasi.");
        await load();
      } catch (err) {
        alert(err instanceof Error ? err.message : "Gagal memoderasi.");
      } finally {
        setModerating("");
      }
    },
    [load]
  );

  return (
    <>
      <Header />
      <main className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
        <span className="pill">TESTIMONI</span>
        <h1 style={{ fontSize: 30, margin: "9px 0 4px" }}>⭐ Kata Mereka</h1>
        <p style={{ margin: "0 0 16px", color: "#6b4a45" }}>
          Testimoni asli dari pembeli MIYOO STORE. Sudah belanja? Tulis pengalamanmu di bawah ya.
        </p>

        {loadError ? (
          <div className="card" style={{ padding: 16 }}>
            <p style={{ margin: 0 }}>{loadError}</p>
            <button className="btn" type="button" onClick={load} style={{ marginTop: 12 }}>Coba lagi</button>
          </div>
        ) : !data ? (
          <p>Memuat testimoni…</p>
        ) : (
          <>
            {data.testimonials.length === 0 ? (
              <div className="card" style={{ padding: 16, marginBottom: 16 }}>
                <p style={{ margin: 0 }}>Belum ada testimoni. Jadilah yang pertama menulis! ♡</p>
              </div>
            ) : (
              <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", marginBottom: 16 }}>
                {data.testimonials.map((t) => (
                  <TestimonialCard key={t.id} t={t} />
                ))}
              </div>
            )}

            {data.isOwner && data.pending.length > 0 ? (
              <div className="card" style={{ padding: 18, marginBottom: 16 }}>
                <h2 style={{ margin: "0 0 12px", fontSize: 20 }}>Menunggu persetujuan ({data.pending.length})</h2>
                <div style={{ display: "grid", gap: 10 }}>
                  {data.pending.map((t) => (
                    <div key={t.id} style={{ background: "#FFF7E8", borderRadius: 12, padding: "12px 14px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                        <strong>{t.name}</strong>
                        <Stars rating={t.rating} />
                      </div>
                      <p style={{ margin: "8px 0 10px", lineHeight: 1.6 }}>{t.message}</p>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button className="btn" type="button" disabled={moderating === t.id} onClick={() => handleModerate(t.id, true)} style={{ background: "#2E7D32", padding: "8px 12px" }}>
                          ✓ Setujui
                        </button>
                        <button className="btn secondary" type="button" disabled={moderating === t.id} onClick={() => handleModerate(t.id, false)} style={{ padding: "8px 12px" }}>
                          ✕ Tolak
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="card" style={{ padding: 18 }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 20 }}>Tulis Testimoni</h2>
              {!data.loggedIn ? (
                <div>
                  <p style={{ margin: "0 0 12px" }}>Login dulu untuk menulis testimoni — 1 akun cuma bisa menulis 1 testimoni ya.</p>
                  <div style={{ display: "flex", gap: 10 }}>
                    <Link href="/login" className="btn">Masuk</Link>
                    <Link href="/login" className="btn secondary">Daftar</Link>
                  </div>
                </div>
              ) : data.mine ? (
                <p style={{ margin: 0 }}>Terima kasih, testimoni kamu sudah kami terima! ♡</p>
              ) : (
                <form onSubmit={handleSubmit} style={{ display: "grid", gap: 10 }}>
                  <label style={{ display: "grid", gap: 4 }}>
                    <span>Nama</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama kamu" required minLength={2} />
                  </label>
                  <div>
                    <span style={{ display: "block", marginBottom: 4 }}>Bintang</span>
                    <div style={{ display: "flex", gap: 4 }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRating(n)}
                          aria-label={`${n} bintang`}
                          style={{ background: "none", border: "none", cursor: "pointer", fontSize: 30, color: n <= rating ? "#F39C3D" : "#D8CFC8", padding: 2 }}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                  <label style={{ display: "grid", gap: 4 }}>
                    <span>Testimoni</span>
                    <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ceritakan pengalaman belanjamu di MIYOO STORE…" required minLength={2} maxLength={500} rows={4} />
                  </label>
                  <button className="btn" type="submit" disabled={submitting}>{submitting ? "Mengirim…" : "Kirim Testimoni"}</button>
                  {formMsg ? <p style={{ margin: 0, fontSize: 14 }}>{formMsg}</p> : null}
                  <p style={{ margin: 0, fontSize: 13, color: "#987f87" }}>Testimoni tampil setelah disetujui owner. Pembeli yang pernah order dapat badge “Pembeli Terverifikasi”.</p>
                </form>
              )}
            </div>
          </>
        )}
      </main>
    </>
  );
}
