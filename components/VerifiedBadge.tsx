// Centang biru (verified) — lencana resmi toko/owner MIYOO STORE.
// Lingkaran biru dengan centang putih, dipakai di samping nama toko dan
// label "Owner MIYOO" supaya pembeli yakin akunnya asli.
export default function VerifiedBadge({ size = 16 }: { size?: number }) {
  return (
    <span
      title="Terverifikasi — akun resmi MIYOO STORE"
      aria-label="Terverifikasi"
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: "50%",
        background: "#1D9BF0",
        color: "#fff",
        fontSize: Math.round(size * 0.62),
        fontWeight: 800,
        lineHeight: 1,
        verticalAlign: "middle",
        marginLeft: 4,
        flexShrink: 0,
      }}
    >
      ✓
    </span>
  );
}
