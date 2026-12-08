"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase-browser";
export default function OwnerLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  async function login(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabaseBrowser.auth.signInWithPassword({ email, password });
    if (error) { setMessage(error.message); return; }
    if (data.user?.email !== process.env.NEXT_PUBLIC_OWNER_EMAIL) { await supabaseBrowser.auth.signOut(); setMessage("Akun ini bukan akun OWNER yang diizinkan."); return; }
    location.href = "/owner";
  }
  return <main className="container" style={{ padding: "8vh 0" }}><div className="card" style={{ maxWidth: 440, margin: "auto", padding: 28 }}><div style={{ fontSize: 42, textAlign: "center" }}>🐰</div><h1 style={{ textAlign: "center" }}>MIYOO OWNER</h1><p style={{ textAlign: "center" }}>Login khusus pemilik toko.</p><form onSubmit={login} style={{ display: "grid", gap: 13 }}><input className="input" type="email" placeholder="Email OWNER" value={email} onChange={e => setEmail(e.target.value)} required /><input className="input" type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} required /><button className="btn">Login</button></form>{message && <p style={{ color: "#b34b70" }}>{message}</p>}<a href="/" style={{ display: "block", textAlign: "center", marginTop: 18 }}>← Kembali ke toko</a></div></main>;
}
