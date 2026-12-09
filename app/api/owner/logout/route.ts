// Logout owner: hapus sesi Supabase (localStorage dihapus klien lewat
// supabaseBrowser.auth.signOut() di halaman profil/dashboard; route ini
// membersihkan cookie server) lalu kembali ke halaman login owner.
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values: { name: string; value: string; options: CookieOptions }[]) => {
        try { values.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch {}
      },
    },
  });
  await sb.auth.signOut();
  const res = NextResponse.redirect(new URL("/owner/login", req.url));
  for (const c of cookieStore.getAll()) {
    if (c.name.startsWith("sb-")) res.cookies.set(c.name, "", { maxAge: 0, path: "/" });
  }
  return res;
}
