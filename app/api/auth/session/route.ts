// Sinkronisasi sesi browser -> cookie server.
// Sesi utama hidup di localStorage (lib/supabase-browser.ts). Supaya server
// components (app/pesanan, app/owner) dan API route yang membaca cookie
// tetap mengenali user, klien mengirim token sesi ke sini setiap kali sesi
// berubah (login, refresh token, logout). Cookie yang diset memakai maxAge
// panjang (30 hari) — BUKAN cookie sesi — supaya server juga mengenali
// user setelah browser ditutup lalu dibuka lagi.
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 hari

function serverClient() {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookieOptions: { maxAge: COOKIE_MAX_AGE, path: "/", sameSite: "lax" },
      cookies: {
        getAll: async () => (await cookies()).getAll(),
        setAll: async (values: { name: string; value: string; options: CookieOptions }[]) => {
          try {
            const store = await cookies();
            values.forEach(({ name, value, options }) =>
              store.set(name, value, { ...options, maxAge: COOKIE_MAX_AGE, path: "/" })
            );
          } catch {}
        },
      },
    }
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const sb = serverClient();
    if (body?.clear) {
      await sb.auth.signOut();
      return NextResponse.json({ ok: true, cleared: true });
    }
    const access_token = body?.access_token;
    const refresh_token = body?.refresh_token;
    if (typeof access_token !== "string" || typeof refresh_token !== "string") {
      return NextResponse.json({ error: "Token tidak lengkap." }, { status: 400 });
    }
    const { data, error } = await sb.auth.setSession({ access_token, refresh_token });
    if (error || !data.session) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal menyinkronkan sesi." }, { status: 500 });
  }
}
