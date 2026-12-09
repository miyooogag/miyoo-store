// Menjaga cookie server tetap sinkron dengan sesi localStorage.
// Dipasang sekali di layout. Setiap perubahan sesi Supabase Auth —
// SIGNED_IN, TOKEN_REFRESHED (refresh otomatis saat token kedaluwarsa),
// SIGNED_OUT — dikirim ke /api/auth/session supaya server components dan
// API route (fallback cookie) mengenali user. Sesi di localStorage sendiri
// sudah persisten + auto-refresh oleh supabase-js; komponen ini hanya
// memastikan sisi server tidak ketinggalan. Setelah sinkron pertama yang
// menemukan sesi, halaman di-refresh sekali supaya server components yang
// tadinya mengira user belum login ikut ter-render dengan benar.
"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase-browser";

export default function SessionSync() {
  const router = useRouter();
  const syncedRef = useRef(false);
  const refreshedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function sync(session: { access_token: string; refresh_token: string } | null, signedOut: boolean) {
      try {
        if (signedOut || !session) {
          await fetch("/api/auth/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ clear: true }),
          });
          return;
        }
        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ access_token: session.access_token, refresh_token: session.refresh_token }),
        });
        if (res.ok && !cancelled && !syncedRef.current) {
          syncedRef.current = true;
          // Cookie server baru tersedia: render ulang server components.
          if (!refreshedRef.current) {
            refreshedRef.current = true;
            router.refresh();
          }
        }
      } catch {}
    }
    supabaseBrowser.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      void sync(data.session, false);
    });
    const { data: listener } = supabaseBrowser.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") void sync(null, true);
      else if (session) void sync(session, false);
    });
    return () => {
      cancelled = true;
      listener.subscription.unsubscribe();
    };
  }, [router]);

  return null;
}
