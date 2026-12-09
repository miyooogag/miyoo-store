// Maskot MIYOO STORE — cewek VTuber putih/pink, BERLAPIS ala Live2D asli.
// Bukan satu gambar datar: badan (base, lengan terhapus) + lengan kiri/kanan
// sebagai layer sendiri (part 52) + kelopak & pupil sebagai overlay.
// Posisi mata diukur langsung dari gambar (iris kiri (151,148),
// kanan (230,148); mata kiri x133-172, kanan x211-250, y138-158) —
// jadi kedip sinkron dan pupil tepat di atas iris terlukis.
// Idle: napas pelan + kedip acak (kadang double-blink) + mata ngelirik kanan-kiri.
// Tap: satu suara acak + animasi yang cocok dengan suaranya (lengan ikut gerak).
// Tap terus (5x dalam 3,5 dtk): maskot jatuh, lalu bangun lagi.
// Tambah keranjang / checkout sukses: lompat senang + burst hati.
// Menghormati prefers-reduced-motion (semua animasi visual mati).
"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { MASCOT_ARM_LEFT, MASCOT_ARM_RIGHT, MASCOT_BASE } from "@/lib/site";
import { MASCOT_CELEBRATE_EVENT, MASCOT_CELEBRATE_FLAG } from "@/lib/cart";

type Heart = { id: number; left: number; size: number; delay: number; drift: number };

type Mood = "wave" | "surprised" | "annoyed" | "sad";

const SOUNDS: { file: string; mood: Mood }[] = [
  { file: "/sounds/01_halooo-welcome-to-miyoo-store.mp3", mood: "wave" },
  { file: "/sounds/02_aduhhh.mp3", mood: "surprised" },
  { file: "/sounds/03_jangan-tekan-lagi.mp3", mood: "annoyed" },
  { file: "/sounds/04_huhu.mp3", mood: "sad" },
];

const MOOD_MS: Record<Mood, number> = {
  wave: 950,
  surprised: 750,
  annoyed: 800,
  sad: 1150,
};

const FALL_TAPS = 5;
const FALL_WINDOW_MS = 3500;
const FALL_MS = 2300;
const MUTE_KEY = "miyoo-mascot-muted";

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
  const [glance, setGlance] = useState<-1 | 0 | 1>(0);
  const [mood, setMood] = useState<Mood | null>(null);
  const [hop, setHop] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const [fallen, setFallen] = useState(false);
  const [hearts, setHearts] = useState<Heart[]>([]);
  const [muted, setMuted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const idRef = useRef(0);
  const lastTapRef = useRef(0);
  const tapTimesRef = useRef<number[]>([]);
  const moodTimerRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mutedRef = useRef(false);
  const nextId = useCallback(() => ++idRef.current, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    try {
      mutedRef.current = localStorage.getItem(MUTE_KEY) === "1";
      setMuted(mutedRef.current);
    } catch {
      // Abaikan bila localStorage tidak tersedia.
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      const next = !m;
      mutedRef.current = next;
      try {
        localStorage.setItem(MUTE_KEY, next ? "1" : "0");
      } catch {
        // Abaikan.
      }
      if (next && audioRef.current) audioRef.current.pause();
      return next;
    });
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

  // Ngelirik kanan-kiri: pupil + kepala miring halus, acak tiap 2,5–5 detik.
  useEffect(() => {
    if (reducedMotion) return;
    let alive = true;
    const timers: number[] = [];
    const schedule = (ms: number) => {
      timers.push(
        window.setTimeout(() => {
          if (!alive) return;
          const dir = (Math.random() < 0.5 ? -1 : 1) as -1 | 1;
          setGlance(dir);
          timers.push(
            window.setTimeout(() => {
              if (!alive) return;
              setGlance(0);
              schedule(2500 + Math.random() * 2500);
            }, 900 + Math.random() * 700)
          );
        }, ms)
      );
    };
    schedule(3000 + Math.random() * 2000);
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

  const playSound = useCallback((index: number) => {
    if (mutedRef.current) return;
    try {
      if (!audioRef.current) audioRef.current = new Audio();
      const a = audioRef.current;
      a.pause();
      a.src = SOUNDS[index].file;
      a.currentTime = 0;
      void a.play().catch(() => {
        // Abaikan bila browser menolak (mis. belum ada interaksi).
      });
    } catch {
      // Abaikan bila Audio tidak tersedia.
    }
  }, []);

  const showMood = useCallback((m: Mood) => {
    if (moodTimerRef.current !== null) window.clearTimeout(moodTimerRef.current);
    setMood(m);
    moodTimerRef.current = window.setTimeout(() => {
      setMood(null);
      moodTimerRef.current = null;
    }, MOOD_MS[m]);
  }, []);

  const triggerFall = useCallback(() => {
    setFallen(true);
    // Jatuh sambil bilang "aduhhh" / "jangan tekan lagi".
    playSound(Math.random() < 0.5 ? 1 : 2);
    window.setTimeout(() => setFallen(false), FALL_MS);
  }, [playSound]);

  const onTap = () => {
    if (reducedMotion || fallen) return;
    const now = Date.now();
    // Hitung tap beruntun untuk jatuh (tanpa cooldown, biar tap cepat kehitung).
    const times = tapTimesRef.current.filter((t) => now - t < FALL_WINDOW_MS);
    times.push(now);
    tapTimesRef.current = times;
    if (times.length >= FALL_TAPS) {
      tapTimesRef.current = [];
      triggerFall();
      return;
    }
    // Jeda antar suara/animasi supaya tidak menumpuk.
    if (now - lastTapRef.current < 300) return;
    lastTapRef.current = now;
    const i = Math.floor(Math.random() * SOUNDS.length);
    playSound(i);
    showMood(SOUNDS[i].mood);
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
    fallen ? "mascot-fallen" : "",
    mood === "surprised" ? "mascot-eyes-wide" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const moodClass = [
    "mascot-mood",
    mood ? `mascot-mood-${mood}` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={wrapClass}
      style={{ "--glance": glance } as React.CSSProperties}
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
      <div className={moodClass}>
        <div className="mascot-stage">
          <img
            src={MASCOT_BASE}
            alt="Maskot MIYOO STORE — gadis VTuber putih pink"
            className="mascot-base"
            draggable={false}
          />
          <div className="mascot-arm mascot-arm-left" aria-hidden>
            <img src={MASCOT_ARM_LEFT} alt="" draggable={false} />
          </div>
          <div className="mascot-arm mascot-arm-right" aria-hidden>
            <img src={MASCOT_ARM_RIGHT} alt="" draggable={false} />
          </div>
          <span aria-hidden className="mascot-eyelid mascot-eyelid-left" />
          <span aria-hidden className="mascot-eyelid mascot-eyelid-right" />
          <span aria-hidden className="mascot-pupil mascot-pupil-left" />
          <span aria-hidden className="mascot-pupil mascot-pupil-right" />
        </div>
      </div>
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
      <button
        type="button"
        className="mascot-mute"
        aria-label={muted ? "Nyalakan suara maskot" : "Bisukan suara maskot"}
        aria-pressed={muted}
        title={muted ? "Nyalakan suara" : "Bisukan suara"}
        onClick={(e) => {
          e.stopPropagation();
          toggleMute();
        }}
      >
        {muted ? "🔇" : "🔊"}
      </button>
    </div>
  );
}
