// Login owner (Supabase Auth, sesi persisten seperti pembeli).
// Akun owner dibuat lewat PENDAFTARAN + KONFIRMASI EMAIL, bukan dari
// halaman ini: daftar dengan email owner di halaman /login (tab Daftar),
// klik link konfirmasi yang dikirim Supabase ke inbox owner, lalu masuk
// di sini. Hanya pemilik inbox email owner yang bisa mengaktifkan akun
// owner — mode owner hanya aktif setelah login dengan email terkonfirmasi
// yang cocok dengan OWNER_EMAIL (dicek server-side di semua route owner).
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase-browser";

// Kirim token sesi ke /api/auth/session supaya cookie server terpasang
// SEBELUM pindah ke /owner. Tanpa ini, halaman /owner (server component)
// dirender sebelum cookie ada dan langsung melempar balik ke halaman
// login — persis seperti error yang dilaporkan.
async function syncSessionCookie(session: { access_token: string; refresh_token: string }) {
  try {
    await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ access_token: session.access_token, refresh_token: session.refresh_token }),
    });
  } catch {}
}

export default function OwnerLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  // Kalau sudah login sebagai owner (mis. terpental balik ke halaman ini),
  // langsung kirim ke dashboard setelah cookie disinkronkan.
  useEffect(() => {
    supabaseBrowser.auth.getSession().then(async ({ data }) => {
      const s = data.session;
      if (s?.user?.email?.toLowerCase() === (process.env.NEXT_PUBLIC_OWNER_EMAIL ?? "").toLowerCase()) {
        await syncSessionCookie(s);
        location.href = "/owner";
      }
    });
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    const { data, error } = await supabaseBrowser.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (error) { setMessage(error.message); return; }
    if (data.user?.email?.toLowerCase() !== (process.env.NEXT_PUBLIC_OWNER_EMAIL ?? "").toLowerCase()) {
      await supabaseBrowser.auth.signOut();
      setMessage("Akun ini bukan akun OWNER yang diizinkan.");
      return;
    }
    if (data.session) await syncSessionCookie(data.session);
    location.href = "/owner";
  }
  return (
    <main className="container" style={{ padding: "8vh 0" }}>
      <div className="card" style={{ maxWidth: 480, margin: "auto", padding: 28 }}>
        <h1 style={{ textAlign: "center" }}>MIYOO OWNER</h1>
        <p style={{ textAlign: "center" }}>Login khusus pemilik toko.</p>
        <p style={{ fontSize: 13, background: "#FEF9C3", border: "2px solid #D97706", borderRadius: 12, padding: "10px 12px" }}>
          Belum punya akun owner? Daftar dulu dengan <strong>email owner</strong> di{" "}
          <Link href="https://miyoo-store.vercel.app/login?mode=daftar" target="_blank" rel="noreferrer" style={{ fontWeight: 800, color: "#4F46E5" }}>halaman Daftar</Link>,
          lalu klik link konfirmasi yang dikirim ke inbox email itu. Setelah email terkonfirmasi, masuk di sini.
        </p>
        <form onSubmit={login} style={{ display: "grid", gap: 13 }}>
          <input className="input" type="email" placeholder="Email OWNER" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className="btn" disabled={loading}>{loading ? "Memeriksa…" : "Login"}</button>
        </form>
        {message ? <p style={{ color: "#DC2626" }}>{message}</p> : null}
        <Link href="https://miyoo-store.vercel.app" style={{ display: "block", textAlign: "center", marginTop: 18 }}>← Kembali ke toko</Link>
      </div>
    </main>
  );
}
