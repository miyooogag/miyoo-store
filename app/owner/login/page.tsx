// Login owner (Supabase Auth, sesi persisten seperti pembeli).
// Akun owner dibuat lewat PENDAFTARAN + KONFIRMASI EMAIL, bukan dari
// halaman ini: daftar dengan email owner di halaman /login (tab Daftar),
// klik link konfirmasi yang dikirim Supabase ke inbox owner, lalu masuk
// di sini. Hanya pemilik inbox email owner yang bisa mengaktifkan akun
// owner — mode owner hanya aktif setelah login dengan email terkonfirmasi
// yang cocok dengan OWNER_EMAIL (dicek server-side di semua route owner).
"use client";
import { useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function OwnerLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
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
    location.href = "/owner";
  }
  return (
    <main className="container" style={{ padding: "8vh 0" }}>
      <div className="card" style={{ maxWidth: 480, margin: "auto", padding: 28 }}>
        <div style={{ fontSize: 42, textAlign: "center" }}>🐰</div>
        <h1 style={{ textAlign: "center" }}>MIYOO OWNER</h1>
        <p style={{ textAlign: "center" }}>Login khusus pemilik toko.</p>
        <p style={{ fontSize: 13, background: "#FFF3BF", border: "2px solid #F39C3D", borderRadius: 12, padding: "10px 12px" }}>
          Belum punya akun owner? Daftar dulu dengan <strong>email owner</strong> di{" "}
          <Link href="/login?mode=daftar" style={{ fontWeight: 800, color: "#C23747" }}>halaman Daftar</Link>,
          lalu klik link konfirmasi yang dikirim ke inbox email itu. Setelah email terkonfirmasi, masuk di sini.
        </p>
        <form onSubmit={login} style={{ display: "grid", gap: 13 }}>
          <input className="input" type="email" placeholder="Email OWNER" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <input className="input" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button className="btn" disabled={loading}>{loading ? "Memeriksa…" : "Login"}</button>
        </form>
        {message ? <p style={{ color: "#b34b70" }}>{message}</p> : null}
        <Link href="/" style={{ display: "block", textAlign: "center", marginTop: 18 }}>← Kembali ke toko</Link>
      </div>
    </main>
  );
}
