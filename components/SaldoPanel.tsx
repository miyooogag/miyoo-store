// Saldo Coin — isi coin pakai DANA manual, dipakai buat hadiah + belanja.
// 1 coin = Rp20. Top-up: pilih nominal rupiah -> scan QR DANA -> upload
// bukti -> owner setujui -> coin masuk. Riwayat: top-up masuk, hadiah &
// belanja keluar.
"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { authedFetch } from "@/lib/auth-fetch";
import { COIN_RATE, formatCoins } from "@/lib/coins";

type Tx = { id: string; type: string; amount: number; description: string; reference_code: string | null; created_at: string };
type Topup = { id: string; amount: number; payment_status: string; has_proof: boolean; created_at: string };

const QUICK_AMOUNTS = [5000, 10000, 20000, 50000];
const TX_LABEL: Record<string, string> = { topup: "Top-up", gift: "Hadiah", purchase: "Belanja", refund: "Refund" };

function fmtDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function topupStatusLabel(s: string): string {
  if (s === "paid") return "✅ Disetujui";
  if (s === "failed") return "❌ Ditolak";
  if (s === "cancelled") return "🚫 Dibatalkan";
  if (s === "waiting_verification") return "⏳ Menunggu verifikasi";
  return "⏳ Menunggu bukti";
}

