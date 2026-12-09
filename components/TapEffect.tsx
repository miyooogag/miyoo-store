// Efek ketuk: setiap pointerdown menampilkan tangan pixel di titik ketuk.
// Tanpa suara. Maks 6 tangan bersamaan, animasi menghilang ~450ms,
// pointer-events-none sehingga tidak pernah memblokir klik asli.
"use client";
import { useEffect, useRef, useState } from "react";

type Tap = { id: number; x: number; y: number };

export default function TapEffect() {
  const [taps, setTaps] = useState<Tap[]>([]);
  const idRef = useRef(0);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const id = ++idRef.current;
      setTaps((prev) => [...prev.slice(-5), { id, x: e.clientX, y: e.clientY }]);
      window.setTimeout(() => setTaps((prev) => prev.filter((t) => t.id !== id)), 480);
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, []);

  return (
    <div aria-hidden className="tap-layer">
      {taps.map((t) => (
        <img
          key={t.id}
          src="/tap-hand.png"
          alt=""
          className="tap-hand"
          style={{ left: t.x - 22, top: t.y - 26 }}
        />
      ))}
    </div>
  );
}
