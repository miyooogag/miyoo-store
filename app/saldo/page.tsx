// Halaman Saldo Coin — login wajib (dicek di panel lewat API).
import Header from "@/components/Header";
import SaldoPanel from "@/components/SaldoPanel";

export default function SaldoPage() {
  return (
    <>
      <Header />
      <main className="container" style={{ paddingTop: 24, paddingBottom: 48 }}>
        <span className="pill">SALDO COIN</span>
        <h1 style={{ fontSize: 30, margin: "9px 0 4px" }}>Saldo Coin 🪙</h1>
        <p style={{ margin: "0 0 16px", color: "#6b4a45" }}>
          1 coin = Rp20. Isi coin pakai DANA, dipakai buat kirim hadiah di Nobar & belanja di toko.
        </p>
        <SaldoPanel />
      </main>
    </>
  );
}
