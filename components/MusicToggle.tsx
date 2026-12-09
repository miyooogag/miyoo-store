// Musik ambient beranda (loop, 40 detik).
// Mulai HANYA setelah interaksi pertama pengguna (kebijakan autoplay
// browser), volume 0.55, pause otomatis saat tab disembunyikan, lanjut
// saat tab terlihat lagi. Tombol melayang untuk menyalakan/mematikan.
"use client";
import { useEffect, useRef, useState } from "react";

export default function MusicToggle() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const audio = new Audio("/beranda-ambient.mp3");
    audio.loop = true;
    audio.volume = 0.55;
    audioRef.current = audio;
    const onVisibility = () => {
      if (!audioRef.current) return;
      if (document.hidden) void audioRef.current.pause();
      else if (enabled) void audioRef.current.play().catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      audio.pause();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (enabled) {
      void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      audio.pause();
      setPlaying(false);
    }
  }, [enabled]);

  return (
    <button
      type="button"
      className="music-fab"
      aria-label={enabled ? "Matikan musik beranda" : "Nyalakan musik beranda"}
      aria-pressed={enabled}
      onClick={() => setEnabled((v) => !v)}
      title={enabled ? "Musik: nyala" : "Musik: mati"}
    >
      {enabled && playing ? "🔊" : "🔇"}
    </button>
  );
}
