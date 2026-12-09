// Upload bukti pembayaran (gambar) untuk satu pesanan.
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authedFetch } from "@/lib/auth-fetch";
import { getGuestId } from "@/lib/guest";

export default function ProofUpload({ code, hasProof, paymentStatus }: { code: string; hasProof: boolean; paymentStatus: string }) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file || busy) return;
    setBusy(true);
    setMsg("");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("guest_id", getGuestId());
      const res = await authedFetch(`/api/orders/${code}/proof`, { method: "POST", body: form });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Gagal mengunggah bukti.");
      setMsg("Bukti terkirim! Status: Menunggu verifikasi owner.");
      router.refresh();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Gagal mengunggah bukti.");
    } finally {
      setBusy(false);
    }
  }

  if (paymentStatus === "paid") return <p style={{ marginTop: 16 }}>✅ Pembayaran sudah terverifikasi (lunas).</p>;
  return (
    <div style={{ marginTop: 16 }}>
      <h3 style={{ marginBottom: 8 }}>{hasProof ? "Upload ulang bukti pembayaran" : "Upload bukti pembayaran"}</h3>
      {hasProof ? <p style={{ fontSize: 13, color: "#987f87" }}>Bukti sudah diunggah sebelumnya — kamu bisa menggantinya dengan yang baru.</p> : null}
      <form onSubmit={submit} style={{ display: "grid", gap: 10 }}>
        <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
          Foto bukti transfer (gambar, maks 5 MB)
          <input
            className="input"
            type="file"
            accept="image/*"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
              if (preview) URL.revokeObjectURL(preview);
              setPreview(f ? URL.createObjectURL(f) : "");
            }}
            required
          />
        </label>
        {preview ? <img src={preview} alt="Preview bukti pembayaran" style={{ width: 200, borderRadius: 12, border: "2px solid #F2D7DD" }} /> : null}
        <button className="btn" type="submit" disabled={busy || !file}>{busy ? "Mengunggah…" : "Kirim bukti pembayaran"}</button>
      </form>
      {msg ? <p role="status" style={{ fontSize: 13 }}>{msg}</p> : null}
    </div>
  );
}
