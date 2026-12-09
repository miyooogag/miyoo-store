// Layar loading bertema pixel: logo di atas latar toko dan bar loading.
// Tampil sebentar sekali per sesi, lalu memudar.
"use client";
import { useEffect, useState } from "react";
import { STORE_BG } from "@/lib/site";

export default function LoadingScreen() {
  const [show, setShow] = useState(true);
  const [hide, setHide] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem("miyoo-loaded")) {
      setShow(false);
      return;
    }
    const fade = window.setTimeout(() => setHide(true), 600);
    const done = window.setTimeout(() => {
      setShow(false);
      sessionStorage.setItem("miyoo-loaded", "1");
    }, 1000);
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
      <div className="loading-logo"><img src="/logo-miyoo-store.png" alt="MIYOO STORE" className="loading-logo-img" /></div>
      <div className="loading-bar"><span /></div>
      <p style={{ color: "#5b3a4a", fontWeight: 700 }}>Memuat tokomu… ♡</p>
    </div>
  );
}
