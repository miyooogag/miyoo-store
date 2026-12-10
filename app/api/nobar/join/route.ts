// API Nobar join/heartbeat — POST: gabung room + pasang kursi.
// Kalau belum punya karakter gacha, otomatis di-roll gratis (1-49) dan disimpan.
// Dipanggil juga tiap 15 detik sebagai heartbeat supaya kursi tidak hilang.
import { NextResponse } from "next/server";
import { adminSupabase } from "@/lib/supabase";
import { getAuthUser } from "@/lib/auth-server";
import { charUrl } from "@/lib/nobar";

export async function POST(req: Request) {
  const user = await getAuthUser(req);
  if (!user) return NextResponse.json({ error: "Login dulu untuk gabung nobar." }, { status: 401 });
  const supabase = adminSupabase();
  let characterIdx: number | null = null;
  const { data: existing } = await supabase.from("user_characters").select("character_idx").eq("user_id", user.id).maybeSingle();
  if (existing) {
    characterIdx = existing.character_idx as number;
  } else {
    characterIdx = 1 + Math.floor(Math.random() * 49);
    const { error } = await supabase.from("user_characters").insert({ user_id: user.id, character_idx: characterIdx });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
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
  const { error } = await supabase.from("nobar_presence").upsert(
    { user_id: user.id, name, character_idx: characterIdx, avatar_url: avatarUrl, last_seen: new Date().toISOString() },
    { onConflict: "user_id" }
  );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, character_idx: characterIdx, char_url: charUrl(characterIdx) });
}
