// Avatar + frame border — bingkainya PAS di avatar (pembeli & owner).
// Tanpa border: avatar bulat biasa (atau lingkaran inisial kalau tidak ada foto).
// borderKey: "eksklusif" = frame gambar + api (seperti dulu); salah satu dari
// 9 key Toko Border = efek animasi CSS (app/borders.css); null = avatar biasa.
// Prop lama hasBorder tetap jalan: hasBorder=true dipetakan ke "eksklusif"
// supaya pemakaian lama tidak rusak.
"use client";
import { isShopBorderKey } from "@/lib/borders";

function shopEffects(key: string) {
  switch (key) {
    case "neon-cyber":
      return (
        <>
          <span className="core" aria-hidden />
          <span className="ring-a" aria-hidden />
          <span className="ring-b" aria-hidden />
          <span className="scan" aria-hidden />
          <span className="orbit" aria-hidden><i /><i /><i /></span>
        </>
      );
    case "emas-kerajaan":
      return (
        <>
          <span className="glow" aria-hidden />
          <span className="ring-a" aria-hidden />
          <span className="ring-b" aria-hidden />
          <span className="crown" aria-hidden />
          <span className="gem" aria-hidden />
          <span className="spark" style={{ top: "10%", left: "5%" }} aria-hidden>✦</span>
          <span className="spark" style={{ top: "24%", right: "3%", animationDelay: ".6s" }} aria-hidden>✦</span>
          <span className="spark" style={{ bottom: "14%", left: "8%", animationDelay: "1.1s" }} aria-hidden>✦</span>
        </>
      );
    case "api-biru":
      return (
        <>
          <span className="glow" aria-hidden />
          <span className="ring-a" aria-hidden />
          <span className="flame" style={{ left: "16%" }} aria-hidden />
          <span className="flame f2" style={{ left: "44%", animationDelay: ".3s" }} aria-hidden />
          <span className="flame f3" style={{ left: "68%", animationDelay: ".55s" }} aria-hidden />
          <span className="ember" style={{ left: "24%" }} aria-hidden />
          <span className="ember" style={{ left: "52%", animationDelay: ".8s" }} aria-hidden />
          <span className="ember" style={{ left: "74%", animationDelay: "1.4s" }} aria-hidden />
        </>
      );
    case "sakura-mekar":
      return (
        <>
          <span className="glow" aria-hidden />
          <span className="ring-a" aria-hidden />
          <span className="ring-b" aria-hidden />
          <span className="petal" style={{ left: "12%" }} aria-hidden />
          <span className="petal" style={{ left: "30%", animationDelay: "1.2s", animationDuration: "6.2s" }} aria-hidden />
          <span className="petal" style={{ left: "48%", animationDelay: "2.4s" }} aria-hidden />
          <span className="petal" style={{ left: "66%", animationDelay: ".7s", animationDuration: "7s" }} aria-hidden />
          <span className="petal" style={{ left: "82%", animationDelay: "3.1s", animationDuration: "5.2s" }} aria-hidden />
        </>
      );
    case "kelinci-pink":
      return (
        <>
          <span className="glow" aria-hidden />
          <span className="ring-a" aria-hidden />
          <span className="ear l" aria-hidden />
          <span className="ear r" aria-hidden />
          <span className="heart" style={{ left: "14%", animationDelay: ".4s" }} aria-hidden>♥</span>
          <span className="heart" style={{ right: "12%", animationDelay: "1.3s" }} aria-hidden>♥</span>
          <span className="heart" style={{ left: "44%", animationDelay: "2.1s" }} aria-hidden>♥</span>
        </>
      );
    case "permen-manis":
      return (
        <>
          <span className="glow" aria-hidden />
          <span className="ring-candy" aria-hidden />
          <span className="ring-b" aria-hidden />
          <span className="dot" style={{ left: "8%", top: "20%", background: "#ff8fb3" }} aria-hidden />
          <span className="dot" style={{ right: "6%", top: "34%", background: "#7dd3fc", animationDelay: ".7s" }} aria-hidden />
          <span className="dot" style={{ left: "14%", bottom: "18%", background: "#fde68a", animationDelay: "1.2s" }} aria-hidden />
          <span className="dot" style={{ right: "12%", bottom: "24%", background: "#c4b5fd", animationDelay: "1.8s" }} aria-hidden />
        </>
      );
    case "darah-menetes":
      return (
        <>
          <span className="ring-a" aria-hidden />
          <span className="drip" style={{ left: "14%", height: "0.153em" }} aria-hidden />
          <span className="drip" style={{ left: "38%", height: "0.224em" }} aria-hidden />
          <span className="drip" style={{ left: "62%", height: "0.129em" }} aria-hidden />
          <span className="drip" style={{ left: "84%", height: "0.188em" }} aria-hidden />
          <span className="drop" style={{ left: "40%" }} aria-hidden />
          <span className="drop" style={{ left: "64%", animationDelay: "1.2s" }} aria-hidden />
        </>
      );
    case "hantu-melayang":
      return (
        <>
          <span className="fog" style={{ top: "6%", left: "4%" }} aria-hidden />
          <span className="fog" style={{ bottom: "8%", right: "6%", animationDelay: "2s" }} aria-hidden />
          <span className="ring-a" aria-hidden />
          <span className="ghost" aria-hidden><i /><i /></span>
          <span className="orb" style={{ left: "16%", top: "24%" }} aria-hidden />
          <span className="orb" style={{ right: "20%", bottom: "22%", animationDelay: "1.4s" }} aria-hidden />
          <span className="orb" style={{ left: "8%", bottom: "34%", animationDelay: "2.6s" }} aria-hidden />
        </>
      );
    case "tengkorak":
      return (
        <>
          <span className="glow" aria-hidden />
          <span className="ring-a" aria-hidden />
          <span className="orbit" aria-hidden><i>☠</i><i>☠</i><i>☠</i></span>
          <span className="bone" style={{ left: "22%", bottom: "0.012em", transform: "rotate(-24deg)" }} aria-hidden />
          <span className="bone" style={{ right: "20%", bottom: "0.035em", transform: "rotate(18deg)" }} aria-hidden />
        </>
      );
    default:
      return null;
  }
}

