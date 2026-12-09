// PWA owner: daftarkan service worker + tombol "Install App" kecil.
// Tombol hanya muncul kalau browser bilang aplikasi bisa di-install
// (event beforeinstallprompt). Tidak mengganggu: bisa ditutup, dan hilang
// kalau aplikasi sudah ter-install.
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
  border: "2px solid #fff",
  background: "#4F46E5",
  color: "#fff",
  fontWeight: 700,
  fontSize: 14,
  cursor: "pointer",
  boxShadow: "0 8px 20px rgba(15,23,42,.35)",
};

export default function PwaInstall() {
  const promptRef = useRef<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const installed =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (installed) return;
    if (sessionStorage.getItem("miyoo-owner-pwa-dismissed") === "1") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }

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
    sessionStorage.setItem("miyoo-owner-pwa-dismissed", "1");
    setVisible(false);
  };

  const onInstallClick = async () => {
    const deferred = promptRef.current;
    if (!deferred) return;
    await deferred.prompt().catch(() => undefined);
    const choice = await deferred.userChoice.catch(() => ({ outcome: "dismissed" as const }));
    if (choice.outcome === "accepted") setVisible(false);
    promptRef.current = null;
  };

  return (
    <div style={{ position: "fixed", left: 18, bottom: 24, zIndex: 45, display: "flex", alignItems: "center", gap: 6 }}>
      <button type="button" style={FAB_STYLE} onClick={onInstallClick} aria-label="Install aplikasi MIYOO STORE Owner">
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
          background: "#0F172A",
          color: "#fff",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          boxShadow: "0 4px 12px rgba(15,23,42,.35)",
          flexShrink: 0,
        }}
      >
        ✕
      </button>
    </div>
  );
}
