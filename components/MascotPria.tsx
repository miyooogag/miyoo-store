// Maskot pria MIYOO STORE: potret sebatas bahu, 9 ekspresi.
// Di-tap/di-klik -> ekspresi berganti acak + bubble chat berisi kata-kata.
// Tanpa suara (suara maskot lama sudah dihapus).
"use client";
import { useEffect, useRef, useState } from "react";

const EKSPRESI = [
  { src: "/maskot-pria/ekspresi-1.png", alt: "Maskot tersenyum lebar" },
  { src: "/maskot-pria/ekspresi-2.png", alt: "Maskot sedang berpikir" },
  { src: "/maskot-pria/ekspresi-3.png", alt: "Maskot berwajah serius" },
  { src: "/maskot-pria/ekspresi-4.png", alt: "Maskot mengedipkan mata" },
  { src: "/maskot-pria/ekspresi-5.png", alt: "Maskot melirik ke samping" },
  { src: "/maskot-pria/ekspresi-6.png", alt: "Maskot memberi tanda peace" },
  { src: "/maskot-pria/ekspresi-7.png", alt: "Maskot tertawa" },
  { src: "/maskot-pria/ekspresi-8.png", alt: "Maskot kaget" },
  { src: "/maskot-pria/ekspresi-9.png", alt: "Maskot heboh dengan dua tangan" },
];

const KATA_KATA = [
  "Halo! Selamat datang di MIYOO STORE ♡",
  "Lagi cari apa hari ini?",
  "Katalognya dicek dulu yuk, siapa tahu ada yang kamu suka!",
  "Bayar via DANA aja, gampang kok!",
  "Ada yang ditanyain? Chat owner langsung aja ya.",
  "Produk digital di sini dikirim manual setelah pembayaran terverifikasi.",
  "Jangan lupa login biar pesananmu tersimpan!",
  "Hehe, ketemu lagi! Lagi cari produk apa?",
  "Toko buka terus — pembayaran diproses manual sama owner.",
  "Tap aku lagi dong, aku punya banyak ekspresi!",
];

export default function MascotPria() {
  const [idx, setIdx] = useState(0);
  const [kata, setKata] = useState<string | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const onTap = () => {
    let next = idx;
    while (next === idx) next = Math.floor(Math.random() * EKSPRESI.length);
    setIdx(next);
    setKata(KATA_KATA[Math.floor(Math.random() * KATA_KATA.length)]);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setKata(null), 4500);
  };

  const e = EKSPRESI[idx];
  return (
    <div className="mascot-pria-stage">
      {kata ? (
        <div className="mascot-pria-bubble" role="status" aria-live="polite">
          {kata}
        </div>
      ) : null}
      <button
        type="button"
        className="mascot-pria-btn"
        onClick={onTap}
        aria-label="Maskot toko — ketuk untuk mengganti ekspresi"
        title="Ketuk aku!"
      >
        <img
          key={e.src}
          src={e.src}
          alt={e.alt}
          className="mascot-pria-img"
          draggable={false}
        />
      </button>
      <p className="mascot-pria-hint" aria-hidden>
        👆 ketuk aku!
      </p>
    </div>
  );
}
