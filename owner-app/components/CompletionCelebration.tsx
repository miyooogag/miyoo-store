"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const COLORS = ["#f472b6", "#facc15", "#34d399", "#60a5fa", "#a78bfa", "#fb923c"];
const SHAPES = ["★", "✦", "●", "◆"];

type Piece = { left: number; delay: number; duration: number; size: number; color: string; shape: string };

// Suara pop lucu dari Web Audio (tanpa file audio eksternal): tiga nada pendek naik.
// Dipanggil dari gestur pengguna di Dashboard Owner, dan saat halaman detail
// pembeli menampilkan pesanan yang sudah selesai (browser boleh membisukannya
// bila autoplay belum diizinkan — confetti tetap tampil).
export function playPopSound() {
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    const ctx = new Ctor();
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * 0.6, start);
      osc.frequency.exponentialRampToValueAtTime(freq, start + 0.08);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.16, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.25);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 1500);
  } catch {
    // Suara bersifat opsional; abaikan bila Web Audio tidak tersedia.
  }
}

// Efek perayaan ringan saat pesanan selesai: confetti + bintang jatuh dan pesan.
// `trigger` berubah setiap kali perayaan harus muncul (mis. nomor urut klik
// "Tandai Selesai" di Owner, atau kode pesanan di halaman detail pembeli).
// `onceKey` (opsional) membuat efek hanya muncul sekali per sesi browser
// untuk pesanan itu, supaya refresh halaman tidak mengulanginya.
// Lapisan memakai pointer-events-none sehingga tidak menutupi tombol apa pun.
export default function CompletionCelebration({
  trigger,
  onceKey,
  message = "🎉 Pesanan selesai! Terima kasih 🎉",
}: {
  trigger: string | number | null | undefined;
  onceKey?: string;
  message?: string;
}) {
  const [visible, setVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const lastTrigger = useRef<string | number | null | undefined>(undefined);
  const pieces = useMemo<Piece[]>(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        left: (i * 37 + 11) % 100,
        delay: (i % 7) * 0.12,
        duration: 2.6 + ((i * 13) % 10) / 10,
        size: 14 + ((i * 7) % 3) * 5,
        color: COLORS[i % COLORS.length],
        shape: SHAPES[i % SHAPES.length],
      })),
    []
  );

  useEffect(() => {
    if (!trigger || trigger === lastTrigger.current) return;
    lastTrigger.current = trigger;
    if (onceKey) {
      try {
        const key = `miyoo-celebrated-${onceKey}`;
        if (window.sessionStorage.getItem(key)) return;
        window.sessionStorage.setItem(key, "1");
      } catch {
        // Abaikan bila sessionStorage tidak tersedia.
      }
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReducedMotion(reduced);
    setVisible(true);
    playPopSound();
    const timer = window.setTimeout(() => setVisible(false), reduced ? 2500 : 4000);
    return () => window.clearTimeout(timer);
  }, [trigger, onceKey]);

  if (!visible) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <style>{`@keyframes miyoo-celebration-fall { 0% { transform: translateY(-8vh) rotate(0deg); opacity: 1; } 85% { opacity: 1; } 100% { transform: translateY(108vh) rotate(540deg); opacity: 0; } }`}</style>
      {!reducedMotion &&
        pieces.map((p, i) => (
          <span
            key={i}
            style={{
              left: `${p.left}%`,
              top: "-6vh",
              fontSize: p.size,
              color: p.color,
              animation: `miyoo-celebration-fall ${p.duration}s ${p.delay}s ease-in both`,
            }}
            className="absolute select-none"
          >
            {p.shape}
          </span>
        ))}
      <div className="absolute left-1/2 top-16 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/95 px-4 py-2 text-sm font-bold text-pink-600 shadow-lg ring-1 ring-pink-200">
        {message}
      </div>
    </div>
  );
}
