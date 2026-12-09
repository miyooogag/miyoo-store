"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { authedFetch } from "@/lib/auth-fetch";
// Profil pembeli: atur nama tampilan dan foto profil sendiri.
// Foto disimpan sebagai FILE di bucket `avatars` (URL-nya yang disimpan di
// metadata) — BUKAN data URL base64, supaya token sesi tidak membengkak
// sampai request ditolak Vercel (494 REQUEST_HEADER_TOO_LARGE).
function fileToAvatarBlob(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 256 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) { reject(new Error("Canvas tidak didukung di peramban ini.")); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Gambar tidak bisa diproses."));
        }, "image/jpeg", 0.85);
      };
      img.onerror = () => reject(new Error("Gambar tidak bisa dibaca."));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error("File tidak bisa dibaca."));
    reader.readAsDataURL(file);
  });
}
export default function ProfilPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<string | null>(null);
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [saving, setSaving] = useState(false);
  const shownAvatar = avatarPreview ?? avatar;
  useEffect(() => {
    supabaseBrowser.auth.getUser().then(({ data }) => {
      const user = data.user;
      if (!user) { router.replace("/login?next=/profil"); return; }
      setEmail(user.email ?? "");
      setName((user.user_metadata?.display_name as string) || user.email?.split("@")[0] || "");
      const stored = (user.user_metadata?.avatar_url as string) || null;
      // Foto lama yang tersimpan sebagai data URL base64 jangan dipakai lagi
      // (membuat token sesi membengkak); anggap belum ada foto.
      setAvatar(stored && stored.startsWith("data:") ? null : stored);
      setReady(true);
    });
  }, [router]);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setInfo(""); setSaving(true);
    try {
      if (!name.trim()) throw new Error("Isi nama tampilanmu dulu ya.");
      let avatarUrl = avatar;
      if (avatarBlob) {
        const form = new FormData();
        form.append("file", avatarBlob, "avatar.jpg");
        const res = await authedFetch("/api/profile/avatar", { method: "POST", body: form });
        const up = await res.json().catch(() => null);
        if (!res.ok) throw new Error(up?.error || "Gagal mengunggah foto profil.");
        avatarUrl = up.url as string;
      }
      const { error: err } = await supabaseBrowser.auth.updateUser({
        data: { display_name: name.trim(), avatar_url: avatarUrl },
      });
      if (err) throw err;
      setAvatar(avatarUrl);
      setAvatarBlob(null);
      if (avatarPreview) { URL.revokeObjectURL(avatarPreview); setAvatarPreview(null); }
      setInfo("Profil tersimpan ♡");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan profil.");
    } finally { setSaving(false); }
  }
  async function logout() {
    // Keluar = satu-satunya cara sesi berakhir: hapus sesi localStorage
    // DAN cookie server, supaya tidak auto-login lagi.
    await supabaseBrowser.auth.signOut();
    try {
      await fetch("/api/auth/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clear: true }) });
    } catch {}
    router.push("/");
    router.refresh();
  }
  if (!ready) return (<><Header /><main style={{ maxWidth: 480, margin: "0 auto", padding: "2rem 1rem" }}><p>Memuat profil…</p></main></>);
  return (
    <>
      <Header />
      <main style={{ maxWidth: 520, margin: "0 auto", padding: "1.5rem 1rem 2rem" }}>
        <div className="card">
          <h1 style={{ marginTop: 0 }}>Profil Saya ♡</h1>
          {error ? <p role="alert" style={{ background: "#ffe3e3", color: "#a33", padding: "0.6rem", borderRadius: 10 }}>{error}</p> : null}
          {info ? <p role="status" style={{ background: "#e2f7e7", color: "#2a6b3a", padding: "0.6rem", borderRadius: 10 }}>{info}</p> : null}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "1rem" }}>
            {shownAvatar ? (
              <img src={shownAvatar} alt="Foto profil" style={{ width: 84, height: 84, borderRadius: 9999, objectFit: "cover", border: "3px solid #f7afcb" }} />
            ) : (
              <span style={{ width: 84, height: 84, borderRadius: 9999, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem", fontWeight: 900, color: "#fff", background: "#e77aa8" }} aria-hidden>{name.slice(0, 1).toUpperCase() || "?"}</span>
            )}
            <div>
              <label style={{ display: "block", fontWeight: 700 }}>Foto profil
                <input className="input" type="file" accept="image/*" onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const blob = await fileToAvatarBlob(file);
                    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
                    setAvatarPreview(URL.createObjectURL(blob));
                    setAvatarBlob(blob);
                  } catch (err) { setError(err instanceof Error ? err.message : "Gagal membaca gambar."); }
                }} />
              </label>
              {shownAvatar ? <button type="button" className="btn" style={{ marginTop: "0.5rem" }} onClick={() => { setAvatar(null); setAvatarBlob(null); if (avatarPreview) { URL.revokeObjectURL(avatarPreview); setAvatarPreview(null); } }}>Hapus Foto</button> : null}
            </div>
          </div>
          <form onSubmit={save} style={{ display: "grid", gap: "0.75rem" }}>
            <label>Nama tampilan
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
            </label>
            <label>Email (akun)
              <input className="input" value={email} readOnly disabled />
            </label>
            <button className="btn" type="submit" disabled={saving}>{saving ? "Menyimpan…" : "Simpan Profil"}</button>
          </form>
          <div style={{ display: "flex", gap: "0.5rem", marginTop: "1rem", flexWrap: "wrap" }}>
            <Link href="/pesanan" className="btn">Pesanan Saya</Link>
            <Link href="/" className="btn">Beranda</Link>
            <button type="button" className="btn" onClick={logout}>Keluar</button>
          </div>
        </div>
      </main>
    </>
  );
}
