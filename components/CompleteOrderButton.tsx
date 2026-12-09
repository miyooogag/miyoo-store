// Tombol Selesai pembeli (halaman detail pesanan).
// Pesanan baru benar-benar "Selesai" kalau pembeli DAN owner sama-sama
// menekan Selesai. Satu pihak saja belum cukup.
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authedFetch } from "@/lib/auth-fetch";
import { getGuestId } from "@/lib/guest";

export default function CompleteOrderButton({ code, orderStatus, buyerCompleted, ownerCompleted }: { code: string; orderStatus: string; buyerCompleted: boolean; ownerCompleted: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  if (orderStatus !== "processing") return null;

  const confirm = async () => {
    if (!window.confirm("Kamu setuju pesanan ini selesai? Pesanan baru berstatus Selesai setelah owner juga menekan Selesai.")) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await authedFetch(`/api/orders/${code}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guest_id: getGuestId() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { setMsg(data?.error ?? "Gagal mengonfirmasi Selesai."); return; }
      setMsg(data?.order_status === "completed"
        ? "Pesanan selesai — kamu dan owner sudah sama-sama setuju. Terima kasih!"
        : "Kamu sudah menekan Selesai. Menunggu owner menekan Selesai juga.");
      router.refresh();
    } catch {
      setMsg("Gagal mengonfirmasi Selesai. Coba lagi ya.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ marginTop: 20, padding: 16, borderRadius: 16, background: "#FDF3E1", border: "2px solid #F39C3D" }}>
      <p style={{ margin: "0 0 6px", fontWeight: 800 }}>Konfirmasi Selesai — dua arah</p>
      <p style={{ margin: "0 0 4px", fontSize: 14 }}>Pesanan baru benar-benar Selesai kalau kamu dan owner sama-sama menekan Selesai.</p>
      <p style={{ margin: "0 0 12px", fontSize: 14 }}>Owner: {ownerCompleted ? "✓ sudah setuju" : "… belum menekan Selesai"} · Kamu: {buyerCompleted ? "✓ sudah setuju" : "… belum menekan Selesai"}</p>
      {buyerCompleted ? (
        <p style={{ margin: 0, fontWeight: 700 }}>✓ Kamu sudah menekan Selesai.</p>
      ) : (
        <button type="button" className="btn" disabled={busy} onClick={() => void confirm()}>{busy ? "Menyimpan…" : "✅ Pesanan Selesai — aku sudah terima"}</button>
      )}
      {msg ? <p role="status" style={{ margin: "10px 0 0" }}>{msg}</p> : null}
    </div>
  );
}
