// Maskot pria MIYOO STORE: potret sebatas bahu, 9 ekspresi.
// Di-tap/di-klik -> ekspresi berganti acak + bubble chat berisi kata-kata
// + sound klik (public/sounds/click.mp3) bunyi SEKALI per tap, tidak loop.
// Ada tombol mute kecil (disimpan di localStorage).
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
  const [muted, setMuted] = useState(false);
  const timer = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef(false);

  useEffect(() => {
    try {
      const m = window.localStorage.getItem("miyoo-mascot-muted") === "1";
      setMuted(m);
      mutedRef.current = m;
    } catch {}
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const toggleMute = () => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    try {
      window.localStorage.setItem("miyoo-mascot-muted", next ? "1" : "0");
    } catch {}
  };

  const playClick = () => {
    if (mutedRef.current) return;
    try {
      if (!audioRef.current) audioRef.current = new Audio("/sounds/click.mp3");
      const a = audioRef.current;
      a.currentTime = 0; // di-tap lagi saat masih bunyi: mulai dari awal
      void a.play().catch(() => {});
    } catch {}
  };

  const onTap = () => {
    playClick();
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
      <button
        type="button"
        className="mascot-pria-mute"
        onClick={toggleMute}
        aria-label={muted ? "Nyalakan suara maskot" : "Bisukan suara maskot"}
        title={muted ? "Nyalakan suara" : "Bisukan suara"}
      >
        {muted ? "🔇" : "🔊"}
      </button>
    </div>
  );
}
