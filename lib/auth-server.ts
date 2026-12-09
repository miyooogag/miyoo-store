// Helper auth server-side.
// Sesi pembeli/owner disimpan di localStorage browser (lihat
// lib/supabase-browser.ts), jadi API route menerima user lewat DUA jalur:
//  1. Header `Authorization: Bearer <access_token>` (utama) — dikirim klien
//     dari sesi localStorage lewat lib/auth-fetch.ts.
//  2. Cookie sesi Supabase (fallback) — disinkronkan <SessionSync/> ke
//     /api/auth/session, supaya server components (app/pesanan, app/owner)
//     tetap bisa membaca sesi saat render awal.
// Owner SELALU dicek server-side: email akun vs OWNER_EMAIL.
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { adminSupabase } from "@/lib/supabase";

export const OWNER_EMAIL = process.env.OWNER_EMAIL ?? "";

export function isOwnerEmail(email: string | null | undefined): boolean {
  return !!email && !!OWNER_EMAIL && email.toLowerCase() === OWNER_EMAIL.toLowerCase();
}

export type AuthUser = { id: string; email: string | null };

function cookieClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: async () => (await cookies()).getAll(),
        setAll: async (values: { name: string; value: string; options: CookieOptions }[]) => {
          try {
            const store = await cookies();
            values.forEach(({ name, value, options }) => store.set(name, value, options));
          } catch {}
        },
      },
    }
  );
}

// Ambil user dari request: Bearer token dulu, lalu cookie.
export async function getAuthUser(req?: Request): Promise<AuthUser | null> {
  const authHeader = req?.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (token) {
    const { data, error } = await adminSupabase().auth.getUser(token);
    if (!error && data.user) return { id: data.user.id, email: data.user.email ?? null };
    // Token tidak valid/kedaluwarsa: lanjut ke cookie, jangan langsung gagal.
  }
  try {
    const { data } = await cookieClient().auth.getUser();
    if (data.user) return { id: data.user.id, email: data.user.email ?? null };
  } catch {}
  return null;
}

// Untuk server components (tanpa Request): hanya dari cookie.
export async function getServerUser(): Promise<AuthUser | null> {
  try {
    const { data } = await cookieClient().auth.getUser();
    if (data.user) return { id: data.user.id, email: data.user.email ?? null };
  } catch {}
  return null;
}

export async function getOwnerUser(req?: Request): Promise<AuthUser | null> {
  const user = await getAuthUser(req);
  if (user && isOwnerEmail(user.email)) return user;
  return null;
}