export default function SaldoPanel() {
  const [balance, setBalance] = useState<number | null>(null);
  const [tx, setTx] = useState<Tx[]>([]);
  const [topups, setTopups] = useState<Topup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [amount, setAmount] = useState(10000);
  const [customAmount, setCustomAmount] = useState("");
  const [creating, setCreating] = useState(false);
  const [topupMsg, setTopupMsg] = useState("");
  const [proofFile, setProofFile] = useState<Record<string, File | null>>({});
  const [proofMsg, setProofMsg] = useState<Record<string, string>>({});
  const [uploading, setUploading] = useState<Record<string, boolean>>({});
  const [cancelling, setCancelling] = useState<Record<string, boolean>>({});
  const [cancelMsg, setCancelMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await authedFetch("/api/wallet");
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal memuat saldo.");
      setBalance(Number(body.balance ?? 0));
      setTx((body.transactions ?? []) as Tx[]);
      setTopups((body.topups ?? []) as Topup[]);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat saldo.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const pendingTopup = topups.find((t) => t.payment_status === "pending" || t.payment_status === "waiting_verification");

  async function createTopup(e: React.FormEvent) {
    e.preventDefault();
    const amt = customAmount.trim() ? Number(customAmount) : amount;
    if (!Number.isInteger(amt) || amt < 1000 || amt > 1000000) {
      setTopupMsg("Nominal top-up Rp1.000 – Rp1.000.000.");
      return;
    }
    setTopupMsg("");
    setCreating(true);
    try {
      const res = await authedFetch("/api/wallet/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amt }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal membuat top-up.");
      setTopupMsg(`Top-up Rp${amt.toLocaleString("id-ID")} dibuat — kamu dapat ${Number(body.coins).toLocaleString("id-ID")} 🪙 setelah disetujui. Scan QR DANA lalu upload buktinya di bawah.`);
      setCustomAmount("");
      await load();
    } catch (err) {
      setTopupMsg(err instanceof Error ? err.message : "Gagal membuat top-up.");
    } finally {
      setCreating(false);
    }
  }

  async function uploadProof(topupId: string) {
    const file = proofFile[topupId];
    if (!file) return;
    setUploading((p) => ({ ...p, [topupId]: true }));
    setProofMsg((p) => ({ ...p, [topupId]: "" }));
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await authedFetch(`/api/wallet/topup/${topupId}/proof`, { method: "POST", body: form });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal mengunggah bukti.");
      setProofMsg((p) => ({ ...p, [topupId]: body?.auto_approved ? `Bukti terkirim! Coin ${Number(body?.coins ?? 0).toLocaleString("id-ID")} sudah masuk otomatis 🎉` : "Bukti terkirim! Menunggu verifikasi owner." }));
      setProofFile((p) => ({ ...p, [topupId]: null }));
      await load();
    } catch (err) {
      setProofMsg((p) => ({ ...p, [topupId]: err instanceof Error ? err.message : "Gagal mengunggah bukti." }));
    } finally {
      setUploading((p) => ({ ...p, [topupId]: false }));
    }
  }

  async function cancelTopup(topupId: string) {
    if (!window.confirm("Batalkan top-up ini? Coin tidak akan masuk dan permintaanmu tidak diteruskan ke owner.")) return;
    setCancelling((p) => ({ ...p, [topupId]: true }));
    setCancelMsg("");
    try {
      const res = await authedFetch(`/api/wallet/topup/${topupId}/cancel`, { method: "POST" });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error || "Gagal membatalkan top-up.");
      setCancelMsg("Top-up dibatalkan.");
      await load();
    } catch (err) {
      setCancelMsg(err instanceof Error ? err.message : "Gagal membatalkan top-up.");
    } finally {
      setCancelling((p) => ({ ...p, [topupId]: false }));
    }
  }

  if (loading) return <p>Memuat saldo…</p>;
  if (error) return <p>{error} <button className="btn" type="button" onClick={() => void load()}>Coba lagi</button></p>;

  return (
    <div>
      {/* Saldo */}
      <div className="card" style={{ padding: 20, textAlign: "center", background: "linear-gradient(135deg, #fff6d8, #ffe9f3)" }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: "#6b4a45" }}>SALDO COIN KAMU</div>
        <div style={{ fontSize: 40, fontWeight: 800 }}>{balance !== null ? formatCoins(balance) : "…"}</div>
        <div style={{ fontSize: 12, color: "#987f87" }}>1 coin = Rp{COIN_RATE} · dipakai buat hadiah di Nobar & belanja di toko</div>
      </div>

      {/* Isi coin */}
      <div className="card" style={{ padding: 16, marginTop: 12 }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>💰 Isi Coin</h3>
        <form onSubmit={createTopup}>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
            {QUICK_AMOUNTS.map((a) => (
              <button
                key={a}
                type="button"
                className="btn"
                style={amount === a && !customAmount ? undefined : { background: "#fff", color: "#3B2320" }}
                onClick={() => { setAmount(a); setCustomAmount(""); }}
              >
                Rp{a.toLocaleString("id-ID")} = {Math.floor(a / COIN_RATE)} 🪙
              </button>
            ))}
          </div>
          <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
            Atau nominal lain (Rp1.000 – Rp1.000.000)
            <input
              type="number"
              min={1000}
              max={1000000}
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              placeholder="Contoh: 15000"
              style={{ maxWidth: 220 }}
            />
          </label>
          <button className="btn" type="submit" disabled={creating} style={{ marginTop: 12 }}>
            {creating ? "…" : "Buat Top-up"}
          </button>
        </form>
        {topupMsg ? <p style={{ margin: "10px 0 0", fontSize: 14 }}>{topupMsg}</p> : null}
      </div>

      {/* Bayar + bukti untuk top-up yang menunggu */}
      {pendingTopup ? (
        <div className="card" style={{ padding: 16, marginTop: 12 }}>
          <h3 style={{ margin: "0 0 6px", fontSize: 16 }}>Bayar Top-up Rp{Number(pendingTopup.amount).toLocaleString("id-ID")} ({Math.floor(Number(pendingTopup.amount) / COIN_RATE)} 🪙)</h3>
          <p style={{ margin: "0 0 10px", fontSize: 14 }}>Status: {topupStatusLabel(pendingTopup.payment_status)}</p>
          <img src="/dana-qr-card.png" alt="QR DANA" style={{ width: 220, borderRadius: 12, border: "2px solid #F2D7DD" }} />
          <p style={{ fontSize: 13, color: "#987f87" }}>Scan QR DANA di atas, bayar tepat Rp{Number(pendingTopup.amount).toLocaleString("id-ID")}, lalu upload bukti transfernya.</p>
          <p style={{ fontSize: 13, color: "#987f87" }}>Kalau notifikasi DANA sudah masuk dan bukti sudah diunggah, coin langsung masuk otomatis. Kalau belum cocok, permintaanmu dikirim ke owner sekitar 1 menit setelah bukti diunggah — sebelum itu kamu masih bisa membatalkannya.</p>
          <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
            Foto bukti transfer (gambar, maks 5 MB)
            <input
              className="input"
              type="file"
              accept="image/*"
              onChange={(e) => setProofFile((p) => ({ ...p, [pendingTopup.id]: e.target.files?.[0] ?? null }))}
            />
          </label>
          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            <button className="btn" type="button" disabled={!proofFile[pendingTopup.id] || uploading[pendingTopup.id]} onClick={() => void uploadProof(pendingTopup.id)}>
              {uploading[pendingTopup.id] ? "Mengunggah…" : "Kirim bukti pembayaran"}
            </button>
            <button className="btn secondary" type="button" disabled={cancelling[pendingTopup.id]} onClick={() => void cancelTopup(pendingTopup.id)}>
              {cancelling[pendingTopup.id] ? "…" : "🚫 Batalkan top-up"}
            </button>
          </div>
          {proofMsg[pendingTopup.id] ? <p style={{ fontSize: 13 }}>{proofMsg[pendingTopup.id]}</p> : null}
          {cancelMsg ? <p style={{ fontSize: 13 }}>{cancelMsg}</p> : null}
        </div>
      ) : null}

      {/* Riwayat top-up */}
      <div className="card" style={{ padding: 16, marginTop: 12 }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>🧾 Riwayat Top-up</h3>
        {topups.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14 }}>Belum ada top-up.</p>
        ) : (
          topups.map((t) => (
            <div key={t.id} style={{ display: "flex", gap: 8, padding: "8px 0", borderTop: "1px dashed #e8d5c0", fontSize: 14, alignItems: "center" }}>
              <div style={{ flex: 1 }}>
                <b>Rp{Number(t.amount).toLocaleString("id-ID")}</b> = {Math.floor(Number(t.amount) / COIN_RATE)} 🪙
                <div style={{ fontSize: 12, color: "#987f87" }}>{fmtDate(t.created_at)}</div>
              </div>
              <span style={{ fontSize: 12, fontWeight: 700 }}>{topupStatusLabel(t.payment_status)}</span>
              {(t.payment_status === "pending" || t.payment_status === "waiting_verification") && t.id !== pendingTopup?.id ? (
                <button type="button" className="btn secondary" disabled={cancelling[t.id]} onClick={() => void cancelTopup(t.id)} style={{ fontSize: 12, padding: "6px 10px" }}>
                  Batalkan
                </button>
              ) : null}
            </div>
          ))
        )}
      </div>

      {/* Riwayat transaksi coin */}
      <div className="card" style={{ padding: 16, marginTop: 12 }}>
        <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>🪙 Riwayat Coin</h3>
        {tx.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14 }}>Belum ada transaksi coin. Coin masuk dari top-up, keluar buat hadiah & belanja.</p>
        ) : (
          tx.map((t) => (
            <div key={t.id} style={{ display: "flex", gap: 8, padding: "8px 0", borderTop: "1px dashed #e8d5c0", fontSize: 14 }}>
              <div style={{ flex: 1 }}>
                <b>{TX_LABEL[t.type] ?? t.type}</b> — {t.description}
                <div style={{ fontSize: 12, color: "#987f87" }}>{fmtDate(t.created_at)}{t.reference_code ? ` · ${t.reference_code}` : ""}</div>
              </div>
              <span style={{ fontWeight: 800, color: t.amount >= 0 ? "#2e7d32" : "#b3261e" }}>
                {t.amount >= 0 ? "+" : ""}{t.amount.toLocaleString("id-ID")} 🪙
              </span>
            </div>
          ))
        )}
        <p style={{ margin: "12px 0 0", fontSize: 12, color: "#987f87" }}>
          Lihat hadiah yang kamu terima & kirim di <Link href="/profil">Profil → 🎁 Hadiah</Link>.
        </p>
      </div>
    </div>
  );
}
