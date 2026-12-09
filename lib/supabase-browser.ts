// Klien Supabase untuk browser — sesi PERSISTEN di localStorage.
// Pembeli cukup login sekali: sesi (access + refresh token) tersimpan di
// localStorage dengan auto-refresh, jadi tetap login walau browser/HP
// ditutup lalu dibuka lagi. Baru keluar kalau sengaja menekan Logout.
// JANGAN pakai sessionStorage atau cookie sesi di sini — keduanya hilang
// saat browser ditutup.
// Catatan: server components & API route tetap bisa mengenali user lewat
// cookie yang disinkronkan komponen <SessionSync/> (lihat
// app/api/auth/session) dan/atau header Authorization: Bearer.
// Klien dibuat malas (lazy Proxy) supaya impor modul saat build tidak
// melempar bila env belum tersedia — env asli ada di runtime (Vercel).
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;
function getClient(): SupabaseClient {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) throw new Error("Supabase public environment belum dikonfigurasi.");
    client = createClient(url, anon, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: "miyoo-store-auth",
      },
    });
  }
  return client;
}

export const supabaseBrowser: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_t, prop) {
    const c = getClient() as unknown as Record<string | symbol, unknown>;
    const v = c[prop];
    return typeof v === "function" ? (v as (...args: unknown[]) => unknown).bind(c) : v;
  },
});

// Ambil access token sesi saat ini (untuk header Authorization: Bearer).
export async function getAccessToken(): Promise<string | null> {
  const { data } = await supabaseBrowser.auth.getSession();
  return data.session?.access_token ?? null;
}
