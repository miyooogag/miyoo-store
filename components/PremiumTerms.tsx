// Pemberitahuan istilah akun premium (Disney+ dkk) di beranda:
// pembeli bisa baca arti 10u / 6u / Private / h sebelum beli,
// biar gampang dipahami dan tidak salah pilih produk.
const TERMS: { term: string; desc: string }[] = [
  {
    term: "u = User",
    desc: "Jumlah orang yang sharing 1 akun. Contoh: 10u artinya 1 akun dipakai bareng 10 orang, kamu dapat 1 profil sendiri.",
  },
  {
    term: "h = Hari",
    desc: "Durasi akun. 1h = 1 hari, 3h = 3 hari, 7h = 7 hari, sebulan = 1 bulan.",
  },
  {
    term: "10u — Sharing",
    desc: "Akun dipakai bareng 10 orang. Paling murah karena patungan ramai-ramai.",
  },
  {
    term: "6u — Sharing",
    desc: "Akun dipakai bareng 6 orang. Lebih sedikit orangnya, lebih stabil, harganya sedikit lebih mahal dari 10u.",
  },
  {
    term: "Private (tanpa angka, contoh: Disney+)",
    desc: "Akun cuma buat kamu sendiri. Login pakai email & password sendiri, bisa dipakai di semua device. Paling aman, paling mahal.",
  },
  {
    term: "Garansi",
    desc: "Berlaku kalau kamu kirim review + screenshot login. Kalau tidak kirim, no garansi.",
  },
];

export default function PremiumTerms() {
  return (
    <section className="container" style={{ padding: "8px 0 4px" }}>
      <div style={{ background: "#FFF7E8", border: "2px solid #F3D9A4", borderRadius: 18, padding: "18px 20px", boxShadow: "0 4px 0 rgba(59,35,32,.08)" }}>
        <span className="pill">PANDUAN PEMBELI</span>
        <h2 style={{ fontSize: 22, margin: "9px 0 4px" }}>📖 Istilah Akun Premium — baca dulu sebelum beli</h2>
        <p style={{ margin: "0 0 14px", color: "#6b4a45", fontSize: 14 }}>
          Biar nggak bingung pas beli akun premium (Disney+ dan sejenisnya), ini arti istilahnya:
        </p>
        <div style={{ display: "grid", gap: 10 }}>
          {TERMS.map((t) => (
            <div key={t.term} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
              <span style={{ flexShrink: 0, background: "#DE4A5B", color: "#fff", fontWeight: 800, fontSize: 13, borderRadius: 999, padding: "4px 10px", marginTop: 1 }}>{t.term}</span>
              <span style={{ fontSize: 14, lineHeight: 1.55 }}>{t.desc}</span>
            </div>
          ))}
        </div>
        <p style={{ margin: "14px 0 0", fontSize: 14, lineHeight: 1.55, borderTop: "1px dashed #E8C98F", paddingTop: 12 }}>
          <strong>🛒 Cara beli:</strong> pilih produk → buat pesanan → tekan tombol hijau{" "}
          <strong>“Kirim Pesanan ke WhatsApp Owner”</strong>. Pesanan langsung masuk ke WA owner, owner bantu proses pembayarannya.
        </p>
      </div>
    </section>
  );
}
