// Avatar + frame border eksklusif — bingkainya PAS di avatar (pembeli & owner).
// Tanpa border: avatar bulat biasa (atau lingkaran inisial kalau tidak ada foto).
// Dengan border: foto mengecil ke tengah lubang frame, frame menempel presisi,
// plus efek api (kilau berkedip + bara naik) kalau ukurannya cukup besar.
"use client";

export default function BorderAvatar({
  src,
  name,
  size = 40,
  hasBorder = false,
  embers = false,
}: {
  src: string | null;
  name: string;
  size?: number;
  hasBorder?: boolean;
  embers?: boolean;
}) {
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  // Frame hampir persegi (512x498); tinggi = lebar x 0.973.
  const h = hasBorder ? Math.round(size * 0.973) : size;
  return (
    <span
      style={{ position: "relative", display: "inline-block", width: size, height: h, flex: "none" }}
      title={name}
    >
      {hasBorder ? <span className="border-ava-fire" aria-hidden /> : null}
      {src ? (
        <img
          src={src}
          alt={name}
          style={{
            position: "absolute",
            // Foto 65% dari lebar frame: tepinya masuk ke bawah hiasan frame
            // (lubang frame ~58%), jadi foto duduk PAS di bingkai, tidak ngambang.
            width: hasBorder ? "65%" : "100%",
            aspectRatio: "1",
            borderRadius: "50%",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            objectFit: "cover",
            background: "#2a1838",
            border: hasBorder ? undefined : "2px solid #f7afcb",
          }}
        />
      ) : (
        <span
          style={{
            position: "absolute",
            width: hasBorder ? "65%" : "100%",
            aspectRatio: "1",
            borderRadius: "50%",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            background: "#DE4A5B",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: 800,
            fontSize: Math.max(10, (hasBorder ? size * 0.65 : size) * 0.42),
            border: hasBorder ? undefined : "2px solid #f7afcb",
          }}
        >
          {initial}
        </span>
      )}
      {hasBorder ? (
        <img
          src="/border-eksklusif.png"
          alt=""
          aria-hidden
          draggable={false}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
        />
      ) : null}
      {hasBorder && embers ? (
        <>
          <span className="border-ava-ember" style={{ left: "22%" }} aria-hidden />
          <span className="border-ava-ember e2" style={{ left: "32%" }} aria-hidden />
          <span className="border-ava-ember e3" style={{ left: "14%" }} aria-hidden />
        </>
      ) : null}
    </span>
  );
}
