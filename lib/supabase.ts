// Klien Supabase server/anon.
// PENTING: klien dibuat MALAS (lazy) — modul ini diimpor saat build
// ("Collecting page data") padahal env Supabase hanya ada di runtime
// (Vercel). Membuat client di top-level akan melempar "supabaseUrl is
// required" dan menggagalkan build. Proxy di bawah menunda pembuatan
// client sampai benar-benar dipakai saat request berjalan.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let anonClient: SupabaseClient | null = null;
function getAnonClient(): SupabaseClient {
  if (!anonClient) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anon) throw new Error("Supabase public environment belum dikonfigurasi.");
    anonClient = createClient(url, anon);
  }
  return anonClient;
}

export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_t, prop) {
    const client = getAnonClient() as unknown as Record<string | symbol, unknown>;
    const v = client[prop];
    return typeof v === "function" ? (v as (...args: unknown[]) => unknown).bind(client) : v;
  },
});

export function adminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase server environment belum lengkap.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
