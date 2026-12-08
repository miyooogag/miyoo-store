"use client";
import { useEffect, useState } from "react";
import { GAME_REFERENCE_IMAGE, STORE_NAME } from "@/lib/site";
// Layar loading bertema game yang sama dengan toko: warna pink, logo
// MIYOO STORE, dan gambar referensi ASLI (bukan hasil AI). Tampil sebentar
// sekali per sesi, lalu memudar dan toko terbuka.
export default function LoadingScreen() {
  const [show, setShow] = useState(true);
  const [hide, setHide] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem("miyoo-loaded")) {
      setShow(false);
      return;
    }
    const fade = window.setTimeout(() => setHide(true), 1900);
    const done = window.setTimeout(() => {
      setShow(false);
      sessionStorage.setItem("miyoo-loaded", "1");
    }, 2400);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(done);
    };
  }, []);
  if (!show) return null;
  return (
    <div className={`loading-screen${hide ? " hide" : ""}`} role="status" aria-label="Memuat MIYOO STORE">
      <div className="loading-stars" aria-hidden>✦ ♡ ✦</div>
      <div className="loading-logo">{STORE_NAME}</div>
      {/* Gambar referensi asli, dipakai langsung tanpa diubah */}
      <img src={GAME_REFERENCE_IMAGE} alt="Karakter MIYOO STORE" className="loading-character" />
      <div className="loading-bar"><span /></div>
      <p style={{ color: "#a34a70", fontWeight: 700 }}>Memuat tokomu… ♡</p>
    </div>
  );
}
