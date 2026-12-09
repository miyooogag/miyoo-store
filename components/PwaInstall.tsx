// PWA: daftarkan service worker + tombol "Install App" kecil.
// Tombol hanya muncul kalau browser bilang aplikasi bisa di-install
// (event beforeinstallprompt) atau di iOS Safari (petunjuk manual).
// Tidak mengganggu: bisa ditutup, dan hilang kalau aplikasi sudah ter-install.
"use client";
import { useEffect, useRef, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const FAB_STYLE: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 6,
  padding: "10px 14px",
  borderRadius: 999,
  border: "3px solid #fff",
  background: "#DE4A5B",
  color: "#fff",
  fontFamily: "var(--font-baloo), sans-serif",
  fontWeight: 800,
  fontSize: 14,
  cursor: "pointer",
  boxShadow: "0 8px 20px rgba(59,35,32,.35)",
};

const HINT_STYLE: React.CSSProperties = {
  position: "fixed",
  left: 18,
  bottom: 164,
  zIndex: 45,
  maxWidth: 260,
  padding: "10px 12px",
  borderRadius: 14,
  border: "2px solid #DE4A5B",
  background: "#FDF3E1",
  color: "#3B2320",
  fontFamily: "var(--font-nunito), sans-serif",
  fontSize: 13,
  fontWeight: 700,
  lineHeight: 1.45,
  boxShadow: "0 8px 20px rgba(59,35,32,.25)",
};

export default function PwaInstall() {
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    // Sudah ter-install sebagai aplikasi? Jangan tampilkan apa-apa.
    const installed =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (installed) return;
    if (sessionStorage.getItem("miyoo-pwa-dismissed") === "1") return;

    // Daftarkan service worker.
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

    const isIOSDevice =
      /iphone|ipad|ipod/i.test(navigator.userAgent) &&
      !(window as Window & { MSStream?: unknown }).MSStream;
    setIsIOS(isIOSDevice);
    if (isIOSDevice) setVisible(true);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      promptRef.current = e as BeforeInstallPromptEvent;
      setVisible(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    const onInstalled = () => setVisible(false);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    sessionStorage.setItem("miyoo-pwa-dismissed", "1");
    setVisible(false);
  };

  const onInstallClick = async () => {
    const deferred = promptRef.current;
    if (deferred) {
      await deferred.prompt().catch(() => undefined);
      const choice = await deferred.userChoice.catch(() => ({ outcome: "dismissed" as const }));
      if (choice.outcome === "accepted") setVisible(false);
      promptRef.current = null;
      return;
    }
    if (isIOS) setShowHint((v) => !v);
  };

  return (
    <>
      {showHint && isIOS && (
        <div style={HINT_STYLE} role="status">
          Di Safari: ketuk tombol <b>Bagikan</b> (kotak + panah) lalu pilih{" "}
          <b>“Tambah ke Layar Utama”</b>.{" "}
          <button
            type="button"
            onClick={() => setShowHint(false)}
            style={{ background: "none", border: "none", color: "#DE4A5B", fontWeight: 800, cursor: "pointer", padding: 0 }}
          >
            Tutup
          </button>
        </div>
      )}
      <div style={{ position: "fixed", left: 18, bottom: 104, zIndex: 45, display: "flex", alignItems: "center", gap: 6 }}>
        <button type="button" style={FAB_STYLE} onClick={onInstallClick} aria-label="Install aplikasi MIYOO STORE">
          📲 Install App
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup tombol install"
          style={{
            width: 26,
            height: 26,
            borderRadius: 999,
            border: "2px solid #fff",
            background: "#3B2320",
            color: "#fff",
            fontSize: 12,
            fontWeight: 800,
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(59,35,32,.35)",
            flexShrink: 0,
          }}
        >
          ✕
        </button>
      </div>
    </>
  );
}
