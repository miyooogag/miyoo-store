// CRUD produk owner: tambah (draft) + edit + publish/unpublish + hapus.
// Foto produk diunggah ke bucket product-images (maks 5 MB, hanya gambar).
// Menerbitkan produk (draft -> published) otomatis mengirim notifikasi
// broadcast "Produk baru" ke semua pembeli (lihat API route).
"use client";
import { useEffect, useState } from "react";
import { authedFetch } from "@/lib/auth-fetch";
import { CATEGORIES } from "@/lib/status";

type P = { id: string; name: string; slug: string; description: string | null; price: number; image_url: string | null; category: string | null; is_published: boolean };

const EMPTY = { name: "", slug: "", price: "", desc: "", category: "Lainnya" };

export default function OwnerProducts() {
  const [items, setItems] = useState<P[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [msg, setMsg] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [fileKey, setFileKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<P | null>(null);

  async function load() {
    try {
      const r = await authedFetch("/api/owner/products");
      const d = await r.json().catch(() => null);
      if (!r.ok) { setMsg(d?.error || "Gagal memuat produk."); return; }
      setItems(d.products || []);
    } catch {
      setMsg("Gagal memuat produk. Periksa koneksi lalu muat ulang.");
    }
  }
  useEffect(() => { void load(); }, []);

  function onImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(file ? URL.createObjectURL(file) : "");
  }
  function resetForm() {
    setForm(EMPTY);
    setImageFile(null);
    if (preview) URL.revokeObjectURL(preview);
    setPreview("");
    setFileKey((k) => k + 1);
    setEditing(null);
  }
  function startEdit(p: P) {
    setEditing(p);
    setForm({ name: p.name, slug: p.slug, price: String(p.price), desc: p.description ?? "", category: p.category ?? "Lainnya" });
    setPreview(p.image_url ?? "");
    setImageFile(null);
    setMsg("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setMsg("");
    try {
      let image_url: string | undefined = editing?.image_url ?? undefined;
      if (imageFile) {
        const formData = new FormData();
        formData.append("file", imageFile);
        const up = await authedFetch("/api/owner/upload", { method: "POST", body: formData });
        const upData = await up.json().catch(() => ({}));
        if (!up.ok) { setMsg(upData.error || "Gagal mengunggah foto."); return; }
        image_url = upData.url || upData.image_url;
      }
      const payload = { name: form.name, slug: form.slug, price: Number(form.price), description: form.desc, image_url, category: form.category };
      let r: Response;
      if (editing) {
        r = await authedFetch("/api/owner/products", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editing.id, ...payload }) });
      } else {
        r = await authedFetch("/api/owner/products", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg(d.error || "Gagal menyimpan."); return; }
      setMsg(editing ? "Produk diperbarui." : "Produk tersimpan sebagai draft. Tekan Publish supaya tampil di toko & memberi notifikasi ke pembeli.");
      resetForm();
      void load();
    } catch {
      setMsg("Gagal menyimpan produk. Periksa koneksi dan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(p: P) {
    const r = await authedFetch("/api/owner/products", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id, is_published: !p.is_published }) });
    const d = await r.json().catch(() => ({}));
    setMsg(r.ok ? (p.is_published ? "Produk di-unpublish." : "Produk diterbitkan — notifikasi produk baru terkirim ke pembeli.") : d.error || "Gagal memperbarui.");
    void load();
  }
  async function remove(p: P) {
    if (!window.confirm(`Hapus produk "${p.name}"?`)) return;
    const r = await authedFetch("/api/owner/products", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id }) });
    const d = await r.json().catch(() => ({}));
    setMsg(r.ok ? "Produk dihapus." : d.error || "Gagal menghapus.");
    void load();
  }

  return (
    <section id="owner-produk" style={{ display: "grid", gridTemplateColumns: "minmax(260px,.8fr) minmax(0,1.2fr)", gap: 20, marginTop: 20 }}>
      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ marginTop: 0 }}>{editing ? "Edit produk" : "Tambah produk"}</h2>
        <form onSubmit={save} style={{ display: "grid", gap: 11 }}>
          <input className="input" placeholder="Nama produk" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="input" placeholder="Slug produk (huruf kecil, angka, -)" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} required />
          <input className="input" type="number" min="0" placeholder="Harga (IDR)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
          <label style={{ fontSize: 13 }}>Kategori
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.filter((c) => c !== "Semua").map((c) => (<option key={c} value={c}>{c}</option>))}
            </select>
          </label>
          <textarea className="input" placeholder="Deskripsi produk" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} />
          <label style={{ display: "grid", gap: 6, fontSize: 13 }}>Foto produk
            <input key={fileKey} className="input" type="file" accept="image/*" onChange={onImageChange} />
          </label>
          {preview ? <img src={preview} alt="Preview foto produk" style={{ width: 160, height: 160, objectFit: "cover", borderRadius: 12 }} /> : null}
          <button className="btn" disabled={saving}>{saving ? "Menyimpan..." : editing ? "Simpan perubahan" : "Simpan sebagai draft"}</button>
          {editing ? <button type="button" className="btn secondary" onClick={resetForm}>Batal edit</button> : null}
        </form>
        {msg ? <p style={{ fontSize: 13, marginTop: 8 }}>{msg}</p> : null}
        <p style={{ fontSize: 12, color: "#64748B" }}>Foto produk diunggah ke Supabase Storage saat produk disimpan (maks 5 MB).</p>
      </div>
      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ marginTop: 0 }}>Produk toko</h2>
        {items.map((p) => (
          <div key={p.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, borderBottom: "1px solid #E2E8F0", padding: "12px 0", flexWrap: "wrap" }}>
            <div>
              <b>{p.name}</b>
              <div style={{ fontSize: 12 }}>Rp {Number(p.price).toLocaleString("id-ID")} · {p.slug} · {p.category ?? "Lainnya"} · {p.is_published ? "Published" : "Draft"}</div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button className="btn secondary" style={{ padding: "8px 12px" }} onClick={() => startEdit(p)}>Edit</button>
              <button className="btn secondary" style={{ padding: "8px 12px" }} onClick={() => void togglePublish(p)}>{p.is_published ? "Unpublish" : "Publish"}</button>
              <button className="btn secondary" style={{ padding: "8px 12px" }} onClick={() => void remove(p)}>Hapus</button>
            </div>
          </div>
        ))}
        {!items.length ? <p>Belum ada produk.</p> : null}
      </div>
    </section>
  );
}
