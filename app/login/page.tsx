// Login & daftar pembeli (Supabase Auth).
// Sesi PERSISTEN: sekali login, sesi tersimpan di localStorage perangkat
// (auto-refresh token) — pembeli tetap login walau menutup browser/HP,
// baru keluar kalau sengaja menekan Logout. Lihat lib/supabase-browser.ts.
"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { authedFetch } from "@/lib/auth-fetch";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/profil";
  const [mode, setMode] = useState(searchParams.get("mode") === "daftar" ? "daftar" : "masuk");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      if (mode === "daftar") {
        if (!name.trim()) throw new Error("Isi nama tampilanmu dulu ya.");
        const { data, error: err } = await supabaseBrowser.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: name.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
          },
        });
        if (err) throw err;
        if (data.session) {
          try {
            await authedFetch("/api/public-chat/greet", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ kind: "join" }),
            });
          } catch {}
          router.push(next);
          router.refresh();
        } else {
          setInfo("Akun dibuat! Cek email kamu untuk konfirmasi, lalu masuk dengan akun barumu.");
          setMode("masuk");
        }
      } else {
        const { error: err } = await supabaseBrowser.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        try {
          await authedFetch("/api/public-chat/greet", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ kind: "join" }),
          });
        } catch {}
        router.push(next);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan. Coba lagi ya.");
    } finally {
      setLoading(false);
    }
  }
  return (
    <main style={{ maxWidth: 480, margin: "0 auto", padding: "1.5rem 1rem 2rem" }}>
      <div className="card">
        <h1 style={{ marginTop: 0 }}>{mode === "daftar" ? "Daftar Akun ♡" : "Masuk ke MIYOO STORE"}</h1>
        <p style={{ color: "#9a6b80" }}>Pesananmu tersimpan di akunmu dan bisa dilihat lagi di halaman Pesanan. Cukup login sekali — sesi tersimpan di perangkatmu sampai kamu keluar.</p>
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
          <button type="button" className="btn" style={mode === "masuk" ? {} : { opacity: 0.6 }} onClick={() => setMode("masuk")}>Masuk</button>
          <button type="button" className="btn" style={mode === "daftar" ? {} : { opacity: 0.6 }} onClick={() => setMode("daftar")}>Daftar</button>
        </div>
        {error ? <p role="alert" style={{ background: "#ffe3e3", color: "#a33", padding: "0.6rem", borderRadius: 10 }}>{error}</p> : null}
        {info ? <p role="status" style={{ background: "#e2f7e7", color: "#2a6b3a", padding: "0.6rem", borderRadius: 10 }}>{info}</p> : null}
        <form onSubmit={submit} style={{ display: "grid", gap: "0.75rem" }}>
          {mode === "daftar" ? (
            <label>Nama tampilan
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Miyoo" required />
            </label>
          ) : null}
          <label>Email
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="kamu@email.com" required />
          </label>
          <label>Kata sandi (minimal 6 karakter)
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
          </label>
          <button className="btn" type="submit" disabled={loading}>{loading ? "Tunggu ya…" : mode === "daftar" ? "Buat Akun" : "Masuk"}</button>
        </form>
        <p style={{ marginBottom: 0 }}><Link href="/">← Kembali ke Beranda</Link></p>
      </div>
    </main>
  );
}
export default function LoginPage() {
  return (
    <>
      <Header />
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
