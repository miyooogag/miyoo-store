// Maskot MIYOO STORE — animasi ala Live2D (natural, bukan kaku):
// idle: napas pelan + kedip acak (kadang double-blink) + goyang kepala halus.
// Tap: lompat kecil + hati melayang (cooldown 1 detik).
// Tambah keranjang / checkout sukses: lompat senang + burst hati.
// Menghormati prefers-reduced-motion (semua animasi mati).
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { MASCOT_CUTOUT } from "@/lib/site";
import { MASCOT_CELEBRATE_EVENT, MASCOT_CELEBRATE_FLAG } from "@/lib/cart";

type Heart = { id: number; left: number; size: number; delay: number; drift: number };

function makeHearts(count: number, nextId: () => number): Heart[] {
  return Array.from({ length: count }, () => ({
    id: nextId(),
    left: 18 + Math.random() * 64, // % dari lebar maskot
    size: 15 + Math.random() * 10,
    delay: Math.random() * 0.22,
    drift: (Math.random() - 0.5) * 64,
  }));
}

export default function Mascot() {
  const [blinking, setBlinking] = useState(false);
  const [hop, setHop] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [reducedMotion, setReducedMotion] = useState(false);
  const idRef = useRef(0);
  const lastTapRef = useRef(0);
  const nextId = useCallback(() => ++idRef.current, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Kedip acak tiap 2,5–6 detik, kadang double-blink.
  useEffect(() => {
    if (reducedMotion) return;
    let alive = true;
    const timers: number[] = [];
    const schedule = (ms: number) => {
      timers.push(
        window.setTimeout(() => {
          if (!alive) return;
          setBlinking(true);
          const dbl = Math.random() < 0.25;
          timers.push(
            window.setTimeout(() => {
              if (!alive) return;
              setBlinking(false);
              if (dbl) {
                timers.push(
                  window.setTimeout(() => {
                    if (!alive) return;
                    setBlinking(true);
                    timers.push(
                      window.setTimeout(() => {
                        if (alive) setBlinking(false);
                      }, 170)
                    );
                  }, 170)
                );
              }
              schedule(2500 + Math.random() * 3500);
            }, 170)
          );
        }, ms)
      );
    };
    schedule(1800 + Math.random() * 2000);
    return () => {
      alive = false;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [reducedMotion]);

  // Rayakan: lompat senang + burst 4 hati kecil.
  const celebrate = useCallback(() => {
    if (reducedMotion) return;
    const spawned = makeHearts(4, nextId);
    const ids = new Set(spawned.map((h) => h.id));
    setCelebrating(true);
    setHearts((prev) => [...prev, ...spawned]);
    window.setTimeout(() => {
      setCelebrating(false);
      setHearts((prev) => prev.filter((h) => !ids.has(h.id)));
    }, 1400);
  }, [reducedMotion, nextId]);

  // Dengarkan tambah-keranjang; checkout sukses di halaman lain dicek lewat
  // sessionStorage saat kembali ke beranda.
  useEffect(() => {
    const onEvent = () => celebrate();
    window.addEventListener(MASCOT_CELEBRATE_EVENT, onEvent);
    try {
      if (sessionStorage.getItem(MASCOT_CELEBRATE_FLAG)) {
        sessionStorage.removeItem(MASCOT_CELEBRATE_FLAG);
        window.setTimeout(() => celebrate(), 600);
      }
    } catch {
      // Abaikan bila sessionStorage tidak tersedia.
    }
    return () => window.removeEventListener(MASCOT_CELEBRATE_EVENT, onEvent);
  }, [celebrate]);

  const onTap = () => {
    if (reducedMotion) return;
    const now = Date.now();
    if (now - lastTapRef.current < 1000) return; // cooldown 1 detik
    lastTapRef.current = now;
    const one: Heart = {
      id: nextId(),
      left: 30 + Math.random() * 40,
      size: 18 + Math.random() * 6,
      delay: 0,
      drift: (Math.random() - 0.5) * 40,
    };
    setHop(true);
    setHearts((prev) => [...prev, one]);
    window.setTimeout(() => {
      setHop(false);
      setHearts((prev) => prev.filter((h) => h.id !== one.id));
    }, 1200);
  };

  const wrapClass = [
    "pixel-hero-mascot-wrap",
    blinking ? "mascot-blinking" : "",
    hop ? "mascot-hop" : "",
    celebrating ? "mascot-celebrate" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={wrapClass}
      role="button"
      tabIndex={0}
      aria-label="Maskot MIYOO STORE — ketuk untuk menyapa"
      title="Ketuk maskot ♡"
      onClick={onTap}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onTap();
        }
      }}
    >
      <img
        src={MASCOT_CUTOUT}
        alt="Maskot MIYOO STORE — gadis pirang berkacamata membawa keranjang roti"
        className="pixel-hero-mascot"
        draggable={false}
      />
      <span aria-hidden className="mascot-eyelid mascot-eyelid-left" />
      <span aria-hidden className="mascot-eyelid mascot-eyelid-right" />
      {hearts.map((h) => (
        <span
          key={h.id}
          aria-hidden
          className="mascot-heart"
          style={{
            left: `${h.left}%`,
            fontSize: h.size,
            animationDelay: `${h.delay}s`,
            "--drift": `${h.drift}px`,
          } as React.CSSProperties}
        >
          ♡
        </span>
      ))}
    </div>
  );
}