export default function BorderAvatar({
  src,
  name,
  size = 40,
  hasBorder = false,
  embers = false,
  borderKey,
}: {
  src: string | null;
  name: string;
  size?: number;
  hasBorder?: boolean;
  embers?: boolean;
  borderKey?: string | null;
}) {
  const initial = (name.trim()[0] ?? "?").toUpperCase();
  const effectiveKey = borderKey ?? (hasBorder ? "eksklusif" : null);
  const isShop = effectiveKey !== null && isShopBorderKey(effectiveKey);
  // Frame hampir persegi (512x498); tinggi = lebar x 0.973.
  const h = effectiveKey === "eksklusif" ? Math.round(size * 0.973) : size;

  if (isShop) {
    // Border Toko: foto 62% di tengah (seperti referensi), efek animasi
    // CSS di sekelilingnya. fontSize = size supaya em di borders.css
    // berskala mengikuti ukuran avatar.
    return (
      <span
        className={`bshop bshop-${effectiveKey}`}
        style={{ position: "relative", display: "inline-block", width: size, height: size, flex: "none", fontSize: size }}
        title={name}
      >
        {src ? (
          <img className="bshop-ava" src={src} alt={name} draggable={false} />
        ) : (
          <span
            className="bshop-ava"
            style={{
              background: "#DE4A5B",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: Math.max(10, size * 0.65 * 0.42),
            }}
          >
            {initial}
          </span>
        )}
        {shopEffects(effectiveKey)}
      </span>
    );
  }

  const hasExclusive = effectiveKey === "eksklusif";
  return (
    <span
      style={{ position: "relative", display: "inline-block", width: size, height: h, flex: "none" }}
      title={name}
    >
      {hasExclusive ? <span className="border-ava-fire" aria-hidden /> : null}
      {src ? (
        <img
          src={src}
          alt={name}
          style={{
            position: "absolute",
            // Foto 65% dari lebar frame: tepinya masuk ke bawah hiasan frame
            // (lubang frame ~58%), jadi foto duduk PAS di bingkai, tidak ngambang.
            width: hasExclusive ? "65%" : "100%",
            aspectRatio: "1",
            borderRadius: "50%",
            left: "50%",
            top: "50%",
            transform: "translate(-50%, -50%)",
            objectFit: "cover",
            background: "#2a1838",
            border: hasExclusive ? undefined : "2px solid #f7afcb",
          }}
        />
      ) : (
        <span
          style={{
            position: "absolute",
            width: hasExclusive ? "65%" : "100%",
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
            fontSize: Math.max(10, (hasExclusive ? size * 0.65 : size) * 0.42),
            border: hasExclusive ? undefined : "2px solid #f7afcb",
          }}
        >
          {initial}
        </span>
      )}
      {hasExclusive ? (
        <img
          src="/border-eksklusif.png"
          alt=""
          aria-hidden
          draggable={false}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
        />
      ) : null}
      {hasExclusive && embers ? (
        <>
          <span className="border-ava-ember" style={{ left: "22%" }} aria-hidden />
          <span className="border-ava-ember e2" style={{ left: "32%" }} aria-hidden />
          <span className="border-ava-ember e3" style={{ left: "14%" }} aria-hidden />
        </>
      ) : null}
    </span>
  );
}
