import { NextResponse } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { postJoinGreetingOnce } from "@/lib/public-greeting";
// Callback konfirmasi email Supabase Auth: menukar kode dari email
// menjadi sesi login, lalu mengarahkan pembeli ke halaman tujuan.
// Cookie sesi diset dengan maxAge panjang (30 hari) supaya sesi persisten
// — pembeli cukup login sekali, bukan cookie sesi yang hilang saat tab
// ditutup. Sesi utama tetap di localStorage (lib/supabase-browser.ts).
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/profil";
  if (code) {
    const cookieStore = await cookies();
    const sb = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookieOptions: { maxAge: COOKIE_MAX_AGE, path: "/", sameSite: "lax" },
        cookies: {
          getAll: () => cookieStore.getAll(),
          setAll: (cookiesToSet: { name: string; value: string; options: CookieOptions }[]) => {
            try {
              cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, { ...options, maxAge: COOKIE_MAX_AGE, path: "/" }));
            } catch {}
          },
        },
      }
    );
    await sb.auth.exchangeCodeForSession(code);
    // Konfirmasi email = gabung resmi: sambut sekali di Chat Publik.
    try {
      const { data: { user } } = await sb.auth.getUser();
      if (user) await postJoinGreetingOnce(user.id);
    } catch {}
  }
  return NextResponse.redirect(`${origin}${next}`);
}
