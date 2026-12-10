// API Nobar chat — POST: kirim pesan teks dan/atau GIF ke room nobar.
// Login wajib. Mengirim pesan otomatis ikut gabung room (kursi + karakter gacha).
// Body: { message?: string (1-200 karakter), gif_url?: string (link http(s), maks 500 karakter) }
// Salah satu dari message / gif_url wajib ada.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu untuk chat di nobar." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  const gifUrl = typeof body?.gif_url === "string" ? body.gif_url.trim() : "";
  if (message.length > 200) return NextResponse.json({ error: "Pesan maks 200 karakter." }, { status: 400 });
  if (gifUrl && (!/^https?:\/\//.test(gifUrl) || gifUrl.length > 500)) {
    return NextResponse.json({ error: "Link GIF tidak valid." }, { status: 400 });
  }
  if (!message && !gifUrl) return NextResponse.json({ error: "Tulis pesan atau pilih GIF." }, { status: 400 });
  const supabase = adminSupabase();
  // Pastikan pengirim punya karakter + kursi (auto-join).
  let characterIdx = 1;
  const { data: existing } = await supabase.from("user_characters").select("character_idx").eq("user_id", user.id).maybeSingle();
  if (existing) {
    characterIdx = existing.character_idx as number;
  } else {
    characterIdx = 1 + Math.floor(Math.random() * 49);
    await supabase.from("user_characters").insert({ user_id: user.id, character_idx: characterIdx });
  }
  let name = (user.email ? user.email.split("@")[0] : "Penonton");
  let avatarUrl: string | null = null;
  try {
    const { data } = await supabase.auth.admin.getUserById(user.id);
    const dn = (data.user?.user_metadata?.display_name as string) || "";
    if (dn.trim()) name = dn.trim();
    const av = (data.user?.user_metadata?.avatar_url as string) || "";
    if (av && !av.startsWith("data:")) avatarUrl = av;
  } catch {}
  await supabase.from("nobar_presence").upsert(
    { user_id: user.id, name, character_idx: characterIdx, avatar_url: avatarUrl, last_seen: new Date().toISOString() },
    { onConflict: "user_id" }
  );
  const { error } = await supabase.from("nobar_messages").insert({ user_id: user.id, name, message, gif_url: gifUrl || null });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
