// Kotak bayar via DANA — transfer manual antar pengguna (bukan QRIS),
// jadi dana langsung masuk tanpa ditahan settlement.
// Utama: pembeli scan QR DANA owner (public/dana-qr.png), ketik jumlah
// persis, bayar. Cadangan (kalau QR belum dipasang): kirim manual ke nomor.
"use client";
import { useState } from "react";

export default function DanaPayBox({ amount, danaNumber = "", danaName = "" }: { amount: number; danaNumber?: string; danaName?: string }) {
  const [qrOk, setQrOk] = useState(true);
  const [copied, setCopied] = useState("");
  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  }
  return (
    <div style={{ background: "#FFF3BF", border: "2px solid #F39C3D", borderRadius: 14, padding: 14, textAlign: "center" }}>
      <p style={{ margin: "0 0 8px" }}>Bayar via DANA sebesar <strong>Rp {amount.toLocaleString("id-ID")}</strong></p>
      {qrOk ? (
        <>
          <img src="/dana-qr-card.png" alt="Kartu QR DANA MIYOO STORE" onError={() => setQrOk(false)} style={{ width: "100%", maxWidth: 440, height: "auto", background: "#fff", borderRadius: 12, padding: 8 }} />
          <p style={{ fontSize: 12, margin: "10px 0 0", color: "#987f87" }}>
            Scan QR ini di aplikasi DANA, lalu ketik jumlah di atas.
            {danaName || danaNumber ? <> a.n. {danaName}{danaName && danaNumber ? " " : ""}{danaNumber ? `(${danaNumber})` : ""}.</> : null}
          </p>
        </>
      ) : danaNumber ? (
        <>
          <p style={{ margin: "0 0 4px", fontSize: 20, fontWeight: 800 }}>{danaNumber}</p>
          <p style={{ margin: "0 0 12px" }}>a.n. {danaName}</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <button type="button" className="btn secondary" onClick={() => copy(danaNumber, "number")}>
              {copied === "number" ? "✓ Nomor disalin" : "Salin nomor DANA"}
            </button>
            <button type="button" className="btn secondary" onClick={() => copy(String(amount), "amount")}>
              {copied === "amount" ? "✓ Jumlah disalin" : "Salin jumlah"}
            </button>
          </div>
          <p style={{ fontSize: 12, margin: "10px 0 0", color: "#987f87" }}>
            Buka aplikasi DANA → Kirim Uang → tempel nomor &amp; jumlah di atas. Setelah bayar, upload bukti di bawah.
          </p>
        </>
      ) : (
        <p style={{ margin: 0 }}>QR belum bisa dimuat. Silakan <strong>hubungi owner lewat chat</strong> untuk instruksi pembayaran.</p>
      )}
    </div>
  );
}
