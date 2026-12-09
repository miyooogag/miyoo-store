// Layar loading bertema pixel: logo, maskot cutout di atas latar toko,
// dan bar loading. Tampil sebentar sekali per sesi, lalu memudar.
"use client";
import { useEffect, useState } from "react";
import { MASCOT_CUTOUT, STORE_BG, STORE_NAME } from "@/lib/site";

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
      <img src={STORE_BG} alt="" aria-hidden className="loading-bg" />
      <div className="loading-stars" aria-hidden>✦ ♡ ✦</div>
      <div className="loading-logo">{STORE_NAME}</div>
      <img src={MASCOT_CUTOUT} alt="Maskot MIYOO STORE" className="loading-character" />
      <div className="loading-bar"><span /></div>
      <p style={{ color: "#5b3a4a", fontWeight: 700 }}>Memuat tokomu… ♡</p>
    </div>
  );
}
