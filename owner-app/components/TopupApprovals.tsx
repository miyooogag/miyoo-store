// Top-up Coin — persetujuan owner di dashboard owner.
// Daftar top-up (pending dulu), lihat bukti transfer, setujui/tolak.
// Setujui: coin pembeli bertambah (1 coin = Rp20). Tolak: top-up gagal.
"use client";
import { useCallback, useEffect, useState } from "react";
import { authedFetch } from "@/lib/auth-fetch";
import { COIN_RATE } from "@/lib/coins";

type Topup = { id: string; user_id: string; customer_name: string; customer_email: string; amount: number; payment_status: string; payment_proof_path: string | null; created_at: string };
type DanaNotif = { id: string; amount: number | null; raw_text: string; title: string; matched_topup_id: string | null; received_at: string; matched_topup: { customer_name: string; payment_status: string; created_at: string } | null };

function statusLabel(s: string): string {
  if (s === "paid") return "✅ Disetujui";
  if (s === "failed") return "❌ Ditolak";
  if (s === "cancelled") return "🚫 Dibatalkan pembeli";
  if (s === "waiting_verification") return "⏳ Menunggu verifikasi";
  return "⏳ Menunggu bukti";
}

export default function TopupApprovals() {
  const [topups, setTopups] = useState<Topup[]>([]);
  const [danaNotifs, setDanaNotifs] = useState<DanaNotif[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");
  const [proofUrl, setProofUrl] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [acting, setActing] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    try {
      const res = await authedFetch("/api/owner/topups");
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal memuat top-up.");
      setTopups((body.topups ?? []) as Topup[]);
    } catch {
      // diam — seksi ini hanya info tambahan
    } finally {
      setLoading(false);
    }
    try {
      const res = await authedFetch("/api/owner/dana-notifications");
      const body = await res.json().catch(() => null);
      if (res.ok) setDanaNotifs((body.notifications ?? []) as DanaNotif[]);
    } catch {}
  }, []);

  useEffect(() => {
    void load();
    // Refresh berkala supaya top-up yang lewat jeda 1 menit muncul sendiri.
    const t = window.setInterval(() => void load(), 30000);
    return () => window.clearInterval(t);
  }, [load]);

  async function viewProof(t: Topup) {
    if (!t.payment_proof_path) return;
    setOpen((p) => ({ ...p, [t.id]: !p[t.id] }));
    if (proofUrl[t.id]) return;
    try {
      const res = await authedFetch(`/api/owner/proof?path=${encodeURIComponent(t.payment_proof_path)}`);
      const body = await res.json().catch(() => null);
      if (res.ok && body?.url) setProofUrl((p) => ({ ...p, [t.id]: body.url as string }));
    } catch {}
  }

  async function decide(t: Topup, approve: boolean) {
    setActing((p) => ({ ...p, [t.id]: true }));
    setMsg("");
    try {
      const res = await authedFetch("/api/owner/topups/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topup_id: t.id, approve }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal memproses top-up.");
      setMsg(approve ? `Top-up Rp${Number(t.amount).toLocaleString("id-ID")} disetujui — ${Math.floor(Number(t.amount) / COIN_RATE)} 🪙 masuk ke ${t.customer_name}.` : `Top-up ${t.customer_name} ditolak.`);
      await load();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Gagal memproses top-up.");
    } finally {
      setActing((p) => ({ ...p, [t.id]: false }));
    }
  }

  const pending = topups.filter((t) => t.payment_status === "waiting_verification");
  const rest = topups.filter((t) => t.payment_status !== "waiting_verification");
  const danaByTopup = new Map<string, DanaNotif>();
  for (const n of danaNotifs) {
    if (n.matched_topup_id && !danaByTopup.has(n.matched_topup_id)) danaByTopup.set(n.matched_topup_id, n);
  }

  if (loading) return <p>Memuat top-up…</p>;

  return (
    <div>
      <p style={{ margin: "0 0 10px", fontSize: 14 }}>
        {pending.length === 0 ? "Tidak ada top-up yang menunggu verifikasi." : `${pending.length} top-up menunggu verifikasi.`}
      </p>
      <p style={{ margin: "0 0 10px", fontSize: 12, color: "#64748B" }}>
        Top-up baru muncul di sini sekitar 1 menit setelah pembeli mengunggah bukti — pembeli masih bisa membatalkannya sebelum itu. Kalau notifikasi DANA cocok dan bukti sudah ada, top-up disetujui otomatis dan langsung masuk riwayat sebagai paid.
      </p>
      {msg ? <p style={{ fontSize: 14 }}>{msg}</p> : null}
      {[...pending, ...rest].map((t) => (
        <div key={t.id} style={{ border: "1px solid #E2E8F0", borderRadius: 12, padding: 12, marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <div>
              <b>{t.customer_name}</b> <span style={{ color: "#64748B" }}>({t.customer_email})</span>
              <div style={{ marginTop: 4 }}>Rp{Number(t.amount).toLocaleString("id-ID")} = <b>{Math.floor(Number(t.amount) / COIN_RATE)} 🪙</b></div>
              <div style={{ fontSize: 12, color: "#64748B" }}>{new Date(t.created_at).toLocaleString("id-ID")}</div>
            </div>
            <span style={{ fontSize: 13, fontWeight: 700 }}>{statusLabel(t.payment_status)}</span>
          </div>
          {danaByTopup.get(t.id) ? (
            <div style={{ marginTop: 8, background: "#F0FDF4", border: "1px solid #BBF7D0", color: "#166534", borderRadius: 8, padding: "6px 10px", fontSize: 13, fontWeight: 700 }}>
              💰 DANA masuk Rp{Number(danaByTopup.get(t.id)?.amount ?? t.amount).toLocaleString("id-ID")} — {new Date(danaByTopup.get(t.id)?.received_at ?? t.created_at).toLocaleString("id-ID")}. Cocok dengan top-up ini, cek buktinya lalu setujui.
            </div>
          ) : null}
          {t.payment_proof_path ? (
            <div style={{ marginTop: 8 }}>
              <button type="button" onClick={() => void viewProof(t)} style={{ background: "#EEF2FF", color: "#4F46E5", border: "none", borderRadius: 8, padding: "6px 10px", cursor: "pointer", fontWeight: 700 }}>
                {open[t.id] ? "Sembunyikan bukti" : "Lihat bukti transfer"}
              </button>
              {open[t.id] && proofUrl[t.id] ? (
                <a href={proofUrl[t.id]} target="_blank" rel="noreferrer">
                  <img src={proofUrl[t.id]} alt="Bukti transfer top-up" style={{ display: "block", maxWidth: 320, marginTop: 8, borderRadius: 12, border: "2px solid #E2E8F0" }} />
                </a>
              ) : null}
            </div>
          ) : null}
          {t.payment_status === "waiting_verification" ? (
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <button type="button" onClick={() => void decide(t, true)} disabled={acting[t.id]} style={{ background: "#22C55E", color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 700 }}>
                {acting[t.id] ? "…" : "✅ Setujui & kirim coin"}
              </button>
              <button type="button" onClick={() => void decide(t, false)} disabled={acting[t.id]} style={{ background: "#EF4444", color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontWeight: 700 }}>
                ❌ Tolak
              </button>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
